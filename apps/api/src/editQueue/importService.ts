import fs from 'node:fs/promises';
import path from 'node:path';
import { log } from '../logger.js';
import { PhotoState, MediaType, type MediaAssetAlbumMembership, type MediaAssetPerson } from '@tedography/domain';
import { findById, createMediaAsset, deleteAssetsByIds, updateMediaAssetPeople, addEditedAssetId } from '../repositories/assetRepository.js';
import { removeQueueEntry } from '../repositories/editQueueRepository.js';
import { createEditHistoryEntry } from '../repositories/editHistoryRepository.js';
import { buildDisplayFilePlan } from '../import/displayFilePlanning.js';
import { convertToDisplayJpeg } from '../import/displayJpegConversion.js';
import { extractImportMetadata } from '../import/exifMetadata.js';
import { computeSha256ForFile } from '../import/fileHash.js';
import {
  buildThumbnailDerivedRelativePath,
  resolveDerivedAbsolutePath,
} from '../import/derivedStorage.js';
import { getStorageRootById } from '../import/storageRoots.js';
import { getMediaSupport } from '../import/supportedMedia.js';
import { generateJpegThumbnail } from '../import/thumbnailGeneration.js';
import type { EditFolders } from './editFolders.js';
import { mergeIntoManifest } from './manifest.js';
import { scanReturnFolder } from './returnFiles.js';
import { placeEditedFile } from './importPlacement.js';
import { resolveEditedAssetMetadata } from './inheritedMetadata.js';
import { rawSourceOf, replaceRawPhotoDisplay } from '../rawPhoto/displayService.js';
import { rawPhotoDeps } from '../rawPhoto/productionDeps.js';
import { importBlocker, loadSourceEntries } from './editSources.js';

export interface ImportRequest {
  filename: string;
  editMethod: 'ai' | 'manual';
  /** Import only if the file has exactly this content (SHA-256). */
  expectedSha?: string;
}

export interface ImportResult {
  filename: string;
  status: 'imported' | 'skipped' | 'error';
  assetId?: string;
  destPath?: string;
  message?: string;
}

export type ImportOutcome = { blocker: string; results?: undefined } | { blocker: null; results: ImportResult[] };

// One import at a time, so the automatic import and the Import button can't both take a file.
let importLock: Promise<unknown> = Promise.resolve();

/** Imports finished edits from the return folder, each matched to its source photo. Throws only if it can't begin. */
export function importEditedFiles(folders: EditFolders, requestedFiles: ImportRequest[]): Promise<ImportOutcome> {
  const run = (): Promise<ImportOutcome> => importNow(folders, requestedFiles);
  const result = importLock.then(run, run);
  importLock = result.catch(() => undefined);
  return result;
}

async function importNow(folders: EditFolders, requestedFiles: ImportRequest[]): Promise<ImportOutcome> {
  const source = await loadSourceEntries(folders.editPath);
  const blocker = importBlocker(source);
  if (blocker) return { blocker };
  if (source.restored.length > 0) {
    await mergeIntoManifest(folders.editPath, source.restored);
  }
  const scanResult = await scanReturnFolder(folders.returnPath, source.entries);
  const candidateByFilename = new Map(scanResult.matched.map((c) => [c.filename, c.entry]));
  const ambiguousFilenames = new Set(scanResult.ambiguous.map((a) => a.filename));

  const results: ImportResult[] = [];

  for (const { filename: editedFilename, editMethod, expectedSha } of requestedFiles) {
    // Only a filename the scan classified as unambiguously matched is ever turned
    // into a path, so the request can't name an arbitrary file.
    const manifestEntry = candidateByFilename.get(editedFilename);
    if (!manifestEntry) {
      results.push({
        filename: editedFilename,
        status: 'skipped',
        message: ambiguousFilenames.has(editedFilename)
          ? `Ambiguous: more than one exported photo could be the source. Left in the ${path.basename(folders.returnPath)} folder untouched.`
          : 'No matching manifest entry for source basename',
      });
      continue;
    }
    const absolutePath = path.join(folders.returnPath, editedFilename);

    const sourceAsset = await findById(manifestEntry.sourceAssetId);
    if (!sourceAsset) {
      results.push({ filename: editedFilename, status: 'error', message: `Source asset ${manifestEntry.sourceAssetId} not found` });
      continue;
    }

    const mediaSupport = getMediaSupport(editedFilename);
    if (!mediaSupport.isSupportedMedia) {
      results.push({ filename: editedFilename, status: 'skipped', message: 'Unsupported media type' });
      continue;
    }

    if (expectedSha != null) {
      if ((await computeSha256ForFile(absolutePath)) !== expectedSha) {
        results.push({ filename: editedFilename, status: 'skipped', message: 'This is not the picture that was approved in PhotoBridge. Left where it is.' });
        continue;
      }
      if (sourceAsset.displayVersions?.some((v) => v.contentHash === expectedSha)) {
        results.push({ filename: editedFilename, status: 'skipped', message: `Already imported: ${sourceAsset.filename} has this version. The file was left where it is.` });
        continue;
      }
    }

    // A photo with a RAW file: the finished edit replaces its display, and the
    // earlier displays stay available in its Display History. No second photo.
    if (rawSourceOf(sourceAsset)) {
      if (!['.jpg', '.jpeg'].includes(mediaSupport.extension ?? '')) {
        results.push({
          filename: editedFilename,
          status: 'skipped',
          message: 'Only a JPEG can replace the display of a photo with a Nikon RAW file. Left where it is.',
        });
        continue;
      }
      try {
        await replaceRawPhotoDisplay(sourceAsset.id, absolutePath, editedFilename, rawPhotoDeps);
        const removed = await fs.unlink(absolutePath).then(() => true, () => false);
        await removeQueueEntry(sourceAsset.id);
        await createEditHistoryEntry({
          sourceAssetId: sourceAsset.id,
          sourceFilename: sourceAsset.filename,
          note: manifestEntry.note,
          editedFilename,
          status: 'succeeded',
          errorMessage: null,
          editedAssetId: null,
          editMethod,
        });
        results.push({
          filename: editedFilename,
          status: 'imported',
          assetId: sourceAsset.id,
          message: `Replaced the display of ${sourceAsset.filename}. The earlier one is in Display History.${removed ? '' : ` The file could not be deleted from the ${path.basename(folders.returnPath)} folder; remove it manually.`}`,
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        log.error(`Failed to replace the display of ${sourceAsset.id} with ${editedFilename}`, err);
        await createEditHistoryEntry({
          sourceAssetId: sourceAsset.id,
          sourceFilename: sourceAsset.filename,
          note: manifestEntry.note,
          editedFilename,
          status: 'failed',
          errorMessage: message,
          editMethod,
        });
        results.push({ filename: editedFilename, status: 'error', message });
      }
      continue;
    }

    try {
      // Resolve the storage root that owns the source asset — the edited file moves there
      const sourceStorageRoot = getStorageRootById(sourceAsset.originalStorageRootId);
      if (!sourceStorageRoot) {
        results.push({ filename: editedFilename, status: 'error', message: `Storage root "${sourceAsset.originalStorageRootId}" for source asset not found` });
        continue;
      }

      // Destination: same folder as the source file, keeping the edited filename
      const sourceFileDir = path.dirname(path.join(sourceStorageRoot.absolutePath, sourceAsset.originalArchivePath));
      const destAbsolutePath = path.join(sourceFileDir, editedFilename);
      const relativeToRoot = path.relative(sourceStorageRoot.absolutePath, destAbsolutePath);

      // Hash + stat from the edit folder (before moving)
      const originalContentHash = await computeSha256ForFile(absolutePath);
      const fileStat = await fs.stat(absolutePath);
      const originalFileFormat = (mediaSupport.extension ?? 'jpg').replace('.', '').toLowerCase();

      // EXIF metadata — fall back to source asset where edited file likely stripped it
      const exif = await extractImportMetadata(absolutePath);

      // Display file plan — uses the destination root/path so display references are correct
      const displayPlan = buildDisplayFilePlan({
        originalStorageRootId: sourceStorageRoot.id,
        originalArchivePath: relativeToRoot,
        originalContentHash,
        originalFileFormat,
      });

      // Convert to a display JPEG if this format needs one
      if (displayPlan.requiresDerivedDisplayFile && displayPlan.displayDerivedPath) {
        const targetAbsPath = resolveDerivedAbsolutePath(displayPlan.displayDerivedPath);
        await convertToDisplayJpeg({ sourceAbsolutePath: absolutePath, targetAbsolutePath: targetAbsPath });
      }

      // Thumbnail
      let thumbnailDerivedPath: string | null = null;
      let thumbnailFileFormat: string | null = null;

      if (mediaSupport.mediaType === MediaType.Photo) {
        // Determine source for thumbnail generation
        let thumbSrcPath: string;
        if (displayPlan.requiresDerivedDisplayFile && displayPlan.displayDerivedPath) {
          thumbSrcPath = resolveDerivedAbsolutePath(displayPlan.displayDerivedPath);
        } else {
          thumbSrcPath = absolutePath;
        }

        thumbnailDerivedPath = buildThumbnailDerivedRelativePath(originalContentHash);
        thumbnailFileFormat = 'jpg';
        const thumbnailAbsPath = resolveDerivedAbsolutePath(thumbnailDerivedPath);
        await generateJpegThumbnail({ sourceAbsolutePath: thumbSrcPath, targetAbsolutePath: thumbnailAbsPath });
      }

      // Capture date and location: the edited file's EXIF by default, but never
      // over a date or location established in Tedography (see inheritedMetadata.ts).
      const inherited = resolveEditedAssetMetadata(sourceAsset, exif);

      // Inherit album memberships from source.
      // Use albumIds directly since albumMemberships may not be populated for older assets.
      const sourceAlbumIds = Array.isArray(sourceAsset.albumIds) ? sourceAsset.albumIds : [];
      const albumMemberships: MediaAssetAlbumMembership[] = sourceAlbumIds.map((albumId) => ({
        albumId,
        manualSortOrdinal: null,
        forceManualOrder: null,
        manualSortTime: null,
      }));
      const albumIds = sourceAlbumIds;

      // Inherit keywords
      const keywordIds = Array.isArray(sourceAsset.keywordIds) ? [...sourceAsset.keywordIds] : [];

      // Copy into the source asset's folder (never overwriting), create the records,
      // and only then delete the file from the return folder. Any failure rolls the
      // copy back and leaves the return file in place for a retry.
      const placement = await placeEditedFile(absolutePath, destAbsolutePath, async () => {
      let createdAssetId: string | null = null;
      try {
      // Create asset — photoState starts as New
      const newAsset = await createMediaAsset({
        filename: editedFilename,
        mediaType: mediaSupport.mediaType as MediaType,
        photoState: PhotoState.New,
        ...inherited,
        exifCaptureDateTime: exif.captureDateTime,
        cameraMake: exif.cameraMake,
        cameraModel: exif.cameraModel,
        width: exif.width ?? null,
        height: exif.height ?? null,
        importedAt: new Date(),
        originalStorageRootId: sourceStorageRoot.id,
        originalArchivePath: relativeToRoot,
        originalFileSizeBytes: fileStat.size,
        originalContentHash,
        originalFileFormat,
        displayStorageType: displayPlan.displayStorageType,
        displayStorageRootId: displayPlan.displayStorageRootId,
        displayArchivePath: displayPlan.displayArchivePath,
        displayDerivedPath: displayPlan.displayDerivedPath,
        displayFileFormat: displayPlan.displayFileFormat,
        thumbnailStorageType: thumbnailDerivedPath ? 'derived-root' : null,
        thumbnailDerivedPath,
        thumbnailFileFormat,
        thumbnailUrl: null,
        albumIds,
        albumMemberships,
        keywordIds,
        sourceAssetId: sourceAsset.id,
        editMethod,
      });
      createdAssetId = newAsset.id;

      // Inherit people from source
      const sourcePeople: MediaAssetPerson[] = (sourceAsset.people ?? []).map((p) => ({
        personId: p.personId,
        displayName: p.displayName,
        source: 'manual-asset-tag' as const,
        confirmedAt: null,
      }));
      if (sourcePeople.length > 0) {
        await updateMediaAssetPeople(newAsset.id, sourcePeople);
      }

      // Link the edited asset back to the source, and remove the now-completed queue entry.
      await Promise.all([
        addEditedAssetId(sourceAsset.id, newAsset.id),
        removeQueueEntry(sourceAsset.id),
      ]);
      return newAsset;
      } catch (err) {
        if (createdAssetId) {
          await deleteAssetsByIds([createdAssetId]).catch((cleanupErr) =>
            log.error(`Failed to roll back asset ${createdAssetId} after import error`, cleanupErr)
          );
        }
        throw err;
      }
      });
      const newAsset = placement.value;

      // Record in history
      await createEditHistoryEntry({
        sourceAssetId: sourceAsset.id,
        sourceFilename: sourceAsset.filename,
        note: manifestEntry.note,
        editedFilename,
        status: 'succeeded',
        errorMessage: null,
        editedAssetId: newAsset.id,
        editMethod,
      });

      log.info(`Imported edited file ${editedFilename} as asset ${newAsset.id}`);
      results.push({
        filename: editedFilename,
        status: 'imported',
        assetId: newAsset.id,
        destPath: sourceFileDir,
        ...(placement.returnFileRemoved
          ? {}
          : { message: `Imported, but the file could not be deleted from the ${path.basename(folders.returnPath)} folder; remove it manually.` }),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      log.error(`Failed to import ${editedFilename}`, err);
      await createEditHistoryEntry({
        sourceAssetId: manifestEntry.sourceAssetId,
        sourceFilename: manifestEntry.originalFilename,
        note: manifestEntry.note,
        editedFilename,
        status: 'failed',
        errorMessage: message,
        editMethod,
      });
      results.push({ filename: editedFilename, status: 'error', message });
    }
  }
  return { blocker: null, results };
}

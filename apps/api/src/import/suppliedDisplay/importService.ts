import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import {
  MediaType,
  PhotoState,
  type MediaAsset,
  type SuppliedDisplayImportEntryResult,
  type SuppliedDisplayImportResponse,
  type SuppliedDisplayImportStatus
} from '@tedography/domain';
import type { StorageRootConfig } from '../../config.js';
import type { CreateMediaAssetInput, SuppliedDisplayAssetUpdate } from '../../repositories/assetRepository.js';
import { resolveSafeAbsolutePath } from '../storagePathUtils.js';
import { getMediaSupport } from '../supportedMedia.js';
import {
  buildSuppliedDisplayRelativePath,
  checkDisplayJpeg,
  isInSuppliedDisplayFolder,
  promoteTemporaryFile,
  removeFileQuietly,
  storeSuppliedDisplayCopy
} from './displayFiles.js';
import { parseSuppliedDisplayManifest, SuppliedDisplayManifestError, type ParsedManifestEntry } from './manifest.js';

// Originals whose display can be supplied: RAW formats, which otherwise get a
// default-processed display from sips.
export const SUPPLIED_DISPLAY_ORIGINAL_FORMATS = new Set(['arw', 'nef', 'dng']);

export interface OriginalFileMetadata {
  exifCaptureDateTime: Date | null;
  cameraMake: string | null;
  cameraModel: string | null;
}

/** Everything the import touches outside its own files, injectable for tests. */
export interface SuppliedDisplayImportDeps {
  getStorageRoot(rootId: string): StorageRootConfig | null;
  findAssetByOriginalPath(rootId: string, relativePath: string): Promise<MediaAsset | null>;
  albumExists(albumId: string): Promise<boolean>;
  createAsset(input: CreateMediaAssetInput): Promise<MediaAsset>;
  updateAsset(id: string, fields: SuppliedDisplayAssetUpdate): Promise<MediaAsset | null>;
  hashFile(absolutePath: string): Promise<string>;
  readOriginalMetadata(absolutePath: string): Promise<OriginalFileMetadata>;
  generateThumbnail(sourceAbsolutePath: string, targetAbsolutePath: string): Promise<void>;
  thumbnailRelativePathFor(originalContentHash: string): string;
  resolveDerivedAbsolutePath(relativePath: string): string;
  moveToTrash(root: StorageRootConfig, relativePath: string): Promise<void>;
  afterAssetCreated?(asset: MediaAsset): void;
  now(): Date;
}

export interface SuppliedDisplayImportInput {
  manifestPath: string;
  albumId?: string;
  dryRun: boolean;
  replaceDisplays?: boolean;
  offset?: number;
  limit?: number;
}

export class SuppliedDisplayImportError extends Error {
  constructor(
    public readonly code: 'INVALID_INPUT' | 'NOT_FOUND',
    message: string
  ) {
    super(message);
  }
}

interface ValidatedEntry {
  entry: ParsedManifestEntry;
  originalAbsolutePath: string;
  originalFileSizeBytes: number;
  originalFileFormat: string;
  displayAbsolutePath: string;
  displayWidth: number;
  displayHeight: number;
}

const allStatuses: SuppliedDisplayImportStatus[] = [
  'Imported',
  'WouldImport',
  'AlreadyImported',
  'DisplayChanged',
  'DisplayReplaced',
  'WouldReplaceDisplay',
  'Error'
];

async function validateEntry(
  entry: ParsedManifestEntry,
  root: StorageRootConfig,
  manifestDirectory: string,
  deps: SuppliedDisplayImportDeps
): Promise<ValidatedEntry | string> {
  if (entry.problem) return entry.problem;

  const support = getMediaSupport(entry.originalRelativePath);
  const format = (support.extension ?? '').replace('.', '');
  if (!SUPPLIED_DISPLAY_ORIGINAL_FORMATS.has(format)) {
    return `Original must be a RAW file (${[...SUPPLIED_DISPLAY_ORIGINAL_FORMATS].join(', ')}), not "${support.extension ?? 'no extension'}"`;
  }

  let originalAbsolutePath: string;
  try {
    originalAbsolutePath = resolveSafeAbsolutePath(root, entry.originalRelativePath);
  } catch (error) {
    return `Original path is invalid: ${(error as Error).message}`;
  }

  let originalFileSizeBytes: number;
  try {
    const stat = await fs.stat(originalAbsolutePath);
    if (!stat.isFile()) return 'Original is not a file';
    originalFileSizeBytes = stat.size;
  } catch {
    return 'Original file not found in the storage root';
  }

  const originalHash = await deps.hashFile(originalAbsolutePath);
  if (originalHash !== entry.originalSha256) {
    return 'Original file does not match originalSha256 (it changed, or the manifest names the wrong file)';
  }

  const displayAbsolutePath = path.isAbsolute(entry.displayPath)
    ? entry.displayPath
    : path.resolve(manifestDirectory, entry.displayPath);
  const check = await checkDisplayJpeg(displayAbsolutePath);
  if (!check.ok) return check.reason;

  const displayHash = await deps.hashFile(displayAbsolutePath);
  if (displayHash !== entry.displaySha256) {
    return 'Display file does not match displaySha256';
  }

  return {
    entry,
    originalAbsolutePath,
    originalFileSizeBytes,
    originalFileFormat: format,
    displayAbsolutePath,
    displayWidth: check.width,
    displayHeight: check.height
  };
}

async function importNewAsset(
  valid: ValidatedEntry,
  root: StorageRootConfig,
  cameraRole: 'scanner' | null,
  albumId: string | undefined,
  deps: SuppliedDisplayImportDeps
): Promise<MediaAsset> {
  const { entry } = valid;
  const displayRelativePath = buildSuppliedDisplayRelativePath(entry.originalRelativePath, entry.displaySha256);
  const displayStoredPath = resolveSafeAbsolutePath(root, displayRelativePath);
  const stored = await storeSuppliedDisplayCopy({
    sourceAbsolutePath: valid.displayAbsolutePath,
    destinationAbsolutePath: displayStoredPath,
    expectedSha256: entry.displaySha256
  });

  try {
    const thumbnailRelativePath = deps.thumbnailRelativePathFor(entry.originalSha256);
    await deps.generateThumbnail(displayStoredPath, deps.resolveDerivedAbsolutePath(thumbnailRelativePath));

    const metadata = await deps.readOriginalMetadata(valid.originalAbsolutePath);
    const asset = await deps.createAsset({
      filename: path.posix.basename(entry.originalRelativePath),
      mediaType: MediaType.Photo,
      photoState: PhotoState.New,
      // The camera's clock is never the photo's date here: use the manifest's
      // historical date when there is one, otherwise leave the date unknown.
      captureDateTime: entry.historicalDate,
      captureDateTimeSource: entry.historicalDate ? 'manual' : 'none',
      exifCaptureDateTime: metadata.exifCaptureDateTime,
      captureDateTimeMarkedWrong: metadata.exifCaptureDateTime ? true : null,
      cameraMake: metadata.cameraMake,
      cameraModel: metadata.cameraModel,
      cameraRole,
      width: valid.displayWidth,
      height: valid.displayHeight,
      locationLabel: null,
      locationLatitude: null,
      locationLongitude: null,
      city: null,
      state: null,
      country: null,
      locationSource: 'none',
      importedAt: deps.now(),
      originalStorageRootId: root.id,
      originalArchivePath: entry.originalRelativePath,
      originalFileSizeBytes: valid.originalFileSizeBytes,
      originalContentHash: entry.originalSha256,
      originalFileFormat: valid.originalFileFormat,
      displayStorageType: 'archive-root',
      displayStorageRootId: root.id,
      displayArchivePath: displayRelativePath,
      displayDerivedPath: null,
      displayFileFormat: 'jpg',
      displaySource: 'supplied',
      displayContentHash: entry.displaySha256,
      externalSourceId: entry.externalId,
      thumbnailStorageType: 'derived-root',
      thumbnailDerivedPath: thumbnailRelativePath,
      thumbnailFileFormat: 'jpg',
      thumbnailUrl: null,
      albumIds: albumId ? [albumId] : []
    });
    deps.afterAssetCreated?.(asset);
    return asset;
  } catch (error) {
    // Nothing references the copy yet, so undo it rather than leave an orphan.
    if (stored.created) await removeFileQuietly(displayStoredPath);
    throw error;
  }
}

/**
 * Points an existing asset at a new supplied display. The new image is
 * validated and stored, and its thumbnail built, before the asset changes;
 * the previous supplied image is retired to Trash only afterward.
 */
/**
 * An asset imported without a supplied display took its date from the file.
 * When a scanner manifest attaches one, that date is the scanner's clock, so it
 * gets the same rule as a new import: the manifest's historical date, or
 * unknown. A date the user set by hand is left alone; so are later replacements.
 */
export function scannerDateFieldsOnAttach(
  asset: Pick<MediaAsset, 'displaySource' | 'captureDateTime' | 'captureDateTimeSource' | 'exifCaptureDateTime'>,
  historicalDate: Date | null,
  cameraRole: 'scanner' | null
): Pick<SuppliedDisplayAssetUpdate, 'captureDateTime' | 'captureDateTimeSource' | 'captureDateTimeMarkedWrong' | 'exifCaptureDateTime'> {
  if (cameraRole !== 'scanner' || asset.displaySource === 'supplied' || asset.captureDateTimeSource === 'manual') {
    return {};
  }
  const scannerClock = asset.exifCaptureDateTime ?? asset.captureDateTime ?? null;
  return {
    captureDateTime: historicalDate?.toISOString() ?? null,
    captureDateTimeSource: historicalDate ? 'manual' : 'none',
    exifCaptureDateTime: scannerClock,
    captureDateTimeMarkedWrong: scannerClock ? true : null
  };
}

async function replaceDisplay(
  asset: MediaAsset,
  valid: ValidatedEntry,
  root: StorageRootConfig,
  cameraRole: 'scanner' | null,
  deps: SuppliedDisplayImportDeps
): Promise<MediaAsset> {
  const { entry } = valid;
  const displayRelativePath = buildSuppliedDisplayRelativePath(entry.originalRelativePath, entry.displaySha256);
  const displayStoredPath = resolveSafeAbsolutePath(root, displayRelativePath);
  const stored = await storeSuppliedDisplayCopy({
    sourceAbsolutePath: valid.displayAbsolutePath,
    destinationAbsolutePath: displayStoredPath,
    expectedSha256: entry.displaySha256
  });

  const thumbnailRelativePath = asset.thumbnailDerivedPath ?? deps.thumbnailRelativePathFor(asset.originalContentHash);
  const thumbnailPath = deps.resolveDerivedAbsolutePath(thumbnailRelativePath);
  const temporaryThumbnailPath = `${thumbnailPath}.partial-${randomUUID()}.jpg`;

  let updated: MediaAsset | null;
  try {
    await deps.generateThumbnail(displayStoredPath, temporaryThumbnailPath);
    updated = await deps.updateAsset(asset.id, {
      ...scannerDateFieldsOnAttach(asset, entry.historicalDate, cameraRole),
      displayStorageType: 'archive-root',
      displayStorageRootId: root.id,
      displayArchivePath: displayRelativePath,
      displayDerivedPath: null,
      displayFileFormat: 'jpg',
      displaySource: 'supplied',
      displayContentHash: entry.displaySha256,
      width: valid.displayWidth,
      height: valid.displayHeight,
      ...(entry.externalId ? { externalSourceId: entry.externalId } : {}),
      ...(cameraRole ? { cameraRole } : {}),
      thumbnailStorageType: 'derived-root',
      thumbnailDerivedPath: thumbnailRelativePath,
      thumbnailFileFormat: 'jpg'
    });
    if (!updated) throw new Error('Asset not found while replacing its display');
  } catch (error) {
    await removeFileQuietly(temporaryThumbnailPath);
    if (stored.created) await removeFileQuietly(displayStoredPath);
    throw error;
  }

  // The asset now points at the new image; finishing touches can't corrupt it.
  await fs.rm(thumbnailPath, { force: true }).catch(() => undefined);
  await promoteTemporaryFile(temporaryThumbnailPath, thumbnailPath).catch(() => removeFileQuietly(temporaryThumbnailPath));
  if (
    asset.displaySource === 'supplied' &&
    asset.displayStorageRootId === root.id &&
    asset.displayArchivePath &&
    asset.displayArchivePath !== displayRelativePath &&
    isInSuppliedDisplayFolder(asset.displayArchivePath)
  ) {
    await deps.moveToTrash(root, asset.displayArchivePath).catch(() => undefined);
  }
  return updated;
}

function describeExisting(asset: MediaAsset): string {
  return asset.displaySource === 'supplied'
    ? 'Already imported with a different display image. Import again with "Replace changed displays" to use the new one.'
    : 'Already imported without a supplied display. Import again with "Replace changed displays" to attach this one.';
}

export async function importSuppliedDisplayManifest(
  input: SuppliedDisplayImportInput,
  deps: SuppliedDisplayImportDeps
): Promise<SuppliedDisplayImportResponse> {
  if (!path.isAbsolute(input.manifestPath)) {
    throw new SuppliedDisplayImportError('INVALID_INPUT', 'manifestPath must be an absolute path on the server');
  }

  let text: string;
  try {
    text = await fs.readFile(input.manifestPath, 'utf-8');
  } catch {
    throw new SuppliedDisplayImportError('NOT_FOUND', `Manifest not found: ${input.manifestPath}`);
  }

  let manifest;
  try {
    manifest = parseSuppliedDisplayManifest(text);
  } catch (error) {
    if (error instanceof SuppliedDisplayManifestError) {
      throw new SuppliedDisplayImportError('INVALID_INPUT', error.message);
    }
    throw error;
  }

  const root = deps.getStorageRoot(manifest.storageRootId);
  if (!root) {
    throw new SuppliedDisplayImportError('INVALID_INPUT', `Storage root "${manifest.storageRootId}" is not configured`);
  }
  if (input.albumId && !(await deps.albumExists(input.albumId))) {
    throw new SuppliedDisplayImportError('INVALID_INPUT', 'The destination album does not exist');
  }

  const manifestDirectory = path.dirname(input.manifestPath);
  const results: SuppliedDisplayImportEntryResult[] = [];

  const totalEntries = manifest.entries.length;
  const offset = input.offset ?? 0;
  const limit = input.limit ?? totalEntries;
  if (!Number.isInteger(offset) || offset < 0 || !Number.isInteger(limit) || limit < 1) {
    throw new SuppliedDisplayImportError('INVALID_INPUT', 'offset must be a whole number ≥ 0 and limit ≥ 1');
  }
  const end = Math.min(offset + limit, totalEntries);

  for (const entry of manifest.entries.slice(offset, end)) {
    const base = { index: entry.index, originalRelativePath: entry.originalRelativePath };
    try {
      const validated = await validateEntry(entry, root, manifestDirectory, deps);
      if (typeof validated === 'string') {
        results.push({ ...base, status: 'Error', message: validated });
        continue;
      }

      const existing = await deps.findAssetByOriginalPath(root.id, entry.originalRelativePath);
      if (existing) {
        if (existing.originalContentHash !== entry.originalSha256) {
          results.push({
            ...base,
            status: 'Error',
            assetId: existing.id,
            message: 'An asset already exists for this path but records different original content; reimport it first'
          });
        } else if (existing.displaySource === 'supplied' && existing.displayContentHash === entry.displaySha256) {
          results.push({ ...base, status: 'AlreadyImported', assetId: existing.id });
        } else if (!input.replaceDisplays) {
          results.push({ ...base, status: 'DisplayChanged', assetId: existing.id, message: describeExisting(existing) });
        } else if (input.dryRun) {
          results.push({ ...base, status: 'WouldReplaceDisplay', assetId: existing.id });
        } else {
          await replaceDisplay(existing, validated, root, manifest.cameraRole, deps);
          results.push({ ...base, status: 'DisplayReplaced', assetId: existing.id });
        }
        continue;
      }

      if (input.dryRun) {
        results.push({ ...base, status: 'WouldImport' });
        continue;
      }

      const asset = await importNewAsset(validated, root, manifest.cameraRole, input.albumId, deps);
      results.push({ ...base, status: 'Imported', assetId: asset.id });
    } catch (error) {
      results.push({ ...base, status: 'Error', message: error instanceof Error ? error.message : String(error) });
    }
  }

  const counts = Object.fromEntries(allStatuses.map((status) => [status, 0])) as Record<SuppliedDisplayImportStatus, number>;
  for (const result of results) counts[result.status] += 1;

  return {
    dryRun: input.dryRun,
    storageRootId: root.id,
    counts,
    results,
    totalEntries,
    nextOffset: end < totalEntries ? end : null
  };
}

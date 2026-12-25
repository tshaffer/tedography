import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { MediaType, type MediaAsset, type NefCandidatePhoto, type NefProposal, type NefScanResponse } from '@tedography/domain';
import type { StorageRootConfig } from '../config.js';
import type { RawPhotoAssetUpdate } from '../repositories/assetRepository.js';
import { resolveSafeAbsolutePath } from '../import/storagePathUtils.js';
import { promoteTemporaryFile, removeFileQuietly } from '../import/suppliedDisplay/displayFiles.js';
import { RawPhotoError } from './displayService.js';
import { hasPictureNumber, isNefFilename, pictureNumber } from './nefFile.js';

/**
 * Attaching Nikon RAW files to the photos made from them. A NEF belongs to a
 * photo taken at the same second with the same picture number; the user confirms
 * every one. The NEF is copied beside the photo; the source file stays where it is.
 */

export interface NefAttachDeps {
  findAsset(id: string): Promise<MediaAsset | null>;
  findByCaptureInstants(instants: Date[]): Promise<MediaAsset[]>;
  findByRawContentHashes(hashes: string[]): Promise<MediaAsset[]>;
  updateAsset(id: string, fields: RawPhotoAssetUpdate): Promise<MediaAsset | null>;
  getStorageRoot(rootId: string): StorageRootConfig | null;
  hashFile(absolutePath: string): Promise<string>;
  readCaptureDate(absolutePath: string): Promise<Date | null>;
  nefProblem(absolutePath: string): Promise<string | null>;
  moveToTrash(root: StorageRootConfig, relativePath: string): Promise<void>;
}

const MAX_NEFS = 1500;

/** Whether a photo can take a NEF: a photo from a camera, not a slide, without a RAW file yet. */
export function canTakeNef(asset: MediaAsset): boolean {
  return (
    asset.mediaType === MediaType.Photo &&
    asset.cameraRole !== 'scanner' &&
    asset.displaySource !== 'supplied' &&
    !asset.rawOriginal &&
    !['nef', 'arw', 'dng', 'heic'].includes(asset.originalFileFormat.toLowerCase())
  );
}

const within = (iso: string | null | undefined, at: Date): boolean => !!iso && Math.abs(new Date(iso).getTime() - at.getTime()) <= 1000;

export interface ReadNef {
  nefPath: string;
  hash: string;
  capturedAt: Date | null;
}

/** Pure matching: capture time first, then the picture number; competing matches are never 'sure'. */
export function proposePairs(nefs: ReadNef[], photos: MediaAsset[]): { proposals: NefProposal[]; withoutPhoto: string[] } {
  const usable = photos.filter(canTakeNef);
  const withoutPhoto: string[] = [];
  const matched = nefs.flatMap((nef) => {
    const number = pictureNumber(nef.nefPath);
    const at = nef.capturedAt;
    const sameTime = at ? usable.filter((p) => within(p.exifCaptureDateTime, at) || within(p.captureDateTime, at)) : [];
    if (sameTime.length === 0) {
      withoutPhoto.push(nef.nefPath);
      return [];
    }
    const scored = sameTime
      .map((asset) => ({ asset, numberMatches: number !== null && hasPictureNumber(asset.filename, number) }))
      .sort(
        (a, b) =>
          Number(b.numberMatches) - Number(a.numberMatches) ||
          Number(!!a.asset.sourceAssetId) - Number(!!b.asset.sourceAssetId) ||
          (b.asset.width ?? 0) * (b.asset.height ?? 0) - (a.asset.width ?? 0) * (a.asset.height ?? 0)
      );
    return [{ nef, scored }];
  });
  const claims = new Map<string, number>();
  for (const { scored } of matched) for (const s of scored) if (s.numberMatches) claims.set(s.asset.id, (claims.get(s.asset.id) ?? 0) + 1);

  const proposals = matched.map(({ nef, scored }): NefProposal => {
    const numbered = scored.filter((s) => s.numberMatches);
    const reason =
      numbered.length === 0
        ? 'Same second, but the picture number is not in the photo’s name'
        : numbered.length > 1
          ? `${numbered.length} photos match`
          : (claims.get(numbered[0]!.asset.id) ?? 0) > 1
            ? 'More than one RAW file matches this photo'
            : null;
    return {
      nefPath: nef.nefPath,
      filename: path.basename(nef.nefPath),
      captureDateTime: nef.capturedAt?.toISOString() ?? null,
      confidence: reason ? 'check' : 'sure',
      reason,
      candidates: (numbered.length ? numbered : scored).map(
        ({ asset, numberMatches }): NefCandidatePhoto => ({
          assetId: asset.id,
          filename: asset.filename,
          width: asset.width ?? null,
          height: asset.height ?? null,
          captureDateTime: asset.captureDateTime ?? null,
          isEditedCopy: !!asset.sourceAssetId,
          albumCount: asset.albumIds?.length ?? 0,
          numberMatches,
          thumbnailVersion: asset.displayContentHash ?? asset.originalContentHash
        })
      )
    };
  });
  return { proposals: proposals.sort((a, b) => (a.captureDateTime ?? '').localeCompare(b.captureDateTime ?? '')), withoutPhoto };
}

async function listNefs(folder: string, found: string[] = []): Promise<string[]> {
  for (const entry of await fs.readdir(folder, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const full = path.join(folder, entry.name);
    if (entry.isDirectory()) await listNefs(full, found);
    else if (entry.isFile() && isNefFilename(entry.name)) found.push(full);
  }
  return found;
}

// Files the last scans listed: only these can be previewed or attached.
const scanned = new Set<string>();
export const wasScanned = (nefPath: string): boolean => scanned.has(nefPath);

/** Finds the NEFs in a folder and its subfolders, and the photos they belong to. Reads only. */
export async function scanNefFolder(folder: string, deps: NefAttachDeps): Promise<NefScanResponse> {
  if (!path.isAbsolute(folder)) throw new RawPhotoError('INVALID_INPUT', 'Give the full path of a folder on this Mac');
  const stat = await fs.stat(folder).catch(() => null);
  if (!stat?.isDirectory()) throw new RawPhotoError('NOT_FOUND', `Folder not found: ${folder}`);
  const files = (await listNefs(folder)).sort();
  if (files.length > MAX_NEFS) throw new RawPhotoError('INVALID_INPUT', `${files.length} NEF files are too many at once (at most ${MAX_NEFS}). Choose a smaller folder.`);

  const notNef: NefScanResponse['notNef'] = [];
  const read: ReadNef[] = [];
  let notDownloaded = 0;
  const queue = [...files];
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      for (let file = queue.shift(); file; file = queue.shift()) {
        const { blocks, size } = await fs.stat(file);
        if (blocks === 0 && size > 0) {
          notDownloaded += 1; // kept only in the cloud: reading it would download it
          continue;
        }
        const problem = size === 0 ? 'It is empty' : await deps.nefProblem(file);
        if (problem) notNef.push({ filename: path.relative(folder, file), reason: problem });
        else read.push({ nefPath: file, hash: await deps.hashFile(file), capturedAt: await deps.readCaptureDate(file) });
      }
    })
  );
  const byHash = new Map<string, ReadNef>();
  for (const nef of read.sort((a, b) => a.nefPath.localeCompare(b.nefPath))) if (!byHash.has(nef.hash)) byHash.set(nef.hash, nef);
  const held = new Set(
    (await deps.findByRawContentHashes([...byHash.keys()])).flatMap((a) => [a.originalContentHash, ...(a.rawOriginal ? [a.rawOriginal.contentHash] : [])])
  );
  const fresh = [...byHash.values()].filter((nef) => !held.has(nef.hash));
  const photos = await deps.findByCaptureInstants(fresh.flatMap((n) => (n.capturedAt ? [n.capturedAt] : [])));
  const { proposals, withoutPhoto } = proposePairs(fresh, photos);
  scanned.clear();
  for (const nef of byHash.values()) scanned.add(nef.nefPath);
  return {
    folder,
    nefCount: read.length,
    proposals,
    alreadyInLibrary: byHash.size - fresh.length,
    withoutPhoto: withoutPhoto.map((f) => path.relative(folder, f)).sort(),
    duplicates: read.length - byHash.size,
    notNef: notNef.sort((a, b) => a.filename.localeCompare(b.filename)),
    notDownloaded
  };
}

const exists = (file: string): Promise<boolean> => fs.stat(file).then(() => true, () => false);

export async function attachNef(input: { assetId: string; nefPath: string }, deps: NefAttachDeps): Promise<MediaAsset> {
  const asset = await deps.findAsset(input.assetId);
  if (!asset) throw new RawPhotoError('NOT_FOUND', 'Photo not found');
  if (!canTakeNef(asset)) throw new RawPhotoError('INVALID_INPUT', asset.rawOriginal ? 'This photo already has a RAW file' : 'A RAW file can only be attached to a photo from a camera');
  const problem = await deps.nefProblem(input.nefPath);
  if (problem) throw new RawPhotoError('INVALID_INPUT', problem);
  const contentHash = await deps.hashFile(input.nefPath);
  const holder = (await deps.findByRawContentHashes([contentHash]))[0];
  if (holder) throw new RawPhotoError('CONFLICT', `This RAW file already belongs to ${holder.filename}`);
  const root = deps.getStorageRoot(asset.originalStorageRootId);
  if (!root) throw new RawPhotoError('CONFLICT', `Storage root not found: ${asset.originalStorageRootId}`);

  const folder = path.posix.dirname(asset.originalArchivePath);
  const extension = path.extname(input.nefPath);
  const stem = path.basename(input.nefPath, extension);
  let archivePath = '';
  let created = false;
  for (const name of [`${stem}${extension}`, `${stem}-${contentHash.slice(0, 8)}${extension}`]) {
    archivePath = folder === '.' ? name : `${folder}/${name}`;
    const destination = resolveSafeAbsolutePath(root, archivePath);
    if (await exists(destination)) {
      if ((await deps.hashFile(destination)) === contentHash) break; // already there
      archivePath = '';
      continue;
    }
    const temporary = path.join(path.dirname(destination), `.partial-${randomUUID()}${extension}`);
    try {
      await fs.copyFile(input.nefPath, temporary, fs.constants.COPYFILE_EXCL);
      const { atime, mtime } = await fs.stat(input.nefPath);
      await fs.utimes(temporary, atime, mtime);
      if ((await deps.hashFile(temporary)) !== contentHash) throw new Error('The copy is not identical to the RAW file');
      await promoteTemporaryFile(temporary, destination);
      created = true;
    } catch (error) {
      await removeFileQuietly(temporary);
      throw error;
    }
    break;
  }
  if (!archivePath) throw new RawPhotoError('CONFLICT', `Another file named ${stem}${extension} is already beside the photo`);

  const destination = resolveSafeAbsolutePath(root, archivePath);
  try {
    const updated = await deps.updateAsset(asset.id, {
      rawOriginal: {
        storageRootId: root.id,
        archivePath,
        contentHash,
        fileSizeBytes: (await fs.stat(destination)).size,
        fileFormat: 'nef',
        attachedAt: new Date().toISOString()
      }
    });
    if (!updated) throw new RawPhotoError('NOT_FOUND', 'Photo not found');
    return updated;
  } catch (error) {
    if (created) await removeFileQuietly(destination);
    throw error;
  }
}

/** Takes a wrongly attached NEF off a photo again. Its library copy goes to Trash. */
export async function detachNef(assetId: string, deps: NefAttachDeps): Promise<MediaAsset> {
  const asset = await deps.findAsset(assetId);
  if (!asset?.rawOriginal) throw new RawPhotoError('NOT_FOUND', 'This photo has no attached RAW file');
  if (asset.displayVersions?.length) throw new RawPhotoError('CONFLICT', 'This photo has edits made from its RAW file, so the file stays attached');
  const { storageRootId, archivePath } = asset.rawOriginal;
  const updated = await deps.updateAsset(assetId, { rawOriginal: null });
  if (!updated) throw new RawPhotoError('NOT_FOUND', 'Photo not found');
  const root = deps.getStorageRoot(storageRootId);
  if (root) await deps.moveToTrash(root, archivePath);
  return updated;
}

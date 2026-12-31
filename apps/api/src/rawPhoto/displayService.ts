import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import type { MediaAsset, PhotoDisplayVersion, RawPhotoInfo, RawPhotoVersion } from '@tedography/domain';
import type { StorageRootConfig } from '../config.js';
import type { RawPhotoAssetUpdate } from '../repositories/assetRepository.js';
import { buildDisplayFilePlan } from '../import/displayFilePlanning.js';
import { resolveSafeAbsolutePath } from '../import/storagePathUtils.js';
import {
  buildSuppliedDisplayRelativePath,
  checkDisplayJpeg,
  MIN_SUPPLIED_DISPLAY_LONG_EDGE,
  promoteTemporaryFile,
  removeFileQuietly,
  storeSuppliedDisplayCopy
} from '../import/suppliedDisplay/displayFiles.js';
import { basenameWithoutExt } from '../editQueue/manifest.js';
import { displayedSize } from './nefFile.js';

/**
 * Photos that have a Nikon RAW file: a finished edit replaces the photo's
 * display in place, rather than adding a second photo. Every display is kept
 * and listed, so any of them can be restored, back to the photo's own. The
 * original file, the RAW file, dates, albums, people and captions are untouched.
 */

export interface RawPhotoDeps {
  photoshopApp: string | null;
  mastersPath: string | null;
  returnPath: string | null;
  findAsset(id: string): Promise<MediaAsset | null>;
  updateAsset(id: string, fields: RawPhotoAssetUpdate): Promise<MediaAsset | null>;
  getStorageRoot(rootId: string): StorageRootConfig | null;
  hashFile(absolutePath: string): Promise<string>;
  convertToDisplayJpeg(sourceAbsolutePath: string, targetAbsolutePath: string): Promise<void>;
  rotateJpeg(sourceAbsolutePath: string, targetAbsolutePath: string, degrees: 90 | 180 | 270): Promise<void>;
  generateThumbnail(sourceAbsolutePath: string, targetAbsolutePath: string): Promise<void>;
  thumbnailRelativePathFor(originalContentHash: string): string;
  resolveDerivedAbsolutePath(relativePath: string): string;
  moveToTrash(root: StorageRootConfig, relativePath: string): Promise<void>;
  /** The photo's permanent working name in the edit folders, if it has been exported. */
  exportedName(assetId: string): Promise<string | null>;
  openInApp(appPath: string, file: string): Promise<void>;
}

export type RawPhotoErrorCode = 'NOT_FOUND' | 'NOT_RAW' | 'INVALID_INPUT' | 'BUSY' | 'CONFLICT';
export class RawPhotoError extends Error {
  constructor(
    public readonly code: RawPhotoErrorCode,
    message: string
  ) {
    super(message);
  }
}

export interface RawSource {
  storageRootId: string;
  archivePath: string;
  contentHash: string;
  attached: boolean;
}

/** The photo's NEF: attached to it, or its own original. */
export function rawSourceOf(
  asset: Pick<MediaAsset, 'rawOriginal' | 'originalFileFormat' | 'originalStorageRootId' | 'originalArchivePath' | 'originalContentHash'>
): RawSource | null {
  if (asset.rawOriginal) {
    const { storageRootId, archivePath, contentHash } = asset.rawOriginal;
    return { storageRootId, archivePath, contentHash, attached: true };
  }
  if (asset.originalFileFormat?.toLowerCase() === 'nef') {
    return {
      storageRootId: asset.originalStorageRootId,
      archivePath: asset.originalArchivePath,
      contentHash: asset.originalContentHash,
      attached: false
    };
  }
  return null;
}

const inProgress = new Set<string>();
async function exclusive<T>(assetId: string, work: () => Promise<T>): Promise<T> {
  if (inProgress.has(assetId)) throw new RawPhotoError('BUSY', "This photo's display is already being changed");
  inProgress.add(assetId);
  try {
    return await work();
  } finally {
    inProgress.delete(assetId);
  }
}

async function requireRawPhoto(assetId: string, deps: RawPhotoDeps): Promise<{ asset: MediaAsset; raw: RawSource }> {
  const asset = await deps.findAsset(assetId);
  if (!asset) throw new RawPhotoError('NOT_FOUND', 'Photo not found');
  const raw = rawSourceOf(asset);
  if (!raw) throw new RawPhotoError('NOT_RAW', 'This photo has no Nikon RAW file');
  return { asset, raw };
}

function absolute(deps: RawPhotoDeps, rootId: string, relativePath: string): string {
  const root = deps.getStorageRoot(rootId);
  if (!root) throw new RawPhotoError('CONFLICT', `Storage root not found: ${rootId}`);
  return resolveSafeAbsolutePath(root, relativePath);
}

/** The photo's own display, before any edit replaced it. */
function originalDisplay(asset: MediaAsset, deps: RawPhotoDeps) {
  const plan = buildDisplayFilePlan(asset);
  const file =
    plan.displayStorageType === 'derived-root'
      ? deps.resolveDerivedAbsolutePath(plan.displayDerivedPath ?? '')
      : absolute(deps, plan.displayStorageRootId ?? '', plan.displayArchivePath ?? '');
  return { plan, file };
}

/**
 * Points the photo at a display that is already in place: its new thumbnail is
 * made first, then the record changes, then the thumbnail is swapped.
 */
async function showDisplay(asset: MediaAsset, displayFile: string, fields: RawPhotoAssetUpdate, deps: RawPhotoDeps): Promise<MediaAsset> {
  const thumbnail = asset.thumbnailDerivedPath ?? deps.thumbnailRelativePathFor(asset.originalContentHash);
  const thumbnailPath = deps.resolveDerivedAbsolutePath(thumbnail);
  const temporary = `${thumbnailPath}.partial-${randomUUID()}.jpg`;
  let updated: MediaAsset | null;
  try {
    await deps.generateThumbnail(displayFile, temporary);
    updated = await deps.updateAsset(asset.id, {
      ...fields,
      thumbnailStorageType: 'derived-root',
      thumbnailDerivedPath: thumbnail,
      thumbnailFileFormat: 'jpg'
    });
    if (!updated) throw new RawPhotoError('NOT_FOUND', 'Photo not found while changing its display');
  } catch (error) {
    await removeFileQuietly(temporary);
    throw error;
  }
  await fs.rm(thumbnailPath, { force: true });
  await promoteTemporaryFile(temporary, thumbnailPath);
  return updated;
}

const versionFields = (version: PhotoDisplayVersion): RawPhotoAssetUpdate => ({
  displayStorageType: 'archive-root',
  displayStorageRootId: version.storageRootId,
  displayArchivePath: version.archivePath,
  displayDerivedPath: null,
  displayFileFormat: 'jpg',
  displaySource: 'supplied',
  displayContentHash: version.contentHash,
  width: version.width,
  height: version.height
});

/**
 * The smallest long edge a finished edit may have. Normally the usual limit, which catches
 * thumbnails imported by mistake; but a tight crop of a photo that is already small (an
 * 803 x 698 crop of a distant cyclist, say) is fine as long as it is no smaller than what
 * the photo shows now.
 */
export function smallestEditLongEdge(asset: Pick<MediaAsset, 'width' | 'height'>): number {
  const shown = Math.max(asset.width ?? 0, asset.height ?? 0);
  return shown > 0 ? Math.min(MIN_SUPPLIED_DISPLAY_LONG_EDGE, shown) : MIN_SUPPLIED_DISPLAY_LONG_EDGE;
}

/** Stores a JPEG as the photo's display. The JPEG given is copied, never moved or changed. */
async function addVersion(
  asset: MediaAsset,
  raw: RawSource,
  jpegPath: string,
  origin: Pick<PhotoDisplayVersion, 'source' | 'sourceFilename'>,
  deps: RawPhotoDeps
): Promise<MediaAsset> {
  const check = await checkDisplayJpeg(jpegPath, origin.source === 'rotation' ? 1 : smallestEditLongEdge(asset));
  if (!check.ok) throw new RawPhotoError('INVALID_INPUT', check.reason);
  const contentHash = await deps.hashFile(jpegPath);
  const versions = asset.displayVersions ?? [];
  const archivePath = buildSuppliedDisplayRelativePath(raw.archivePath, contentHash);
  const destination = absolute(deps, raw.storageRootId, archivePath);
  const { created } = await storeSuppliedDisplayCopy({
    sourceAbsolutePath: jpegPath,
    destinationAbsolutePath: destination,
    expectedSha256: contentHash
  });
  const version: PhotoDisplayVersion = {
    contentHash,
    storageRootId: raw.storageRootId,
    archivePath,
    width: check.width,
    height: check.height,
    addedAt: new Date().toISOString(),
    ...origin
  };
  try {
    return await showDisplay(
      asset,
      destination,
      { ...versionFields(version), displayVersions: [...versions.filter((v) => v.contentHash !== contentHash), version] },
      deps
    );
  } catch (error) {
    // Undo the copy only if the record doesn't use it.
    const now = await deps.findAsset(asset.id).catch(() => asset);
    if (created && now?.displayContentHash !== contentHash) await removeFileQuietly(destination);
    throw error;
  }
}

/** Reads the photo back and confirms that what it shows is the expected file. */
async function verifyShown(assetId: string, expectedHash: string | null, deps: RawPhotoDeps): Promise<MediaAsset> {
  const asset = await deps.findAsset(assetId);
  const shown = asset?.displaySource === 'supplied' ? (asset.displayContentHash ?? null) : null;
  if (!asset || shown !== expectedHash) throw new RawPhotoError('CONFLICT', 'The photo does not show the expected display after the change');
  if (expectedHash && (await deps.hashFile(absolute(deps, asset.displayStorageRootId ?? '', asset.displayArchivePath ?? ''))) !== expectedHash) {
    throw new RawPhotoError('CONFLICT', 'The stored display is not identical to the finished edit');
  }
  return asset;
}

export async function replaceRawPhotoDisplay(
  assetId: string,
  jpegPath: string,
  sourceFilename: string,
  deps: RawPhotoDeps
): Promise<MediaAsset> {
  return exclusive(assetId, async () => {
    const { asset, raw } = await requireRawPhoto(assetId, deps);
    const updated = await addVersion(asset, raw, jpegPath, { source: 'edit', sourceFilename }, deps);
    return verifyShown(assetId, updated.displayContentHash ?? null, deps);
  });
}

export async function restoreRawPhotoDisplay(assetId: string, versionId: string, deps: RawPhotoDeps): Promise<MediaAsset> {
  return exclusive(assetId, async () => {
    const { asset } = await requireRawPhoto(assetId, deps);
    if (versionId === 'original') {
      const { plan, file } = originalDisplay(asset, deps);
      if (plan.requiresDerivedDisplayFile) {
        await deps.convertToDisplayJpeg(absolute(deps, asset.originalStorageRootId, asset.originalArchivePath), file);
      } else if ((await deps.hashFile(file).catch(() => null)) !== asset.originalContentHash) {
        throw new RawPhotoError('CONFLICT', "The photo's own file is missing or has changed. Nothing was restored.");
      }
      await showDisplay(
        asset,
        file,
        {
          displayStorageType: plan.displayStorageType,
          displayStorageRootId: plan.displayStorageRootId,
          displayArchivePath: plan.displayArchivePath,
          displayDerivedPath: plan.displayDerivedPath,
          displayFileFormat: plan.displayFileFormat,
          displaySource: null,
          displayContentHash: null,
          ...(await displayedSize(file))
        },
        deps
      );
      return verifyShown(assetId, null, deps);
    }
    const version = asset.displayVersions?.find((v) => v.contentHash === versionId);
    if (!version) throw new RawPhotoError('INVALID_INPUT', "Not one of this photo's displays");
    const file = absolute(deps, version.storageRootId, version.archivePath);
    if ((await deps.hashFile(file).catch(() => null)) !== version.contentHash) {
      throw new RawPhotoError('CONFLICT', 'That display file is missing or has changed. Nothing was restored.');
    }
    await showDisplay(asset, file, versionFields(version), deps);
    return verifyShown(assetId, version.contentHash, deps);
  });
}

/** The file a RAW photo shows now. */
function currentDisplayFile(asset: MediaAsset, deps: RawPhotoDeps): string {
  return asset.displaySource === 'supplied'
    ? absolute(deps, asset.displayStorageRootId ?? '', asset.displayArchivePath ?? '')
    : originalDisplay(asset, deps).file;
}

/** Rotates the display as a new version. A RAW photo's files are never rewritten. */
export async function rotateRawPhotoDisplay(assetId: string, degrees: 90 | 180 | 270, deps: RawPhotoDeps): Promise<MediaAsset> {
  return exclusive(assetId, async () => {
    const { asset, raw } = await requireRawPhoto(assetId, deps);
    const temporary = deps.resolveDerivedAbsolutePath(`display-jpegs/.rotate-${randomUUID()}.jpg`);
    try {
      await fs.mkdir(path.dirname(temporary), { recursive: true });
      await deps.rotateJpeg(currentDisplayFile(asset, deps), temporary, degrees);
      return await addVersion(asset, raw, temporary, { source: 'rotation' }, deps);
    } finally {
      await removeFileQuietly(temporary);
    }
  });
}

interface MasterFile {
  psd: string;
  // SHA-256 of the JPEG delivered with it, from PhotoBridge's record.
  jpegSha: string | null;
  modified: number;
}

/** PhotoBridge keeps a photo's masters in <masters>/<working name>/<session>/. */
async function findMasters(assetId: string, deps: RawPhotoDeps): Promise<MasterFile[]> {
  const name = await deps.exportedName(assetId);
  if (!deps.mastersPath || !name) return [];
  const folder = path.join(deps.mastersPath, basenameWithoutExt(name));
  const sessions = await fs.readdir(folder, { withFileTypes: true }).catch(() => []);
  const found: MasterFile[] = [];
  for (const session of sessions) {
    if (!session.isDirectory() || session.name.startsWith('.')) continue;
    const dir = path.join(folder, session.name);
    const names = (await fs.readdir(dir)).filter((n) => /\.(psd|psb)$/i.test(n) && !n.startsWith('.'));
    let jpegSha: string | null = null;
    try {
      const record = JSON.parse(await fs.readFile(path.join(dir, 'record.json'), 'utf-8')) as { files?: Array<{ role: string; sha: string }> };
      jpegSha = record.files?.find((f) => f.role === 'finished JPEG')?.sha ?? null;
    } catch {
      // Without a readable record the master is still offered, just not tied to a version.
    }
    for (const n of names) found.push({ psd: path.join(dir, n), jpegSha, modified: (await fs.stat(path.join(dir, n))).mtimeMs });
  }
  return found.sort((a, b) => b.modified - a.modified);
}

async function fileStatus(file: string, expectedHash: string, deps: RawPhotoDeps): Promise<RawPhotoVersion['status']> {
  try {
    return (await deps.hashFile(file)) === expectedHash ? 'available' : 'changed';
  } catch {
    return 'missing';
  }
}

export async function getRawPhotoInfo(assetId: string, deps: RawPhotoDeps): Promise<RawPhotoInfo> {
  const { asset, raw } = await requireRawPhoto(assetId, deps);
  const masters = await findMasters(assetId, deps);
  const shown = asset.displaySource === 'supplied' ? asset.displayContentHash : null;
  const versions: RawPhotoVersion[] = [];
  for (const v of [...(asset.displayVersions ?? [])].reverse()) {
    versions.push({
      id: v.contentHash,
      kind: v.source,
      current: v.contentHash === shown,
      status: await fileStatus(absolute(deps, v.storageRootId, v.archivePath), v.contentHash, deps),
      width: v.width,
      height: v.height,
      addedAt: v.addedAt,
      filename: v.sourceFilename ?? path.posix.basename(v.archivePath),
      masterPath: masters.find((m) => m.jpegSha === v.contentHash)?.psd ?? null
    });
  }
  versions.push({
    id: 'original',
    kind: 'original',
    current: !shown,
    status: await fileStatus(absolute(deps, asset.originalStorageRootId, asset.originalArchivePath), asset.originalContentHash, deps),
    width: shown ? null : (asset.width ?? null),
    height: shown ? null : (asset.height ?? null),
    addedAt: asset.importedAt,
    filename: asset.filename,
    masterPath: null
  });
  const app = deps.photoshopApp;
  const available = app !== null && app.endsWith('.app') && (await fs.access(app).then(() => true, () => false));
  const name = await deps.exportedName(assetId);
  return {
    assetId,
    rawFilename: path.posix.basename(raw.archivePath),
    rawPath: absolute(deps, raw.storageRootId, raw.archivePath),
    attached: raw.attached,
    canDetach: raw.attached && !(asset.displayVersions?.length ?? 0),
    versions,
    masters: masters.map((m) => m.psd),
    photoshop: {
      name: app ? path.basename(app, '.app') : 'Photoshop',
      available,
      problem: available ? null : app ? `${app} isn't there` : 'TEDOGRAPHY_PHOTOSHOP_APP is not set'
    },
    returnPath: deps.returnPath,
    returnFilename: name ? `${basenameWithoutExt(name)}_edited.jpg` : null
  };
}

/** Continue Photoshop Edit: opens one of the photo's own masters. */
export async function openRawPhotoMaster(assetId: string, psd: string | undefined, deps: RawPhotoDeps): Promise<{ opened: string }> {
  await requireRawPhoto(assetId, deps);
  const masters = (await findMasters(assetId, deps)).map((m) => m.psd);
  const chosen = psd ?? masters[0];
  if (!chosen || !masters.includes(chosen)) {
    throw new RawPhotoError('INVALID_INPUT', masters.length ? "Not one of this photo's Photoshop files" : 'This photo has no Photoshop file yet');
  }
  if (!deps.photoshopApp) throw new RawPhotoError('CONFLICT', 'TEDOGRAPHY_PHOTOSHOP_APP is not set');
  await deps.openInApp(deps.photoshopApp, chosen);
  return { opened: chosen };
}

/** The file behind one of the versions, for a preview. */
export async function rawPhotoVersionFile(assetId: string, versionId: string, deps: RawPhotoDeps): Promise<string> {
  const { asset } = await requireRawPhoto(assetId, deps);
  if (versionId === 'original') return originalDisplay(asset, deps).file;
  const version = asset.displayVersions?.find((v) => v.contentHash === versionId);
  if (!version) throw new RawPhotoError('INVALID_INPUT', "Not one of this photo's displays");
  return absolute(deps, version.storageRootId, version.archivePath);
}

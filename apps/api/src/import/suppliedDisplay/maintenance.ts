import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import type { MediaAsset } from '@tedography/domain';
import type { StorageRootConfig } from '../../config.js';
import type { SuppliedDisplayAssetUpdate } from '../../repositories/assetRepository.js';
import { resolveSafeAbsolutePath } from '../storagePathUtils.js';
import {
  buildSuppliedDisplayRelativePath,
  checkDisplayJpeg,
  isInSuppliedDisplayFolder,
  promoteTemporaryFile,
  removeFileQuietly
} from './displayFiles.js';
import type { OriginalFileMetadata } from './importService.js';

export function hasSuppliedDisplay(asset: Pick<MediaAsset, 'displaySource'>): boolean {
  return asset.displaySource === 'supplied';
}

export interface SuppliedDisplayMaintenanceDeps {
  getStorageRoot(rootId: string): StorageRootConfig | null;
  updateAsset(id: string, fields: SuppliedDisplayAssetUpdate): Promise<MediaAsset | null>;
  hashFile(absolutePath: string): Promise<string>;
  readOriginalMetadata(absolutePath: string): Promise<OriginalFileMetadata>;
  generateThumbnail(sourceAbsolutePath: string, targetAbsolutePath: string): Promise<void>;
  thumbnailRelativePathFor(originalContentHash: string): string;
  resolveDerivedAbsolutePath(relativePath: string): string;
  rotateJpeg(sourceAbsolutePath: string, targetAbsolutePath: string, degrees: 90 | 180 | 270): Promise<void>;
  moveToTrash(root: StorageRootConfig, relativePath: string): Promise<void>;
}

interface LocatedDisplay {
  root: StorageRootConfig;
  relativePath: string;
  absolutePath: string;
}

function locateSuppliedDisplay(asset: MediaAsset, deps: SuppliedDisplayMaintenanceDeps): LocatedDisplay {
  if (asset.displayStorageType !== 'archive-root' || !asset.displayStorageRootId || !asset.displayArchivePath) {
    throw new Error('Supplied display reference is incomplete');
  }
  const root = deps.getStorageRoot(asset.displayStorageRootId);
  if (!root) {
    throw new Error(`Storage root not found: ${asset.displayStorageRootId}`);
  }
  return {
    root,
    relativePath: asset.displayArchivePath,
    absolutePath: resolveSafeAbsolutePath(root, asset.displayArchivePath)
  };
}

/**
 * Returns null when the supplied display is present and unchanged since
 * import, otherwise why it can't be used. A supplied display is never
 * regenerated from the original, so a problem here needs a restore from backup.
 */
export async function checkSuppliedDisplayIntact(
  asset: MediaAsset,
  deps: Pick<SuppliedDisplayMaintenanceDeps, 'getStorageRoot' | 'hashFile'>
): Promise<string | null> {
  let located: LocatedDisplay;
  try {
    located = locateSuppliedDisplay(asset, deps as SuppliedDisplayMaintenanceDeps);
  } catch (error) {
    return (error as Error).message;
  }
  try {
    if (!(await fs.stat(located.absolutePath)).isFile()) {
      return `Supplied display is not a file: ${located.relativePath}`;
    }
  } catch {
    return `Supplied display file is missing: ${located.relativePath}. It is never regenerated from the original; restore it from backup.`;
  }
  if (!asset.displayContentHash) {
    return 'Supplied display has no recorded SHA-256';
  }
  const hash = await deps.hashFile(located.absolutePath);
  if (hash !== asset.displayContentHash) {
    return `Supplied display file has changed since import: ${located.relativePath}. Restore it from backup, or supply a new one through a manifest.`;
  }
  return null;
}

export type SuppliedDisplayRefreshOutcome =
  | { status: 'Reimported' | 'RebuiltDerivedFiles'; asset: MediaAsset }
  | { status: 'Error'; message: string };

/**
 * Reimport / Rebuild Derived Files for an asset with a supplied display.
 * The display is verified, never regenerated. Only the thumbnail is rebuilt,
 * and reimport refreshes only the original's file facts and evidence fields:
 * capture date, its source, location and dimensions are left as they are.
 */
export async function refreshSuppliedDisplayAsset(
  asset: MediaAsset,
  mode: 'reimport' | 'rebuild-derived',
  originalAbsolutePath: string,
  deps: SuppliedDisplayMaintenanceDeps
): Promise<SuppliedDisplayRefreshOutcome> {
  const problem = await checkSuppliedDisplayIntact(asset, deps);
  if (problem) {
    return { status: 'Error', message: problem };
  }
  const display = locateSuppliedDisplay(asset, deps);

  const fields: SuppliedDisplayAssetUpdate = {};
  let originalContentHash = asset.originalContentHash;
  if (mode === 'reimport') {
    const stat = await fs.stat(originalAbsolutePath);
    originalContentHash = await deps.hashFile(originalAbsolutePath);
    const metadata = await deps.readOriginalMetadata(originalAbsolutePath);
    fields.originalFileSizeBytes = stat.size;
    fields.originalContentHash = originalContentHash;
    fields.exifCaptureDateTime = metadata.exifCaptureDateTime?.toISOString() ?? null;
    fields.cameraMake = metadata.cameraMake;
    fields.cameraModel = metadata.cameraModel;
  }

  const thumbnailRelativePath =
    originalContentHash === asset.originalContentHash && asset.thumbnailDerivedPath
      ? asset.thumbnailDerivedPath
      : deps.thumbnailRelativePathFor(originalContentHash);
  await deps.generateThumbnail(display.absolutePath, deps.resolveDerivedAbsolutePath(thumbnailRelativePath));

  const updated = await deps.updateAsset(asset.id, {
    ...fields,
    thumbnailStorageType: 'derived-root',
    thumbnailDerivedPath: thumbnailRelativePath,
    thumbnailFileFormat: 'jpg'
  });
  if (!updated) {
    return { status: 'Error', message: 'Asset not found after refresh' };
  }
  return { status: mode === 'reimport' ? 'Reimported' : 'RebuiltDerivedFiles', asset: updated };
}

/**
 * Rotates the supplied display image, never the original. The rotated image
 * is written and verified under a new name, and its thumbnail built, before the
 * asset changes; the previous image is retired to Trash only afterward.
 */
export async function rotateSuppliedDisplay(
  asset: MediaAsset,
  degrees: 90 | 180 | 270,
  deps: SuppliedDisplayMaintenanceDeps
): Promise<MediaAsset> {
  const problem = await checkSuppliedDisplayIntact(asset, deps);
  if (problem) {
    throw new Error(problem);
  }
  const display = locateSuppliedDisplay(asset, deps);
  const directory = path.dirname(display.absolutePath);
  const temporaryDisplayPath = path.join(directory, `.rotate-${randomUUID()}.jpg`);

  let newRelativePath: string;
  let newAbsolutePath: string;
  let newHash: string;
  let width: number;
  let height: number;
  let createdNewFile = false;
  try {
    await deps.rotateJpeg(display.absolutePath, temporaryDisplayPath, degrees);
    const check = await checkDisplayJpeg(temporaryDisplayPath, 1);
    if (!check.ok) {
      throw new Error(`Rotated display is not usable: ${check.reason}`);
    }
    width = check.width;
    height = check.height;
    newHash = await deps.hashFile(temporaryDisplayPath);
    newRelativePath = buildSuppliedDisplayRelativePath(asset.originalArchivePath, newHash);
    newAbsolutePath = resolveSafeAbsolutePath(display.root, newRelativePath);
    try {
      await fs.stat(newAbsolutePath);
      // An identical image is already stored under that name; reuse it.
      if ((await deps.hashFile(newAbsolutePath)) !== newHash) {
        throw new Error(`A different file already exists at ${newRelativePath}`);
      }
      await removeFileQuietly(temporaryDisplayPath);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
      await promoteTemporaryFile(temporaryDisplayPath, newAbsolutePath);
      createdNewFile = true;
    }
  } catch (error) {
    await removeFileQuietly(temporaryDisplayPath);
    throw error;
  }

  const thumbnailRelativePath = asset.thumbnailDerivedPath ?? deps.thumbnailRelativePathFor(asset.originalContentHash);
  const thumbnailPath = deps.resolveDerivedAbsolutePath(thumbnailRelativePath);
  const temporaryThumbnailPath = `${thumbnailPath}.partial-${randomUUID()}.jpg`;

  let updated: MediaAsset | null;
  try {
    await deps.generateThumbnail(newAbsolutePath, temporaryThumbnailPath);
    updated = await deps.updateAsset(asset.id, {
      displayArchivePath: newRelativePath,
      displayContentHash: newHash,
      width,
      height,
      thumbnailStorageType: 'derived-root',
      thumbnailDerivedPath: thumbnailRelativePath,
      thumbnailFileFormat: 'jpg'
    });
    if (!updated) throw new Error('Asset not found while rotating its display');
  } catch (error) {
    await removeFileQuietly(temporaryThumbnailPath);
    if (createdNewFile) await removeFileQuietly(newAbsolutePath);
    throw error;
  }

  await fs.rm(thumbnailPath, { force: true }).catch(() => undefined);
  await promoteTemporaryFile(temporaryThumbnailPath, thumbnailPath).catch(() => removeFileQuietly(temporaryThumbnailPath));
  if (display.relativePath !== newRelativePath && isInSuppliedDisplayFolder(display.relativePath)) {
    await deps.moveToTrash(display.root, display.relativePath).catch(() => undefined);
  }
  return updated;
}

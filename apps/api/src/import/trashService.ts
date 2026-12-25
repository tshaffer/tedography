import type { MediaAsset, TrashAssetResultDto, TrashAssetsResponse } from '@tedography/domain';
import { deleteAssetsByIds, findByIds } from '../repositories/assetRepository.js';
import { deleteFaceDetectionsForAssetIds } from '../repositories/faceDetectionRepository.js';
import { deleteFaceMatchReviewsForAssetIds } from '../repositories/faceMatchReviewRepository.js';
import { resolveOriginalAbsolutePathForAsset } from '../media/resolveAssetMediaPath.js';
import { moveArchiveFileToTrash } from './archiveTrash.js';
import { getStorageRootById } from './storageRoots.js';

// Originals are moved into a "Trash" subfolder inside their own storage root
// (mirroring their original relative path), never deleted outright, so an
// accidental Trash can still be manually recovered from disk. A supplied
// display image (see Docs/SUPPLIED_DISPLAY_DESIGN.md) is archival too, so it
// goes to the same Trash rather than being left behind or deleted.
async function moveOriginalFileToTrash(input: {
  originalStorageRootId: string;
  originalArchivePath: string;
  originalAbsolutePath: string;
}): Promise<void> {
  const storageRoot = getStorageRootById(input.originalStorageRootId);
  if (!storageRoot) {
    throw new Error(`Storage root not found: ${input.originalStorageRootId}`);
  }

  // A missing source is fine: there's nothing to move, and the record is still
  // deleted so it doesn't linger as a dangling entry.
  await moveArchiveFileToTrash(storageRoot, input.originalArchivePath, input.originalAbsolutePath);
}

async function moveSuppliedDisplayToTrash(asset: MediaAsset): Promise<void> {
  if (asset.displaySource !== 'supplied' || !asset.displayStorageRootId || !asset.displayArchivePath) {
    return;
  }

  const storageRoot = getStorageRootById(asset.displayStorageRootId);
  if (!storageRoot) {
    throw new Error(`Storage root not found: ${asset.displayStorageRootId}`);
  }

  await moveArchiveFileToTrash(storageRoot, asset.displayArchivePath);
}

/** An attached RAW file and every earlier display go with their photo. */
async function moveRawPhotoFilesToTrash(asset: MediaAsset): Promise<void> {
  const files = [...(asset.displayVersions ?? []), ...(asset.rawOriginal ? [asset.rawOriginal] : [])];
  for (const { storageRootId, archivePath } of files) {
    const storageRoot = getStorageRootById(storageRootId);
    if (!storageRoot) {
      throw new Error(`Storage root not found: ${storageRootId}`);
    }
    await moveArchiveFileToTrash(storageRoot, archivePath);
  }
}

export async function trashAssetsByIds(assetIds: string[]): Promise<TrashAssetsResponse> {
  const normalizedIds = [...new Set(assetIds.map((id) => id.trim()).filter(Boolean))];
  if (normalizedIds.length === 0) {
    return { results: [] };
  }

  const assets = await findByIds(normalizedIds);
  const assetsById = new Map(assets.map((asset) => [asset.id, asset]));

  const results: TrashAssetResultDto[] = [];
  const successfullyTrashedIds: string[] = [];

  for (const assetId of normalizedIds) {
    const asset = assetsById.get(assetId);
    if (!asset) {
      results.push({ assetId, status: 'NotFound', message: 'Asset not found' });
      continue;
    }

    try {
      const originalAbsolutePath = resolveOriginalAbsolutePathForAsset(asset);
      await moveSuppliedDisplayToTrash(asset);
      await moveRawPhotoFilesToTrash(asset);
      await moveOriginalFileToTrash({
        originalStorageRootId: asset.originalStorageRootId,
        originalArchivePath: asset.originalArchivePath,
        originalAbsolutePath
      });

      results.push({ assetId, filename: asset.filename, status: 'Trashed' });
      successfullyTrashedIds.push(assetId);
    } catch (error) {
      results.push({
        assetId,
        filename: asset.filename,
        status: 'Error',
        message: error instanceof Error ? error.message : 'Failed to trash asset'
      });
    }
  }

  if (successfullyTrashedIds.length > 0) {
    await deleteFaceDetectionsForAssetIds(successfullyTrashedIds);
    await deleteFaceMatchReviewsForAssetIds(successfullyTrashedIds);
    await deleteAssetsByIds(successfullyTrashedIds);
  }

  return { results };
}

import path from 'node:path';
import type { MediaAsset } from '@tedography/domain';
import { config } from '../config.js';
import { computeSha256ForFile } from '../import/fileHash.js';
import { getStorageRootById } from '../import/storageRoots.js';
import { MediaAssetModel } from '../models/mediaAssetModel.js';
import { getExportedForPhotoBridge } from '../photoBridge/badges.js';
import { photoBridgeBadgeDeps } from '../photoBridge/productionDeps.js';
import { findByIds } from '../repositories/assetRepository.js';
import type { MoveFilesDeps } from './moveService.js';

export const moveFilesDeps: MoveFilesDeps = {
  getStorageRoot: getStorageRootById,
  unrotatedRoot: config.unrotatedRoot ?? null,
  journalDir: path.join(config.derivedRoot, 'pending-moves'),
  findAssets: findByIds,
  listUsedPaths: async (rootId) => {
    const all = await MediaAssetModel.find(
      { originalStorageRootId: rootId },
      { _id: 0, originalArchivePath: 1, linkedAudioArchivePath: 1, 'rawOriginal.archivePath': 1 }
    ).lean<Array<Pick<MediaAsset, 'originalArchivePath' | 'linkedAudioArchivePath' | 'rawOriginal'>>>();
    return all.flatMap((a) => [a.originalArchivePath, a.linkedAudioArchivePath, a.rawOriginal?.archivePath].filter((p): p is string => Boolean(p)));
  },
  findBeingEdited: async () => new Set(await getExportedForPhotoBridge(photoBridgeBadgeDeps())),
  updateLocation: (before, fields) =>
    MediaAssetModel.findOneAndUpdate(
      {
        id: before.id,
        originalStorageRootId: before.originalStorageRootId,
        originalArchivePath: before.originalArchivePath,
        originalContentHash: before.originalContentHash,
        // A display replaced or rotated since then has other files.
        displayContentHash: before.displayContentHash ?? null,
        displayArchivePath: before.displayArchivePath ?? null
      },
      { $set: fields },
      { returnDocument: 'after', projection: { _id: 0 }, runValidators: true }
    ).lean<MediaAsset | null>(),
  hashFile: computeSha256ForFile
};

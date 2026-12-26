import path from 'node:path';
import { config } from '../config.js';
import { getStorageRootById } from '../import/storageRoots.js';
import { MediaAssetModel } from '../models/mediaAssetModel.js';
import { listExportNames } from '../repositories/editExportNameRepository.js';
import { getQueueEntries } from '../repositories/editQueueRepository.js';
import type { BadgeAsset, PhotoBridgeBadgeDeps } from './badges.js';

const SLIDES_ROOT = 'slides';
const FIELDS = {
  _id: 0, id: 1, filename: 1, originalContentHash: 1, displaySource: 1, displayContentHash: 1, displayVersions: 1, sourceAssetId: 1, editedAssetIds: 1
} as const;

export function photoBridgeBadgeDeps(): PhotoBridgeBadgeDeps {
  const slides = getStorageRootById(SLIDES_ROOT)?.absolutePath;
  return {
    // PhotoBridge's masters sit beside the Edit folder; SlideScan's Hand Edits beside the slide library.
    mastersPath: config.editPath ? path.join(path.dirname(config.editPath), 'PhotoBridge Masters') : null,
    exportPath: config.editExportPath ?? config.editPath,
    handEditsPath: slides ? path.join(path.dirname(slides), 'Hand Edits') : null,
    listExportNames,
    listQueuedAssetIds: async () => (await getQueueEntries()).map((e) => e.assetId),
    findAssets: ({ ids, originalHashes }) =>
      MediaAssetModel.find({ $or: [{ id: { $in: ids } }, { originalContentHash: { $in: originalHashes } }] }, FIELDS).lean<BadgeAsset[]>(),
    findSlideIds: async (archivePaths) =>
      (
        await MediaAssetModel.find({ originalStorageRootId: SLIDES_ROOT, originalArchivePath: { $in: archivePaths } }, { _id: 0, id: 1 }).lean<Array<{ id: string }>>()
      ).map((a) => a.id)
  };
}

import path from 'node:path';
import { loadEditFolders } from '../editQueue/editSources.js';
import { importEditedFiles } from '../editQueue/importService.js';
import { computeSha256ForFile } from '../import/fileHash.js';
import { log } from '../logger.js';
import { createAutoImporter } from './autoImport.js';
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

// PhotoBridge's masters sit beside the Edit folder.
const mastersPath = config.editPath ? path.join(path.dirname(config.editPath), 'PhotoBridge Masters') : null;

export function photoBridgeBadgeDeps(): PhotoBridgeBadgeDeps {
  const slides = getStorageRootById(SLIDES_ROOT)?.absolutePath;
  return {
    mastersPath,
    exportPath: config.editExportPath ?? config.editPath,
    // SlideScan's Hand Edits are beside the slide library.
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

const editFolders = async () => {
  const loaded = await loadEditFolders();
  return loaded.ok ? loaded.folders : null;
};

export const photoBridgeAutoImporter = createAutoImporter({
  mastersPath,
  returnPath: async () => (await editFolders())?.returnPath ?? null,
  hashFile: computeSha256ForFile,
  importFiles: async (files) => {
    const folders = await editFolders();
    if (!folders) return { blocker: 'The edit folders are not available.' };
    const outcome = await importEditedFiles(folders, files);
    for (const r of outcome.results ?? []) log.info(`Automatic import of ${r.filename}: ${r.status}${r.message ? ` (${r.message})` : ''}`);
    return outcome;
  }
});

const LOOK_EVERY_MS = 2000;

export function startPhotoBridgeAutoImport(): void {
  if (!config.photoBridgeAutoImport || !mastersPath) return;
  setInterval(() => {
    photoBridgeAutoImporter.tick().catch((error) => log.error('Automatic import of PhotoBridge edits failed', error));
  }, LOOK_EVERY_MS).unref();
}

import { execFile } from 'node:child_process';
import { findAlbumTreeNodeById } from '../../repositories/albumTreeRepository.js';
import {
  createMediaAsset,
  findByOriginalStorageRootAndArchivePaths,
  updateSuppliedDisplayAsset
} from '../../repositories/assetRepository.js';
import { schedulePeoplePipelineForAsset } from '../../people/peoplePipelineService.js';
import { moveArchiveFileToTrash } from '../archiveTrash.js';
import { buildThumbnailDerivedRelativePath, resolveDerivedAbsolutePath } from '../derivedStorage.js';
import { extractImportMetadata } from '../exifMetadata.js';
import { computeSha256ForFile } from '../fileHash.js';
import { getStorageRootById } from '../storageRoots.js';
import { generateJpegThumbnail } from '../thumbnailGeneration.js';
import type { OriginalFileMetadata, SuppliedDisplayImportDeps } from './importService.js';
import type { SuppliedDisplayMaintenanceDeps } from './maintenance.js';

async function readOriginalMetadata(absolutePath: string): Promise<OriginalFileMetadata> {
  const metadata = await extractImportMetadata(absolutePath, { includeReverseGeocode: false });
  return {
    exifCaptureDateTime: metadata.captureDateTime,
    cameraMake: metadata.cameraMake,
    cameraModel: metadata.cameraModel
  };
}

function generateThumbnail(sourceAbsolutePath: string, targetAbsolutePath: string): Promise<void> {
  return generateJpegThumbnail({ sourceAbsolutePath, targetAbsolutePath, forceRegenerate: true });
}

function rotateJpeg(sourceAbsolutePath: string, targetAbsolutePath: string, degrees: 90 | 180 | 270): Promise<void> {
  return new Promise((resolve, reject) => {
    execFile(
      'sips',
      ['--rotate', String(degrees), sourceAbsolutePath, '--out', targetAbsolutePath],
      (error, _stdout, stderr) => {
        if (error) {
          reject(new Error(stderr?.trim() || error.message));
          return;
        }
        resolve();
      }
    );
  });
}

const shared = {
  getStorageRoot: getStorageRootById,
  updateAsset: updateSuppliedDisplayAsset,
  hashFile: computeSha256ForFile,
  readOriginalMetadata,
  generateThumbnail,
  thumbnailRelativePathFor: buildThumbnailDerivedRelativePath,
  resolveDerivedAbsolutePath,
  moveToTrash: async (root: Parameters<SuppliedDisplayImportDeps['moveToTrash']>[0], relativePath: string) => {
    await moveArchiveFileToTrash(root, relativePath);
  }
};

export const suppliedDisplayImportDeps: SuppliedDisplayImportDeps = {
  ...shared,
  findAssetByOriginalPath: async (rootId, relativePath) =>
    (await findByOriginalStorageRootAndArchivePaths(rootId, [relativePath]))[0] ?? null,
  albumExists: async (albumId) => (await findAlbumTreeNodeById(albumId))?.nodeType === 'Album',
  createAsset: createMediaAsset,
  afterAssetCreated: (asset) => schedulePeoplePipelineForAsset(asset.id),
  now: () => new Date()
};

export const suppliedDisplayMaintenanceDeps: SuppliedDisplayMaintenanceDeps = {
  ...shared,
  rotateJpeg
};

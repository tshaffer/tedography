import path from 'node:path';
import { execFile } from 'node:child_process';
import { config } from '../config.js';
import {
  findByCaptureInstants,
  findById,
  findByRawContentHashes,
  updateRawPhotoAsset
} from '../repositories/assetRepository.js';
import { mergeIntoManifest, readManifestState } from '../editQueue/manifest.js';
import { exportNameStore } from '../repositories/editExportNameRepository.js';
import { convertToDisplayJpeg } from '../import/displayJpegConversion.js';
import { extractImportMetadata } from '../import/exifMetadata.js';
import { suppliedDisplayMaintenanceDeps } from '../import/suppliedDisplay/productionDeps.js';
import type { NefAttachDeps } from './attachService.js';
import { RawPhotoError, type RawPhotoDeps } from './displayService.js';
import type { EditVersionDeps } from './editVersionService.js';
import { nefProblem } from './nefFile.js';

const { getStorageRoot, hashFile, generateThumbnail, thumbnailRelativePathFor, resolveDerivedAbsolutePath, rotateJpeg, moveToTrash } =
  suppliedDisplayMaintenanceDeps;

export const rawPhotoDeps: RawPhotoDeps = {
  photoshopApp: config.photoshopApp,
  // PhotoBridge's masters sit beside the Edit folder.
  mastersPath: config.editPath ? path.join(path.dirname(config.editPath), 'PhotoBridge Masters', 'Digital Photos') : null,
  returnPath: config.editReturnPath ?? config.editPath,
  findAsset: findById,
  updateAsset: updateRawPhotoAsset,
  getStorageRoot,
  hashFile,
  convertToDisplayJpeg: (sourceAbsolutePath, targetAbsolutePath) => convertToDisplayJpeg({ sourceAbsolutePath, targetAbsolutePath }),
  rotateJpeg,
  generateThumbnail,
  thumbnailRelativePathFor,
  resolveDerivedAbsolutePath,
  moveToTrash,
  exportedName: async (assetId) => (await exportNameStore.find(assetId))?.exportedFilename ?? null,
  // macOS `open`: on the Mac the API runs on, not the browser's device.
  openInApp: (appPath, file) =>
    new Promise((resolve, reject) => {
      execFile('open', ['-a', appPath, file], (error, _stdout, stderr) => (error ? reject(new Error(stderr?.trim() || error.message)) : resolve()));
    })
};

export const editVersionDeps: EditVersionDeps = {
  raw: rawPhotoDeps,
  exportPath: config.editExportPath ?? config.editPath,
  names: exportNameStore,
  loadManifestEntries: async () => {
    const manifest = config.editPath ? await readManifestState(config.editPath) : null;
    if (manifest?.status === 'unreadable') throw new RawPhotoError('CONFLICT', 'manifest.json in the edit folder could not be read. Nothing was opened.');
    return manifest?.entries ?? [];
  },
  saveManifestEntry: async (entry) => {
    if (config.editPath) await mergeIntoManifest(config.editPath, [entry]);
  }
};

export const nefAttachDeps: NefAttachDeps = {
  findAsset: findById,
  findByCaptureInstants,
  findByRawContentHashes,
  updateAsset: updateRawPhotoAsset,
  getStorageRoot,
  hashFile,
  readCaptureDate: async (file) => (await extractImportMetadata(file, { includeReverseGeocode: false })).captureDateTime,
  nefProblem,
  moveToTrash
};

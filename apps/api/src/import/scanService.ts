import fs from 'node:fs/promises';
import type { ScanFileStatus, ScannedCandidateFileDto, ScanImportResponse } from '@tedography/domain';
import { findByOriginalStorageRootAndArchivePaths, findByRawOriginalPaths } from '../repositories/assetRepository.js';
import { buildDisplayFilePlan } from './displayFilePlanning.js';
import { extractImportMetadata } from './exifMetadata.js';
import { computeSha256ForFile } from './fileHash.js';
import { type DiscoveredFile, walkImportFiles } from './importFileWalker.js';
import { getStorageRootById, getStorageRoots } from './storageRoots.js';
import { normalizeRelativePath, resolveSafeAbsolutePath } from './storagePathUtils.js';
import { getMediaSupport } from './supportedMedia.js';
import {
  findLoudPhotoCaptureMatch,
  getLoudPhotoCaptureConsumedRelativePaths
} from './loudPhotoCapture.js';

export type ScanErrorCode = 'INVALID_INPUT' | 'NOT_FOUND' | 'UNAVAILABLE';

export class ScanServiceError extends Error {
  public readonly code: ScanErrorCode;

  constructor(code: ScanErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}

type SupportedScannedFile = {
  discovered: DiscoveredFile;
  contentHash: string;
  captureDateTime: string | null;
  width: number | null;
  height: number | null;
  locationLabel: string | null;
  locationLatitude: number | null;
  locationLongitude: number | null;
  requiresDerivedDisplayFile: boolean;
  hasLinkedAudio: boolean;
  linkedAudioDurationSeconds: number | null;
};

function resolveStatus(input: {
  isSupportedMedia: boolean;
  alreadyImportedByPath: boolean;
}): ScanFileStatus {
  if (!input.isSupportedMedia) {
    return 'Unsupported';
  }

  if (input.alreadyImportedByPath) {
    return 'AlreadyImportedByPath';
  }

  return 'Importable';
}

function getOriginalFileFormat(extension: string | null): string {
  if (!extension) {
    return 'unknown';
  }

  return extension.replace('.', '').toLowerCase();
}

export async function scanImportTarget(input: {
  rootId: string;
  relativePath: string;
}): Promise<ScanImportResponse> {
  const rootId = input.rootId.trim();
  if (rootId.length === 0) {
    throw new ScanServiceError('INVALID_INPUT', 'rootId is required');
  }

  if (typeof input.relativePath !== 'string') {
    throw new ScanServiceError('INVALID_INPUT', 'relativePath is required');
  }

  const root = getStorageRootById(rootId);
  if (!root) {
    throw new ScanServiceError('NOT_FOUND', `Storage root not found: ${rootId}`);
  }

  const rootWithAvailability = getStorageRoots().find((storageRoot) => storageRoot.id === root.id);
  if (!rootWithAvailability?.isAvailable) {
    throw new ScanServiceError('UNAVAILABLE', `Storage root is unavailable: ${root.id}`);
  }

  let scanTargetRelativePath: string;
  let absoluteTargetPath: string;
  try {
    scanTargetRelativePath = normalizeRelativePath(input.relativePath);
    absoluteTargetPath = resolveSafeAbsolutePath(root, scanTargetRelativePath);
  } catch (error) {
    throw new ScanServiceError(
      'INVALID_INPUT',
      error instanceof Error ? error.message : 'Invalid relativePath'
    );
  }

  let targetStat;
  try {
    targetStat = await fs.stat(absoluteTargetPath);
  } catch {
    throw new ScanServiceError('NOT_FOUND', 'Scan target directory not found');
  }

  if (!targetStat.isDirectory()) {
    throw new ScanServiceError('NOT_FOUND', 'Scan target directory not found');
  }

  const walkResult = await walkImportFiles({
    absoluteBasePath: absoluteTargetPath,
    relativeBasePath: scanTargetRelativePath
  });

  const supportedFileMap = new Map<string, SupportedScannedFile>();
  const consumedByLoudPhotoCapture = new Set<string>();

  for (const discoveredFile of walkResult.files) {
    const mediaSupport = getMediaSupport(discoveredFile.filename);
    if (!mediaSupport.isSupportedMedia) {
      continue;
    }

    const contentHash = await computeSha256ForFile(discoveredFile.absolutePath);
    const metadata = await extractImportMetadata(discoveredFile.absolutePath);
    const displayPlan = buildDisplayFilePlan({
      originalStorageRootId: root.id,
      originalArchivePath: discoveredFile.relativePath,
      originalContentHash: contentHash,
      originalFileFormat: getOriginalFileFormat(mediaSupport.extension)
    });

    const loudPhotoMatch = await findLoudPhotoCaptureMatch({
      photoAbsolutePath: discoveredFile.absolutePath,
      photoRelativePath: discoveredFile.relativePath
    });

    if (loudPhotoMatch) {
      for (const consumedPath of getLoudPhotoCaptureConsumedRelativePaths({
        photoRelativePath: discoveredFile.relativePath,
        audioRelativePath: loudPhotoMatch.audioRelativePath
      })) {
        consumedByLoudPhotoCapture.add(consumedPath);
      }
    }

    supportedFileMap.set(discoveredFile.relativePath, {
      discovered: discoveredFile,
      contentHash,
      captureDateTime: metadata.captureDateTime ? metadata.captureDateTime.toISOString() : null,
      width: metadata.width,
      height: metadata.height,
      locationLabel: metadata.locationLabel,
      locationLatitude: metadata.locationLatitude,
      locationLongitude: metadata.locationLongitude,
      requiresDerivedDisplayFile: displayPlan.requiresDerivedDisplayFile,
      hasLinkedAudio: loudPhotoMatch !== null,
      linkedAudioDurationSeconds: loudPhotoMatch?.audioDurationSeconds ?? null
    });
  }

  const nonConsumedFiles = walkResult.files.filter(
    (file) => !consumedByLoudPhotoCapture.has(file.relativePath)
  );

  const archivePaths = nonConsumedFiles.map((file) => file.relativePath);
  const existingByPath = await findByOriginalStorageRootAndArchivePaths(root.id, archivePaths);

  const existingByPathMap = new Map<string, string>();
  for (const existingAsset of existingByPath) {
    existingByPathMap.set(existingAsset.originalArchivePath, existingAsset.id);
  }

  // A RAW file attached to a photo is already in the library, as part of that photo.
  for (const asset of await findByRawOriginalPaths(root.id, archivePaths)) {
    if (asset.rawOriginal) existingByPathMap.set(asset.rawOriginal.archivePath, asset.id);
  }

  const files: ScannedCandidateFileDto[] = nonConsumedFiles.map((discoveredFile) => {
    const mediaSupport = getMediaSupport(discoveredFile.filename);
    const supported = supportedFileMap.get(discoveredFile.relativePath);
    const existingAssetIdByPath = existingByPathMap.get(discoveredFile.relativePath);

    const alreadyImportedByPath = existingByPathMap.has(discoveredFile.relativePath);

    const status = resolveStatus({
      isSupportedMedia: mediaSupport.isSupportedMedia,
      alreadyImportedByPath
    });

    return {
      relativePath: discoveredFile.relativePath,
      filename: discoveredFile.filename,
      extension: mediaSupport.extension,
      sizeBytes: discoveredFile.sizeBytes,
      modifiedAt: discoveredFile.modifiedAt.toISOString(),
      mediaType: mediaSupport.mediaType,
      isSupportedMedia: mediaSupport.isSupportedMedia,
      alreadyImportedByPath,
      ...(typeof existingAssetIdByPath === 'string' ? { existingAssetIdByPath } : {}),
      status,
      ...(mediaSupport.isSupportedMedia
        ? {
            captureDateTime: supported?.captureDateTime ?? null,
            width: supported?.width ?? null,
            height: supported?.height ?? null,
            locationLabel: supported?.locationLabel ?? null,
            locationLatitude: supported?.locationLatitude ?? null,
            locationLongitude: supported?.locationLongitude ?? null,
            contentHash: supported?.contentHash ?? null,
            requiresDerivedDisplayFile: supported?.requiresDerivedDisplayFile ?? false,
            hasLinkedAudio: supported?.hasLinkedAudio ?? false,
            linkedAudioDurationSeconds: supported?.linkedAudioDurationSeconds ?? null
          }
        : {
            captureDateTime: null,
            width: null,
            height: null,
            locationLabel: null,
            locationLatitude: null,
            locationLongitude: null,
            contentHash: null,
            requiresDerivedDisplayFile: false,
            hasLinkedAudio: false,
            linkedAudioDurationSeconds: null
          })
    };
  });

  const supportedMediaFileCount = files.filter((file) => file.isSupportedMedia).length;
  const unsupportedFileCount = files.filter((file) => file.status === 'Unsupported').length;
  const alreadyImportedPathCount = files.filter(
    (file) => file.status === 'AlreadyImportedByPath'
  ).length;
  const importableCount = files.filter((file) => file.status === 'Importable').length;

  return {
    root: {
      id: root.id,
      label: root.label
    },
    scanTargetRelativePath,
    summary: {
      totalFilesystemEntriesSeen: walkResult.totalFilesystemEntriesSeen,
      totalFilesSeen: files.length,
      supportedMediaFileCount,
      unsupportedFileCount,
      alreadyImportedPathCount,
      importableCount
    },
    files
  };
}

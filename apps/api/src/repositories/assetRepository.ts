import {
  MediaType,
  PhotoState,
  normalizePhotoState,
  type AssetKeywordAssignmentStatus,
  type CaptureDateTimeSource,
  type AssetLocationDisplayMode,
  type LocationSource,
  type MediaAssetAlbumMembership,
  type MediaAssetPerson,
  type DisplayStorageType,
  type PhotoDisplayVersion,
  type RawOriginal,
  type MediaAsset
} from '@tedography/domain';
import { getEffectiveAlbumSortTime, hasUsableCaptureDateTime } from '@tedography/shared';
import { randomUUID } from 'node:crypto';
import { log } from '../logger.js';
import { MediaAssetModel } from '../models/mediaAssetModel.js';
import { recordKeywordChanges } from './keywordChangeEventRepository.js';

export async function syncMediaAssetIndexes(): Promise<void> {
  await MediaAssetModel.syncIndexes();
  log.info('Synchronized mediaAssets indexes');
}

function normalizeMediaAsset(asset: MediaAsset): MediaAsset {
  const keywordIds = Array.isArray(asset.keywordIds)
    ? [...new Set(asset.keywordIds.filter((keywordId): keywordId is string => typeof keywordId === 'string' && keywordId.trim().length > 0).map((keywordId) => keywordId.trim()))].sort(
        (left, right) => left.localeCompare(right)
      )
    : [];
  const albumMemberships = Array.isArray(asset.albumMemberships)
    ? asset.albumMemberships
        .filter(
          (membership): membership is MediaAssetAlbumMembership =>
            typeof membership?.albumId === 'string' && membership.albumId.trim().length > 0
        )
        .map((membership) => ({
          albumId: membership.albumId.trim(),
          manualSortOrdinal:
            typeof membership.manualSortOrdinal === 'number' && Number.isFinite(membership.manualSortOrdinal)
              ? membership.manualSortOrdinal
              : null,
          forceManualOrder:
            (membership as MediaAssetAlbumMembership & { forceManualOrder?: boolean | null })
              .forceManualOrder === true,
          manualSortTime:
            typeof membership.manualSortTime === 'number' && Number.isFinite(membership.manualSortTime)
              ? membership.manualSortTime
              : null
        }))
        .sort((left, right) => left.albumId.localeCompare(right.albumId))
    : [];

  return {
    ...asset,
    photoState: normalizePhotoState(asset.photoState) ?? PhotoState.New,
    keywordIds,
    albumMemberships
  };
}

function normalizeMediaAssets(assets: MediaAsset[]): MediaAsset[] {
  return assets.map(normalizeMediaAsset);
}

export async function getAllAssets(): Promise<MediaAsset[]> {
  const assets = await MediaAssetModel.find({}, { _id: 0 }).sort({ id: 1 }).lean<MediaAsset[]>();
  return normalizeMediaAssets(assets);
}

export async function getAllAssetsForLibrary(): Promise<MediaAsset[]> {
  const assets = (await MediaAssetModel.collection
    .find(
      {},
      {
        projection: {
          _id: 0,
          id: 1,
          filename: 1,
          mediaType: 1,
          photoState: 1,
          originalContentHash: 1,
          captureDateTime: 1,
          width: 1,
          height: 1,
          locationLabel: 1,
          locationLatitude: 1,
          locationLongitude: 1,
          city: 1,
          state: 1,
          country: 1,
          placeName: 1,
          locationDisplayMode: 1,
          customLocationLabel: 1,
          importedAt: 1,
          originalFileFormat: 1,
          displayFileFormat: 1,
          albumIds: 1,
          keywordIds: 1,
          keywordAssignmentStatus: 1,
          albumMemberships: 1,
          people: 1,
          sourceAssetId: 1,
          editMethod: 1,
          editedAssetIds: 1,
          displaySource: 1,
          displayContentHash: 1,
          rawOriginal: 1,
          cameraRole: 1,
          externalSourceId: 1,
          rating: 1,
          linkedAudioStorageRootId: 1,
          linkedAudioArchivePath: 1,
          linkedAudioFileFormat: 1,
          linkedAudioDurationSeconds: 1,
        }
      }
    )
    .toArray()) as unknown as MediaAsset[];

  return normalizeMediaAssets(assets).map((asset) => ({
    ...asset,
    detectionsCount: 0,
    reviewableDetectionsCount: 0,
    confirmedDetectionsCount: 0
  }));
}

export async function getAssetPageForLibrary(input?: {
  limit?: number;
  offset?: number;
  albumIds?: string[];
}): Promise<{
  items: MediaAsset[];
  offset: number;
  limit: number;
  hasMore: boolean;
}> {
  const offset = Math.max(0, Math.floor(input?.offset ?? 0));
  const limit = Math.max(1, Math.min(5000, Math.floor(input?.limit ?? 1000)));
  const albumIds = [...new Set((input?.albumIds ?? []).map((albumId) => albumId.trim()).filter(Boolean))];
  const query = albumIds.length > 0 ? { albumIds: { $in: albumIds } } : {};
  const documents = (await MediaAssetModel.collection
    .find(
      query,
      {
        projection: {
          _id: 0,
          id: 1,
          filename: 1,
          mediaType: 1,
          photoState: 1,
          originalContentHash: 1,
          captureDateTime: 1,
          width: 1,
          height: 1,
          locationLabel: 1,
          locationLatitude: 1,
          locationLongitude: 1,
          city: 1,
          state: 1,
          country: 1,
          placeName: 1,
          locationDisplayMode: 1,
          customLocationLabel: 1,
          importedAt: 1,
          originalFileFormat: 1,
          displayFileFormat: 1,
          albumIds: 1,
          keywordIds: 1,
          keywordAssignmentStatus: 1,
          albumMemberships: 1,
          people: 1,
          sourceAssetId: 1,
          editMethod: 1,
          editedAssetIds: 1,
          displaySource: 1,
          displayContentHash: 1,
          rawOriginal: 1,
          cameraRole: 1,
          externalSourceId: 1,
          rating: 1,
          linkedAudioStorageRootId: 1,
          linkedAudioArchivePath: 1,
          linkedAudioFileFormat: 1,
          linkedAudioDurationSeconds: 1,
        }
      }
    )
    .sort({ id: 1 })
    .skip(offset)
    .limit(limit + 1)
    .toArray()) as unknown as MediaAsset[];

  const hasMore = documents.length > limit;
  const items = documents.slice(0, limit);

  return {
    items: normalizeMediaAssets(items).map((asset) => ({
      ...asset,
      detectionsCount: 0,
      reviewableDetectionsCount: 0,
      confirmedDetectionsCount: 0
    })),
    offset,
    limit,
    hasMore
  };
}

export async function findById(id: string): Promise<MediaAsset | null> {
  const asset = await MediaAssetModel.findOne({ id }, { _id: 0 }).lean<MediaAsset | null>();
  return asset ? normalizeMediaAsset(asset) : null;
}

export async function findByIds(ids: string[]): Promise<MediaAsset[]> {
  if (ids.length === 0) {
    return [];
  }

  const assets = await MediaAssetModel.find({ id: { $in: ids } }, { _id: 0 })
    .sort({ id: 1 })
    .lean<MediaAsset[]>();
  return normalizeMediaAssets(assets);
}

/** Assets whose display image may be at one of these paths, each relative to some storage root. */
export async function findByDisplayPaths(relativePaths: string[]): Promise<MediaAsset[]> {
  if (relativePaths.length === 0) {
    return [];
  }

  const among = { $in: relativePaths };
  const assets = await MediaAssetModel.find(
    { $or: [{ displayDerivedPath: among }, { displayArchivePath: among }, { archivePath: among }] },
    { _id: 0 }
  ).lean<MediaAsset[]>();
  return normalizeMediaAssets(assets);
}

export async function findByOriginalStorageRootAndArchivePaths(
  originalStorageRootId: string,
  originalArchivePaths: string[]
): Promise<MediaAsset[]> {
  if (originalArchivePaths.length === 0) {
    return [];
  }

  const assets = await MediaAssetModel.find(
    { originalStorageRootId, originalArchivePath: { $in: originalArchivePaths } },
    { _id: 0 }
  ).lean<MediaAsset[]>();
  return normalizeMediaAssets(assets);
}

export async function findByOriginalStorageRootId(
  originalStorageRootId: string
): Promise<MediaAsset[]> {
  const assets = await MediaAssetModel.find(
    { originalStorageRootId },
    { _id: 0 }
  ).lean<MediaAsset[]>();
  return normalizeMediaAssets(assets);
}

export async function findByOriginalContentHashes(
  originalContentHashes: string[]
): Promise<MediaAsset[]> {
  if (originalContentHashes.length === 0) {
    return [];
  }

  const assets = await MediaAssetModel.find(
    { originalContentHash: { $in: originalContentHashes } },
    { _id: 0 }
  ).lean<MediaAsset[]>();
  return normalizeMediaAssets(assets);
}

export async function findPhotoAssets(): Promise<MediaAsset[]> {
  const assets = await MediaAssetModel.find({ mediaType: MediaType.Photo }, { _id: 0 })
    .sort({ id: 1 })
    .lean<MediaAsset[]>();
  return normalizeMediaAssets(assets);
}

export async function findRecentPhotoAssets(limit = 20): Promise<MediaAsset[]> {
  const assets = await MediaAssetModel.find({ mediaType: MediaType.Photo }, { _id: 0 })
    .sort({ importedAt: -1, captureDateTime: -1, id: -1 })
    .limit(limit)
    .lean<MediaAsset[]>();
  return normalizeMediaAssets(assets);
}

export async function listPeopleBrowseSourceAssets(): Promise<
  Array<Pick<MediaAsset, 'id' | 'captureDateTime' | 'importedAt' | 'people'>>
> {
  const assets = await MediaAssetModel.find(
    { people: { $exists: true, $ne: [] } },
    {
      _id: 0,
      id: 1,
      captureDateTime: 1,
      importedAt: 1,
      people: 1
    }
  ).lean<Array<Pick<MediaAsset, 'id' | 'captureDateTime' | 'importedAt' | 'people'>>>();

  return assets.map((asset) => ({
    id: asset.id,
    captureDateTime: asset.captureDateTime ?? null,
    importedAt: asset.importedAt,
    people: asset.people ?? []
  }));
}

export async function listAssetsByConfirmedPersonId(personId: string): Promise<
  Array<
    Pick<
      MediaAsset,
      'id' | 'filename' | 'captureDateTime' | 'importedAt' | 'photoState' | 'originalArchivePath' | 'people'
    >
  >
> {
  const assets = await MediaAssetModel.find(
    { 'people.personId': personId },
    {
      _id: 0,
      id: 1,
      filename: 1,
      captureDateTime: 1,
      importedAt: 1,
      photoState: 1,
      originalArchivePath: 1,
      people: 1
    }
  )
    .sort({ captureDateTime: -1, importedAt: -1, id: -1 })
    .lean<
      Array<
        Pick<
          MediaAsset,
          'id' | 'filename' | 'captureDateTime' | 'importedAt' | 'photoState' | 'originalArchivePath' | 'people'
        >
      >
    >();

  return assets.map((asset) => ({
    id: asset.id,
    filename: asset.filename,
    captureDateTime: asset.captureDateTime ?? null,
    importedAt: asset.importedAt,
    photoState: asset.photoState,
    originalArchivePath: asset.originalArchivePath,
    people: asset.people ?? []
  }));
}

export interface CreateMediaAssetInput {
  filename: string;
  mediaType: MediaType;
  photoState: PhotoState;
  captureDateTime: Date | null;
  captureDateTimeSource?: CaptureDateTimeSource | null;
  exifCaptureDateTime?: Date | null;
  cameraMake?: string | null;
  cameraModel?: string | null;
  width: number | null;
  height: number | null;
  locationLabel: string | null;
  locationLatitude: number | null;
  locationLongitude: number | null;
  city: string | null;
  state: string | null;
  country: string | null;
  locationSource?: LocationSource | null;
  placeName?: string | null;
  locationDisplayMode?: AssetLocationDisplayMode | null;
  customLocationLabel?: string | null;
  importedAt: Date;
  originalStorageRootId: string;
  originalArchivePath: string;
  originalFileSizeBytes: number;
  originalContentHash: string;
  originalFileFormat: string;
  displayStorageType: DisplayStorageType;
  displayStorageRootId: string | null;
  displayArchivePath: string | null;
  displayDerivedPath: string | null;
  displayFileFormat: string;
  thumbnailStorageType: 'derived-root' | null;
  thumbnailDerivedPath: string | null;
  thumbnailFileFormat: string | null;
  thumbnailUrl: string | null;
  albumIds?: string[];
  keywordIds?: string[];
  albumMemberships?: MediaAssetAlbumMembership[];
  sourceAssetId?: string | null;
  editMethod?: 'ai' | 'manual';
  linkedAudioStorageRootId?: string | null;
  linkedAudioArchivePath?: string | null;
  linkedAudioFileFormat?: string | null;
  linkedAudioDurationSeconds?: number | null;
  displaySource?: 'supplied' | null;
  displayContentHash?: string | null;
  externalSourceId?: string | null;
  cameraRole?: 'scanner' | null;
  captureDateTimeMarkedWrong?: boolean | null;
}

export async function createMediaAsset(input: CreateMediaAssetInput): Promise<MediaAsset> {
  const id = randomUUID();

  const createPayload: Record<string, unknown> = {
    id,
    filename: input.filename,
    mediaType: input.mediaType,
    photoState: input.photoState,
    captureDateTime: input.captureDateTime?.toISOString() ?? null,
    captureDateTimeSource: input.captureDateTimeSource ?? null,
    exifCaptureDateTime: input.exifCaptureDateTime?.toISOString() ?? null,
    cameraMake: input.cameraMake ?? null,
    cameraModel: input.cameraModel ?? null,
    width: input.width,
    height: input.height,
    locationLabel: input.locationLabel,
    locationLatitude: input.locationLatitude,
    locationLongitude: input.locationLongitude,
    city: input.city,
    state: input.state,
    country: input.country,
    locationSource: input.locationSource ?? null,
    placeName: input.placeName ?? null,
    locationDisplayMode: input.locationDisplayMode ?? null,
    customLocationLabel: input.customLocationLabel ?? null,
    importedAt: input.importedAt.toISOString(),
    originalStorageRootId: input.originalStorageRootId,
    originalArchivePath: input.originalArchivePath,
    originalFileSizeBytes: input.originalFileSizeBytes,
    originalContentHash: input.originalContentHash,
    originalFileFormat: input.originalFileFormat,
    displayStorageType: input.displayStorageType,
    displayStorageRootId: input.displayStorageRootId,
    displayArchivePath: input.displayArchivePath,
    displayDerivedPath: input.displayDerivedPath,
    displayFileFormat: input.displayFileFormat,
    albumIds: input.albumIds ?? [],
    keywordIds: input.keywordIds ?? [],
    albumMemberships: input.albumMemberships ?? [],
    people: [],
    ...(input.sourceAssetId != null && { sourceAssetId: input.sourceAssetId }),
    ...(input.editMethod != null && { editMethod: input.editMethod }),
    ...(input.linkedAudioStorageRootId != null && { linkedAudioStorageRootId: input.linkedAudioStorageRootId }),
    ...(input.linkedAudioArchivePath != null && { linkedAudioArchivePath: input.linkedAudioArchivePath }),
    ...(input.linkedAudioFileFormat != null && { linkedAudioFileFormat: input.linkedAudioFileFormat }),
    ...(input.linkedAudioDurationSeconds != null && { linkedAudioDurationSeconds: input.linkedAudioDurationSeconds }),
    ...(input.displaySource != null && { displaySource: input.displaySource }),
    ...(input.displayContentHash != null && { displayContentHash: input.displayContentHash }),
    ...(input.externalSourceId != null && { externalSourceId: input.externalSourceId }),
    ...(input.cameraRole != null && { cameraRole: input.cameraRole }),
    ...(input.captureDateTimeMarkedWrong != null && { captureDateTimeMarkedWrong: input.captureDateTimeMarkedWrong }),
  };

  if (input.thumbnailStorageType) {
    createPayload.thumbnailStorageType = input.thumbnailStorageType;
  }

  if (input.thumbnailDerivedPath) {
    createPayload.thumbnailDerivedPath = input.thumbnailDerivedPath;
  }

  if (input.thumbnailFileFormat) {
    createPayload.thumbnailFileFormat = input.thumbnailFileFormat;
  }

  if (input.thumbnailUrl) {
    createPayload.thumbnailUrl = input.thumbnailUrl;
  }

  await MediaAssetModel.create(createPayload);

  const createdAsset = await MediaAssetModel.findOne({ id }, { _id: 0 }).lean<MediaAsset | null>();
  if (!createdAsset) {
    throw new Error(`Failed to load newly created MediaAsset: ${id}`);
  }

  return normalizeMediaAsset(createdAsset);
}

export async function updatePhotoState(id: string, photoState: PhotoState): Promise<MediaAsset | null> {
  const asset = await MediaAssetModel.findOneAndUpdate(
    { id },
    { $set: { photoState } },
    { returnDocument: 'after', projection: { _id: 0 }, runValidators: true }
  ).lean<MediaAsset | null>();
  return asset ? normalizeMediaAsset(asset) : null;
}

export async function updateRating(id: string, rating: number | null): Promise<MediaAsset | null> {
  const asset = await MediaAssetModel.findOneAndUpdate(
    { id },
    { $set: { rating } },
    { returnDocument: 'after', projection: { _id: 0 }, runValidators: true }
  ).lean<MediaAsset | null>();
  return asset ? normalizeMediaAsset(asset) : null;
}

export async function bulkUpdatePhotoState(assetIds: string[], photoState: PhotoState): Promise<MediaAsset[]> {
  const normalized = [...new Set(assetIds.map((id) => id.trim()).filter(Boolean))];
  if (normalized.length === 0) {
    return [];
  }

  await MediaAssetModel.updateMany(
    { id: { $in: normalized } },
    { $set: { photoState } },
    { runValidators: true }
  );

  const assets = await MediaAssetModel.find({ id: { $in: normalized } }, { _id: 0 }).lean<MediaAsset[]>();
  return assets.map(normalizeMediaAsset);
}

export async function deleteAssetsByIds(assetIds: string[]): Promise<void> {
  const normalized = [...new Set(assetIds.map((id) => id.trim()).filter(Boolean))];
  if (normalized.length === 0) {
    return;
  }

  await MediaAssetModel.deleteMany({ id: { $in: normalized } });
}

export async function updateCaptureDateTimes(
  assetIds: string[],
  captureDateTime: Date | null
): Promise<MediaAsset[]> {
  const normalizedAssetIds = [...new Set(assetIds.map((assetId) => assetId.trim()).filter(Boolean))];
  if (normalizedAssetIds.length === 0) {
    return [];
  }

  await MediaAssetModel.updateMany(
    { id: { $in: normalizedAssetIds } },
    {
      $set: {
        captureDateTime: captureDateTime?.toISOString() ?? null,
        captureDateTimeSource: 'manual'
      }
    },
    { runValidators: true }
  );

  return findByIds(normalizedAssetIds);
}

export interface LocationUpdateFields {
  placeName: string | null;
  locationLabel: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  locationLatitude: number | null;
  locationLongitude: number | null;
}

export async function updateAssetsLocation(
  assetIds: string[],
  location: LocationUpdateFields | null,
  source: LocationSource
): Promise<MediaAsset[]> {
  const normalizedAssetIds = [...new Set(assetIds.map((assetId) => assetId.trim()).filter(Boolean))];
  if (normalizedAssetIds.length === 0) {
    return [];
  }

  await MediaAssetModel.updateMany(
    { id: { $in: normalizedAssetIds } },
    {
      $set: {
        placeName: location?.placeName ?? null,
        locationLabel: location?.locationLabel ?? null,
        city: location?.city ?? null,
        state: location?.state ?? null,
        country: location?.country ?? null,
        locationLatitude: location?.locationLatitude ?? null,
        locationLongitude: location?.locationLongitude ?? null,
        locationSource: location ? source : null,
        // Clearing a location clears what the Location field shows, too.
        ...(location ? {} : { locationDisplayMode: null, customLocationLabel: null })
      }
    },
    { runValidators: true }
  );

  return findByIds(normalizedAssetIds);
}

export async function updateAssetsLocationDisplay(
  assetIds: string[],
  displayMode: AssetLocationDisplayMode | null,
  customLocationLabel: string | null
): Promise<MediaAsset[]> {
  const normalizedAssetIds = [...new Set(assetIds.map((assetId) => assetId.trim()).filter(Boolean))];
  if (normalizedAssetIds.length === 0) {
    return [];
  }

  await MediaAssetModel.updateMany(
    { id: { $in: normalizedAssetIds } },
    {
      $set: {
        locationDisplayMode: displayMode,
        customLocationLabel: displayMode === 'custom' ? customLocationLabel : null
      }
    },
    { runValidators: true }
  );

  return findByIds(normalizedAssetIds);
}

export async function updateCaptureDateTimeMarkedWrong(
  assetIds: string[],
  markedWrong: boolean
): Promise<MediaAsset[]> {
  const normalizedAssetIds = [...new Set(assetIds.map((assetId) => assetId.trim()).filter(Boolean))];
  if (normalizedAssetIds.length === 0) {
    return [];
  }

  await MediaAssetModel.updateMany(
    { id: { $in: normalizedAssetIds } },
    { $set: { captureDateTimeMarkedWrong: markedWrong } },
    { runValidators: true }
  );

  return findByIds(normalizedAssetIds);
}

export async function updateCaptureDatesPreservingTimes(
  assetIds: string[],
  captureDate: { year: number; month: number; day: number }
): Promise<MediaAsset[]> {
  const normalizedAssetIds = [...new Set(assetIds.map((assetId) => assetId.trim()).filter(Boolean))];
  if (normalizedAssetIds.length === 0) {
    return [];
  }

  const existingAssets = await findByIds(normalizedAssetIds);
  if (existingAssets.length === 0) {
    return [];
  }

  await MediaAssetModel.bulkWrite(
    existingAssets.map((asset) => {
      const currentCaptureDate =
        typeof asset.captureDateTime === 'string' && asset.captureDateTime.trim().length > 0
          ? new Date(asset.captureDateTime)
          : null;
      const nextCaptureDate = new Date(
        captureDate.year,
        captureDate.month - 1,
        captureDate.day,
        currentCaptureDate && !Number.isNaN(currentCaptureDate.getTime()) ? currentCaptureDate.getHours() : 0,
        currentCaptureDate && !Number.isNaN(currentCaptureDate.getTime()) ? currentCaptureDate.getMinutes() : 0,
        currentCaptureDate && !Number.isNaN(currentCaptureDate.getTime()) ? currentCaptureDate.getSeconds() : 0,
        currentCaptureDate && !Number.isNaN(currentCaptureDate.getTime()) ? currentCaptureDate.getMilliseconds() : 0
      );

      return {
        updateOne: {
          filter: { id: asset.id },
          update: {
            $set: {
              captureDateTime: nextCaptureDate.toISOString(),
              captureDateTimeSource: 'manual'
            }
          }
        }
      };
    }),
    { ordered: false }
  );

  return findByIds(normalizedAssetIds);
}

export async function updateThumbnailReferenceFields(input: {
  id: string;
  thumbnailStorageType: 'derived-root';
  thumbnailDerivedPath: string;
  thumbnailFileFormat: string;
}): Promise<MediaAsset | null> {
  const asset = await MediaAssetModel.findOneAndUpdate(
    { id: input.id },
    {
      $set: {
        thumbnailStorageType: input.thumbnailStorageType,
        thumbnailDerivedPath: input.thumbnailDerivedPath,
        thumbnailFileFormat: input.thumbnailFileFormat
      }
    },
    { returnDocument: 'after', projection: { _id: 0 }, runValidators: true }
  ).lean<MediaAsset | null>();
  return asset ? normalizeMediaAsset(asset) : null;
}

export interface UpdateMediaAssetSourceDataInput {
  id: string;
  filename: string;
  mediaType: MediaType;
  captureDateTime: Date | null;
  // Provenance fields are refreshed only when provided (reimport re-reads the file;
  // rebuild-derived must not clobber them).
  captureDateTimeSource?: CaptureDateTimeSource | null;
  exifCaptureDateTime?: Date | null;
  cameraMake?: string | null;
  cameraModel?: string | null;
  width: number | null;
  height: number | null;
  locationLabel: string | null;
  locationLatitude: number | null;
  locationLongitude: number | null;
  city: string | null;
  state: string | null;
  country: string | null;
  // Refreshed only when provided, same rule as captureDateTimeSource above.
  locationSource?: LocationSource | null;
  originalFileSizeBytes: number;
  originalContentHash: string;
  originalFileFormat: string;
  displayStorageType: DisplayStorageType;
  displayStorageRootId: string | null;
  displayArchivePath: string | null;
  displayDerivedPath: string | null;
  displayFileFormat: string;
  thumbnailStorageType: 'derived-root' | null;
  thumbnailDerivedPath: string | null;
  thumbnailFileFormat: string | null;
  thumbnailUrl: string | null;
}

export async function updateMediaAssetSourceData(
  input: UpdateMediaAssetSourceDataInput
): Promise<MediaAsset | null> {
  const updatePayload: Record<string, string | number | null | MediaType> = {
    filename: input.filename,
    mediaType: input.mediaType,
    captureDateTime: input.captureDateTime?.toISOString() ?? null,
    width: input.width,
    height: input.height,
    locationLabel: input.locationLabel,
    locationLatitude: input.locationLatitude,
    locationLongitude: input.locationLongitude,
    city: input.city,
    state: input.state,
    country: input.country,
    originalFileSizeBytes: input.originalFileSizeBytes,
    originalContentHash: input.originalContentHash,
    originalFileFormat: input.originalFileFormat,
    displayStorageType: input.displayStorageType,
    displayStorageRootId: input.displayStorageRootId,
    displayArchivePath: input.displayArchivePath,
    displayDerivedPath: input.displayDerivedPath,
    displayFileFormat: input.displayFileFormat,
    thumbnailStorageType: input.thumbnailStorageType,
    thumbnailDerivedPath: input.thumbnailDerivedPath,
    thumbnailFileFormat: input.thumbnailFileFormat,
    thumbnailUrl: input.thumbnailUrl
  };

  if (input.captureDateTimeSource !== undefined) {
    updatePayload.captureDateTimeSource = input.captureDateTimeSource;
  }
  if (input.exifCaptureDateTime !== undefined) {
    updatePayload.exifCaptureDateTime = input.exifCaptureDateTime?.toISOString() ?? null;
  }
  if (input.cameraMake !== undefined) {
    updatePayload.cameraMake = input.cameraMake;
  }
  if (input.cameraModel !== undefined) {
    updatePayload.cameraModel = input.cameraModel;
  }
  if (input.locationSource !== undefined) {
    updatePayload.locationSource = input.locationSource;
  }

  const asset = await MediaAssetModel.findOneAndUpdate(
    { id: input.id },
    { $set: updatePayload },
    { returnDocument: 'after', projection: { _id: 0 }, runValidators: true }
  ).lean<MediaAsset | null>();
  return asset ? normalizeMediaAsset(asset) : null;
}

/**
 * Field-level update for assets whose display file is supplied (see
 * Docs/SUPPLIED_DISPLAY_DESIGN.md). Unlike updateMediaAssetSourceData it sets
 * only the fields given, so capture dates, location and other user data are
 * never touched unless explicitly passed.
 */
export interface SuppliedDisplayAssetUpdate {
  captureDateTime?: string | null;
  captureDateTimeSource?: CaptureDateTimeSource | null;
  captureDateTimeMarkedWrong?: boolean | null;
  originalFileSizeBytes?: number;
  originalContentHash?: string;
  exifCaptureDateTime?: string | null;
  cameraMake?: string | null;
  cameraModel?: string | null;
  width?: number | null;
  height?: number | null;
  displayStorageType?: DisplayStorageType;
  displayStorageRootId?: string | null;
  displayArchivePath?: string | null;
  displayDerivedPath?: string | null;
  displayFileFormat?: string;
  displaySource?: 'supplied';
  displayContentHash?: string;
  externalSourceId?: string | null;
  cameraRole?: 'scanner' | null;
  thumbnailStorageType?: 'derived-root' | null;
  thumbnailDerivedPath?: string | null;
  thumbnailFileFormat?: string | null;
}

export async function updateSuppliedDisplayAsset(
  id: string,
  fields: SuppliedDisplayAssetUpdate
): Promise<MediaAsset | null> {
  const updatePayload = Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined));
  const asset = await MediaAssetModel.findOneAndUpdate(
    { id },
    { $set: updatePayload },
    { returnDocument: 'after', projection: { _id: 0 }, runValidators: true }
  ).lean<MediaAsset | null>();
  return asset ? normalizeMediaAsset(asset) : null;
}

export interface RawPhotoAssetUpdate {
  rawOriginal?: RawOriginal | null;
  displayVersions?: PhotoDisplayVersion[];
  width?: number | null;
  height?: number | null;
  displayStorageType?: DisplayStorageType;
  displayStorageRootId?: string | null;
  displayArchivePath?: string | null;
  displayDerivedPath?: string | null;
  displayFileFormat?: string;
  displaySource?: 'supplied' | null;
  displayContentHash?: string | null;
  thumbnailStorageType?: 'derived-root' | null;
  thumbnailDerivedPath?: string | null;
  thumbnailFileFormat?: string | null;
}

/** Sets only the fields given: a RAW photo's dates, albums, people and captions are never part of this. */
export async function updateRawPhotoAsset(id: string, fields: RawPhotoAssetUpdate): Promise<MediaAsset | null> {
  const updatePayload = Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined));
  const asset = await MediaAssetModel.findOneAndUpdate(
    { id },
    { $set: updatePayload },
    { returnDocument: 'after', projection: { _id: 0 }, runValidators: true }
  ).lean<MediaAsset | null>();
  return asset ? normalizeMediaAsset(asset) : null;
}

/** Photos whose attached RAW file is at one of these paths. */
export async function findByRawOriginalPaths(storageRootId: string, archivePaths: string[]): Promise<MediaAsset[]> {
  if (archivePaths.length === 0) return [];
  const assets = await MediaAssetModel.find(
    { 'rawOriginal.storageRootId': storageRootId, 'rawOriginal.archivePath': { $in: archivePaths } },
    { _id: 0 }
  ).lean<MediaAsset[]>();
  return normalizeMediaAssets(assets);
}

/** Photos that hold a RAW file with one of these contents, as their original or attached. */
export async function findByRawContentHashes(contentHashes: string[]): Promise<MediaAsset[]> {
  if (contentHashes.length === 0) return [];
  const assets = await MediaAssetModel.find(
    { $or: [{ 'rawOriginal.contentHash': { $in: contentHashes } }, { originalContentHash: { $in: contentHashes } }] },
    { _id: 0 }
  ).lean<MediaAsset[]>();
  return normalizeMediaAssets(assets);
}

/** Photos taken within a second of any of these instants, by their file's own date or the date in the library. */
export async function findByCaptureInstants(instants: Date[]): Promise<MediaAsset[]> {
  const found = new Map<string, MediaAsset>();
  for (let index = 0; index < instants.length; index += 50) {
    const ranges = instants.slice(index, index + 50).map((at) => ({
      $gte: new Date(at.getTime() - 1000).toISOString(),
      $lte: new Date(at.getTime() + 1000).toISOString()
    }));
    const assets = await MediaAssetModel.find(
      { $or: ranges.flatMap((range) => [{ exifCaptureDateTime: range }, { captureDateTime: range }]) },
      { _id: 0 }
    ).lean<MediaAsset[]>();
    for (const asset of assets) found.set(asset.id, normalizeMediaAsset(asset));
  }
  return [...found.values()];
}

export async function updateMediaAssetOriginalArchivePath(input: {
  id: string;
  originalArchivePath: string;
  displayArchivePath?: string | null;
}): Promise<MediaAsset | null> {
  const updatePayload: Record<string, string | null> = {
    originalArchivePath: input.originalArchivePath
  };

  if (input.displayArchivePath !== undefined) {
    updatePayload.displayArchivePath = input.displayArchivePath;
  }

  const asset = await MediaAssetModel.findOneAndUpdate(
    { id: input.id },
    { $set: updatePayload },
    { returnDocument: 'after', projection: { _id: 0 }, runValidators: true }
  ).lean<MediaAsset | null>();

  return asset ? normalizeMediaAsset(asset) : null;
}

export async function updateMediaAssetAlbumIds(
  id: string,
  albumIds: string[]
): Promise<MediaAsset | null> {
  const normalizedAlbumIds = [...new Set(albumIds.map((albumId) => albumId.trim()).filter(Boolean))].sort(
    (left, right) => left.localeCompare(right)
  );

  const existingAsset = await findById(id);
  const nextAlbumMemberships = (existingAsset?.albumMemberships ?? []).filter((membership) =>
    normalizedAlbumIds.includes(membership.albumId)
  );

  const asset = await MediaAssetModel.findOneAndUpdate(
    { id },
    { $set: { albumIds: normalizedAlbumIds, albumMemberships: nextAlbumMemberships } },
    { returnDocument: 'after', projection: { _id: 0 }, runValidators: true }
  ).lean<MediaAsset | null>();

  return asset ? normalizeMediaAsset(asset) : null;
}

export async function addAssetToAlbum(assetId: string, albumId: string): Promise<void> {
  await MediaAssetModel.updateOne(
    { id: assetId },
    { $addToSet: { albumIds: albumId } },
    { runValidators: true }
  );
}

export async function removeAssetFromAlbum(assetId: string, albumId: string): Promise<void> {
  await MediaAssetModel.updateOne(
    { id: assetId },
    { $pull: { albumIds: albumId, albumMemberships: { albumId } } },
    { runValidators: true }
  );
}

export async function updateMediaAssetPeople(
  id: string,
  people: MediaAssetPerson[]
): Promise<MediaAsset | null> {
  const normalizedPeople = [...people]
    .sort((left, right) =>
      left.displayName === right.displayName
        ? left.personId.localeCompare(right.personId)
        : left.displayName.localeCompare(right.displayName)
    )
    .map((person) => ({
      personId: person.personId,
      displayName: person.displayName,
      source: person.source,
      confirmedAt: person.confirmedAt ?? null
    }));

  const asset = await MediaAssetModel.findOneAndUpdate(
    { id },
    { $set: { people: normalizedPeople } },
    { returnDocument: 'after', projection: { _id: 0 }, runValidators: true }
  ).lean<MediaAsset | null>();

  return asset ? normalizeMediaAsset(asset) : null;
}

export async function addEditedAssetId(id: string, editedAssetId: string): Promise<void> {
  await MediaAssetModel.updateOne({ id }, { $addToSet: { editedAssetIds: editedAssetId } });
}

export async function setMediaAssetEditMethod(id: string, editMethod: 'ai' | 'manual'): Promise<void> {
  await MediaAssetModel.updateOne({ id }, { $set: { editMethod } });
}

export async function removePersonFromAllAssets(personId: string): Promise<number> {
  const result = await MediaAssetModel.updateMany(
    { 'people.personId': personId },
    { $pull: { people: { personId } } }
  );
  return result.modifiedCount;
}

export async function setAssetPeopleRecognitionRanAt(id: string, ranAt: string): Promise<void> {
  await MediaAssetModel.findOneAndUpdate(
    { id },
    { $set: { peopleRecognitionRanAt: ranAt } },
    { runValidators: true }
  );
}

export async function addAssetsToAlbum(assetIds: string[], albumId: string): Promise<void> {
  if (assetIds.length === 0) {
    return;
  }

  await MediaAssetModel.updateMany(
    { id: { $in: assetIds } },
    { $addToSet: { albumIds: albumId } },
    { runValidators: true }
  );
}

export async function addKeywordsToAssets(assetIds: string[], keywordIds: string[]): Promise<void> {
  const normalizedAssetIds = [...new Set(assetIds.map((assetId) => assetId.trim()).filter(Boolean))];
  const normalizedKeywordIds = [...new Set(keywordIds.map((keywordId) => keywordId.trim()).filter(Boolean))];
  if (normalizedAssetIds.length === 0 || normalizedKeywordIds.length === 0) {
    return;
  }

  await MediaAssetModel.updateMany(
    { id: { $in: normalizedAssetIds } },
    { $addToSet: { keywordIds: { $each: normalizedKeywordIds } } },
    { runValidators: true }
  );
  await recordKeywordChanges(normalizedAssetIds, normalizedKeywordIds, 'added');
}

export async function removeKeywordsFromAssets(assetIds: string[], keywordIds: string[]): Promise<void> {
  const normalizedAssetIds = [...new Set(assetIds.map((assetId) => assetId.trim()).filter(Boolean))];
  const normalizedKeywordIds = [...new Set(keywordIds.map((keywordId) => keywordId.trim()).filter(Boolean))];
  if (normalizedAssetIds.length === 0 || normalizedKeywordIds.length === 0) {
    return;
  }

  await MediaAssetModel.updateMany(
    { id: { $in: normalizedAssetIds } },
    { $pull: { keywordIds: { $in: normalizedKeywordIds } } },
    { runValidators: true }
  );
  await recordKeywordChanges(normalizedAssetIds, normalizedKeywordIds, 'removed');
}

export async function setKeywordAssignmentStatusForAssets(
  assetIds: string[],
  status: AssetKeywordAssignmentStatus | null
): Promise<void> {
  const normalizedAssetIds = [...new Set(assetIds.map((assetId) => assetId.trim()).filter(Boolean))];
  if (normalizedAssetIds.length === 0) {
    return;
  }

  await MediaAssetModel.updateMany(
    { id: { $in: normalizedAssetIds } },
    { $set: { keywordAssignmentStatus: status ?? null } },
    { runValidators: true }
  );
}

export async function removeKeywordsGlobally(keywordIds: string[]): Promise<void> {
  const normalizedKeywordIds = [...new Set(keywordIds.map((keywordId) => keywordId.trim()).filter(Boolean))];
  if (normalizedKeywordIds.length === 0) {
    return;
  }

  await MediaAssetModel.updateMany(
    { keywordIds: { $in: normalizedKeywordIds } },
    { $pull: { keywordIds: { $in: normalizedKeywordIds } } },
    { runValidators: true }
  );
}

export async function listAssetsByKeyword(keywordId: string): Promise<
  Array<
    Pick<
      MediaAsset,
      | 'id'
      | 'filename'
      | 'mediaType'
      | 'photoState'
      | 'captureDateTime'
      | 'importedAt'
      | 'albumIds'
      | 'keywordIds'
    >
  >
> {
  const assets = await MediaAssetModel.find(
    { keywordIds: keywordId },
    {
      _id: 0,
      id: 1,
      filename: 1,
      mediaType: 1,
      photoState: 1,
      captureDateTime: 1,
      importedAt: 1,
      albumIds: 1,
      keywordIds: 1
    }
  )
    .sort({ captureDateTime: -1, importedAt: -1, id: -1 })
    .lean<
      Array<
        Pick<
          MediaAsset,
          | 'id'
          | 'filename'
          | 'mediaType'
          | 'photoState'
          | 'captureDateTime'
          | 'importedAt'
          | 'albumIds'
          | 'keywordIds'
        >
      >
    >();

  return assets.map((asset) => ({
    id: asset.id,
    filename: asset.filename,
    mediaType: asset.mediaType,
    photoState: asset.photoState,
    captureDateTime: asset.captureDateTime ?? null,
    importedAt: asset.importedAt,
    albumIds: asset.albumIds ?? [],
    keywordIds: asset.keywordIds ?? []
  }));
}

export async function moveAssetsToAlbum(assetIds: string[], albumId: string): Promise<MediaAsset[]> {
  if (assetIds.length === 0) {
    return [];
  }

  const normalizedAssetIds = Array.from(
    new Set(assetIds.map((assetId) => assetId.trim()).filter((assetId) => assetId.length > 0))
  );
  const existingAssets = await findByIds(normalizedAssetIds);
  const existingAssetsById = new Map(existingAssets.map((asset) => [asset.id, asset]));

  await MediaAssetModel.bulkWrite(
    normalizedAssetIds.map((assetId) => {
      const asset = existingAssetsById.get(assetId);
      const destinationMembership =
        asset?.albumMemberships?.find((membership) => membership.albumId === albumId) ?? null;

      return {
        updateOne: {
          filter: { id: assetId },
          update: {
            $set: {
              albumIds: [albumId],
              albumMemberships: destinationMembership
                ? [
                    {
                      albumId,
                      manualSortOrdinal:
                        typeof destinationMembership.manualSortOrdinal === 'number' &&
                        Number.isFinite(destinationMembership.manualSortOrdinal)
                          ? destinationMembership.manualSortOrdinal
                          : null,
                      forceManualOrder: destinationMembership.forceManualOrder === true,
                      manualSortTime:
                        typeof destinationMembership.manualSortTime === 'number' &&
                        Number.isFinite(destinationMembership.manualSortTime)
                          ? destinationMembership.manualSortTime
                          : null
                    }
                  ]
                : []
            }
          },
          runValidators: true
        }
      };
    })
  );

  return findByIds(normalizedAssetIds);
}

export async function removeAssetsFromAlbum(assetIds: string[], albumId: string): Promise<void> {
  if (assetIds.length === 0) {
    return;
  }

  await MediaAssetModel.updateMany(
    { id: { $in: assetIds } },
    { $pull: { albumIds: albumId, albumMemberships: { albumId } } },
    { runValidators: true }
  );
}

export async function removeAlbumIdFromAllAssets(albumId: string): Promise<void> {
  await MediaAssetModel.updateMany(
    { albumIds: albumId },
    { $pull: { albumIds: albumId, albumMemberships: { albumId } } },
    { runValidators: true }
  );
}

export async function findAssetsByAlbumId(albumId: string): Promise<MediaAsset[]> {
  const assets = await MediaAssetModel.find({ albumIds: albumId }, { _id: 0 }).lean<MediaAsset[]>();
  return normalizeMediaAssets(assets);
}

export interface AlbumCaptureDateRange {
  albumId: string;
  minCaptureDateTime: string;
  maxCaptureDateTime: string;
}

/**
 * Earliest/latest captureDateTime per album, across every asset in the
 * archive regardless of what's currently loaded client-side (the browser's
 * asset list is scoped/paginated, not the full library — this must be
 * computed server-side to be correct). captureDateTime is stored as an ISO
 * 8601 UTC string, which sorts correctly lexicographically, so $min/$max
 * work directly on the string field without a $toDate conversion.
 */
export async function getAlbumCaptureDateRanges(): Promise<AlbumCaptureDateRange[]> {
  return MediaAssetModel.aggregate<AlbumCaptureDateRange>([
    { $match: { captureDateTime: { $type: 'string', $ne: '' }, albumIds: { $exists: true, $ne: [] } } },
    { $unwind: '$albumIds' },
    {
      $group: {
        _id: '$albumIds',
        minCaptureDateTime: { $min: '$captureDateTime' },
        maxCaptureDateTime: { $max: '$captureDateTime' }
      }
    },
    { $project: { _id: 0, albumId: '$_id', minCaptureDateTime: 1, maxCaptureDateTime: 1 } }
  ]);
}

export interface AlbumAssetCount {
  albumId: string;
  count: number;
}

/**
 * Non-discarded asset count per album, across the whole archive — not
 * derivable client-side since the browser's loaded asset list is scoped to
 * whatever's currently checked/viewed, not the full library (same root
 * cause as getAlbumCaptureDateRanges above). Matches the existing
 * client-side count's semantics: Discard-state assets are excluded. An
 * album with no matching assets simply has no row here — callers should
 * treat a missing albumId as a count of 0.
 */
export async function getAlbumAssetCounts(): Promise<AlbumAssetCount[]> {
  return MediaAssetModel.aggregate<AlbumAssetCount>([
    { $match: { photoState: { $ne: PhotoState.Discard }, albumIds: { $exists: true, $ne: [] } } },
    { $unwind: '$albumIds' },
    { $group: { _id: '$albumIds', count: { $sum: 1 } } },
    { $project: { _id: 0, albumId: '$_id', count: 1 } }
  ]);
}

/**
 * Persist virtual sort times computed by the placement service. Sets
 * forceManualOrder on each placed membership; other membership fields are
 * preserved.
 */
export async function applyAlbumPlacementUpdates(
  albumId: string,
  updates: Array<{ assetId: string; manualSortTime: number }>
): Promise<MediaAsset[]> {
  if (updates.length === 0) {
    return [];
  }

  const assetIds = updates.map((update) => update.assetId);
  const assets = await findByIds(assetIds);
  const assetsById = new Map(assets.map((asset) => [asset.id, asset]));

  await MediaAssetModel.bulkWrite(
    updates.map((update) => {
      const asset = assetsById.get(update.assetId);
      const otherMemberships = (asset?.albumMemberships ?? []).filter(
        (membership) => membership.albumId !== albumId
      );
      const currentMembership = asset?.albumMemberships?.find(
        (membership) => membership.albumId === albumId
      );
      return {
        updateOne: {
          filter: { id: update.assetId },
          update: {
            $set: {
              albumMemberships: [
                ...otherMemberships,
                {
                  albumId,
                  manualSortOrdinal: currentMembership?.manualSortOrdinal ?? null,
                  forceManualOrder: true,
                  manualSortTime: update.manualSortTime
                }
              ]
            }
          },
          runValidators: true
        }
      };
    }),
    { ordered: false }
  );

  return findByIds(assetIds);
}

/**
 * Toggle ordering mode for one or more assets in an album. Switching to manual
 * pins each photo at its current effective position (its capture time when it
 * has one, otherwise after everything timed in the album), so the toggle never
 * visibly moves the photo. Switching back to capture time preserves
 * manualSortTime so a later re-toggle resumes the same manual position.
 */
export async function updateAlbumMembershipOrderingMode(
  albumId: string,
  assetIds: string[],
  forceManualOrder: boolean
): Promise<MediaAsset[]> {
  const assets = await findByIds(assetIds);
  if (assets.length === 0) {
    return [];
  }

  let nextOpenEndTime: number | null = null;
  if (forceManualOrder) {
    const albumAssets = await findAssetsByAlbumId(albumId);
    const maxEffectiveTime = albumAssets.reduce<number | null>((max, albumAsset) => {
      const time = getEffectiveAlbumSortTime(albumAsset, albumId);
      return time !== null && (max === null || time > max) ? time : max;
    }, null);
    nextOpenEndTime = (maxEffectiveTime ?? Date.now()) + 1000;
  }

  await MediaAssetModel.bulkWrite(
    assets.map((asset) => {
      const otherMemberships = (asset.albumMemberships ?? []).filter(
        (membership) => membership.albumId !== albumId
      );
      const currentMembership = asset.albumMemberships?.find(
        (membership) => membership.albumId === albumId
      );

      let nextManualSortTime = currentMembership?.manualSortTime ?? null;
      if (forceManualOrder && nextManualSortTime === null) {
        const captureTime = hasUsableCaptureDateTime(asset.captureDateTime)
          ? new Date(asset.captureDateTime as string).getTime()
          : null;
        if (captureTime !== null) {
          nextManualSortTime = captureTime;
        } else if (nextOpenEndTime !== null) {
          nextManualSortTime = nextOpenEndTime;
          nextOpenEndTime += 1000;
        }
      }

      return {
        updateOne: {
          filter: { id: asset.id },
          update: {
            $set: {
              albumMemberships: [
                ...otherMemberships,
                {
                  albumId,
                  manualSortOrdinal: currentMembership?.manualSortOrdinal ?? null,
                  forceManualOrder,
                  manualSortTime: nextManualSortTime
                }
              ]
            }
          },
          runValidators: true
        }
      };
    }),
    { ordered: false }
  );

  return findByIds(assetIds);
}

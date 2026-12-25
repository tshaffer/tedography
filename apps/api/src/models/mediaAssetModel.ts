import { MediaType, PhotoState, assetLocationDisplayModes, type MediaAsset } from '@tedography/domain';
import mongoose, { type Model, Schema } from 'mongoose';

const displayStorageTypes = ['archive-root', 'derived-root'] as const;
const thumbnailStorageTypes = ['derived-root'] as const;

const mediaAssetSchema = new Schema<MediaAsset>(
  {
    id: { type: String, required: true, unique: true, index: true, trim: true },
    filename: { type: String, required: true, trim: true },
    mediaType: { type: String, required: true, enum: Object.values(MediaType) },
    photoState: { type: String, required: true, enum: Object.values(PhotoState) },
    captureDateTime: { type: String, required: false, trim: true },
    captureDateTimeSource: {
      type: String,
      required: false,
      enum: ['exif-original', 'exif-weak', 'changed-after-import', 'manual', 'none'],
      default: null
    },
    exifCaptureDateTime: { type: String, required: false, trim: true },
    cameraMake: { type: String, required: false, trim: true },
    cameraModel: { type: String, required: false, trim: true },
    captureDateTimeMarkedWrong: { type: Boolean, required: false },
    width: { type: Number, required: false },
    height: { type: Number, required: false },
    locationLabel: { type: String, required: false, trim: true },
    locationLatitude: { type: Number, required: false },
    locationLongitude: { type: Number, required: false },
    city: { type: String, required: false, trim: true },
    state: { type: String, required: false, trim: true },
    country: { type: String, required: false, trim: true },
    locationSource: {
      type: String,
      required: false,
      enum: ['exif', 'manual', 'inherited', 'none'],
      default: null
    },
    placeName: { type: String, required: false, trim: true, default: null },
    locationDisplayMode: {
      type: String,
      required: false,
      enum: [...assetLocationDisplayModes, null],
      default: null
    },
    customLocationLabel: { type: String, required: false, trim: true, default: null },
    importedAt: { type: String, required: true, trim: true },
    originalStorageRootId: { type: String, required: true, trim: true },
    originalArchivePath: { type: String, required: true, trim: true },
    originalFileSizeBytes: { type: Number, required: true },
    originalContentHash: { type: String, required: true, trim: true },
    originalFileFormat: { type: String, required: true, trim: true },
    displayStorageType: {
      type: String,
      required: true,
      enum: displayStorageTypes
    },
    displayStorageRootId: { type: String, required: false, trim: true },
    displayArchivePath: { type: String, required: false, trim: true },
    displayDerivedPath: { type: String, required: false, trim: true },
    displayFileFormat: { type: String, required: true, trim: true },
    displaySource: { type: String, required: false, enum: ['supplied', null], default: undefined },
    displayContentHash: { type: String, required: false, trim: true },
    rawOriginal: { type: Schema.Types.Mixed, required: false, default: undefined },
    displayVersions: { type: [Schema.Types.Mixed], required: false, default: undefined },
    externalSourceId: { type: String, required: false, trim: true },
    cameraRole: { type: String, required: false, enum: ['scanner', null], default: undefined },
    thumbnailStorageType: {
      type: String,
      required: false,
      enum: thumbnailStorageTypes
    },
    thumbnailDerivedPath: { type: String, required: false, trim: true },
    thumbnailFileFormat: { type: String, required: false, trim: true },
    thumbnailUrl: { type: String, required: false, trim: true },
    linkedAudioStorageRootId: { type: String, required: false, trim: true, default: null },
    linkedAudioArchivePath: { type: String, required: false, trim: true, default: null },
    linkedAudioFileFormat: { type: String, required: false, trim: true, default: null },
    linkedAudioDurationSeconds: { type: Number, required: false, default: null },
    albumIds: {
      type: [String],
      required: true,
      default: []
    },
    keywordIds: {
      type: [String],
      required: true,
      default: []
    },
    keywordAssignmentStatus: {
      type: String,
      required: false,
      enum: ['not-started', 'in-progress', 'complete'],
      default: null
    },
    albumMemberships: {
      type: [
        new Schema(
          {
            albumId: { type: String, required: true, trim: true },
            manualSortOrdinal: { type: Number, required: false },
            forceManualOrder: { type: Boolean, required: false },
            manualSortTime: { type: Number, required: false }
          },
          { _id: false }
        )
      ],
      required: false,
      default: []
    },
    sourceAssetId: { type: String, required: false, trim: true, default: null },
    editMethod: { type: String, required: false, enum: ['ai', 'manual'] },
    editedAssetIds: { type: [String], required: false, default: [] },
    rating: { type: Number, required: false, min: 0, max: 5, default: null },
    peopleRecognitionRanAt: { type: String, required: false, trim: true },
    people: {
      type: [
        new Schema(
          {
            personId: { type: String, required: true, trim: true },
            displayName: { type: String, required: true, trim: true },
            source: {
              type: String,
              required: true,
              enum: ['confirmed-face-detection', 'imported-shafferography', 'manual-asset-tag']
            },
            confirmedAt: { type: String, required: false, trim: true }
          },
          { _id: false }
        )
      ],
      required: true,
      default: []
    }
  },
  {
    collection: 'mediaAssets',
    versionKey: false,
    timestamps: true,
    strict: true,
    minimize: false
  }
);

mediaAssetSchema.index({ originalStorageRootId: 1, originalArchivePath: 1 }, { unique: true });
mediaAssetSchema.index({ originalContentHash: 1 });
mediaAssetSchema.index({ albumIds: 1 });
mediaAssetSchema.index({ keywordIds: 1 });

export const MediaAssetModel: Model<MediaAsset> =
  (mongoose.models.MediaAsset as Model<MediaAsset> | undefined) ??
  mongoose.model<MediaAsset>('MediaAsset', mediaAssetSchema);

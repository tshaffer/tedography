import type { AssetLocationDisplayMode, CaptureDateTimeSource, LocationSource, MediaAsset } from '@tedography/domain';
import { classifyExtractedCaptureDate } from '../import/captureProvenance.js';
import type { ExtractedImportMetadata } from '../import/exifMetadata.js';

export type EditedFileMetadata = Pick<
  ExtractedImportMetadata,
  | 'captureDateTime'
  | 'captureDateTimeTag'
  | 'cameraMake'
  | 'cameraModel'
  | 'locationLabel'
  | 'locationLatitude'
  | 'locationLongitude'
  | 'city'
  | 'state'
  | 'country'
>;

export type EditSourceAsset = Pick<
  MediaAsset,
  | 'captureDateTime'
  | 'captureDateTimeSource'
  | 'captureDateTimeMarkedWrong'
  | 'cameraRole'
  | 'displaySource'
  | 'locationLabel'
  | 'locationLatitude'
  | 'locationLongitude'
  | 'city'
  | 'state'
  | 'country'
  | 'locationSource'
  | 'placeName'
  | 'locationDisplayMode'
  | 'customLocationLabel'
>;

export interface InheritedEditMetadata {
  captureDateTime: Date | null;
  captureDateTimeSource: CaptureDateTimeSource | null;
  /** Only set when inherited from the source; otherwise left to the default. */
  captureDateTimeMarkedWrong?: boolean;
  locationLabel: string | null;
  locationLatitude: number | null;
  locationLongitude: number | null;
  city: string | null;
  state: string | null;
  country: string | null;
  /** The remaining location fields are only set when the source's location is kept whole. */
  locationSource?: LocationSource | null;
  placeName?: string | null;
  locationDisplayMode?: AssetLocationDisplayMode | null;
  customLocationLabel?: string | null;
}

/**
 * The source's camera clock can't be trusted: a scanner (SlideScan) or a date
 * the user has flagged as wrong. Its edited copies carry the same bad EXIF date.
 */
function sourceClockIsUnreliable(source: EditSourceAsset): boolean {
  return source.cameraRole === 'scanner' || source.displaySource === 'supplied' || source.captureDateTimeMarkedWrong === true;
}

/**
 * True when the source's capture date was established in Tedography rather than
 * read from its file, so an edited file's EXIF date must not replace it. This
 * includes an unknown date on a scanned slide: unknown stays unknown.
 */
export function sourceCaptureDateIsEstablished(source: EditSourceAsset): boolean {
  return source.captureDateTimeSource === 'manual' || sourceClockIsUnreliable(source);
}

/** Same idea for location: set by hand, inherited from a sibling, or a scan. */
export function sourceLocationIsEstablished(source: EditSourceAsset): boolean {
  return source.locationSource === 'manual' || source.locationSource === 'inherited' || sourceClockIsUnreliable(source);
}

/**
 * The edited file says when the photo was taken, not just when a file was made.
 * Photoshop writes the day of the edit as the creation date, so only
 * DateTimeOriginal counts here, even in a file that names a camera.
 */
function hasOriginalCaptureDate(edited: EditedFileMetadata): boolean {
  return edited.captureDateTimeTag === 'DateTimeOriginal' || edited.captureDateTimeTag === 'SubSecDateTimeOriginal';
}

function toDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Decides the capture date and location of an asset imported from the Edit
 * Queue. By default the edited file's EXIF wins and the source fills the gaps
 * (Lightroom keeps the original's EXIF, and a date fixed there is intentional).
 * A date that may only be the day of the edit never replaces the source's.
 * When the source's date or location was established in Tedography (a manual
 * date or location, a sibling-inherited location, a scanner's camera clock, a
 * date marked wrong) the source's values are kept as they are.
 */
export function resolveEditedAssetMetadata(source: EditSourceAsset, edited: EditedFileMetadata): InheritedEditMetadata {
  const sourceCaptureDateTime = toDate(source.captureDateTime);

  const editedDate = hasOriginalCaptureDate(edited) || !sourceCaptureDateTime ? edited.captureDateTime : null;

  const date: Pick<InheritedEditMetadata, 'captureDateTime' | 'captureDateTimeSource' | 'captureDateTimeMarkedWrong'> =
    sourceCaptureDateIsEstablished(source)
      ? {
          captureDateTime: sourceCaptureDateTime,
          captureDateTimeSource: source.captureDateTimeSource ?? (sourceCaptureDateTime ? null : 'none'),
          ...(source.captureDateTimeMarkedWrong === true ? { captureDateTimeMarkedWrong: true } : {})
        }
      : {
          captureDateTime: editedDate ?? sourceCaptureDateTime,
          // Edited files often have stripped EXIF; when the date is inherited from
          // the source asset, inherit its provenance too.
          captureDateTimeSource: editedDate
            ? classifyExtractedCaptureDate(edited)
            : (source.captureDateTimeSource ?? null)
        };

  if (sourceLocationIsEstablished(source)) {
    return {
      ...date,
      locationLabel: source.locationLabel ?? null,
      locationLatitude: source.locationLatitude ?? null,
      locationLongitude: source.locationLongitude ?? null,
      city: source.city ?? null,
      state: source.state ?? null,
      country: source.country ?? null,
      locationSource: source.locationSource ?? 'none',
      placeName: source.placeName ?? null,
      locationDisplayMode: source.locationDisplayMode ?? null,
      customLocationLabel: source.customLocationLabel ?? null
    };
  }

  const locationLatitude = edited.locationLatitude ?? source.locationLatitude ?? null;
  const locationLongitude = edited.locationLongitude ?? source.locationLongitude ?? null;
  const hasCoordinates = locationLatitude != null;
  return {
    ...date,
    locationLatitude,
    locationLongitude,
    locationLabel: hasCoordinates ? (edited.locationLabel ?? source.locationLabel ?? null) : null,
    city: hasCoordinates ? (edited.city ?? source.city ?? null) : null,
    state: hasCoordinates ? (edited.state ?? source.state ?? null) : null,
    country: hasCoordinates ? (edited.country ?? source.country ?? null) : null
  };
}

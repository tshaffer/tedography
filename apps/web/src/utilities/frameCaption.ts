import type { FrameShowPhotoInput, MediaAsset } from '@tedography/domain';

/** The date for a photo's caption on the frame, such as "June 4, 2019". */
export function frameCaptionDate(
  asset: Pick<MediaAsset, 'captureDateTime' | 'captureDateTimeMarkedWrong'>
): string | undefined {
  if (!asset.captureDateTime || asset.captureDateTimeMarkedWrong) return undefined;
  const date = new Date(asset.captureDateTime);
  if (Number.isNaN(date.getTime())) return undefined;
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

/** A photo as the frame needs it, with its caption. */
export function framePhotoInput(
  asset: Pick<MediaAsset, 'id' | 'captureDateTime' | 'captureDateTimeMarkedWrong'>,
  place: string | null
): FrameShowPhotoInput {
  const date = frameCaptionDate(asset);
  return { assetId: asset.id, ...(date ? { date } : {}), ...(place ? { place } : {}) };
}

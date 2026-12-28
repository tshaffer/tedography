import { MediaType, type MediaAsset } from '@tedography/domain';

/** Search's RAW File choices. A NEF is either a photo's own original or a RAW file attached to it. */
export type NefFilter = 'any' | 'has' | 'imported' | 'attached' | 'none';

export const nefFilterOptions: ReadonlyArray<{ value: NefFilter; label: string }> = [
  { value: 'any', label: 'Any' },
  { value: 'has', label: 'Has a NEF' },
  { value: 'imported', label: 'Imported NEF' },
  { value: 'attached', label: 'Attached NEF' },
  { value: 'none', label: 'No NEF (could take one)' }
];

export function parseNefFilter(value: string | null): NefFilter {
  return nefFilterOptions.find((option) => option.value === value)?.value ?? 'any';
}

type NefAsset = Pick<MediaAsset, 'mediaType' | 'originalFileFormat' | 'rawOriginal' | 'cameraRole' | 'displaySource'>;

export function matchesNefFilter(asset: NefAsset, filter: NefFilter): boolean {
  const format = (asset.originalFileFormat ?? '').toLowerCase();
  const imported = format === 'nef';
  const attached = Boolean(asset.rawOriginal);
  switch (filter) {
    case 'any':
      return true;
    case 'has':
      return imported || attached;
    case 'imported':
      return imported;
    case 'attached':
      return attached;
    case 'none':
      // The photos a NEF could be attached to: the same rule as the API's canTakeNef.
      return (
        asset.mediaType === MediaType.Photo &&
        asset.cameraRole !== 'scanner' &&
        asset.displaySource !== 'supplied' &&
        !attached &&
        !['nef', 'arw', 'dng', 'heic'].includes(format)
      );
  }
}

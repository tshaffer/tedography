import { MediaType, type MediaAsset } from '@tedography/domain';
import type { PhotoBridgeBadgeSets } from '../components/photoBridge/usePhotoBridgeBadges';

/** Search's PhotoBridge choices. They follow the thumbnail badges, whether or not those are shown. */
export type PhotoBridgeFilter = 'any' | 'edited' | 'waiting' | 'none';

export const photoBridgeFilterOptions: ReadonlyArray<{ value: PhotoBridgeFilter; label: string }> = [
  { value: 'any', label: 'Any' },
  { value: 'edited', label: 'Edited' },
  { value: 'waiting', label: 'Waiting' },
  { value: 'none', label: 'Not edited' }
];

export function parsePhotoBridgeFilter(value: string | null): PhotoBridgeFilter {
  return photoBridgeFilterOptions.find((option) => option.value === value)?.value ?? 'any';
}

export function matchesPhotoBridgeFilter(asset: Pick<MediaAsset, 'id' | 'mediaType'>, filter: PhotoBridgeFilter, badges: PhotoBridgeBadgeSets): boolean {
  if (filter === 'any') return true;
  // Not known yet: finding nothing is better than calling every photo unedited.
  if (badges.status !== 'loaded') return false;
  switch (filter) {
    case 'edited':
      return badges.edited.has(asset.id);
    case 'waiting':
      return badges.ready.has(asset.id);
    case 'none':
      return asset.mediaType === MediaType.Photo && !badges.edited.has(asset.id) && !badges.ready.has(asset.id);
  }
}

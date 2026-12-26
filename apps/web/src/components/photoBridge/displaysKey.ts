import type { MediaAsset } from '@tedography/domain';

type Shown = Pick<MediaAsset, 'id' | 'sourceAssetId' | 'displaySource' | 'displayContentHash'>;

/** Changes only when an edit is added, removed or replaced, not when photos are rated, tagged or moved. */
export function displaysKey(assets: Shown[]): string {
  return assets
    .filter((a) => a.sourceAssetId || a.displaySource === 'supplied')
    .map((a) => `${a.id}:${a.displayContentHash ?? ''}`)
    .sort()
    .join(',');
}

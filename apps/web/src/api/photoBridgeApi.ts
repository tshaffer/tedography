import type { PhotoBridgeBadges } from '@tedography/domain';

export async function getPhotoBridgeBadges(): Promise<PhotoBridgeBadges> {
  const response = await fetch('/api/photobridge/badges', { cache: 'no-store' });
  if (!response.ok) throw new Error(`Request failed with status ${response.status}`);
  return (await response.json()) as PhotoBridgeBadges;
}

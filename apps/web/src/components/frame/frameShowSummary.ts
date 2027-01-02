import type { FrameShowSummary } from '@tedography/domain';

export const photoCount = (count: number): string => `${count} photo${count === 1 ? '' : 's'}`;
export const videoCount = (count: number): string => `${count} video${count === 1 ? '' : 's'}`;

/** Such as "43 photos · 5 seconds each · shuffled · links". */
export function describeFrameShow(show: FrameShowSummary): string {
  return [
    photoCount(show.photoCount),
    `${show.secondsPerPhoto} second${show.secondsPerPhoto === 1 ? '' : 's'} each`,
    ...(show.shuffle ? ['shuffled'] : []),
    ...(show.captions ? ['captions'] : []),
    show.links ? 'links' : 'copies'
  ].join(' · ');
}

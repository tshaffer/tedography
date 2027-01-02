import type { FrameShowSummary } from '@tedography/domain';

/** Such as "43 photos · 5 seconds each · shuffled · links". */
export function describeFrameShow(show: FrameShowSummary): string {
  return [
    `${show.photoCount} photo${show.photoCount === 1 ? '' : 's'}`,
    `${show.secondsPerPhoto} second${show.secondsPerPhoto === 1 ? '' : 's'} each`,
    ...(show.shuffle ? ['shuffled'] : []),
    ...(show.captions ? ['captions'] : []),
    show.links ? 'links' : 'copies'
  ].join(' · ');
}

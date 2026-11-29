import { buildEditLookupMatchers, matchesFilename, matchesText } from '@tedography/shared';

export interface FindableQueueEntry {
  assetId: string;
  filename: string;
  workingFilename: string | null;
  albumPath: string | null;
  note: string;
}

/**
 * Asset ids of the queue entries matching the search text, in queue order. Uses
 * the same pattern rules as Find in Queue & History.
 */
export function findQueueMatches(entries: FindableQueueEntry[], query: string): string[] {
  const matchers = buildEditLookupMatchers(query);
  if (!matchers) return [];
  return entries
    .filter(
      (entry) =>
        matchesFilename(matchers, entry.filename) ||
        (entry.workingFilename != null && matchesFilename(matchers, entry.workingFilename)) ||
        (entry.albumPath != null && matchesText(matchers, entry.albumPath)) ||
        (entry.note !== '' && matchesText(matchers, entry.note))
    )
    .map((entry) => entry.assetId);
}

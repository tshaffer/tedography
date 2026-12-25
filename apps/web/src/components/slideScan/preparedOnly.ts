import type { SlideScanEditInfo } from '@tedography/domain';

/**
 * The slide has been prepared (Prepare for PhotoBridge, Prepare RAW for Lightroom
 * or Edit RAW) and nothing edited yet: the only new files are the working RAW and
 * its sidecar, still as SlideScan wrote them. Any other new file is an edit.
 */
export function preparedOnly(info: Pick<SlideScanEditInfo, 'pending' | 'psds' | 'rawEdit'>): boolean {
  const { pending, psds, rawEdit } = info;
  if (!rawEdit || rawEdit.edited || psds.length > 0 || pending.length === 0) return false;
  return pending.every((f) => f.kind === 'work' && (f.path === rawEdit.arwPath || f.path === rawEdit.xmpPath));
}

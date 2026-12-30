import { isPhotoBridgeFile } from '@tedography/domain';
import type { ExportItemResult } from '../../api/editQueueApi.js';

/** PhotoBridge's limit for one batch. */
export const MAX_BATCH = 20;

const stemOf = (filename: string): string => filename.replace(/\.[^.]+$/, '');

export interface ChatGptRequest {
  /** What to tell ChatGPT: one request, or several when there are more photos than a batch holds. None when PhotoBridge can edit none of them. */
  requests: string[];
  count: number;
  /** Exported photos in a format PhotoBridge can't edit. */
  unsupported: string[];
}

/** Why there is nothing to copy for ChatGPT, when PhotoBridge can edit none of the exported photos. */
export function cannotEditMessage({ requests, unsupported }: ChatGptRequest): string | null {
  if (requests.length > 0 || unsupported.length === 0) return null;
  const types = new Set(unsupported.map((name) => (/\.([^.]+)$/.exec(name)?.[1] ?? '').toUpperCase()));
  const type = types.size === 1 ? [...types][0] : '';
  const what = `${unsupported.length === 1 ? 'this' : 'these'}${type ? ` ${type}` : ''} photo${unsupported.length === 1 ? '' : 's'}`;
  return `PhotoBridge can’t edit ${what}. Of digital photos, it edits HEIC, JPEG, TIFF and Nikon NEF files.`;
}

/**
 * What to tell ChatGPT about the photos that are in the export folder: exactly these, whatever
 * else is waiting there. A photo that shares its name with another exported photo, in this
 * export or an earlier one, is given by its working name.
 */
export function chatGptRequest(results: ExportItemResult[]): ChatGptRequest {
  const inFolder = results.filter((r) => r.status === 'exported' || r.status === 'alreadyExported');
  const usable = inFolder.filter((r) => isPhotoBridgeFile(r.filename));
  const stems = usable.map((r) => stemOf(r.filename));
  const names = usable.map((r, i) =>
    (r.nameShared || stems.filter((s) => s.toLowerCase() === stems[i]!.toLowerCase()).length > 1) && r.exportedFilename
      ? stemOf(r.exportedFilename)
      : stems[i]!
  );
  const requests: string[] = [];
  for (let i = 0; i < names.length; i += MAX_BATCH) {
    const part = names.slice(i, i + MAX_BATCH);
    requests.push(part.length === 1 ? `Edit ${part[0]}` : `Edit these photos as a batch: ${part.join(', ')}`);
  }
  return { requests, count: names.length, unsupported: inFolder.filter((r) => !usable.includes(r)).map((r) => r.filename) };
}

/** An export repeated for some of the photos, put back among the results of the whole export. */
export function mergeResults(earlier: ExportItemResult[] | null, latest: ExportItemResult[]): ExportItemResult[] {
  if (!earlier) return latest;
  const byId = new Map(latest.map((r) => [r.assetId, r]));
  return [...earlier.map((r) => byId.get(r.assetId) ?? r), ...latest.filter((r) => !earlier.some((e) => e.assetId === r.assetId))];
}

/** What the export did, in a sentence or two. */
export function exportNotice(results: ExportItemResult[], exportPath: string): string {
  const n = (status: ExportItemResult['status']): number => results.filter((r) => r.status === status).length;
  const sentences: string[] = [];
  const exported = n('exported');
  const already = n('alreadyExported');
  if (exported > 0) sentences.push(`${exported} photo${exported !== 1 ? 's' : ''} copied to ${exportPath} and linked.`);
  if (already > 0) {
    sentences.push(already === 1 ? '1 photo linked. Its existing working copy was left untouched.' : `${already} photos linked. Their existing working copies were left untouched.`);
  }
  const problems: string[] = [];
  if (n('previouslyExported') > 0) problems.push(`${n('previouslyExported')} exported before but not found`);
  if (n('conflict') > 0) problems.push(`${n('conflict')} filename conflict${n('conflict') !== 1 ? 's' : ''}`);
  if (n('failed') > 0) problems.push(`${n('failed')} failed`);
  if (problems.length > 0) sentences.push(`Needs attention: ${problems.join(', ')}.`);
  return sentences.join(' ');
}

import type { ExportItemResult } from '../../api/editQueueApi.js';

/** The kinds of digital photo PhotoBridge can edit. */
const PHOTOBRIDGE_FORMATS = /\.(heic|heif|nef)$/i;
/** PhotoBridge's limit for one batch. */
export const MAX_BATCH = 20;

const stemOf = (filename: string): string => filename.replace(/\.[^.]+$/, '');

export interface ChatGptRequest {
  /** What to tell ChatGPT, or null when PhotoBridge can edit none of the photos. */
  request: string | null;
  count: number;
  /** Exported photos in a format PhotoBridge can't edit. */
  unsupported: string[];
}

/** Why there is nothing to copy for ChatGPT, when PhotoBridge can edit none of the exported photos. */
export function cannotEditMessage({ request, unsupported }: ChatGptRequest): string | null {
  if (request || unsupported.length === 0) return null;
  const types = new Set(unsupported.map((name) => {
    const ext = (/\.([^.]+)$/.exec(name)?.[1] ?? '').toUpperCase();
    return ext === 'JPG' ? 'JPEG' : ext === 'TIF' ? 'TIFF' : ext;
  }));
  const type = types.size === 1 ? [...types][0] : '';
  const what = `${unsupported.length === 1 ? 'this' : 'these'}${type ? ` ${type}` : ''} photo${unsupported.length === 1 ? '' : 's'}`;
  return `PhotoBridge can’t edit ${what}. Of digital photos, it edits only HEIC and Nikon NEF files.`;
}

/** What to tell ChatGPT about the photos that are in the export folder. Photos sharing a name are given by their working name. */
export function chatGptRequest(results: ExportItemResult[]): ChatGptRequest {
  const inFolder = results.filter((r) => r.status === 'exported' || r.status === 'alreadyExported');
  const usable = inFolder.filter((r) => PHOTOBRIDGE_FORMATS.test(r.filename));
  const stems = usable.map((r) => stemOf(r.filename));
  const names = usable.map((r, i) =>
    stems.filter((s) => s.toLowerCase() === stems[i]!.toLowerCase()).length > 1 && r.exportedFilename ? stemOf(r.exportedFilename) : stems[i]!
  );
  return {
    request: names.length === 0 ? null : names.length === 1 ? `Edit ${names[0]}` : `Edit these photos as a batch: ${names.join(', ')}`,
    count: names.length,
    unsupported: inFolder.filter((r) => !usable.includes(r)).map((r) => r.filename)
  };
}

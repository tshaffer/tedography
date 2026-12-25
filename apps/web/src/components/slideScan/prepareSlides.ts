import type { SlideScanOpenResponse } from '@tedography/domain';

export interface SlideToPrepare {
  id: string;
  filename: string;
}

export type PreparedSlide =
  | { outcome: 'ready'; id: string; name: string }
  | { outcome: 'edited'; id: string; name: string }
  | { outcome: 'failed'; id: string; name: string; problem: string };

/** What the Inspector's button prepares: all the selected slides if this one is among them, else this one. */
export function slidesToPrepare(asset: SlideToPrepare, selected: SlideToPrepare[]): SlideToPrepare[] {
  return selected.some((s) => s.id === asset.id) ? selected : [{ id: asset.id, filename: asset.filename }];
}

const stemOf = (file: string): string => (file.split('/').pop() ?? file).replace(/\.[^.]+$/, '');

/** "T001/DSC02595" from …/Hand Edits/T001/work/DSC02595.ARW: numbers repeat between batches, so ChatGPT gets both. */
export function slideName(arwPath: string): string {
  const parts = arwPath.split('/');
  const work = parts.length - 2;
  return parts[work] === 'work' && parts[work - 1] ? `${parts[work - 1]}/${stemOf(arwPath)}` : stemOf(arwPath);
}

/**
 * Prepares the slides for PhotoBridge one after another (SlideScan does one at a
 * time). A slide that can't be prepared is reported and the rest go on.
 */
export async function prepareSlides(
  slides: SlideToPrepare[],
  prepare: (assetId: string) => Promise<SlideScanOpenResponse>,
  onProgress: (done: PreparedSlide[]) => void = () => undefined,
  stopped: () => boolean = () => false
): Promise<PreparedSlide[]> {
  const done: PreparedSlide[] = [];
  for (const slide of slides) {
    if (stopped()) break;
    try {
      const r = await prepare(slide.id);
      // 'kept': the sidecar already holds saved RAW settings, and PhotoBridge starts only from an untouched one.
      done.push({ outcome: r.sidecar === 'kept' ? 'edited' : 'ready', id: slide.id, name: slideName(r.path) });
    } catch (error) {
      done.push({ outcome: 'failed', id: slide.id, name: stemOf(slide.filename), problem: error instanceof Error ? error.message : 'It could not be prepared.' });
    }
    onProgress([...done]);
  }
  return done;
}

/** What to tell ChatGPT about the slides that are ready. */
export function batchRequest(done: PreparedSlide[]): string | null {
  const names = done.filter((d) => d.outcome === 'ready').map((d) => d.name);
  if (names.length === 0) return null;
  return names.length === 1 ? `Edit ${names[0]}` : `Edit these slides as a batch: ${names.join(', ')}`;
}

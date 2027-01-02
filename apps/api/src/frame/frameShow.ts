import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import {
  FRAME_SECONDS_PER_PHOTO,
  MediaType,
  type FrameSendJob,
  type FrameSendRequest,
  type FrameShowPhotoInput,
  type MediaAsset
} from '@tedography/domain';

/**
 * Builds a `.tedframe` show for the Tedography Frame app and opens it there.
 * The package format is shared with that app: see Docs/FRAME_APP_DESIGN.md.
 */

const FORMAT_VERSION = 1;
// Version 2 is the same, but each `file` is the full path of a photo outside the package.
const LINKED_FORMAT_VERSION = 2;
const MAX_PIXELS = 3840;
const JPEG_QUALITY = 90;
const COPIES_AT_ONCE = 4;
const FINISHED_JOBS_KEPT = 20;

export interface FrameDeps {
  // TEDOGRAPHY_FRAME_OUTBOX; null means the feature is off.
  outbox: string | null;
  findAssets: (ids: string[]) => Promise<MediaAsset[]>;
  displayPath: (asset: MediaAsset) => string;
  openShow: (packagePath: string) => Promise<void>;
}

export class FrameError extends Error {
  constructor(
    readonly code: 'DISABLED' | 'INVALID_INPUT' | 'BUSY',
    message: string
  ) {
    super(message);
  }
}

const jobs = new Map<string, FrameSendJob>();

export function getFrameJob(id: string): FrameSendJob | null {
  return jobs.get(id) ?? null;
}

const text = (value: unknown): string | undefined => {
  const trimmed = typeof value === 'string' ? value.trim().slice(0, 200) : '';
  return trimmed.length > 0 ? trimmed : undefined;
};

export function parseFrameSendRequest(body: unknown): FrameSendRequest {
  const input = (body ?? {}) as Partial<Record<keyof FrameSendRequest, unknown>>;
  const name = text(input.name);
  if (!name) throw new FrameError('INVALID_INPUT', 'Give the show a name');
  const seconds = FRAME_SECONDS_PER_PHOTO.find((choice) => choice === input.secondsPerPhoto);
  if (!seconds) throw new FrameError('INVALID_INPUT', 'Choose one of the listed times per photo');
  if (!Array.isArray(input.photos) || input.photos.length === 0) {
    throw new FrameError('INVALID_INPUT', 'Choose some photos to send');
  }

  const captions = input.captions === true;
  const photos = input.photos.map((photo: Partial<FrameShowPhotoInput> | null): FrameShowPhotoInput => {
    const assetId = text(photo?.assetId);
    if (!assetId) throw new FrameError('INVALID_INPUT', 'Every photo needs an asset ID');
    const date = captions ? text(photo?.date) : undefined;
    const place = captions ? text(photo?.place) : undefined;
    return { assetId, ...(date ? { date } : {}), ...(place ? { place } : {}) };
  });
  return { name, secondsPerPhoto: seconds, shuffle: input.shuffle === true, captions, links: input.links === true, photos };
}

/** Starts a send and returns its job; the work carries on after the request ends. */
export function startFrameSend(deps: FrameDeps, request: FrameSendRequest): { job: FrameSendJob; finished: Promise<void> } {
  const { outbox } = deps;
  if (!outbox) throw new FrameError('DISABLED', 'Sending to the frame is not set up (TEDOGRAPHY_FRAME_OUTBOX)');
  if ([...jobs.values()].some((other) => other.status === 'working')) {
    throw new FrameError('BUSY', 'Another show is being sent. Try again when it finishes.');
  }

  const job: FrameSendJob = {
    id: randomUUID(),
    name: request.name,
    status: 'working',
    done: 0,
    total: request.photos.length,
    skippedVideos: 0,
    problem: null
  };
  for (const id of [...jobs.keys()].slice(0, Math.max(0, jobs.size - FINISHED_JOBS_KEPT + 1))) jobs.delete(id);
  jobs.set(job.id, job);

  const finished = send(deps, outbox, request, job).catch((error: unknown) => {
    job.status = 'failed';
    job.problem = error instanceof Error ? error.message : String(error);
  });
  return { job, finished };
}

async function send(deps: FrameDeps, outbox: string, request: FrameSendRequest, job: FrameSendJob): Promise<void> {
  const photos = await findPhotos(deps, request, job);
  job.total = photos.length;

  await fs.mkdir(outbox, { recursive: true });
  const partial = path.join(outbox, `.${job.id}.partial`);
  try {
    await fs.mkdir(partial);
    const files = request.links ? photos.map((photo) => photo.source) : await copyPhotos(photos, partial, job);
    job.done = photos.length;

    const manifest = {
      formatVersion: request.links ? LINKED_FORMAT_VERSION : FORMAT_VERSION,
      showId: job.id,
      name: request.name,
      createdAt: new Date().toISOString(),
      settings: {
        secondsPerPhoto: request.secondsPerPhoto,
        shuffle: request.shuffle,
        loop: true,
        captions: request.captions
      },
      photos: photos.map(({ date, place }, index) => ({
        file: files[index]!,
        ...(date ? { date } : {}),
        ...(place ? { place } : {})
      }))
    };
    await fs.writeFile(path.join(partial, 'show.json'), `${JSON.stringify(manifest, null, 2)}\n`);

    const finalPath = path.join(outbox, `${packageName(request.name)}.tedframe`);
    await replaceFolder(partial, finalPath);
    try {
      await deps.openShow(finalPath);
    } catch (error) {
      job.problem =
        `The show was saved as ${finalPath}, but Tedography Frame didn't open: ` +
        (error instanceof Error ? error.message : String(error));
    }
    job.status = 'sent';
  } finally {
    await fs.rm(partial, { recursive: true, force: true });
  }
}

interface FoundPhoto extends FrameShowPhotoInput {
  filename: string;
  source: string;
}

/** The photos in order, without videos. Throws, naming them, if any can't be read. */
async function findPhotos(deps: FrameDeps, request: FrameSendRequest, job: FrameSendJob): Promise<FoundPhoto[]> {
  const assets = new Map(
    (await deps.findAssets([...new Set(request.photos.map((photo) => photo.assetId))])).map((asset) => [asset.id, asset])
  );
  const found: FoundPhoto[] = [];
  const unreadable: string[] = [];
  for (const photo of request.photos) {
    const asset = assets.get(photo.assetId);
    if (asset?.mediaType === MediaType.Video) {
      job.skippedVideos += 1;
      continue;
    }
    try {
      if (!asset) throw new Error('Not in the library');
      const source = deps.displayPath(asset);
      await fs.access(source, fs.constants.R_OK);
      found.push({ ...photo, filename: asset.filename, source });
    } catch {
      unreadable.push(asset?.filename ?? 'a photo no longer in the library');
    }
  }
  if (unreadable.length > 0) {
    const shown = unreadable.slice(0, 5).join(', ');
    const more = unreadable.length > 5 ? ` and ${unreadable.length - 5} more` : '';
    throw new Error(`Couldn't read ${shown}${more}. Is the photo drive connected? Nothing was sent.`);
  }
  if (found.length === 0) throw new Error('There are only videos here, and the frame shows photos. Nothing was sent.');
  return found;
}

/** Copies the photos into the package; returns their files there, in order. */
async function copyPhotos(photos: FoundPhoto[], packageFolder: string, job: FrameSendJob): Promise<string[]> {
  await fs.mkdir(path.join(packageFolder, 'photos'));
  const files = photos.map((_, index) => `photos/${String(index + 1).padStart(4, '0')}.jpg`);
  await eachAtOnce(photos, COPIES_AT_ONCE, async (photo, index) => {
    try {
      await copyPhoto(photo.source, path.join(packageFolder, files[index]!));
    } catch {
      throw new Error(`${photo.filename} couldn't be read as an image. Nothing was sent.`);
    }
    job.done += 1;
  });
  return files;
}

/** Upright, at most 3840 on a side, colors kept. Sharp leaves out all other metadata, GPS included. */
async function copyPhoto(source: string, destination: string): Promise<void> {
  await sharp(source)
    .rotate()
    .resize(MAX_PIXELS, MAX_PIXELS, { fit: 'inside', withoutEnlargement: true })
    .keepIccProfile()
    .jpeg({ quality: JPEG_QUALITY })
    .toFile(destination);
}

/** A filename for the show's name. */
function packageName(name: string): string {
  return name.replace(/[/\\:\p{Cc}]/gu, '-').replace(/^\.+/, '').trim().slice(0, 80) || 'Show';
}

async function replaceFolder(from: string, to: string): Promise<void> {
  const old = `${from}.old`;
  const hadOld = await fs.rename(to, old).then(
    () => true,
    (error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT') return false;
      throw error;
    }
  );
  try {
    await fs.rename(from, to);
  } catch (error) {
    if (hadOld) await fs.rename(old, to);
    throw error;
  }
  if (hadOld) await fs.rm(old, { recursive: true, force: true });
}

async function eachAtOnce<T>(items: T[], limit: number, work: (item: T, index: number) => Promise<void>): Promise<void> {
  let next = 0;
  let stopped = false;
  const worker = async (): Promise<void> => {
    while (!stopped && next < items.length) {
      const index = next++;
      try {
        await work(items[index]!, index);
      } catch (error) {
        stopped = true;
        throw error;
      }
    }
  };
  // Every worker finishes before this ends, so none is still writing when a failed send is cleaned up.
  const results = await Promise.allSettled(Array.from({ length: limit }, worker));
  const failure = results.find((result) => result.status === 'rejected');
  if (failure) throw failure.reason;
}

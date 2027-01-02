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
import { libraryFolder, requireFreeName, type FramePhotoEntry } from './frameLibrary.js';

/**
 * Adds a `.tedframe` show to the Tedography Frame app's library and plays it there.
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
  // TEDOGRAPHY_FRAME_LIBRARY, the folder of the app's shows; null means the feature is off.
  library: string | null;
  findAssets: (ids: string[]) => Promise<MediaAsset[]>;
  // The reverse of displayPath. May return others too.
  findAssetsByDisplayPath: (files: string[]) => Promise<MediaAsset[]>;
  displayPath: (asset: MediaAsset) => string;
  // Plays a show that's in the library.
  openShow: (packagePath: string) => Promise<void>;
  moveToTrash: (packagePath: string) => Promise<void>;
}

export class FrameError extends Error {
  constructor(
    readonly code: 'DISABLED' | 'INVALID_INPUT' | 'BUSY' | 'NOT_FOUND' | 'NAME_TAKEN' | 'OUT_OF_DATE',
    message: string
  ) {
    super(message);
  }
}

export const isLink = (photo: Pick<FramePhotoEntry, 'file'>): boolean => path.isAbsolute(photo.file);

export const formatVersionFor = (photos: Pick<FramePhotoEntry, 'file'>[]): number =>
  photos.some(isLink) ? LINKED_FORMAT_VERSION : FORMAT_VERSION;

const jobs = new Map<string, FrameSendJob>();

export function getFrameJob(id: string): FrameSendJob | null {
  return jobs.get(id) ?? null;
}

const text = (value: unknown): string | undefined => {
  const trimmed = typeof value === 'string' ? value.trim().slice(0, 200) : '';
  return trimmed.length > 0 ? trimmed : undefined;
};

export function parsePhotoInput(photo: Partial<FrameShowPhotoInput> | null): FrameShowPhotoInput {
  const assetId = text(photo?.assetId);
  if (!assetId) throw new FrameError('INVALID_INPUT', 'Every photo needs an asset ID');
  const date = text(photo?.date);
  const place = text(photo?.place);
  return { assetId, ...(date ? { date } : {}), ...(place ? { place } : {}) };
}

export function parseFrameSendRequest(body: unknown): FrameSendRequest {
  const input = (body ?? {}) as Partial<Record<keyof FrameSendRequest, unknown>>;
  const name = text(input.name);
  if (!name) throw new FrameError('INVALID_INPUT', 'Give the show a name');
  const seconds = FRAME_SECONDS_PER_PHOTO.find((choice) => choice === input.secondsPerPhoto);
  if (!seconds) throw new FrameError('INVALID_INPUT', 'Choose one of the listed times per photo');
  if (!Array.isArray(input.photos) || input.photos.length === 0) {
    throw new FrameError('INVALID_INPUT', 'Choose some photos to send');
  }

  const photos = input.photos.map(parsePhotoInput);
  return { name, secondsPerPhoto: seconds, shuffle: input.shuffle === true, captions: input.captions === true, links: input.links === true, photos };
}

/** Starts a send and returns its job; the work carries on after the request ends. */
export function startFrameSend(deps: FrameDeps, request: FrameSendRequest): { job: FrameSendJob; finished: Promise<void> } {
  const library = libraryFolder(deps);
  return startJob(request.name, request.photos.length, (job) => send(deps, library, request, job));
}

/** Runs one send or edit at a time. The job ends as `sent`, or `failed` if the work throws. */
export function startJob(
  name: string,
  total: number,
  work: (job: FrameSendJob) => Promise<void>
): { job: FrameSendJob; finished: Promise<void> } {
  if ([...jobs.values()].some((other) => other.status === 'working')) {
    throw new FrameError('BUSY', 'Another show is being sent or changed. Try again when it finishes.');
  }

  const job: FrameSendJob = {
    id: randomUUID(),
    name,
    status: 'working',
    done: 0,
    total,
    skippedVideos: 0,
    skippedDuplicates: 0,
    problem: null
  };
  for (const id of [...jobs.keys()].slice(0, Math.max(0, jobs.size - FINISHED_JOBS_KEPT + 1))) jobs.delete(id);
  jobs.set(job.id, job);

  const finished = work(job).then(
    () => {
      job.status = 'sent';
    },
    (error: unknown) => {
      job.status = 'failed';
      job.problem = error instanceof Error ? error.message : String(error);
    }
  );
  return { job, finished };
}

async function send(deps: FrameDeps, library: string, request: FrameSendRequest, job: FrameSendJob): Promise<void> {
  await requireFreeName(deps, request.name);
  const photos = await findPhotos(deps, request.photos, job, NOTHING_SENT);
  job.total = photos.length;

  await fs.mkdir(library, { recursive: true });
  const partial = path.join(library, `.${job.id}.partial`);
  try {
    await fs.mkdir(partial);
    const files = photos.map((photo, index) => (request.links ? photo.source : `photos/${String(index + 1).padStart(4, '0')}.jpg`));
    if (!request.links) {
      await fs.mkdir(path.join(partial, 'photos'));
      await copyPhotos(
        photos.map(({ source, filename }, index) => ({ source, filename, destination: path.join(partial, files[index]!) })),
        job,
        NOTHING_SENT
      );
    }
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
      photos: photos.map(({ assetId, date, place }, index) => ({
        file: files[index]!,
        assetId,
        ...(date ? { date } : {}),
        ...(place ? { place } : {})
      }))
    };
    await fs.writeFile(path.join(partial, 'show.json'), `${JSON.stringify(manifest, null, 2)}\n`);

    // Checked again, as copying can take a while. The name isn't the filename, so it can change later.
    await requireFreeName(deps, request.name);
    const finalPath = path.join(library, `${job.id}.tedframe`);
    await fs.rename(partial, finalPath);
    try {
      await deps.openShow(finalPath);
    } catch (error) {
      job.problem =
        `The show was saved, but Tedography Frame didn't open: ` +
        (error instanceof Error ? error.message : String(error));
    }
  } finally {
    await fs.rm(partial, { recursive: true, force: true });
  }
}

const NOTHING_SENT = 'Nothing was sent.';

interface FoundPhoto extends FrameShowPhotoInput {
  filename: string;
  source: string;
}

export interface PhotoSource {
  source: string;
  destination: string;
  // To name it if it can't be read.
  filename: string;
}

/** The photos in order, without videos. Throws, naming them, if any can't be read. */
export async function findPhotos(
  deps: FrameDeps,
  photos: FrameShowPhotoInput[],
  job: FrameSendJob,
  // Ends each message, such as "Nothing was sent."
  outcome: string,
  canBeEmpty = false
): Promise<FoundPhoto[]> {
  const assets = new Map(
    (await deps.findAssets([...new Set(photos.map((photo) => photo.assetId))])).map((asset) => [asset.id, asset])
  );
  const found: FoundPhoto[] = [];
  const unreadable: string[] = [];
  for (const photo of photos) {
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
    throw new Error(`Couldn't read ${shown}${more}. Is the photo drive connected? ${outcome}`);
  }
  if (found.length === 0 && !canBeEmpty) {
    throw new Error(`There are only videos here, and the frame shows photos. ${outcome}`);
  }
  return found;
}

/** Copies photos into a package, counting them in the job. */
export async function copyPhotos(photos: PhotoSource[], job: FrameSendJob, outcome: string): Promise<void> {
  await eachAtOnce(photos, COPIES_AT_ONCE, async ({ source, destination, filename }) => {
    try {
      await copyPhoto(source, destination);
    } catch {
      throw new Error(`${filename} couldn't be read as an image. ${outcome}`);
    }
    job.done += 1;
  });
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

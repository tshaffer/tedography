import { createHash, randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import type { FrameSendJob, FrameShowDetail, FrameShowEdit, FrameShowPhotoInput, MediaAsset } from '@tedography/domain';
import { findShow, inTurn, photoFile, summarize, writeManifest, type FramePhotoEntry, type StoredShow } from './frameLibrary.js';
import {
  copyPhotos,
  findPhotos,
  formatVersionFor,
  FrameError,
  isLink,
  parsePhotoInput,
  startJob,
  type FrameDeps,
  type PhotoSource
} from './frameShow.js';

/**
 * Changes the photos in a show that may be playing. New copies are written first, under names
 * never used before, then `show.json` is replaced in one step, and only then are files that are
 * no longer used removed. Cut short anywhere, the show still plays.
 */

const NOTHING_CHANGED = 'Nothing was changed.';
const THUMBNAIL_PIXELS = 320;

/** Changes whenever the photos do, but not when the show is renamed. */
function photosVersion({ manifest }: StoredShow): string {
  return createHash('sha256').update(JSON.stringify(manifest.photos)).digest('hex').slice(0, 16);
}

/** The show's photos, with the IDs of linked ones from before IDs were kept, found by their paths. */
async function identifiedPhotos(deps: FrameDeps, { manifest }: StoredShow): Promise<FramePhotoEntry[]> {
  const unknown = manifest.photos.filter((photo) => !photo.assetId && isLink(photo)).map((photo) => photo.file);
  if (unknown.length === 0) return manifest.photos;
  const ids = new Map((await deps.findAssetsByDisplayPath(unknown)).map((asset) => [deps.displayPath(asset), asset.id]));
  return manifest.photos.map((photo) => {
    const assetId = photo.assetId ?? ids.get(photo.file);
    return assetId ? { ...photo, assetId } : photo;
  });
}

export async function getFrameShow(deps: FrameDeps, id: string): Promise<FrameShowDetail> {
  const show = await findShow(deps, id);
  const photos = await identifiedPhotos(deps, show);
  return {
    ...summarize(show),
    version: photosVersion(show),
    photos: await Promise.all(
      photos.map(async (photo) => {
        const file = photoFile(show, photo);
        return {
          assetId: photo.assetId ?? null,
          date: photo.date ?? null,
          place: photo.place ?? null,
          link: isLink(photo),
          missing: file === null || !(await canRead(file))
        };
      })
    )
  };
}

/** The assets a show's photos came from, to refresh them. Any no longer in Tedography are left out. */
export async function getFrameShowAssets(deps: FrameDeps, id: string): Promise<MediaAsset[]> {
  const photos = await identifiedPhotos(deps, await findShow(deps, id));
  return deps.findAssets([...new Set(photos.flatMap((photo) => photo.assetId ?? []))]);
}

/** A small JPEG of what the frame shows, which may be older than the photo in Tedography. */
export async function getFrameThumbnail(deps: FrameDeps, id: string, version: string, index: number): Promise<Buffer> {
  const show = await findShow(deps, id);
  const photo = photosVersion(show) === version ? show.manifest.photos[index] : undefined;
  const file = photo ? photoFile(show, photo) : null;
  const gone = new FrameError('NOT_FOUND', 'That photo is no longer there.');
  if (!file) throw gone;
  try {
    return await sharp(file)
      .rotate()
      .resize(THUMBNAIL_PIXELS, THUMBNAIL_PIXELS, { fit: 'inside', withoutEnlargement: true })
      .keepIccProfile()
      .jpeg({ quality: 80 })
      .toBuffer();
  } catch {
    throw gone;
  }
}

export function parseFrameShowEdit(body: unknown): FrameShowEdit {
  const input = (body ?? {}) as Partial<Record<keyof FrameShowEdit, unknown>>;
  if (typeof input.version !== 'string' || typeof input.links !== 'boolean') {
    throw new FrameError('INVALID_INPUT', 'The change is incomplete');
  }
  if (!Array.isArray(input.photos) || input.photos.length === 0) {
    throw new FrameError('INVALID_INPUT', 'A show needs at least one photo. To remove the show, delete it.');
  }
  const photos = input.photos.map((photo: unknown) =>
    typeof photo === 'number' ? photo : parsePhotoInput(photo as Partial<FrameShowPhotoInput> | null)
  );
  const kept = photos.filter((photo) => typeof photo === 'number');
  if (new Set(kept).size !== kept.length) throw new FrameError('INVALID_INPUT', 'A photo is in the change twice');
  return { version: input.version, links: input.links, photos };
}

export function parseFrameAdd(body: unknown): FrameShowPhotoInput[] {
  const photos = (body as { photos?: unknown } | undefined)?.photos;
  if (!Array.isArray(photos) || photos.length === 0) throw new FrameError('INVALID_INPUT', 'Choose some photos to add');
  return photos.map(parsePhotoInput);
}

type Started = ReturnType<typeof startJob>;

/** Puts the photos in the order given, leaving out the rest, and switches between copies and links. */
export async function startFrameEdit(deps: FrameDeps, id: string, edit: FrameShowEdit): Promise<Started> {
  const show = await findShow(deps, id);
  if (photosVersion(show) !== edit.version) throw outOfDate();
  if (edit.photos.some((photo) => typeof photo === 'number' && !show.manifest.photos[photo])) {
    throw new FrameError('INVALID_INPUT', "The change includes a photo that isn't in the show");
  }
  return startJob(show.manifest.name, edit.photos.length, async (job) => {
    const current = await identifiedPhotos(deps, show);
    const photos = edit.photos.map((photo) => (typeof photo === 'number' ? current[photo]! : photo));
    await changePhotos(deps, show, photos, edit.links, job);
  });
}

/** Adds photos at the end, as copies or links like the rest. Any already in the show are skipped. */
export async function startFrameAdd(deps: FrameDeps, id: string, added: FrameShowPhotoInput[]): Promise<Started> {
  const show = await findShow(deps, id);
  return startJob(show.manifest.name, added.length, async (job) => {
    const current = await identifiedPhotos(deps, show);
    const there = new Set(current.map((photo) => photo.assetId));
    const fresh = added.filter((photo) => {
      if (there.has(photo.assetId)) return false;
      there.add(photo.assetId);
      return true;
    });
    job.skippedDuplicates = added.length - fresh.length;
    if (fresh.length > 0) await changePhotos(deps, show, [...current, ...fresh], summarize(show).links, job);
    else job.total = 0;
  });
}

const outOfDate = (): FrameError =>
  new FrameError('OUT_OF_DATE', 'This show was changed somewhere else. Reload the page and make the change again.');

const isEntry = (photo: FramePhotoEntry | FrameShowPhotoInput): photo is FramePhotoEntry => 'file' in photo;

async function changePhotos(
  deps: FrameDeps,
  show: StoredShow,
  photos: (FramePhotoEntry | FrameShowPhotoInput)[],
  links: boolean,
  job: FrameSendJob
): Promise<void> {
  // What has to come from Tedography: new photos, and copies that are to become links. A copy
  // from before IDs were kept can't be matched to its photo, so it stays a copy.
  const wanted = photos.filter((photo) => (isEntry(photo) ? links && !isLink(photo) && photo.assetId : true));
  const found = new Map(
    (await findPhotos(deps, wanted.map((photo) => ({ ...photo, assetId: photo.assetId! })), job, NOTHING_CHANGED, true)).map(
      (source) => [source.assetId, source]
    )
  );

  const entries: FramePhotoEntry[] = [];
  const copies: PhotoSource[] = [];
  const copy = (source: string, filename: string): string => {
    const file = `photos/${randomUUID()}.jpg`;
    copies.push({ source, filename, destination: path.join(show.folder, file) });
    return file;
  };
  for (const photo of photos) {
    const source = wanted.includes(photo) ? found.get(photo.assetId!) : undefined;
    if (isEntry(photo)) {
      if (source) entries.push({ ...photo, file: source.source });
      else if (!links && isLink(photo)) entries.push({ ...photo, file: copy(photo.file, path.basename(photo.file)) });
      else entries.push(photo);
    } else if (source) {
      // Not found only if it's a video, which was counted.
      const { assetId, date, place } = photo;
      entries.push({
        file: links ? source.source : copy(source.source, source.filename),
        assetId,
        ...(date ? { date } : {}),
        ...(place ? { place } : {})
      });
    }
  }
  if (entries.length === 0) throw new Error(`The frame shows only photos, and these are videos. ${NOTHING_CHANGED}`);
  job.total = copies.length;

  try {
    if (copies.length > 0) {
      // Fails if the show has been deleted, instead of bringing its folder back.
      await fs.mkdir(path.join(show.folder, 'photos')).catch((error: NodeJS.ErrnoException) => {
        if (error.code !== 'EEXIST') throw new FrameError('NOT_FOUND', 'That show is no longer there.');
      });
      await copyPhotos(copies, job, NOTHING_CHANGED);
    }
    await inTurn(async () => {
      // Read again, as it may have been renamed meanwhile.
      const now = await findShow(deps, show.id);
      if (photosVersion(now) !== photosVersion(show)) throw outOfDate();
      await writeManifest(now, { ...now.manifest, formatVersion: formatVersionFor(entries), photos: entries });
    });
  } catch (error) {
    await Promise.all(copies.map((made) => fs.rm(made.destination, { force: true })));
    throw error;
  }
  job.done = job.total;
  await removeUnused(show.folder, entries);
}

/** Removes the package's own copies that no photo uses. A file that stays does no harm. */
async function removeUnused(folder: string, photos: FramePhotoEntry[]): Promise<void> {
  const used = new Set(photos.map((photo) => path.normalize(photo.file)));
  const files = await fs.readdir(path.join(folder, 'photos'), { withFileTypes: true }).catch(() => []);
  await Promise.all(
    files
      .filter((file) => file.isFile() && !used.has(path.join('photos', file.name)))
      .map((file) => fs.rm(path.join(folder, 'photos', file.name)).catch(() => undefined))
  );
}

const canRead = (file: string): Promise<boolean> =>
  fs.access(file, fs.constants.R_OK).then(
    () => true,
    () => false
  );

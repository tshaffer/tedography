import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, it } from 'node:test';
import sharp from 'sharp';
import { MediaType, type FrameSendJob, type MediaAsset } from '@tedography/domain';
import { deleteFrameShow, listFrameShows, playFrameShow, renameFrameShow } from './frameLibrary.js';
import { FrameError, parseFrameSendRequest, startFrameSend, type FrameDeps } from './frameShow.js';

describe('sending a show to the frame', () => {
  let dir: string;
  let opened: string[];
  let assets: MediaAsset[];
  let deps: FrameDeps;

  const photo = async (id: string, width: number, height: number, change: (image: sharp.Sharp) => sharp.Sharp = (i) => i) => {
    const file = path.join(dir, `${id}.jpg`);
    const image = sharp({ create: { width, height, channels: 3, background: { r: 200, g: 60, b: 40 } } });
    await change(image).jpeg().toFile(file);
    assets.push({ id, filename: `${id}.jpg`, mediaType: MediaType.Photo } as MediaAsset);
  };

  const send = async (ids: string[], extra: object = {}): Promise<FrameSendJob> => {
    const request = parseFrameSendRequest({
      name: 'Italy 2019',
      secondsPerPhoto: 10,
      shuffle: true,
      captions: true,
      photos: ids.map((assetId) => ({ assetId, date: 'June 4, 2019', place: 'Florence' })),
      ...extra
    });
    const { job, finished } = startFrameSend(deps, request);
    await finished;
    return job;
  };

  /** The package most recently sent and opened. */
  const show = () => opened.at(-1)!;
  const manifest = async (folder = show()) => JSON.parse(await fs.readFile(path.join(folder, 'show.json'), 'utf8'));
  const names = async () => (await listFrameShows(deps)).map((item) => item.name);

  beforeEach(async () => {
    dir = await fs.mkdtemp(path.join(os.tmpdir(), 'frame-'));
    opened = [];
    assets = [];
    deps = {
      library: path.join(dir, 'library'),
      findAssets: async (ids) => assets.filter((asset) => ids.includes(asset.id)),
      displayPath: (asset) => path.join(dir, `${asset.id}.jpg`),
      openShow: async (file) => void opened.push(file),
      moveToTrash: async (file) => {
        await fs.mkdir(path.join(dir, 'trash'), { recursive: true });
        await fs.rename(file, path.join(dir, 'trash', path.basename(file)));
      }
    };
  });
  afterEach(() => fs.rm(dir, { recursive: true, force: true }));

  it('writes the package the app reads, in order, and opens it', async () => {
    await photo('a', 40, 30);
    await photo('b', 30, 40);
    const job = await send(['b', 'a']);
    assert.equal(job.problem, null);
    assert.deepEqual([job.status, job.done, job.total], ['sent', 2, 2]);
    assert.equal(path.dirname(show()), deps.library);

    const { createdAt, showId, ...rest } = await manifest();
    assert.ok(createdAt && showId);
    assert.deepEqual(rest, {
      formatVersion: 1,
      name: 'Italy 2019',
      settings: { secondsPerPhoto: 10, shuffle: true, loop: true, captions: true },
      photos: [
        { file: 'photos/0001.jpg', assetId: 'b', date: 'June 4, 2019', place: 'Florence' },
        { file: 'photos/0002.jpg', assetId: 'a', date: 'June 4, 2019', place: 'Florence' }
      ]
    });
    const first = await sharp(path.join(show(), 'photos/0001.jpg')).metadata();
    assert.deepEqual([first.width, first.height], [30, 40]);
    assert.deepEqual(await fs.readdir(deps.library!), [path.basename(show())]);
  });

  it('shrinks large photos, leaves small ones, and turns them upright', async () => {
    await photo('large', 6000, 3000);
    await photo('small', 400, 300);
    await photo('sideways', 400, 300, (image) => image.withMetadata({ orientation: 6 }));
    assert.equal((await send(['large', 'small', 'sideways'])).problem, null);
    const sizes = await Promise.all(
      [1, 2, 3].map(async (n) => {
        const { width, height, orientation } = await sharp(path.join(show(), `photos/000${n}.jpg`)).metadata();
        return [width, height, orientation];
      })
    );
    assert.deepEqual(sizes, [[3840, 1920, undefined], [400, 300, undefined], [300, 400, undefined]]);
  });

  it('keeps the color profile and its colors, and drops other metadata', async () => {
    await photo('p3', 40, 30, (image) => image.withIccProfile('p3').withExifMerge({ IFD0: { Artist: 'Someone' }, IFD3: { GPSLatitudeRef: 'N' } }));
    const source = path.join(dir, 'p3.jpg');
    assert.ok((await sharp(source).metadata()).exif);
    await send(['p3']);
    const copy = path.join(show(), 'photos/0001.jpg');
    const [before, after] = [await sharp(source).metadata(), await sharp(copy).metadata()];
    assert.deepEqual(after.icc, before.icc);
    assert.equal(after.exif, undefined);
    assert.equal(after.xmp, undefined);
    const raw = (file: string) => sharp(file, { ignoreIcc: true }).raw().toBuffer();
    const [a, b] = [await raw(source), await raw(copy)];
    for (let i = 0; i < 3; i += 1) assert.ok(Math.abs(a[i]! - b[i]!) <= 3, `channel ${i}: ${a[i]} became ${b[i]}`);
  });

  it('skips and counts videos', async () => {
    await photo('a', 40, 30);
    assets.push({ id: 'v', filename: 'v.mov', mediaType: MediaType.Video } as MediaAsset);
    const job = await send(['v', 'a']);
    assert.deepEqual([job.status, job.total, job.skippedVideos], ['sent', 1, 1]);
    const onlyVideo = await send(['v']);
    assert.equal(onlyVideo.status, 'failed');
  });

  it('never replaces a show, and leaves nothing behind when a send fails', async () => {
    await photo('a', 40, 30);
    await photo('b', 40, 30);
    await send(['a']);
    const again = await send(['a', 'b'], { name: 'ITALY 2019' });
    assert.equal(again.status, 'failed');
    assert.match(again.problem!, /already a show called/);

    await fs.writeFile(path.join(dir, 'b.jpg'), 'not an image');
    assert.match((await send(['a', 'b'], { name: 'Broken' })).problem!, /b\.jpg/);
    await fs.rm(path.join(dir, 'b.jpg'));
    assert.match((await send(['b'], { name: 'Missing' })).problem!, /Couldn't read b\.jpg.*drive/);
    assert.equal((await manifest()).photos.length, 1);
    assert.deepEqual(await fs.readdir(deps.library!), [path.basename(show())]);
  });

  it('links to the photos instead of copying them, and leaves them alone', async () => {
    await photo('a', 40, 30);
    await photo('b', 30, 40);
    const before = await fs.readFile(path.join(dir, 'a.jpg'));
    const job = await send(['b', 'a'], { links: true });
    assert.deepEqual([job.status, job.problem, job.done, job.total], ['sent', null, 2, 2]);
    const { formatVersion, photos } = await manifest();
    assert.equal(formatVersion, 2);
    assert.deepEqual(photos, [
      { file: path.join(dir, 'b.jpg'), assetId: 'b', date: 'June 4, 2019', place: 'Florence' },
      { file: path.join(dir, 'a.jpg'), assetId: 'a', date: 'June 4, 2019', place: 'Florence' }
    ]);
    assert.deepEqual(await fs.readdir(show()), ['show.json']);

    // Deleting the show doesn't delete the photos it links to.
    const [linked] = await listFrameShows(deps);
    assert.equal(linked!.links, true);
    await deleteFrameShow(deps, linked!.id);
    assert.deepEqual(await fs.readFile(path.join(dir, 'a.jpg')), before);

    await fs.rm(path.join(dir, 'b.jpg'));
    assert.match((await send(['b'], { links: true })).problem!, /Couldn't read b\.jpg/);
  });

  it('keeps the show if the app does not open', async () => {
    await photo('a', 40, 30);
    deps.openShow = async () => {
      throw new Error('no such app');
    };
    const job = await send(['a']);
    assert.equal(job.status, 'sent');
    assert.match(job.problem!, /was saved.*no such app/);
    assert.deepEqual(await names(), ['Italy 2019']);
  });

  it('saves captions even when they are off, so they can be turned on later', async () => {
    await photo('a', 40, 30);
    await send(['a'], { captions: false });
    const { photos, settings } = await manifest();
    assert.deepEqual(photos, [{ file: 'photos/0001.jpg', assetId: 'a', date: 'June 4, 2019', place: 'Florence' }]);
    assert.equal(settings.captions, false);
  });

  it('lists, plays and renames shows, keeping everything else in them', async () => {
    assert.deepEqual(await names(), []);
    await photo('a', 40, 30);
    await send(['a'], { name: 'Trip 10' });
    await send(['a'], { name: 'trip 9' });
    await fs.mkdir(path.join(deps.library!, '.half.partial'));
    await fs.mkdir(path.join(deps.library!, 'Broken.tedframe'));
    assert.deepEqual(await names(), ['trip 9', 'Trip 10']);

    const [nine, ten] = await listFrameShows(deps);
    await playFrameShow(deps, ten!.id);
    assert.equal(path.basename(show()), `${ten!.id}.tedframe`);

    // Something only the app, or a later version, knows about.
    const file = path.join(show(), 'show.json');
    const before = { ...(await manifest()), extra: { kept: true } };
    await fs.writeFile(file, JSON.stringify(before));
    await renameFrameShow(deps, ten!.id, ' ../Trip: 1/2 ');
    assert.deepEqual(await manifest(), { ...before, name: '../Trip: 1/2' });
    assert.deepEqual((await fs.readdir(show())).sort(), ['photos', 'show.json']);

    const fails = (work: Promise<void>, code: FrameError['code']) => assert.rejects(work, (error: FrameError) => error.code === code);
    await fails(renameFrameShow(deps, ten!.id, 'TRIP 9'), 'NAME_TAKEN');
    await renameFrameShow(deps, nine!.id, 'Trip 9');
    await fails(renameFrameShow(deps, ten!.id, '  '), 'INVALID_INPUT');
    for (const id of ['gone', '..', `../library/${ten!.id}`, '.half.partial']) {
      await fails(playFrameShow(deps, id), 'NOT_FOUND');
      await fails(deleteFrameShow(deps, id), 'NOT_FOUND');
    }
  });

  it('moves a deleted show to the Trash under its name, and keeps it if that fails', async () => {
    await photo('a', 40, 30);
    await send(['a'], { name: '../Trip: 1/2' });
    const [trip] = await listFrameShows(deps);
    const { moveToTrash } = deps;
    deps.moveToTrash = async () => {
      throw new Error('no');
    };
    await assert.rejects(deleteFrameShow(deps, trip!.id));
    assert.deepEqual(await listFrameShows(deps), [trip]);
    deps.moveToTrash = moveToTrash;
    await deleteFrameShow(deps, trip!.id);
    assert.deepEqual(await names(), []);
    assert.deepEqual(await fs.readdir(path.join(dir, 'trash')), ['-Trip- 1-2.tedframe']);
  });

  it('sends one show at a time, and refuses bad requests', async () => {
    await photo('a', 40, 30);
    const request = parseFrameSendRequest({ name: 'x', secondsPerPhoto: 1, photos: [{ assetId: 'a' }] });
    const first = startFrameSend(deps, request);
    assert.throws(() => startFrameSend(deps, request), (error: FrameError) => error.code === 'BUSY');
    await first.finished;
    assert.throws(() => startFrameSend({ ...deps, library: null }, request), (error: FrameError) => error.code === 'DISABLED');
    for (const bad of [null, { ...request, name: ' ' }, { ...request, secondsPerPhoto: 7 }, { ...request, photos: [] }, { ...request, photos: [{}] }]) {
      assert.throws(() => parseFrameSendRequest(bad), (error: FrameError) => error.code === 'INVALID_INPUT');
    }
  });
});

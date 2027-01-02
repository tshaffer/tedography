import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, it } from 'node:test';
import sharp from 'sharp';
import { MediaType, type FrameSendJob, type MediaAsset } from '@tedography/domain';
import { getFrameShow, getFrameShowAssets, getFrameThumbnail, parseFrameAdd, parseFrameShowEdit, startFrameAdd, startFrameEdit } from './frameEdit.js';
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
      findAssetsByDisplayPath: async (files) => assets.filter((asset) => files.includes(path.join(dir, `${asset.id}.jpg`))),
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

  describe('changing its photos', () => {
    const files = async () => (await fs.readdir(path.join(show(), 'photos'))).sort();
    const ids = async () => (await manifest()).photos.map((item: { assetId?: string }) => item.assetId);
    const onlyShow = async () => getFrameShow(deps, (await listFrameShows(deps))[0]!.id);
    const edit = async (photos: unknown[], links = false): Promise<FrameSendJob> => {
      const { id, version } = await onlyShow();
      const { job, finished } = await startFrameEdit(deps, id, parseFrameShowEdit({ version, links, photos }));
      await finished;
      return job;
    };
    const add = async (...assetIds: string[]): Promise<FrameSendJob> => {
      const photos = assetIds.map((assetId) => ({ assetId, place: 'Siena' }));
      const { job, finished } = await startFrameAdd(deps, (await onlyShow()).id, parseFrameAdd({ photos }));
      await finished;
      return job;
    };
    const rewrite = async (change: (value: any) => void) => {
      const value = await manifest();
      change(value);
      await fs.writeFile(path.join(show(), 'show.json'), JSON.stringify(value));
    };

    beforeEach(async () => {
      await photo('a', 40, 30);
      await photo('b', 30, 40);
      await photo('c', 50, 30);
    });

    it('reorders and removes, and keeps everything else in the show', async () => {
      await send(['a', 'b', 'c']);
      await rewrite((value) => {
        value.extra = 1;
        value.photos[0].extra = 2;
      });
      const before = await manifest();
      const job = await edit([2, 0]);
      assert.deepEqual([job.status, job.problem, job.total], ['sent', null, 0]);
      assert.deepEqual(await manifest(), { ...before, photos: [before.photos[2], before.photos[0]] });
      assert.deepEqual(await files(), ['0001.jpg', '0003.jpg']);
      assert.equal(opened.length, 1);
    });

    it('refreshes a copy under a new name, with its new caption', async () => {
      await send(['a', 'b']);
      await sharp({ create: { width: 77, height: 30, channels: 3, background: 'blue' } }).jpeg().toFile(path.join(dir, 'a.jpg'));
      assert.deepEqual((await getFrameShowAssets(deps, (await onlyShow()).id)).map((asset) => asset.id), ['a', 'b']);
      const job = await edit([{ assetId: 'a', date: 'June 5, 2019' }, 1]);
      assert.deepEqual([job.done, job.total], [1, 1]);
      const { photos } = await manifest();
      assert.equal((await sharp(path.join(show(), photos[0].file)).metadata()).width, 77);
      assert.deepEqual({ ...photos[0], file: '' }, { file: '', assetId: 'a', date: 'June 5, 2019' });
      assert.deepEqual(await files(), [path.basename(photos[0].file), '0002.jpg'].sort());
    });

    it('adds photos at the end, skipping videos and ones already there', async () => {
      await send(['a']);
      assets.push({ id: 'v', filename: 'v.mov', mediaType: MediaType.Video } as MediaAsset);
      const job = await add('a', 'b', 'b', 'v');
      assert.deepEqual([job.status, job.total, job.skippedDuplicates, job.skippedVideos], ['sent', 1, 2, 1]);
      assert.deepEqual(await ids(), ['a', 'b']);
      const before = await manifest();
      assert.equal((await add('a')).skippedDuplicates, 1);
      assert.equal((await add('v')).status, 'sent');
      assert.deepEqual(await manifest(), before);
    });

    it('switches between copies and links, and never touches the linked photos', async () => {
      const original = await fs.readFile(path.join(dir, 'a.jpg'));
      await send(['a', 'b']);
      // As if the second were from before IDs were kept.
      await rewrite((value) => delete value.photos[1].assetId);
      await edit([0, 1], true);
      let value = await manifest();
      assert.deepEqual([value.formatVersion, value.photos[0].file, value.photos[1].file], [2, path.join(dir, 'a.jpg'), 'photos/0002.jpg']);
      assert.deepEqual(await files(), ['0002.jpg']);

      await add('c');
      assert.equal((await manifest()).photos[2].file, path.join(dir, 'c.jpg'));
      await edit([0, 2]);
      value = await manifest();
      assert.equal(value.formatVersion, 1);
      assert.deepEqual(await files(), value.photos.map((item: { file: string }) => path.basename(item.file)).sort());
      assert.deepEqual(await fs.readFile(path.join(dir, 'a.jpg')), original);
      assert.ok(await fs.stat(path.join(dir, 'c.jpg')));
    });

    it('matches older links to their photos, and marks missing ones', async () => {
      await send(['a', 'b'], { links: true });
      await rewrite((value) => value.photos.forEach((item: { assetId?: string }) => delete item.assetId));
      await fs.rm(path.join(dir, 'b.jpg'));
      const { photos } = await onlyShow();
      assert.deepEqual(photos.map((item) => [item.assetId, item.missing, item.link]), [['a', false, true], ['b', true, true]]);
      assert.equal((await add('a')).skippedDuplicates, 1);
    });

    it('leaves the show as it was when a change fails', async () => {
      await send(['a', 'b']);
      const before = [await manifest(), await files()];
      await fs.writeFile(path.join(dir, 'b.jpg'), 'not an image');
      await fs.rm(path.join(dir, 'c.jpg'));
      assert.match((await edit([0, { assetId: 'a' }, { assetId: 'b' }])).problem!, /b\.jpg.*Nothing was changed/);
      assert.match((await add('c')).problem!, /c\.jpg.*drive.*Nothing was changed/);
      assert.deepEqual([await manifest(), await files()], before);
    });

    it('refuses a change based on an older version, but not because of a rename', async () => {
      await send(['a', 'b']);
      const { id, version } = await onlyShow();
      const request = parseFrameShowEdit({ version, links: false, photos: [1, 0] });
      const { finished, job } = await startFrameEdit(deps, id, request);
      await Promise.all([finished, renameFrameShow(deps, id, 'Renamed')]);
      assert.equal(job.problem, null);
      assert.equal((await manifest()).name, 'Renamed');
      assert.deepEqual(await ids(), ['b', 'a']);
      await assert.rejects(startFrameEdit(deps, id, request), (error: FrameError) => error.code === 'OUT_OF_DATE');
      for (const photos of [[], [0, 0], [{}]]) {
        assert.throws(() => parseFrameShowEdit({ version, links: false, photos }), FrameError);
      }
      await assert.rejects(startFrameEdit(deps, id, { ...request, version: (await onlyShow()).version, photos: [7] }), FrameError);
    });

    it("doesn't bring back a show deleted during a change", async () => {
      await send(['a', 'b']);
      const { id } = await onlyShow();
      const { finished, job } = await startFrameAdd(deps, id, [{ assetId: 'c' }]);
      await Promise.all([deleteFrameShow(deps, id), finished]);
      assert.equal(job.status, 'failed');
      assert.deepEqual(await fs.readdir(deps.library!), []);
    });

    it('makes thumbnails only of photos in the show', async () => {
      await photo('big', 800, 400);
      await send(['big']);
      const { id, version } = await onlyShow();
      const size = await sharp(await getFrameThumbnail(deps, id, version, 0)).metadata();
      assert.deepEqual([size.width, size.height], [320, 160]);
      await rewrite((value) => (value.photos[0].file = '../../a.jpg'));
      const now = await onlyShow();
      assert.equal(now.photos[0]!.missing, true);
      for (const [v, index] of [[version, 0], [now.version, 0], [now.version, 5], [now.version, NaN]] as const) {
        await assert.rejects(getFrameThumbnail(deps, id, v, index), (error: FrameError) => error.code === 'NOT_FOUND');
      }
    });
  });
});

import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, it } from 'node:test';
import type { ExportNameRecord } from '../editQueue/exportNames.js';
import { getPhotoBridgeBadges, type BadgeAsset, type PhotoBridgeBadgeDeps } from './badges.js';

let work: string;
let assets: BadgeAsset[];
let names: ExportNameRecord[];
let queued: string[];
let slides: Record<string, string>;
const at = (...p: string[]) => path.join(work, ...p);

async function put(file: string, text = 'x', minutes = 0): Promise<void> {
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, text);
  const when = new Date(Date.UTC(2026, 0, 1, 12, minutes));
  await fs.utimes(file, when, when);
}
const record = (kind: string, name: string, jpeg: string, sha: string, original?: string, session = 's1') =>
  put(at('masters', kind, name, session, 'record.json'), JSON.stringify({ original: original ? { sha: original } : {}, files: [{ role: 'master PSD', path: '/x/a.psd', sha: 'psd' }, { role: 'finished JPEG', path: `/x/${jpeg}`, sha }] }));
const name = (assetId: string, exportedFilename: string, exported = true): ExportNameRecord => ({ assetId, exportedFilename, originalFilename: exportedFilename, exported, createdAt: '' });
const asset = (id: string, fields: Partial<BadgeAsset> = {}): BadgeAsset => ({ id, filename: `${id}.jpg`, originalContentHash: `${id}-original`, ...fields });
const version = (contentHash: string, source: 'edit' | 'rotation') => ({ contentHash, source, storageRootId: 'r', archivePath: 'a', width: 1, height: 1, addedAt: '' });

const deps = (): PhotoBridgeBadgeDeps => ({
  mastersPath: at('masters'),
  exportPath: at('active'),
  handEditsPath: at('hand'),
  listExportNames: async () => names,
  listQueuedAssetIds: async () => queued,
  findAssets: async ({ ids, originalHashes }) => assets.filter((a) => ids.includes(a.id) || (a.originalContentHash != null && originalHashes.includes(a.originalContentHash))),
  findSlideIds: async (paths) => paths.flatMap((p) => slides[p] ?? [])
});
const badges = async () => {
  const b = await getPhotoBridgeBadges(deps());
  return { edited: b.edited.sort(), ready: b.ready.sort() };
};

beforeEach(async () => {
  work = await fs.mkdtemp(path.join(os.tmpdir(), 'pb-badges-'));
  assets = [];
  names = [];
  queued = [];
  slides = {};
});
afterEach(() => fs.rm(work, { recursive: true, force: true }));

it('gives nothing when none of the folders are there', async () => {
  assert.deepEqual(await badges(), { edited: [], ready: [] });
});

it('a slide is edited while it shows a PhotoBridge picture, and not after an earlier display is restored', async () => {
  await record('Slides', 'DSC1', 'DSC1-PhotoBridge-v1.jpg', 'pb1', 'arw1');
  const slide = asset('slide', { originalContentHash: 'arw1', displaySource: 'supplied', displayContentHash: 'pb1' });
  assets = [slide];
  assert.deepEqual((await badges()).edited, ['slide']);
  assets = [{ ...slide, displayContentHash: 'render' }];
  assert.deepEqual((await badges()).edited, []);
});

it('a HEIC edit marks the copy and its original, even after the copy was rotated, and not other edits', async () => {
  await record('Digital Photos', 'IMG_1__tdgaaaaaaaa', 'IMG_1__tdgaaaaaaaa_edited_photobridge.jpg', 'pb2');
  names = [name('orig', 'IMG_1__tdgaaaaaaaa.HEIC')];
  const copy = asset('copy', { filename: 'IMG_1__tdgaaaaaaaa_edited_photobridge.jpg', originalContentHash: 'pb2', sourceAssetId: 'orig' });
  const byHand = asset('hand', { originalContentHash: 'other', sourceAssetId: 'orig' });
  assets = [asset('orig', { originalContentHash: 'heic', editedAssetIds: ['copy', 'hand'] }), copy, byHand];
  assert.deepEqual((await badges()).edited, ['copy', 'orig']);
  assets[1] = { ...copy, originalContentHash: 'rotated' };
  assert.deepEqual((await badges()).edited, ['copy', 'orig']);
  assets = [asset('orig', { originalContentHash: 'heic', editedAssetIds: ['hand'] }), byHand];
  assert.deepEqual((await badges()).edited, [], 'the PhotoBridge copy was deleted');
});

it('a RAW photo is edited while it shows the edit or a rotation of it', async () => {
  await record('Digital Photos', '_DSC1__tdgbbbbbbbb', '_DSC1__tdgbbbbbbbb_edited_photobridge.jpg', 'pb3');
  names = [name('nef', '_DSC1__tdgbbbbbbbb.NEF')];
  const show = (displayContentHash: string | null, ...displayVersions: BadgeAsset['displayVersions'] & object) => {
    assets = [asset('nef', { originalContentHash: 'jpg', displaySource: displayContentHash ? 'supplied' : null, displayContentHash, displayVersions })];
    return badges().then((b) => b.edited);
  };
  assert.deepEqual(await show('pb3', version('pb3', 'edit')), ['nef']);
  assert.deepEqual(await show('turn', version('pb3', 'edit'), version('turn', 'rotation')), ['nef']);
  assert.deepEqual(await show('mine', version('pb3', 'edit'), version('mine', 'edit')), []);
  assert.deepEqual(await show('turn', version('turn', 'rotation'), version('pb3', 'edit')), []);
  assert.deepEqual(await show(null, version('pb3', 'edit')), []);
});

it('an unreadable or unfinished record is skipped', async () => {
  await put(at('masters', 'Slides', 'DSC1', 's1', 'record.json'), '{');
  await put(at('masters', 'Slides', 'DSC2', 's1', 'DSC2.psd'));
  await record('Slides', 'DSC3', 'j.jpg', 'pb4', 'arw3');
  assets = [asset('ok', { originalContentHash: 'arw3', displaySource: 'supplied', displayContentHash: 'pb4' })];
  assert.deepEqual((await badges()).edited, ['ok']);
});

it('a digital photo is ready only while queued, exported, in a format PhotoBridge edits, and with its working copy there', async () => {
  names = [name('a', 'a.HEIC'), name('b', 'b.NEF'), name('jpeg', 'c.jpg'), name('tiff', 'g.TIF'), name('png', 'h.png'), name('gone', 'd.heic'), name('unqueued', 'e.heic'), name('reserved', 'f.heic', false)];
  queued = ['a', 'b', 'jpeg', 'tiff', 'png', 'gone', 'reserved', 'never-exported'];
  for (const f of ['a.HEIC', 'b.NEF', 'c.jpg', 'g.TIF', 'h.png', 'e.heic', 'f.heic', '._d.heic']) await put(at('active', f));
  assert.deepEqual((await badges()).ready, ['a', 'b', 'jpeg', 'tiff']);
});

it('a slide is ready when prepared and untouched', async () => {
  const prepare = async (stem: string, xml = '<x:xmpmeta/>') => {
    slides[`T1/${stem}.ARW`] = stem;
    await put(at('hand/T1/work', `${stem}.ARW`));
    await put(at('hand/T1/work', `${stem}.xmp`), xml, 10);
  };
  await prepare('READY');
  await prepare('OLDJPEG');
  await put(at('hand/T1/OLDJPEG-edit.jpg'), 'x', 5);
  await prepare('NEWJPEG');
  await put(at('hand/T1/NEWJPEG-edit.jpg'), 'x', 15);
  await prepare('PSD');
  await put(at('hand/T1/PSD-PhotoBridge.psd'), 'x', 5);
  await prepare('ADOBE', '<x:xmpmeta x:xmptk="Adobe XMP Core 7.0">');
  slides['T1/ALONE.ARW'] = 'ALONE';
  await put(at('hand/T1/work/ALONE.ARW'));
  await put(at('hand/_old/work/READY.ARW'));
  assert.deepEqual((await badges()).ready, ['OLDJPEG', 'READY']);
});

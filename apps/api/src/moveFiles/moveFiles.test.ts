import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, it } from 'node:test';
import { MediaType, PhotoState, type MediaAsset, type MoveFilesRequest } from '@tedography/domain';
import { computeSha256ForFile } from '../import/fileHash.js';
import { movePhotos, planMove, recoverInterruptedMoves, type MoveFilesDeps } from './moveService.js';
import { writeJournal } from './moveJournal.js';

// MOVE_TEST_DIR runs these on another drive, such as an exFAT disk image.
const BASE = process.env.MOVE_TEST_DIR ?? os.tmpdir();
let work: string;
let assets: Map<string, MediaAsset>;
let editing: Set<string>;
let onUpdate: ((before: MediaAsset, save: () => MediaAsset | null) => MediaAsset | null) | null;

const media = (...p: string[]) => path.join(work, 'Media', ...p);
const unrotated = (...p: string[]) => path.join(work, 'Unrotated', ...p);
const pending = () => path.join(work, 'pending');
async function put(file: string, text = file): Promise<void> {
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, text);
}
/** Every file, with its contents. */
async function tree(dir = work): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  for (const e of await fs.readdir(dir, { withFileTypes: true, recursive: true })) {
    if (!e.isFile() || e.name.startsWith('._') || e.name === '.DS_Store') continue;
    const file = path.join(e.parentPath, e.name);
    out[path.relative(work, file)] = await fs.readFile(file, 'utf-8');
  }
  return out;
}
const names = async () => Object.keys(await tree()).sort();

function add(id: string, archivePath: string, fields: Partial<MediaAsset> = {}): MediaAsset {
  const asset = {
    id,
    filename: path.posix.basename(archivePath),
    mediaType: MediaType.Photo,
    photoState: PhotoState.New,
    importedAt: '2026-01-01T00:00:00.000Z',
    originalStorageRootId: 'media',
    originalArchivePath: archivePath,
    originalFileSizeBytes: 1,
    originalContentHash: `hash-${id}`,
    originalFileFormat: 'jpg',
    displayStorageType: 'archive-root',
    displayStorageRootId: 'media',
    displayArchivePath: archivePath,
    displayFileFormat: 'jpg',
    albumIds: ['album'],
    ...fields
  } as MediaAsset;
  assets.set(id, asset);
  return asset;
}
/** A photo whose file is on the disk. */
async function photo(id: string, archivePath: string, fields: Partial<MediaAsset> = {}): Promise<MediaAsset> {
  await put(media(archivePath), `picture ${id}`);
  return add(id, archivePath, fields);
}
const deps = (): MoveFilesDeps => ({
  getStorageRoot: (id) => (id === 'media' ? { id, label: 'Media', absolutePath: media() } : null),
  unrotatedRoot: unrotated(),
  journalDir: pending(),
  findAssets: async (ids) => ids.flatMap((id) => assets.get(id) ?? []),
  listUsedPaths: async () => [...assets.values()].flatMap((a) => [a.originalArchivePath, ...(a.rawOriginal ? [a.rawOriginal.archivePath] : [])]),
  findBeingEdited: async () => editing,
  updateLocation: async (before, fields) => {
    const save = () => {
      const next = { ...assets.get(before.id)!, ...fields } as MediaAsset;
      assets.set(before.id, next);
      return next;
    };
    return onUpdate ? onUpdate(before, save) : save();
  },
  hashFile: computeSha256ForFile
});
const ask = (folder: string, assetIds: string[], includeEditedCopies = true): MoveFilesRequest => ({ rootId: 'media', folder, assetIds, includeEditedCopies });
const move = async (folder: string, ids: string[], copies = true) => (await movePhotos(ask(folder, ids, copies), deps())).items;
const statuses = (items: Array<{ assetId: string; status: string }>) => Object.fromEntries(items.map((i) => [i.assetId, i.status]));
const journals = async () => (await fs.readdir(pending()).catch(() => [])).filter((n) => !n.startsWith('._'));

beforeEach(async () => {
  work = await fs.mkdtemp(path.join(BASE, 'move-files-'));
  await fs.mkdir(media('New'), { recursive: true });
  assets = new Map();
  editing = new Set();
  onUpdate = null;
});
afterEach(() => fs.rm(work, { recursive: true, force: true }));

it('moves a photo with everything stored beside it, and changes only its locations', async () => {
  const version = (n: string) => ({ contentHash: n, storageRootId: 'media', archivePath: `Old/.tedography-display/a__${n}.jpg`, width: 1, height: 1, addedAt: '', source: 'edit' as const });
  for (const n of ['v1', 'v2']) await put(media(version(n).archivePath), n);
  await put(media('Old/a.NEF'), 'raw');
  await put(media('Old/a.mp3'), 'sound');
  await put(unrotated('Old/a.jpg'), 'unturned');
  const before = await photo('a', 'Old/a.jpg', {
    displaySource: 'supplied',
    displayArchivePath: version('v2').archivePath,
    displayContentHash: 'v2',
    displayVersions: [version('v1'), version('v2')],
    rawOriginal: { storageRootId: 'media', archivePath: 'Old/a.NEF', contentHash: 'r', fileSizeBytes: 3, fileFormat: 'nef', attachedAt: '' },
    linkedAudioStorageRootId: 'media',
    linkedAudioArchivePath: 'Old/a.mp3'
  });
  const files = await tree();

  const plan = await planMove(ask('New', ['a']), deps());
  assert.equal(plan.items[0]!.status, 'ready');
  assert.deepEqual(await tree(), files, 'the review changes nothing');

  assert.deepEqual(statuses(await move('New', ['a'])), { a: 'moved' });
  assert.deepEqual(await tree(), Object.fromEntries(Object.entries(files).map(([f, text]) => [f.replace('/Old/', '/New/'), text])));
  assert.deepEqual(assets.get('a'), JSON.parse(JSON.stringify(before).replaceAll('Old/', 'New/')));
  assert.deepEqual(await journals(), []);
  await assert.rejects(fs.stat(media('Old/.tedography-display')), 'its empty display folder is gone');
  assert.ok((await fs.stat(media('Old'))).isDirectory(), 'the old folder is kept');
});

it('a derived display stays where it is', async () => {
  const { displayArchivePath: _, ...heic } = await photo('h', 'Old/h.HEIC', { displayStorageType: 'derived-root', displayStorageRootId: null, displayDerivedPath: 'display/h.jpg' });
  assets.set('h', heic);
  await move('New', ['h']);
  assert.equal(assets.get('h')!.displayDerivedPath, 'display/h.jpg');
  assert.ok(!('displayArchivePath' in assets.get('h')!));
});

it('takes a Live Photo\'s movie with the HEIC, and not with another photo of that name or when it is a photo itself', async () => {
  await photo('heic', 'Old/IMG_1.HEIC');
  await photo('jpg', 'Old/IMG_1.jpg');
  await put(media('Old/IMG_1.MOV'), 'movie');
  await move('New', ['jpg']);
  assert.deepEqual(await names(), ['Media/New/IMG_1.jpg', 'Media/Old/IMG_1.HEIC', 'Media/Old/IMG_1.MOV']);
  add('movie', 'Old/IMG_1.MOV');
  await move('New/Sub', ['heic']);
  assert.ok((await names()).includes('Media/Old/IMG_1.MOV'));
  assets.delete('movie');
  await photo('heic2', 'Old/IMG_1.HEIC');
  await move('New', ['heic2']);
  assert.deepEqual(await names(), ['Media/New/IMG_1.HEIC', 'Media/New/IMG_1.MOV', 'Media/New/IMG_1.jpg', 'Media/New/Sub/IMG_1.HEIC']);
});

it('never overwrites: same folder, taken names, identical files and two of one name', async () => {
  await photo('here', 'New/here.jpg');
  await photo('taken', 'Old/x.jpg');
  await put(media('New/X.JPG'), 'something else');
  await photo('same', 'Old/y.jpg');
  await put(media('New/y.jpg'), 'picture same');
  await photo('one', 'Old/z.jpg');
  await photo('two', 'Older/Z.jpg');
  await photo('ghost', 'Old/g.jpg');
  add('lost', 'New/g.jpg');
  await photo('raw', 'Old/r.jpg', { rawOriginal: { storageRootId: 'media', archivePath: 'Old/r.NEF', contentHash: 'r', fileSizeBytes: 3, fileFormat: 'nef', attachedAt: '' } });
  await put(media('Old/r.NEF'), 'raw');
  await put(media('New/r.NEF'), 'other raw');
  const files = await tree();
  const items = await move('New', ['here', 'taken', 'same', 'one', 'two', 'ghost', 'raw', 'nobody']);
  assert.deepEqual(statuses(items), { here: 'alreadyThere', taken: 'nameTaken', same: 'identical', one: 'moved', two: 'nameTaken', ghost: 'nameTaken', raw: 'nameTaken', nobody: 'missing' });
  assert.match(items.find((i) => i.assetId === 'same')!.message, /isn't in Tedography/);
  files['Media/New/z.jpg'] = files['Media/Old/z.jpg']!;
  delete files['Media/Old/z.jpg'];
  assert.deepEqual(await tree(), files);
});

it('leaves slides, photos being edited and photos with a missing file', async () => {
  await photo('slide', 'Old/s.ARW', { cameraRole: 'scanner', externalSourceId: 'cap_1' });
  await photo('edit', 'Old/e.HEIC');
  editing.add('edit');
  add('gone', 'Old/gone.jpg');
  await photo('elsewhere', 'Old/f.jpg', { displayArchivePath: 'Other/f.jpg' });
  const files = await tree();
  assert.deepEqual(statuses(await move('New', ['slide', 'edit', 'gone', 'elsewhere'])), { slide: 'slide', edit: 'editing', gone: 'missing', elsewhere: 'error' });
  assert.deepEqual(await tree(), files);
});

it('keeps an original and its edited copies together, unless asked not to', async () => {
  const family = async () => {
    await photo('orig', 'Old/o.HEIC', { editedAssetIds: ['copy', 'far'] });
    await photo('copy', 'Old/o_edited.jpg', { sourceAssetId: 'orig' });
    await photo('far', 'Else/o_far.jpg', { sourceAssetId: 'orig' });
  };
  await family();
  const items = await move('New', ['copy']);
  assert.deepEqual(statuses(items), { orig: 'moved', copy: 'moved' });
  assert.deepEqual(items.map((i) => i.added), [false, true]);
  await fs.rm(media('New'), { recursive: true });
  await family();
  assert.deepEqual(statuses(await move('New', ['orig'], false)), { orig: 'moved' });
  await fs.rm(media('New'), { recursive: true });
  await family();
  await put(media('New/o_edited.jpg'), 'in the way');
  assert.deepEqual(statuses(await move('New', ['orig'])), { orig: 'heldBack', copy: 'nameTaken' });
});

it('uses the folder\'s spelling on disk, creates new folders, and refuses unsuitable ones', async () => {
  await photo('a', 'Old/a.jpg');
  await photo('b', 'Old/b.jpg');
  await move('new', ['a']);
  assert.equal(assets.get('a')!.originalArchivePath, 'New/a.jpg');
  const plan = await planMove(ask('Trips/2024', ['b']), deps());
  assert.equal(plan.folderExists, false);
  await assert.rejects(fs.stat(media('Trips')), 'the review creates nothing');
  await move('Trips/2024', ['b']);
  assert.equal(await fs.readFile(media('Trips/2024/b.jpg'), 'utf-8'), 'picture b');
  for (const bad of ['', '/', '../Other', 'New/../../x', 'trash', 'Trash/New', '.hidden', 'a:b', 'New/a.jpg', 'end.']) await assert.rejects(planMove(ask(bad, ['b']), deps()), { name: 'Error' }, bad);
});

it('puts the files back when the record can\'t be changed, and carries on with the rest', async () => {
  await photo('bad', 'Old/bad.jpg');
  await put(unrotated('Old/bad.jpg'), 'unturned');
  await photo('good', 'Old/good.jpg');
  const files = await tree();
  onUpdate = (before, save) => {
    if (before.id === 'bad') throw new Error('no connection');
    return save();
  };
  const items = await move('New', ['bad', 'good']);
  assert.deepEqual(statuses(items), { bad: 'error', good: 'moved' });
  assert.match(items[0]!.message, /back where they were: no connection/);
  files['Media/New/good.jpg'] = files['Media/Old/good.jpg']!;
  delete files['Media/Old/good.jpg'];
  assert.deepEqual(await tree(), files);
  onUpdate = () => null;
  assert.match((await move('New', ['bad']))[0]!.message, /changed meanwhile/);
  assert.deepEqual(await tree(), files);
});

it('counts a move as done when the change was saved but the answer was lost', async () => {
  await photo('a', 'Old/a.jpg');
  onUpdate = (_, save) => {
    save();
    throw new Error('timed out');
  };
  assert.deepEqual(statuses(await move('New', ['a'])), { a: 'moved' });
  assert.deepEqual(await names(), ['Media/New/a.jpg']);
});

it('repairs a move cut short at any point, in the direction the record shows', async () => {
  const files = [
    { from: 'Old/a.jpg', to: 'New/a.jpg' },
    { from: 'Old/a.NEF', to: 'New/a.NEF' },
    { from: 'Old/a.MOV', to: 'New/a.MOV' }
  ];
  for (const saved of [false, true]) {
    for (let done = saved ? 3 : 0; done <= 3; done++) {
      await fs.rm(media(), { recursive: true });
      for (const [i, f] of files.entries()) await put(media(i < done ? f.to : f.from), f.from);
      add('a', saved ? 'New/a.jpg' : 'Old/a.jpg');
      await writeJournal(pending(), { assetId: 'a', filename: 'a.jpg', from: 'Old/a.jpg', to: 'New/a.jpg', files: files.map((f) => ({ from: media(f.from), to: media(f.to) })) });
      const r = await recoverInterruptedMoves(deps());
      assert.deepEqual([r.finished.length, r.undone.length, r.problems.size], saved ? [1, 0, 0] : [0, 1, 0]);
      const at = saved ? 'New' : 'Old';
      assert.deepEqual(await tree(), Object.fromEntries(files.map((f) => [`Media/${at}/${path.basename(f.from)}`, f.from])), `saved ${saved}, ${done} files moved`);
    }
  }
});

it('keeps the journal and refuses the photo when a cut-short move can\'t be repaired', async () => {
  await photo('a', 'Old/a.jpg');
  await photo('b', 'Old/b.jpg');
  await put(media('New/a.jpg'), 'something new');
  await writeJournal(pending(), { assetId: 'a', filename: 'a.jpg', from: 'Old/a.jpg', to: 'New/a.jpg', files: [{ from: media('Old/a.jpg'), to: media('New/a.jpg') }] });
  const items = await move('Third', ['a', 'b']);
  assert.deepEqual(statuses(items), { a: 'error', b: 'moved' });
  assert.match(items[0]!.message, /could not be repaired/);
  assert.equal((await journals()).length, 1);
  assert.equal(await fs.readFile(media('Old/a.jpg'), 'utf-8'), 'picture a');
});

it('runs one move at a time', async () => {
  await photo('a', 'Old/a.jpg');
  const [first, second] = await Promise.allSettled([movePhotos(ask('New', ['a']), deps()), movePhotos(ask('New', ['a']), deps())]);
  assert.equal(first.status, 'fulfilled');
  assert.match(String((second as PromiseRejectedResult).reason), /still running/);
});

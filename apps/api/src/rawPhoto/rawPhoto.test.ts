import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, it } from 'node:test';
import sharp from 'sharp';
import { MediaType, PhotoState, type MediaAsset } from '@tedography/domain';
import type { StorageRootConfig } from '../config.js';
import type { RawPhotoAssetUpdate } from '../repositories/assetRepository.js';
import { moveArchiveFileToTrash } from '../import/archiveTrash.js';
import { computeSha256ForFile } from '../import/fileHash.js';
import { exportOneAsset } from '../editQueue/exportService.js';
import type { ExportNameRecord } from '../editQueue/exportNames.js';
import { attachNef, detachNef, proposePairs, scanNefFolder, type NefAttachDeps } from './attachService.js';
import {
  getRawPhotoInfo,
  openRawPhotoMaster,
  RawPhotoError,
  rawSourceOf,
  replaceRawPhotoDisplay,
  restoreRawPhotoDisplay,
  rotateRawPhotoDisplay,
  type RawPhotoDeps
} from './displayService.js';
import { editRawPhotoVersion, prepareRawPhotoVersionForPhotoBridge, type EditVersionDeps } from './editVersionService.js';
import type { ManifestEntry } from '../editQueue/manifest.js';
import { matchEditedFilename } from '../editQueue/editedFilenameMatch.js';
import { hasPictureNumber, nefProblem, pictureNumber } from './nefFile.js';

const AT = '2005-03-26T17:00:51.000Z';
let work: string;
let root: StorageRootConfig;
let assets: Map<string, MediaAsset>;
let failUpdate: boolean;
let opened: string[];
let jpgHash: string;

const inLibrary = (relative: string) => path.join(root.absolutePath, relative);
const derived = (relative: string) => path.join(work, 'derived', relative);
async function jpeg(file: string, width: number, height: number, color: string): Promise<string> {
  await fs.mkdir(path.dirname(file), { recursive: true });
  await sharp({ create: { width, height, channels: 3, background: color } }).jpeg().toFile(file);
  return computeSha256ForFile(file);
}
const update = async (id: string, fields: RawPhotoAssetUpdate): Promise<MediaAsset | null> => {
  if (failUpdate) throw new Error('database unavailable');
  const asset = assets.get(id);
  if (!asset) return null;
  const next = { ...asset, ...fields } as MediaAsset;
  assets.set(id, next);
  return next;
};
const thumb = async (source: string, target: string): Promise<void> => {
  await fs.mkdir(path.dirname(target), { recursive: true });
  await sharp(source).resize(100).jpeg().toFile(target);
};
const deps = (): RawPhotoDeps => ({
  photoshopApp: path.join(work, 'Adobe Photoshop.app'),
  mastersPath: path.join(work, 'masters'),
  returnPath: path.join(work, 'returned'),
  findAsset: async (id) => assets.get(id) ?? null,
  updateAsset: update,
  getStorageRoot: (id) => (id === root.id ? root : null),
  hashFile: computeSha256ForFile,
  convertToDisplayJpeg: async (_source, target) => {
    await jpeg(target, 1500, 1000, '#345');
  },
  rotateJpeg: async (source, target, degrees) => {
    await sharp(source).rotate(degrees).jpeg().toFile(target);
  },
  generateThumbnail: thumb,
  thumbnailRelativePathFor: (hash) => `thumbnails/${hash}.jpg`,
  resolveDerivedAbsolutePath: derived,
  moveToTrash: async (storageRoot, relative) => {
    await moveArchiveFileToTrash(storageRoot, relative);
  },
  exportedName: async () => '_DSC1302__tdg0f1023d0.NEF',
  openInApp: async (_app, file) => {
    opened.push(file);
  }
});
const attachDeps = (): NefAttachDeps => ({
  findAsset: async (id) => assets.get(id) ?? null,
  findByCaptureInstants: async () => [...assets.values()],
  findByRawContentHashes: async (hashes) =>
    [...assets.values()].filter((a) => hashes.includes(a.originalContentHash) || (a.rawOriginal && hashes.includes(a.rawOriginal.contentHash))),
  updateAsset: update,
  getStorageRoot: (id) => (id === root.id ? root : null),
  hashFile: computeSha256ForFile,
  readCaptureDate: async () => new Date(AT),
  nefProblem: async (file) => ((await fs.readFile(file, 'utf-8')).startsWith('NEF') ? null : 'It is not a Nikon RAW file'),
  moveToTrash: deps().moveToTrash
});

function photo(id: string, filename: string, more: Partial<MediaAsset> = {}): MediaAsset {
  return {
    id,
    filename,
    mediaType: MediaType.Photo,
    photoState: PhotoState.Keep,
    captureDateTime: '2024-05-26T17:00:51.000Z',
    captureDateTimeSource: 'changed-after-import',
    exifCaptureDateTime: AT,
    width: 1500,
    height: 1000,
    importedAt: '2024-06-01T00:00:00.000Z',
    originalStorageRootId: 'media',
    originalArchivePath: `Trip/${filename}`,
    originalFileSizeBytes: 1,
    originalContentHash: jpgHash,
    originalFileFormat: 'jpg',
    displayStorageType: 'archive-root',
    displayStorageRootId: 'media',
    displayArchivePath: `Trip/${filename}`,
    displayFileFormat: 'jpg',
    thumbnailStorageType: 'derived-root',
    thumbnailDerivedPath: `thumbnails/${jpgHash}.jpg`,
    albumIds: ['album'],
    people: [{ personId: 'p', displayName: 'P', source: 'manual-asset-tag' }],
    customLocationLabel: 'A caption',
    ...more
  };
}
const kept = (a: MediaAsset) => [a.id, a.filename, a.captureDateTime, a.captureDateTimeSource, a.albumIds, a.people, a.customLocationLabel, a.originalArchivePath, a.originalContentHash];

beforeEach(async () => {
  work = await fs.mkdtemp(path.join(os.tmpdir(), 'raw-photo-'));
  root = { id: 'media', label: 'Media', absolutePath: path.join(work, 'Media') };
  assets = new Map();
  opened = [];
  failUpdate = false;
  jpgHash = await jpeg(inLibrary('Trip/_DSC1302.jpg'), 1500, 1000, '#a52');
  await thumb(inLibrary('Trip/_DSC1302.jpg'), derived(`thumbnails/${jpgHash}.jpg`));
  await fs.mkdir(path.join(work, 'source'), { recursive: true });
  await fs.writeFile(path.join(work, 'source/_DSC1302.NEF'), 'NEF data');
  assets.set('a', photo('a', '_DSC1302.jpg'));
});
afterEach(() => fs.rm(work, { recursive: true, force: true }));

async function attached(): Promise<MediaAsset> {
  return attachNef({ assetId: 'a', nefPath: path.join(work, 'source/_DSC1302.NEF') }, attachDeps());
}
const topColor = async (file: string) => [...(await sharp(file).resize(1, 1).raw().toBuffer())];

describe('NEF names and content', () => {
  it('finds the picture number', () => {
    assert.equal(pictureNumber('_DSC1302.NEF'), '1302');
    assert.equal(pictureNumber('DSC_0029.NEF'), '0029');
    assert.equal(pictureNumber('Picture.NEF'), null);
    assert.ok(hasPictureNumber('_DSC1302_NX.jpg', '1302'));
    assert.ok(!hasPictureNumber('_DSC11302.jpg', '1302'));
  });
  it('goes by content, not name', async () => {
    const fake = path.join(work, 'fake.NEF');
    await fs.copyFile(inLibrary('Trip/_DSC1302.jpg'), fake);
    assert.match((await nefProblem(fake)) ?? '', /JPEG with a \.NEF name/);
    await fs.writeFile(fake, '<html>');
    assert.match((await nefProblem(fake)) ?? '', /not a Nikon RAW/);
  });
});

describe('matching', () => {
  const nef = (name: string, at: string | null = AT) => ({ nefPath: `/x/${name}`, hash: name, capturedAt: at ? new Date(at) : null });
  it('is sure only when time and number match and nothing competes', () => {
    const photos = [photo('a', '_DSC1302.jpg'), photo('b', '_DSC1303.jpg')];
    const { proposals } = proposePairs([nef('_DSC1302.NEF')], photos);
    assert.equal(proposals[0]!.confidence, 'sure');
    assert.deepEqual(proposals[0]!.candidates.map((c) => c.assetId), ['a']);
  });
  it('asks to check a number that differs, several photos, or several RAW files', () => {
    assert.equal(proposePairs([nef('_DSC1302.NEF')], [photo('b', '_DSC1303.jpg')]).proposals[0]!.confidence, 'check');
    const two = proposePairs([nef('_DSC1302.NEF')], [photo('e', '_DSC1302_edited.jpg', { sourceAssetId: 'a' }), photo('a', '_DSC1302.jpg')]).proposals[0]!;
    assert.equal(two.confidence, 'check');
    assert.equal(two.candidates[0]!.assetId, 'a');
    assert.deepEqual(proposePairs([nef('_DSC1302.NEF'), nef('DSC_1302.NEF')], [photo('a', '_DSC1302.jpg')]).proposals.map((p) => p.confidence), ['check', 'check']);
  });
  it('never matches on the number alone, nor to slides or photos with a RAW file', () => {
    const others = [
      photo('a', '_DSC1302.jpg', { exifCaptureDateTime: '2005-03-27T17:00:51.000Z', captureDateTime: null }),
      photo('s', '_DSC1302.jpg', { cameraRole: 'scanner' }),
      photo('n', '_DSC1302.NEF', { originalFileFormat: 'nef' })
    ];
    assert.deepEqual(proposePairs([nef('_DSC1302.NEF'), nef('x.NEF', null)], others), { proposals: [], withoutPhoto: ['/x/_DSC1302.NEF', '/x/x.NEF'] });
  });
});

describe('attaching', () => {
  it('copies the NEF beside the photo and changes nothing else', async () => {
    const before = kept(assets.get('a')!);
    const asset = await attached();
    assert.equal(asset.rawOriginal?.archivePath, 'Trip/_DSC1302.NEF');
    assert.equal(await fs.readFile(inLibrary('Trip/_DSC1302.NEF'), 'utf-8'), 'NEF data');
    assert.equal(await fs.readFile(path.join(work, 'source/_DSC1302.NEF'), 'utf-8'), 'NEF data');
    assert.deepEqual(kept(asset), before);
    assert.equal(asset.displayArchivePath, 'Trip/_DSC1302.jpg');
    assert.equal(rawSourceOf(asset)?.archivePath, 'Trip/_DSC1302.NEF');
  });
  it('refuses a second NEF, and one that belongs to another photo', async () => {
    await attached();
    await assert.rejects(attached(), /already has a RAW file/);
    assets.set('b', photo('b', '_DSC1302b.jpg'));
    await assert.rejects(attachNef({ assetId: 'b', nefPath: path.join(work, 'source/_DSC1302.NEF') }, attachDeps()), /already belongs to/);
  });
  it('never overwrites a different file of the same name', async () => {
    await fs.writeFile(inLibrary('Trip/_DSC1302.NEF'), 'NEF of another picture');
    const asset = await attached();
    assert.match(asset.rawOriginal!.archivePath, /^Trip\/_DSC1302-[0-9a-f]{8}\.NEF$/);
    assert.equal(await fs.readFile(inLibrary('Trip/_DSC1302.NEF'), 'utf-8'), 'NEF of another picture');
  });
  it('removes its copy if the record cannot be saved', async () => {
    failUpdate = true;
    await assert.rejects(attached(), /database unavailable/);
    assert.deepEqual((await fs.readdir(inLibrary('Trip'))).sort(), ['_DSC1302.jpg']);
  });
  it('scans a folder: matches, duplicates, files that are not RAW, and files already held', async () => {
    await fs.mkdir(path.join(work, 'source/sub'));
    await fs.writeFile(path.join(work, 'source/sub/_DSC1302 copy.NEF'), 'NEF data');
    await fs.writeFile(path.join(work, 'source/page.NEF'), '<html>');
    const scan = await scanNefFolder(path.join(work, 'source'), attachDeps());
    assert.deepEqual([scan.nefCount, scan.duplicates, scan.proposals.length, scan.notNef.length, scan.alreadyInLibrary], [2, 1, 1, 1, 0]);
    await attached();
    assert.equal((await scanNefFolder(path.join(work, 'source'), attachDeps())).alreadyInLibrary, 1);
  });
  it('can be undone, but not once there are edits', async () => {
    await attached();
    await detachNef('a', attachDeps());
    assert.equal(rawSourceOf(assets.get('a')!), null);
    assert.equal(await fs.readFile(inLibrary('Trash/Trip/_DSC1302.NEF'), 'utf-8'), 'NEF data');
    await attached();
    const edit = path.join(work, 'returned/edit.jpg');
    await jpeg(edit, 1400, 900, '#080');
    await replaceRawPhotoDisplay('a', edit, 'edit.jpg', deps());
    await assert.rejects(detachNef('a', attachDeps()), /has edits/);
  });
});

describe('replace, restore and rotate', () => {
  async function replaced(color = '#080'): Promise<{ sha: string; asset: MediaAsset }> {
    const edit = path.join(work, `returned/${color.slice(1)}.jpg`);
    const sha = await jpeg(edit, 1400, 1100, color);
    return { sha, asset: await replaceRawPhotoDisplay('a', edit, `${color.slice(1)}.jpg`, deps()) };
  }
  it('replaces the display in place and keeps everything else', async () => {
    await attached();
    const before = kept(assets.get('a')!);
    const { sha, asset } = await replaced();
    assert.equal(assets.size, 1);
    assert.deepEqual(kept(asset), before);
    assert.equal(asset.displayArchivePath, `Trip/.tedography-display/_DSC1302__${sha.slice(0, 12)}.jpg`);
    assert.deepEqual([asset.width, asset.height, asset.displayContentHash], [1400, 1100, sha]);
    assert.equal(await computeSha256ForFile(inLibrary('Trip/_DSC1302.jpg')), jpgHash);
    assert.ok((await topColor(derived(`thumbnails/${jpgHash}.jpg`)))[1]! > 100, 'the thumbnail shows the edit');
  });
  it('restores the original and any earlier edit, deleting nothing', async () => {
    await attached();
    const first = await replaced('#080');
    const second = await replaced('#008');
    const back = await restoreRawPhotoDisplay('a', 'original', deps());
    assert.deepEqual([back.displayArchivePath, back.displaySource, back.displayContentHash, back.width], ['Trip/_DSC1302.jpg', null, null, 1500]);
    assert.ok((await topColor(derived(`thumbnails/${jpgHash}.jpg`)))[0]! > 140, 'the thumbnail shows the original');
    const one = await restoreRawPhotoDisplay('a', first.sha, deps());
    assert.equal(one.displayContentHash, first.sha);
    const info = await getRawPhotoInfo('a', deps());
    assert.deepEqual(info.versions.map((v) => [v.id, v.current, v.status]), [
      [second.sha, false, 'available'],
      [first.sha, true, 'available'],
      ['original', false, 'available']
    ]);
  });
  it('refuses a changed or missing version, and a bad JPEG, leaving the photo as it was', async () => {
    await attached();
    const { sha, asset } = await replaced();
    await restoreRawPhotoDisplay('a', 'original', deps());
    await fs.appendFile(inLibrary(asset.displayArchivePath!), 'x');
    await assert.rejects(restoreRawPhotoDisplay('a', sha, deps()), /missing or has changed/);
    await fs.writeFile(path.join(work, 'returned/bad.jpg'), 'not a jpeg');
    await assert.rejects(replaceRawPhotoDisplay('a', path.join(work, 'returned/bad.jpg'), 'bad.jpg', deps()), RawPhotoError);
    assert.equal(assets.get('a')!.displayArchivePath, 'Trip/_DSC1302.jpg');
  });
  it('accepts a small edit only of a photo that is no larger now, at its own size', async () => {
    await attached();
    const small = path.join(work, 'returned/small.jpg');
    const sha = await jpeg(small, 812, 720, '#484');
    const before = assets.get('a')!;
    await assert.rejects(replaceRawPhotoDisplay('a', small, 'small.jpg', deps()), /too small \(812×720; at least 1000 px/);
    assert.deepEqual(assets.get('a'), before);
    // No known size: the usual limit.
    assets.set('a', { ...before, width: null, height: null } as unknown as MediaAsset);
    await assert.rejects(replaceRawPhotoDisplay('a', small, 'small.jpg', deps()), /at least 1000 px/);
    // Smaller than what it shows now, on the long edge.
    assets.set('a', { ...before, width: 700, height: 830 });
    await assert.rejects(replaceRawPhotoDisplay('a', small, 'small.jpg', deps()), /at least 830 px/);
    assets.set('a', { ...before, width: 803, height: 698 });
    const after = await replaceRawPhotoDisplay('a', small, 'small.jpg', deps());
    assert.deepEqual([after.width, after.height, after.displayContentHash], [812, 720, sha]);
    assert.equal(await computeSha256ForFile(inLibrary(after.displayArchivePath!)), sha);
    assert.deepEqual(kept(after), kept(before));
    // The earlier picture can still be restored.
    assert.equal((await restoreRawPhotoDisplay('a', 'original', deps())).displayContentHash ?? null, null);
  });

  it('leaves nothing behind when the record cannot be saved', async () => {
    await attached();
    const edit = path.join(work, 'returned/e.jpg');
    await jpeg(edit, 1400, 900, '#080');
    failUpdate = true;
    await assert.rejects(replaceRawPhotoDisplay('a', edit, 'e.jpg', deps()), /database unavailable/);
    assert.deepEqual(await fs.readdir(inLibrary('Trip/.tedography-display')), []);
    assert.deepEqual(await fs.readdir(derived('thumbnails')), [`${jpgHash}.jpg`]);
    assert.ok(await fs.stat(edit));
  });
  it('rotates as a new version, never the original', async () => {
    await attached();
    const asset = await rotateRawPhotoDisplay('a', 90, deps());
    assert.deepEqual([asset.width, asset.height, asset.displayVersions?.[0]?.source], [1000, 1500, 'rotation']);
    assert.equal(await computeSha256ForFile(inLibrary('Trip/_DSC1302.jpg')), jpgHash);
  });
  it('works for a photo whose own original is a NEF, and refuses one without a RAW file', async () => {
    await assert.rejects(replaceRawPhotoDisplay('a', 'x', 'x', deps()), /no Nikon RAW/);
    await fs.writeFile(inLibrary('Trip/_DSC1400.NEF'), 'NEF own');
    const hash = await computeSha256ForFile(inLibrary('Trip/_DSC1400.NEF'));
    assets.set('a', photo('a', '_DSC1400.NEF', { originalFileFormat: 'nef', originalContentHash: hash, displayStorageType: 'derived-root', displayArchivePath: null, displayDerivedPath: `display-jpegs/${hash}.jpg` }));
    const { asset } = await replaced();
    assert.match(asset.displayArchivePath!, /_DSC1400__/);
    const back = await restoreRawPhotoDisplay('a', 'original', deps());
    assert.deepEqual([back.displayStorageType, back.displayDerivedPath], ['derived-root', `display-jpegs/${hash}.jpg`]);
    assert.equal(await fs.readFile(inLibrary('Trip/_DSC1400.NEF'), 'utf-8'), 'NEF own');
  });
  it('ties a version to its Photoshop master and opens only the photo’s own', async () => {
    await attached();
    const { sha } = await replaced();
    const dir = path.join(work, 'masters/_DSC1302__tdg0f1023d0/session');
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, 'x.psd'), 'psd');
    await fs.writeFile(path.join(dir, 'record.json'), JSON.stringify({ files: [{ role: 'finished JPEG', sha }] }));
    const info = await getRawPhotoInfo('a', deps());
    assert.equal(info.versions[0]!.masterPath, path.join(dir, 'x.psd'));
    await openRawPhotoMaster('a', undefined, deps());
    assert.deepEqual(opened, [path.join(dir, 'x.psd')]);
    await assert.rejects(openRawPhotoMaster('a', '/etc/hosts', deps()), /Not one of/);
  });
});

describe('editing a version', () => {
  const activeEdits = () => path.join(work, 'Active Edits');
  let names: Map<string, ExportNameRecord>;
  let manifest: ManifestEntry[];
  const editDeps = (): EditVersionDeps => ({
    raw: { ...deps(), exportedName: async (id) => names.get(id)?.exportedFilename ?? null },
    exportPath: activeEdits(),
    names: {
      find: async (id) => names.get(id) ?? null,
      claim: async (record) => {
        if (!names.has(record.assetId)) names.set(record.assetId, record);
        return names.get(record.assetId)!;
      },
      markExported: async (id) => {
        names.get(id)!.exported = true;
      }
    },
    loadManifestEntries: async () => manifest,
    saveManifestEntry: async (entry) => {
      manifest = [...manifest.filter((e) => e.sourceAssetId !== entry.sourceAssetId), entry];
    }
  });
  async function withEdit(): Promise<string> {
    await fs.mkdir(path.join(work, 'Adobe Photoshop.app'), { recursive: true });
    await attached();
    const edit = path.join(work, 'returned/old.jpg');
    const sha = await jpeg(edit, 1400, 1100, '#080');
    await replaceRawPhotoDisplay('a', edit, 'old.jpg', deps());
    return sha;
  }
  beforeEach(() => {
    names = new Map();
    manifest = [];
  });

  it('opens a copy of an edit, and the finished edit finds its photo', async () => {
    const sha = await withEdit();
    const before = structuredClone(assets.get('a'));
    const started = await editRawPhotoVersion('a', sha, editDeps());
    assert.equal(started.kind, 'copy');
    assert.deepEqual(opened, [started.opened]);
    assert.equal(path.dirname(started.opened), activeEdits());
    assert.match(path.basename(started.opened), new RegExp(`^_DSC1302__tdg[0-9a-f]{8}-version-${sha.slice(0, 8)}\\.jpg$`));
    assert.equal(await computeSha256ForFile(started.opened), sha);
    assert.deepEqual(assets.get('a'), before);
    const match = matchEditedFilename(started.returnFilename, manifest);
    assert.equal(match.kind === 'matched' && match.entry.sourceAssetId, 'a');
    // Saving under the copy's own name works too.
    assert.equal(matchEditedFilename(path.basename(started.opened).replace('.jpg', '_edited.jpg'), manifest).kind, 'matched');
  });
  it('reuses an untouched copy, and never overwrites one with work in it', async () => {
    const sha = await withEdit();
    const first = await editRawPhotoVersion('a', sha, editDeps());
    assert.equal((await editRawPhotoVersion('a', sha, editDeps())).opened, first.opened);
    await fs.appendFile(first.opened, 'work');
    const changed = await computeSha256ForFile(first.opened);
    const next = await editRawPhotoVersion('a', sha, editDeps());
    assert.notEqual(next.opened, first.opened);
    assert.equal(await computeSha256ForFile(next.opened), sha);
    assert.equal(await computeSha256ForFile(first.opened), changed);
  });
  it('edits the original from a copy of the untouched RAW file, whatever is showing', async () => {
    await withEdit();
    const started = await editRawPhotoVersion('a', 'original', editDeps());
    assert.deepEqual([started.kind, started.hasSettings, path.extname(started.opened)], ['raw', false, '.NEF']);
    assert.equal(await fs.readFile(started.opened, 'utf-8'), 'NEF data');
    assert.deepEqual(opened, [started.opened]);
    await fs.writeFile(started.opened.replace(/NEF$/, 'xmp'), 'settings');
    const again = await editRawPhotoVersion('a', 'original', editDeps());
    assert.deepEqual([again.opened, again.hasSettings], [started.opened, true]);
    assert.equal(manifest.length, 1);
  });
  it('still makes the RAW copy after a version was edited first', async () => {
    const sha = await withEdit();
    await editRawPhotoVersion('a', sha, editDeps());
    const started = await editRawPhotoVersion('a', 'original', editDeps());
    assert.equal(await fs.readFile(started.opened, 'utf-8'), 'NEF data');
  });
  it('opens the layered Photoshop file when the version has one', async () => {
    const sha = await withEdit();
    names.set('a', { assetId: 'a', exportedFilename: '_DSC1302__tdg0f1023d0.NEF', originalFilename: '_DSC1302.NEF', exported: true, createdAt: 'x' });
    const dir = path.join(work, 'masters/_DSC1302__tdg0f1023d0/session');
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, 'x.psd'), 'psd');
    await fs.writeFile(path.join(dir, 'record.json'), JSON.stringify({ files: [{ role: 'finished JPEG', sha }] }));
    const started = await editRawPhotoVersion('a', sha, editDeps());
    assert.deepEqual([started.kind, started.opened, started.returnFilename], ['master', path.join(dir, 'x.psd'), '_DSC1302__tdg0f1023d0_edited.jpg']);
    await assert.rejects(fs.stat(activeEdits()), /ENOENT/);
  });
  it('prepares any version for PhotoBridge: the RAW file is exported, and the name says where to start', async () => {
    const sha = await withEdit();
    const before = structuredClone(assets.get('a'));
    const d = editDeps();
    const noPhotoshop = { ...d, raw: { ...d.raw, photoshopApp: null } };
    const { request } = await prepareRawPhotoVersionForPhotoBridge('a', sha, noPhotoshop);
    const working = names.get('a')!.exportedFilename.replace(/\.NEF$/, '');
    assert.equal(request, `Edit ${working}-version-${sha.slice(0, 8)}`);
    assert.equal((await prepareRawPhotoVersionForPhotoBridge('a', 'original', noPhotoshop)).request, `Edit ${working}-original`);
    // Only the RAW copy, listed for this photo; nothing opens and the photo is unchanged.
    assert.deepEqual(await fs.readdir(activeEdits()), [`${working}.NEF`]);
    assert.deepEqual(manifest.map((e) => [e.sourceAssetId, e.exportedFilename]), [['a', `${working}.NEF`]]);
    assert.deepEqual(opened, []);
    assert.deepEqual(assets.get('a'), before);
  });
  it('prepares nothing for a changed or unknown version', async () => {
    const sha = await withEdit();
    await assert.rejects(prepareRawPhotoVersionForPhotoBridge('a', 'nope', editDeps()), /Not one of/);
    await fs.appendFile(inLibrary(assets.get('a')!.displayArchivePath!), 'x');
    await assert.rejects(prepareRawPhotoVersionForPhotoBridge('a', sha, editDeps()), /missing or has changed/);
    await assert.rejects(fs.stat(activeEdits()), /ENOENT/);
  });
  it('opens and copies nothing for a changed or unknown version, or without Photoshop', async () => {
    const sha = await withEdit();
    await assert.rejects(editRawPhotoVersion('a', 'nope', editDeps()), /Not one of/);
    const d = editDeps();
    await assert.rejects(editRawPhotoVersion('a', sha, { ...d, raw: { ...d.raw, photoshopApp: null } }), RawPhotoError);
    await fs.appendFile(inLibrary(assets.get('a')!.displayArchivePath!), 'x');
    await assert.rejects(editRawPhotoVersion('a', sha, editDeps()), /missing or has changed/);
    assert.deepEqual(opened, []);
    await assert.rejects(fs.stat(activeEdits()), /ENOENT/);
  });
});

describe('Edit Queue export', () => {
  it('exports the NEF under the photo’s working name, even if it was exported as a JPEG before', async () => {
    const record: ExportNameRecord = { assetId: 'a', exportedFilename: '_DSC1302__tdg0f1023d0.jpg', originalFilename: '_DSC1302.jpg', exported: true, createdAt: 'x' };
    const exportPath = path.join(work, 'Active Edits');
    const nefPath = path.join(work, 'source/_DSC1302.NEF');
    const context = {
      exportPath,
      manifestEntries: [],
      names: { find: async () => record, claim: async () => record, markExported: async () => undefined },
      force: false,
      hashFile: computeSha256ForFile
    };
    const input = { assetId: 'a', filename: '_DSC1302.NEF', sourcePath: nefPath, contentHash: await computeSha256ForFile(nefPath), note: '' };
    const first = await exportOneAsset(input, context);
    assert.deepEqual([first.result.status, first.result.exportedFilename], ['exported', '_DSC1302__tdg0f1023d0.NEF']);
    assert.equal(first.manifestEntry?.originalFilename, '_DSC1302.NEF');
    assert.equal((await exportOneAsset(input, context)).result.status, 'alreadyExported');
  });
});

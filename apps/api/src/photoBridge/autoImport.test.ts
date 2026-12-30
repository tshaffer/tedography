import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import type { ImportOutcome, ImportRequest } from '../editQueue/importService.js';
import { readManifest, updateManifestNote } from '../editQueue/manifest.js';
import { createAutoImporter } from './autoImport.js';

const sha = (text: string): string => createHash('sha256').update(text).digest('hex');
const NAME = '_DSC1__tdgaa_edited_photobridge.jpg';

async function setup(respond: (f: ImportRequest, file: string) => Promise<ImportOutcome> | ImportOutcome) {
  const base = await fs.mkdtemp(path.join(os.tmpdir(), 'auto-import-'));
  const returned = path.join(base, 'returned');
  const masters = path.join(base, 'PhotoBridge Masters');
  await fs.mkdir(returned, { recursive: true });
  const requests: ImportRequest[] = [];
  let time = 1_000_000;
  const importer = createAutoImporter({
    mastersPath: masters,
    returnPath: async () => returned,
    hashFile: async (f) => sha(await fs.readFile(f, 'utf-8')),
    importFiles: async (files) => {
      requests.push(...files);
      return respond(files[0]!, path.join(returned, files[0]!.filename));
    },
    now: () => time
  });
  const record = async (working: string, session: string, jpegName: string, content: string): Promise<void> => {
    const dir = path.join(masters, 'Digital Photos', working, session);
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, 'record.json'), JSON.stringify({ files: [{ role: 'finished JPEG', path: `/x/${jpegName}`, sha: sha(content) }] }));
  };
  const put = (name: string, content: string): Promise<void> => fs.writeFile(path.join(returned, name), content);
  return { importer, record, put, requests, returned, wait: (ms: number) => void (time += ms), done: () => fs.rm(base, { recursive: true }) };
}

const imports = async (f: ImportRequest, file: string): Promise<ImportOutcome> => {
  await fs.unlink(file);
  return { blocker: null, results: [{ filename: f.filename, status: 'imported', assetId: 'a1' }] };
};

test('imports exactly the approved picture, once, as Manual', async () => {
  const t = await setup(imports);
  await t.put(NAME, 'approved');
  await t.record('_DSC1__tdgaa', 's1', NAME, 'approved');
  await t.importer.tick();
  await t.importer.tick();
  assert.deepEqual(t.requests, [{ filename: NAME, editMethod: 'manual', expectedSha: sha('approved') }]);
  assert.deepEqual(t.importer.status().imported.map((i) => [i.filename, i.assetId]), [[NAME, 'a1']]);
  assert.deepEqual(t.importer.status().attention, []);
  await t.done();
});

test('waits for the record PhotoBridge writes after the picture', async () => {
  const t = await setup(imports);
  await t.put(NAME, 'approved');
  await t.importer.tick();
  assert.equal(t.requests.length, 0);
  assert.deepEqual(t.importer.status().attention, []);
  await t.record('_DSC1__tdgaa', 's1', NAME, 'approved');
  await t.importer.tick();
  assert.equal(t.requests.length, 1);
  await t.done();
});

test('leaves a picture that is not the approved one, and says so', async () => {
  const t = await setup(imports);
  await t.record('_DSC1__tdgaa', 's1', NAME, 'approved');
  await t.put(NAME, 'something else');
  await t.importer.tick();
  t.wait(61_000);
  await t.importer.tick();
  assert.equal(t.requests.length, 0);
  assert.match(t.importer.status().attention[0]!.message, /no approval for exactly this picture/);
  await t.done();
});

test("leaves edits that aren't PhotoBridge's, hidden files and files still being written", async () => {
  const t = await setup(imports);
  for (const name of ['IMG_1_edited.jpg', 'IMG_1_edited_photobridge.tif', `._${NAME}`]) await t.put(name, 'x');
  await t.put(NAME, '');
  await t.record('_DSC1__tdgaa', 's1', NAME, '');
  await t.importer.tick();
  assert.equal(t.requests.length, 0);
  await t.done();
});

test('a revision with its own record is imported; one failing picture does not hold up another', async () => {
  const v2 = '_DSC1__tdgaa_edited_photobridge_v2.jpg';
  const other = 'IMG_2__tdgbb_edited_photobridge.jpg';
  const t = await setup((f, file) => (f.filename === v2 ? { blocker: null, results: [{ filename: v2, status: 'error', message: 'broken' }] } : imports(f, file)));
  await t.put(v2, 'two');
  await t.put(other, 'other');
  await t.record('_DSC1__tdgaa', 's1', NAME, 'one');
  await t.record('_DSC1__tdgaa', 's2', v2, 'two');
  await t.record('IMG_2__tdgbb', 's3', other, 'other');
  for (let i = 0; i < 5; i++) {
    await t.importer.tick();
    t.wait(20_000);
  }
  assert.equal(t.requests.filter((r) => r.filename === v2).length, 2, 'a failure is tried twice, not for ever');
  assert.equal(t.requests.filter((r) => r.filename === other).length, 1);
  assert.deepEqual(t.importer.status().attention, [{ filename: v2, message: 'broken' }]);
  await t.done();
});

test('a file that was imported but could not be removed is not imported again', async () => {
  const t = await setup((f) => ({ blocker: null, results: [{ filename: f.filename, status: 'imported', assetId: 'a1', message: 'remove it' }] }));
  await t.put(NAME, 'approved');
  await t.record('_DSC1__tdgaa', 's1', NAME, 'approved');
  for (let i = 0; i < 3; i++) {
    await t.importer.tick();
    t.wait(20_000);
  }
  assert.equal(t.requests.length, 1);
  await t.done();
});

test('two looks at the same time import once', async () => {
  const t = await setup(async (f, file) => {
    await new Promise((r) => setTimeout(r, 30));
    return imports(f, file);
  });
  await t.put(NAME, 'approved');
  await t.record('_DSC1__tdgaa', 's1', NAME, 'approved');
  await Promise.all([t.importer.tick(), t.importer.tick()]);
  assert.equal(t.requests.length, 1);
  await t.done();
});

test('a changed note reaches the manifest, and nothing else there changes', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'manifest-note-'));
  const entry = (id: string) => ({ sourceAssetId: id, originalFilename: `${id}.HEIC`, originalBasename: id, note: 'old', exportedFilename: `${id}__tdg.HEIC` });
  await fs.writeFile(path.join(dir, 'manifest.json'), JSON.stringify({ exportedAt: 'x', entries: [entry('a'), entry('b')] }));
  await updateManifestNote(dir, 'a', 'new');
  await updateManifestNote(dir, 'missing', 'new');
  assert.deepEqual(await readManifest(dir), { exportedAt: 'x', entries: [{ ...entry('a'), note: 'new' }, entry('b')] });
  await fs.rm(dir, { recursive: true });
});

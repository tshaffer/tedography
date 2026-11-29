import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { EditType, type EditDiagnosticsReport, type EditHistoryEntry, type EditQueueEntry } from '@tedography/domain';
import { runEditDiagnostics, type DiagnosticAsset, type EditDiagnosticsInput } from './diagnostics.js';
import type { ExportNameRecord } from './exportNames.js';
import { mergeIntoManifest, type ManifestEntry } from './manifest.js';

const sha = (text: string): string => createHash('sha256').update(text).digest('hex');
const hashFile = async (p: string): Promise<string> => sha(await fs.readFile(p, 'utf-8'));

let root: string;
let editPath: string;
let activeEdits: string;
let completedEdits: string;
let exportedTiffs: string;
let library: string;

beforeEach(async () => {
  root = await fs.mkdtemp(path.join(os.tmpdir(), 'tdg-diag-'));
  editPath = path.join(root, 'Edit');
  activeEdits = path.join(editPath, 'Active Edits');
  completedEdits = path.join(editPath, 'Completed Edits');
  exportedTiffs = path.join(editPath, 'Exported TIFFs');
  library = path.join(root, 'Library');
  for (const dir of [activeEdits, completedEdits, exportedTiffs, library]) {
    await fs.mkdir(dir, { recursive: true });
  }
});

afterEach(async () => {
  await fs.rm(root, { recursive: true, force: true });
});

async function write(filePath: string, content = path.basename(filePath)): Promise<void> {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, content, 'utf-8');
}

/** A library photo whose original exists and matches its recorded checksum. */
async function photo(id: string, filename: string): Promise<DiagnosticAsset> {
  const originalPath = path.join(library, id, filename);
  await write(originalPath, id);
  return { id, filename, originalPath, contentHash: sha(id) };
}

const queued = (assetId: string): EditQueueEntry => ({
  id: `q-${assetId}`,
  assetId,
  note: '',
  editType: Object.values(EditType)[0]!,
  createdAt: '2026-01-01T00:00:00.000Z',
});

const link = (asset: DiagnosticAsset, exportedFilename = asset.filename): ManifestEntry => ({
  sourceAssetId: asset.id,
  originalFilename: asset.filename,
  originalBasename: asset.filename.replace(/\.[^.]+$/, ''),
  note: '',
  exportedFilename,
});

const record = (asset: DiagnosticAsset, exportedFilename = asset.filename, exported = true): ExportNameRecord => ({
  assetId: asset.id,
  exportedFilename,
  originalFilename: asset.filename,
  exported,
  createdAt: '2026-01-01T00:00:00.000Z',
});

const imported = (source: DiagnosticAsset, editedFilename: string, editedAssetId: string): EditHistoryEntry => ({
  id: `h-${editedFilename}`,
  sourceAssetId: source.id,
  sourceFilename: source.filename,
  note: '',
  editedFilename,
  editedAssetId,
  status: 'succeeded',
  errorMessage: null,
  processedAt: '2026-01-02T00:00:00.000Z',
});

function run(
  assets: DiagnosticAsset[],
  extra: Partial<EditDiagnosticsInput> = {}
): Promise<EditDiagnosticsReport> {
  return runEditDiagnostics({
    folders: {
      ok: true,
      folders: { editPath, exportPath: activeEdits, returnPath: exportedTiffs, legacy: false },
    },
    queue: [],
    history: [],
    records: [],
    findAssets: async (ids) => assets.filter((a) => ids.includes(a.id)),
    hashFile,
    ...extra,
  });
}

const checkOf = (report: EditDiagnosticsReport, id: string) => report.checks.find((c) => c.id === id);
const namesIn = (report: EditDiagnosticsReport, id: string): string[] =>
  checkOf(report, id)?.items.map((i) => i.name) ?? [];
const flagged = (report: EditDiagnosticsReport): string[] =>
  report.checks.filter((c) => c.status !== 'passed').map((c) => c.id);

/** Every file under the temporary folder with its contents and modification time. */
async function snapshot(directory: string): Promise<string[]> {
  const lines: string[] = [];
  for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
    const p = path.join(directory, entry.name);
    if (entry.isDirectory()) lines.push(p, ...(await snapshot(p)));
    else lines.push(`${p} ${(await fs.stat(p)).mtimeMs} ${await hashFile(p)}`);
  }
  return lines.sort();
}

describe('runEditDiagnostics', () => {
  it('passes everything for a tidy setup, including derivatives and sidecars', async () => {
    const a = await photo('a', 'IMG_1.HEIC');
    const edit = await photo('e', 'IMG_9_edited.tif');
    const done = await photo('d', 'IMG_9.HEIC');
    await mergeIntoManifest(editPath, [link(a, 'IMG_1__tdgaaaaaaaa.HEIC'), link(done)]);
    for (const name of ['IMG_1__tdgaaaaaaaa.HEIC', 'IMG_1__tdgaaaaaaaa.acr', 'IMG_1__tdgaaaaaaaa-Edit.tif']) {
      await write(path.join(activeEdits, name));
    }
    await write(path.join(completedEdits, 'IMG_9.heic'));
    await write(path.join(completedEdits, 'IMG_9-NoShadow.tif'));
    // Leftovers awaiting deletion are expected, whatever they are called.
    await write(path.join(editPath, 'Pending Deletion', 'mystery_edited.tif'));
    await write(path.join(editPath, 'notes.txt'));

    const report = await run([a, edit, done], {
      queue: [queued('a')],
      records: [record(a, 'IMG_1__tdgaaaaaaaa.HEIC'), record(done)],
      history: [imported(done, 'IMG_9_edited.tif', 'e')],
    });

    assert.deepEqual(flagged(report), []);
    assert.equal(report.totals.queued, 1);
  });

  it('changes nothing on disk, even when there is plenty to report', async () => {
    const a = await photo('a', 'IMG_1.jpg');
    await write(path.join(editPath, 'manifest.json'), JSON.stringify({ exportedAt: 'x', entries: [] }));
    await write(path.join(activeEdits, 'IMG_1.jpg'));
    await write(path.join(exportedTiffs, 'unknown_edited.tif'));
    const before = await snapshot(root);

    // A record the manifest lacks, which Export or Import would write back.
    await run([a], { queue: [queued('a')], records: [record(a)] });

    assert.deepEqual(await snapshot(root), before);
  });

  it('reports missing and changed originals, and queued photos that are gone', async () => {
    const changed = await photo('a', 'IMG_1.jpg');
    const missing = await photo('b', 'IMG_2.jpg');
    await write(changed.originalPath!, 'different');
    await fs.rm(missing.originalPath!);

    const report = await run([changed, missing], { queue: [queued('a'), queued('b'), queued('zz')] });

    assert.equal(checkOf(report, 'originals')?.status, 'attention');
    assert.deepEqual(namesIn(report, 'originals'), ['IMG_1.jpg', 'IMG_2.jpg']);
    assert.equal(checkOf(report, 'queue')?.status, 'attention');
    assert.deepEqual(namesIn(report, 'queue'), ['zz']);
  });

  it('says where a queued photo’s working file went', async () => {
    const moved = await photo('a', 'IMG_1.jpg');
    const gone = await photo('b', 'IMG_2.jpg');
    await mergeIntoManifest(editPath, [link(moved), link(gone)]);
    await write(path.join(completedEdits, 'IMG_1.jpg'));

    const report = await run([moved, gone], {
      queue: [queued('a'), queued('b')],
      records: [record(moved), record(gone)],
    });
    const check = checkOf(report, 'working-files');

    assert.equal(check?.status, 'info');
    assert.match(check!.items[0]!.detail, /Found in Completed Edits/);
    assert.match(check!.items[1]!.detail, /No file with this name/);
  });

  it('flags a queued photo whose copy was never linked, without listing it twice', async () => {
    const a = await photo('a', 'IMG_1.jpg');
    await mergeIntoManifest(editPath, []);
    await write(path.join(activeEdits, 'IMG_1.jpg'));
    await write(path.join(completedEdits, 'stranger.heic'));

    const report = await run([a], { queue: [queued('a')] });

    assert.equal(checkOf(report, 'unlinked')?.status, 'attention');
    assert.deepEqual(namesIn(report, 'unlinked'), ['IMG_1.jpg']);
    assert.deepEqual(namesIn(report, 'unknown-files'), ['stranger.heic']);
  });

  it('sorts finished edits into importable, blocked and ignored', async () => {
    const good = await photo('a', 'IMG_1.jpg');
    const taken = await photo('b', 'IMG_2.jpg');
    await write(path.join(path.dirname(taken.originalPath!), 'IMG_2_edited.tif'));
    await mergeIntoManifest(editPath, [link(good), link(taken)]);
    for (const name of ['IMG_1_edited.tif', 'IMG_2_edited.tif', 'IMG_3_edited.tif', 'IMG_1.tif', 'sub/IMG_1_edited_v2.tif']) {
      await write(path.join(exportedTiffs, name));
    }

    const report = await run([good, taken], { records: [record(good), record(taken)] });

    assert.deepEqual(namesIn(report, 'return-ready'), ['IMG_1_edited.tif']);
    assert.deepEqual(namesIn(report, 'return-problems'), ['IMG_2_edited.tif', 'IMG_3_edited.tif']);
    assert.deepEqual(namesIn(report, 'return-ignored').sort(), ['IMG_1.tif', 'IMG_1_edited_v2.tif']);
  });

  it('flags a finished edit saved outside the finished-edits folder', async () => {
    const a = await photo('a', 'IMG_1.jpg');
    await mergeIntoManifest(editPath, [link(a)]);
    await write(path.join(activeEdits, 'IMG_1.jpg'));
    await write(path.join(activeEdits, 'IMG_1-Edit_edited.tif'));

    const report = await run([a], { queue: [queued('a')], records: [record(a)] });

    assert.equal(checkOf(report, 'misplaced')?.status, 'attention');
    assert.deepEqual(namesIn(report, 'misplaced'), ['IMG_1-Edit_edited.tif']);
  });

  it('flags disagreements between the manifest and the records, and shared names', async () => {
    const a = await photo('a', 'IMG_1.jpg');
    const b = await photo('b', 'IMG_1.jpg');
    const c = await photo('c', 'IMG_3.jpg');
    await mergeIntoManifest(editPath, [link(a), link(b), link(c, 'IMG_3__tdgcccccccc.jpg')]);

    const report = await run([a, b, c], { records: [record(a), record(c)] });

    assert.deepEqual(namesIn(report, 'records-conflict'), ['IMG_3.jpg']);
    assert.equal(checkOf(report, 'records-pending')?.status, 'info');
    assert.equal(checkOf(report, 'names')?.status, 'attention');
  });

  it('does not judge other files while the manifest is unreadable', async () => {
    await write(path.join(editPath, 'manifest.json'), 'not json');
    await write(path.join(activeEdits, 'IMG_1.jpg'));

    const report = await run([]);

    assert.equal(checkOf(report, 'manifest')?.status, 'attention');
    assert.equal(checkOf(report, 'files')?.status, 'skipped');
    assert.equal(checkOf(report, 'unknown-files'), undefined);
  });

  it('still checks the database side when the edit folder is unavailable', async () => {
    const a = await photo('a', 'IMG_1.jpg');
    await fs.rm(editPath, { recursive: true });

    const report = await run([a], { queue: [queued('a')] });

    assert.equal(checkOf(report, 'folders')?.status, 'attention');
    assert.equal(checkOf(report, 'files')?.status, 'skipped');
    assert.equal(checkOf(report, 'originals')?.status, 'passed');
    await assert.rejects(fs.stat(editPath));
  });

  it('separates broken imported edits from ones that were removed on purpose', async () => {
    const source = await photo('a', 'IMG_1.jpg');
    const broken = await photo('e', 'IMG_1_edited.tif');
    await fs.rm(broken.originalPath!);

    const report = await run([source, broken], {
      history: [imported(source, 'IMG_1_edited.tif', 'e'), imported(source, 'IMG_1_edited_v2.tif', 'trashed')],
    });

    assert.deepEqual(namesIn(report, 'history'), ['IMG_1_edited.tif']);
    assert.deepEqual(namesIn(report, 'history-removed'), ['IMG_1_edited_v2.tif']);
  });

  it('lists a failed import until it succeeds or its entry is archived', async () => {
    const source = await photo('a', 'IMG_1.jpg');
    const failure = (name: string, archiveId: string | null = null): EditHistoryEntry => ({
      ...imported(source, name, 'none'),
      id: `f-${name}`,
      editedAssetId: null,
      status: 'failed',
      errorMessage: 'Disk full',
      archiveId,
    });
    const done = await photo('e', 'retried_edited.tif');

    const report = await run([source, done], {
      history: [failure('open_edited.tif'), failure('old_edited.tif', 'archive-1'), failure('retried_edited.tif'), imported(source, 'retried_edited.tif', 'e')],
    });

    assert.deepEqual(namesIn(report, 'history-failed'), ['open_edited.tif']);
  });

  it('marks a dismissed finding until the situation changes', async () => {
    await mergeIntoManifest(editPath, []);
    await write(path.join(completedEdits, 'stranger.jpg'));
    const first = await run([]);
    const key = checkOf(first, 'unknown-files')!.items[0]!.dismissKey!;

    const second = await run([], { dismissedKeys: new Set([key]) });
    assert.equal(checkOf(second, 'unknown-files')!.items[0]!.dismissed, true);

    await fs.rename(path.join(completedEdits, 'stranger.jpg'), path.join(activeEdits, 'stranger.jpg'));
    const third = await run([], { dismissedKeys: new Set([key]) });
    assert.equal(checkOf(third, 'unknown-files')!.items[0]!.dismissed, undefined);
  });

  it('offers no dismissal for problems that block an import', async () => {
    const a = await photo('a', 'IMG_1.jpg');
    const b = await photo('b', 'IMG_2.jpg');
    await mergeIntoManifest(editPath, [link(b)]);
    await write(path.join(activeEdits, 'IMG_1.jpg'));
    await write(path.join(activeEdits, 'IMG_2_edited.tif'));
    await write(path.join(exportedTiffs, 'nobody_edited.tif'));
    await fs.rm(a.originalPath!);

    const report = await run([a, b], { queue: [queued('a'), queued('b')], records: [record(b)] });
    const blocking = report.checks.filter((c) => c.status === 'attention');

    assert.deepEqual(blocking.map((c) => c.id).sort(), ['misplaced', 'originals', 'return-problems', 'unlinked']);
    assert.deepEqual(blocking.flatMap((c) => c.items).filter((i) => i.dismissKey), []);
  });
});

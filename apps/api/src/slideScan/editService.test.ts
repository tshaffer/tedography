import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { MediaType, PhotoState, type MediaAsset, type SuppliedDisplayImportResponse } from '@tedography/domain';
import {
  getSlideEditInfo,
  openPsd,
  previewableFile,
  openRawEdit,
  openRender,
  getDisplayHistory,
  dismissPendingEdit,
  restoreDisplay,
  replaceDisplay,
  retryImport,
  slideScanStatus,
  SlideScanEditError,
  type SlideScanEditDeps,
  type SlideScanRun
} from './editService.js';

const CAP = 'cap_5a70f627-c48f-44fb-a117-a9babf9f90ae';
const OLD_SHA = 'a'.repeat(64);
const NEW_SHA = 'b'.repeat(64);
const HAND = '/Volumes/ShMedia/Tedography/Slides/Hand Edits/T001';
const V2 = `${HAND}/DSC02587-v2.jpg`;
const PSD = `${HAND}/DSC02587.psd`;
const XMP = `${HAND}/work/DSC02587.xmp`;
const TIF = `${HAND}/DSC02587.tif`;

function slideAsset(overrides: Partial<MediaAsset> = {}): MediaAsset {
  return {
    id: 'asset-1',
    filename: 'DSC02587.ARW',
    mediaType: MediaType.Photo,
    photoState: PhotoState.New,
    captureDateTime: null,
    cameraRole: 'scanner',
    displaySource: 'supplied',
    displayContentHash: OLD_SHA,
    externalSourceId: CAP,
    originalStorageRootId: 'slides',
    originalArchivePath: 'T001/DSC02587.ARW',
    originalContentHash: 'c'.repeat(64),
    albumIds: ['album-southwest'],
    ...overrides
  } as MediaAsset;
}

/** What `display-update --json` prints, for a slide whose registered display is OLD_SHA. */
function displayUpdateJson(more: Record<string, unknown> = {}) {
  return {
    slide: { captureId: CAP, name: 'T001/DSC02587' },
    candidates: [
      { path: V2, modified: '2026-12-12T00:23:01.050Z' },
      { path: `${HAND}/DSC02587-v1.jpg`, modified: '2026-12-11T13:38:04.700Z' }
    ],
    suggested: V2,
    file: { path: V2, sha256: NEW_SHA, bytes: 10, width: 4633, height: 3108, modified: '2026-12-12T00:23:01.050Z' },
    checks: [{ name: 'render', ok: true, detail: 'matches' }],
    warnings: [],
    problems: [],
    ok: true,
    work: { recorded: [{ path: PSD, exists: true }, { path: XMP, exists: true }], found: [TIF], final: [PSD, XMP, TIF] },
    previous: { kind: 'hand', path: 'T001/DSC02587-v1.jpg', sha256: OLD_SHA, note: 'v1', registeredAt: '2026-12-11T13:49:05.676Z' },
    note: null,
    registration: 'replace',
    renderPath: '/Volumes/ShMedia/Tedography/Slides/Processed/T001/DSC02587.jpg',
    currentDisplay: { kind: 'hand', path: `${HAND}/DSC02587-v1.jpg`, sha256: OLD_SHA },
    backup: null,
    registered: null,
    stage: null,
    ...more
  };
}

describe('SlideScan editing', () => {
  let dir: string;
  let asset: MediaAsset;
  let calls: string[][];
  let imports: string[];
  let opened: string[];
  let manifestPath: string;
  /** Replies by command; display-update without --check registers and stages. */
  let reply: (args: string[]) => SlideScanRun;
  let importResult: (manifest: string) => Promise<SuppliedDisplayImportResponse>;

  const deps = (more: Partial<SlideScanEditDeps> = {}): SlideScanEditDeps => ({
    slideScanDir: '/src/slidescan',
    photoshopApp: '/Applications/Adobe Photoshop 2027/Adobe Photoshop 2027.app',
    pathExists: async (p) => p === '/src/slidescan/src/cli.ts' || p === '/Applications/Adobe Photoshop 2027/Adobe Photoshop 2027.app',
    runSlideScan: async (args) => {
      calls.push(args);
      return reply(args);
    },
    findAsset: async (id) => (id === asset.id ? structuredClone(asset) : null),
    storageRootPath: (rootId) => (rootId === 'slides' ? '/Volumes/Slides/Library' : null),
    importManifest: async (p) => {
      imports.push(p);
      return importResult(p);
    },
    openInApp: async (app, file) => void opened.push(`app:${path.basename(app)}:${file}`),
    revealInFinder: async (file) => void opened.push(`finder:${file}`),
    ...more
  });
  const json = (body: unknown, code = 0): SlideScanRun => ({ code, stdout: JSON.stringify(body), stderr: '' });
  const replaced = (): Promise<SuppliedDisplayImportResponse> => {
    asset = { ...asset, displayContentHash: NEW_SHA };
    return Promise.resolve({
      dryRun: false,
      storageRootId: 'slides',
      counts: {} as SuppliedDisplayImportResponse['counts'],
      results: [{ index: 0, originalRelativePath: 'T001/DSC02587.ARW', status: 'DisplayReplaced', assetId: 'asset-1' }],
      totalEntries: 1,
      nextOffset: null
    });
  };

  beforeEach(async () => {
    dir = await fs.mkdtemp(path.join(os.tmpdir(), 'tdg-slidescan-'));
    manifestPath = path.join(dir, 'keep-2026-12-12.json');
    await fs.writeFile(
      manifestPath,
      JSON.stringify({ storageRootId: 'slides', entries: [{ originalRelativePath: 'T001/DSC02587.ARW', externalId: CAP, displaySha256: NEW_SHA, displayPath: V2, originalSha256: 'c'.repeat(64) }] })
    );
    asset = slideAsset();
    calls = [];
    imports = [];
    opened = [];
    reply = (args) =>
      args.includes('--check')
        ? json(displayUpdateJson())
        : json(displayUpdateJson({ registered: { sha256: NEW_SHA }, backup: '/r/backups/b.sqlite', stage: { manifest: manifestPath, report: '/r/report.txt' } }));
    importResult = replaced;
  });
  afterEach(async () => fs.rm(dir, { recursive: true, force: true }));

  it('reports whether SlideScan and Photoshop are configured', async () => {
    assert.deepEqual(await slideScanStatus(deps()), {
      enabled: true,
      problem: null,
      photoshop: { appPath: '/Applications/Adobe Photoshop 2027/Adobe Photoshop 2027.app', available: true, problem: null }
    });
    const off = await slideScanStatus(deps({ slideScanDir: null, photoshopApp: '/Applications/Gone.app' }));
    assert.equal(off.enabled, false);
    assert.match(off.problem!, /TEDOGRAPHY_SLIDESCAN_DIR/);
    assert.equal(off.photoshop.available, false);
    assert.match(off.photoshop.problem!, /isn't there/);
    await assert.rejects(getSlideEditInfo(deps({ slideScanDir: null }), 'asset-1'), (e: SlideScanEditError) => e.code === 'DISABLED');
  });

  it('only works on slides imported from SlideScan', async () => {
    asset = slideAsset({ cameraRole: null });
    await assert.rejects(getSlideEditInfo(deps(), 'asset-1'), (e: SlideScanEditError) => e.code === 'NOT_A_SLIDE');
    asset = slideAsset({ externalSourceId: 'cap_x; rm -rf /' });
    await assert.rejects(getSlideEditInfo(deps(), 'asset-1'), (e: SlideScanEditError) => e.code === 'NOT_A_SLIDE');
    await assert.rejects(getSlideEditInfo(deps(), 'nope'), (e: SlideScanEditError) => e.code === 'NOT_FOUND');
    assert.equal(calls.length, 0);
  });

  it('describes the slide from a check, naming it by capture ID only', async () => {
    const info = await getSlideEditInfo(deps(), 'asset-1');
    assert.deepEqual(calls, [['display-update', CAP, '--check', '--json']]);
    assert.equal(info.suggested, V2);
    assert.deepEqual(info.psds, [PSD]);
    assert.equal(info.displaysDiffer, false);
    assert.deepEqual(info.work.found, [TIF]);
  });

  it('refuses a JPEG that is not one of the slide\'s candidates', async () => {
    await assert.rejects(
      getSlideEditInfo(deps(), 'asset-1', { file: '/Users/x/other.jpg' }),
      (e: SlideScanEditError) => e.code === 'INVALID_INPUT'
    );
  });

  it('replaces: SlideScan registers and stages, Tedography imports the one slide and reads it back', async () => {
    const r = await replaceDisplay(deps(), 'asset-1', { file: V2, expectSha256: NEW_SHA, note: 'v2: tighter crop', skipWork: [TIF], removeWork: [XMP] });
    assert.equal(r.status, 'replaced', r.problems.join('\n'));
    assert.deepEqual(calls[1], ['display-update', CAP, V2, '--expect-sha', NEW_SHA, '--json', '--note', 'v2: tighter crop', '--skip-work', TIF, '--remove-work', XMP]);
    assert.deepEqual(imports, [manifestPath]);
    assert.deepEqual(r.verification, { displayMatches: true, sameAsset: true, originalUnchanged: true, albumsUnchanged: true, captureDateUnchanged: true });
    assert.equal(r.manifestPath, manifestPath);
    assert.equal(r.backupPath, '/r/backups/b.sqlite');
  });

  it('a refusal imports nothing', async () => {
    reply = (args) =>
      args.includes('--check')
        ? json(displayUpdateJson())
        : json(displayUpdateJson({ ok: false, problems: ['give a --note saying what this version changed'] }), 1);
    const r = await replaceDisplay(deps(), 'asset-1', { file: V2, expectSha256: NEW_SHA });
    assert.equal(r.status, 'refused');
    assert.match(r.problems[0]!, /--note/);
    assert.deepEqual(imports, []);
  });

  it('an import that fails after registration is reported incomplete, and Retry import finishes it', async () => {
    importResult = () => Promise.reject(new Error('Another manifest import is running; try again when it finishes'));
    const r = await replaceDisplay(deps(), 'asset-1', { file: V2, expectSha256: NEW_SHA, note: 'v2' });
    assert.equal(r.status, 'incomplete');
    assert.match(r.problems.join('\n'), /didn't run: Another manifest import/);
    assert.equal(asset.displayContentHash, OLD_SHA);

    // SlideScan now holds v2; Tedography still shows v1.
    const registeredV2 = { currentDisplay: { kind: 'hand', path: V2, sha256: NEW_SHA }, previous: { kind: 'hand', path: 'T001/DSC02587-v2.jpg', sha256: NEW_SHA, note: 'v2', registeredAt: 'now' } };
    reply = (args) =>
      args[0] === 'display-restage'
        ? json({ ok: true, problems: [], currentDisplay: registeredV2.currentDisplay, stage: { manifest: manifestPath, report: '/r' } })
        : json(displayUpdateJson(registeredV2));
    importResult = replaced;
    calls = [];
    const info = await getSlideEditInfo(deps(), 'asset-1');
    assert.equal(info.displaysDiffer, true);
    const retried = await retryImport(deps(), 'asset-1');
    assert.equal(retried.status, 'replaced', retried.problems.join('\n'));
    // Staged again with SlideScan's current display; no registration.
    assert.deepEqual(calls[2], ['display-restage', CAP, '--json']);
    assert.equal(retried.info!.displaysDiffer, false);
  });

  it('Display History lists the versions; Restore goes back to one and imports it like a replacement', async () => {
    const V1 = `${HAND}/DSC02587-v1.jpg`;
    const RENDER = '/Volumes/ShMedia/Tedography/Slides/Processed/T001/DSC02587.jpg';
    const version = (p: string, kind: string, sha: string, current: boolean) => ({ kind, path: p, sha256: sha, note: null, work: [], firstRegistered: null, lastRegistered: null, current, status: 'available', mismatchOverride: false });
    const history = {
      slide: { captureId: CAP, name: 'T001/DSC02587' },
      versions: [version(`${HAND}/DSC02587-v1.jpg`, 'hand', OLD_SHA, true), version(RENDER, 'render', NEW_SHA, false)],
      events: []
    };
    // Going back to the render: SlideScan unregisters, backs up and stages it.
    await fs.writeFile(manifestPath, JSON.stringify({ storageRootId: 'slides', entries: [{ originalRelativePath: 'T001/DSC02587.ARW', externalId: CAP, displaySha256: NEW_SHA }] }));
    reply = (args) =>
      args[0] === 'display-history'
        ? json(history)
        : args[0] === 'display-restore'
          ? json({ ok: true, problems: [], backup: '/r/b.sqlite', currentDisplay: { kind: 'render', path: RENDER, sha256: NEW_SHA }, stage: { manifest: manifestPath, report: '/r' } })
          : json(displayUpdateJson());
    const h = await getDisplayHistory(deps(), 'asset-1');
    assert.deepEqual(h.versions.map((v) => [v.kind, v.current]), [['hand', true], ['render', false]]);
    assert.equal(h.tedographyDisplaySha256, OLD_SHA);

    const r = await restoreDisplay(deps(), 'asset-1', { to: 'render', expectSha256: NEW_SHA, note: 'too much retouching' });
    assert.equal(r.status, 'replaced', r.problems.join('\n'));
    assert.deepEqual(calls.find((c) => c[0] === 'display-restore'), ['display-restore', CAP, '--to', 'render', '--expect-sha', NEW_SHA, '--json', '--note', 'too much retouching']);
    assert.equal(asset.displayContentHash, NEW_SHA);
    assert.equal(r.backupPath, '/r/b.sqlite');

    // Refusals: not one of its versions, or SlideScan says no (nothing written).
    await assert.rejects(restoreDisplay(deps(), 'asset-1', { to: '/Users/x/y.jpg', expectSha256: OLD_SHA }), (e: SlideScanEditError) => e.code === 'INVALID_INPUT');
    reply = (args) => (args[0] === 'display-history' ? json(history) : json({ ok: false, problems: [`${V1} is already the display`], backup: null, stage: null }, 1));
    imports = [];
    const refused = await restoreDisplay(deps(), 'asset-1', { to: V1, expectSha256: OLD_SHA });
    assert.equal(refused.status, 'refused');
    assert.deepEqual(imports, []);
  });

  it('passes on whether the working RAW holds saved settings (null when SlideScan reports none)', async () => {
    const rawEdit = { arwPath: `${HAND}/work/DSC02587.ARW`, xmpPath: `${HAND}/work/DSC02587.xmp`, edited: true };
    reply = () => json(displayUpdateJson({ rawEdit }));
    assert.deepEqual((await getSlideEditInfo(deps(), 'asset-1')).rawEdit, rawEdit);
    reply = () => json(displayUpdateJson());
    assert.equal((await getSlideEditInfo(deps(), 'asset-1')).rawEdit, null);
  });

  it("gives the slide's files as full paths: the master scan, Tedography's original and the display it shows", async () => {
    asset = slideAsset({ displayStorageType: 'archive-root', displayStorageRootId: 'slides', displayArchivePath: 'T001/.tedography-display/DSC02587__aaa.jpg' });
    reply = () => json(displayUpdateJson({ masterPath: '/Volumes/Slides/Scans/T001/DSC02587.ARW' }));
    const info = await getSlideEditInfo(deps(), 'asset-1');
    assert.equal(info.masterPath, '/Volumes/Slides/Scans/T001/DSC02587.ARW');
    assert.equal(info.tedographyOriginalPath, '/Volumes/Slides/Library/T001/DSC02587.ARW');
    assert.equal(info.tedographyDisplayPath, '/Volumes/Slides/Library/T001/.tedography-display/DSC02587__aaa.jpg');
    asset = slideAsset({ originalStorageRootId: 'gone' });
    const unknown = await getSlideEditInfo(deps(), 'asset-1');
    assert.equal(unknown.tedographyOriginalPath, null);
    assert.equal(unknown.tedographyDisplayPath, null);
  });

  it('Dismiss passes the time shown to SlideScan and returns the refreshed slide', async () => {
    reply = (args) => (args[0] === 'display-dismiss-pending' ? json({ ok: true, dismissed: [], pending: [] }) : json(displayUpdateJson({ pending: [] })));
    const info = await dismissPendingEdit(deps(), 'asset-1', '2026-12-12T12:39:57.390Z');
    assert.deepEqual(calls[0], ['display-dismiss-pending', CAP, '--through', '2026-12-12T12:39:57.390Z', '--json']);
    assert.deepEqual(info.pending, []);
    await assert.rejects(dismissPendingEdit(deps(), 'asset-1', 'soon'), (e: SlideScanEditError) => e.code === 'INVALID_INPUT');
  });

  it('previews a version from the history as well as the candidates', async () => {
    const RENDER = '/Volumes/ShMedia/Tedography/Slides/Processed/T001/DSC02587.jpg';
    reply = (args) =>
      args[0] === 'display-history'
        ? json({ slide: { captureId: CAP, name: 'T001/DSC02587' }, versions: [{ kind: 'render', path: RENDER, sha256: NEW_SHA, status: 'available' }], events: [] })
        : json(displayUpdateJson());
    assert.equal(await previewableFile(deps(), 'asset-1', RENDER), RENDER);
    await assert.rejects(previewableFile(deps(), 'asset-1', '/etc/hosts'), (e: SlideScanEditError) => e.code === 'INVALID_INPUT');
  });

  it('a read-back that does not match is incomplete, never "replaced"', async () => {
    importResult = async () => ({ ...(await replaced()), results: [{ index: 0, originalRelativePath: 'T001/DSC02587.ARW', status: 'DisplayReplaced', assetId: 'asset-1' }] });
    const original = importResult;
    importResult = async (p) => {
      const r = await original(p);
      asset = { ...asset, displayContentHash: 'd'.repeat(64), albumIds: [] };
      return r;
    };
    const r = await replaceDisplay(deps(), 'asset-1', { file: V2, expectSha256: NEW_SHA, note: 'v2' });
    assert.equal(r.status, 'incomplete');
    assert.equal(r.verification!.displayMatches, false);
    assert.equal(r.verification!.albumsUnchanged, false);
  });

  it('a manifest that is not for exactly this photo is not imported', async () => {
    await fs.writeFile(manifestPath, JSON.stringify({ storageRootId: 'slides', entries: [{ originalRelativePath: 'T001/DSC02588.ARW', externalId: 'cap_other', displaySha256: NEW_SHA }] }));
    const r = await replaceDisplay(deps(), 'asset-1', { file: V2, expectSha256: NEW_SHA, note: 'v2' });
    assert.equal(r.status, 'incomplete');
    assert.deepEqual(imports, []);
  });

  it('only the slide\'s own working files can be skipped or removed, and the file must be a candidate', async () => {
    await assert.rejects(replaceDisplay(deps(), 'asset-1', { file: V2, expectSha256: NEW_SHA, skipWork: ['/etc/passwd'] }), (e: SlideScanEditError) => e.code === 'INVALID_INPUT');
    await assert.rejects(replaceDisplay(deps(), 'asset-1', { file: V2, expectSha256: NEW_SHA, removeWork: [TIF] }), (e: SlideScanEditError) => e.code === 'INVALID_INPUT');
    await assert.rejects(replaceDisplay(deps(), 'asset-1', { file: '/tmp/x.jpg', expectSha256: NEW_SHA }), (e: SlideScanEditError) => e.code === 'INVALID_INPUT');
    await assert.rejects(replaceDisplay(deps(), 'asset-1', { file: V2, expectSha256: 'short' }), (e: SlideScanEditError) => e.code === 'INVALID_INPUT');
    assert.deepEqual(imports, []);
  });

  it('one replacement per photo at a time', async () => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    const slow = deps({
      runSlideScan: async (args) => {
        calls.push(args);
        if (!args.includes('--check')) await gate;
        return reply(args);
      }
    });
    const first = replaceDisplay(slow, 'asset-1', { file: V2, expectSha256: NEW_SHA, note: 'v2' });
    await new Promise((r) => setTimeout(r, 10));
    await assert.rejects(replaceDisplay(slow, 'asset-1', { file: V2, expectSha256: NEW_SHA, note: 'v2' }), (e: SlideScanEditError) => e.code === 'BUSY');
    release();
    assert.equal((await first).status, 'replaced');
  });

  it('Edit RAW opens the working ARW in the configured Photoshop, or shows it in Finder', async () => {
    reply = () => json({ ok: true, slides: [{ ok: true, arwPath: `${HAND}/work/DSC02587.ARW`, xmpPath: XMP, arw: 'copied', xmp: 'created', notes: [], error: null }] });
    const r = await openRawEdit(deps(), 'asset-1');
    assert.deepEqual(calls[0], ['raw-edit', CAP, '--json']);
    assert.equal(r.openedIn, 'photoshop');
    assert.equal(r.firstTime, true);
    assert.deepEqual(opened, [`app:Adobe Photoshop 2027.app:${HAND}/work/DSC02587.ARW`]);

    const noPs = await openRawEdit(deps({ photoshopApp: null }), 'asset-1');
    assert.equal(noPs.openedIn, 'finder');
    assert.match(noPs.photoshopProblem!, /TEDOGRAPHY_PHOTOSHOP_APP/);
    const lightroom = await openRawEdit(deps(), 'asset-1', 'finder');
    assert.deepEqual([lightroom.openedIn, lightroom.photoshopProblem], ['finder', null]);

    opened.length = 0;
    const photoBridge = await openRawEdit(deps(), 'asset-1', 'none');
    assert.deepEqual([photoBridge.openedIn, photoBridge.path, photoBridge.photoshopProblem], ['none', `${HAND}/work/DSC02587.ARW`, null]);
    assert.deepEqual(opened, []);
  });

  it('previews only the slide\'s own candidate JPEGs', async () => {
    reply = (args) => (args[0] === 'display-history' ? json({ slide: { captureId: CAP, name: 'T001/DSC02587' }, versions: [], events: [] }) : json(displayUpdateJson()));
    assert.equal(await previewableFile(deps(), 'asset-1', V2), V2);
    await assert.rejects(previewableFile(deps(), 'asset-1', '/Users/x/secret.jpg'), (e: SlideScanEditError) => e.code === 'INVALID_INPUT');
  });

  it('Continue Photoshop Edit opens only one of the slide\'s PSDs; Edit Render opens the render', async () => {
    const r = await openPsd(deps(), 'asset-1', undefined);
    assert.equal(r.path, PSD);
    await assert.rejects(openPsd(deps(), 'asset-1', '/Users/x/elsewhere.psd'), (e: SlideScanEditError) => e.code === 'INVALID_INPUT');
    const render = await openRender(deps(), 'asset-1');
    assert.equal(render.path, '/Volumes/ShMedia/Tedography/Slides/Processed/T001/DSC02587.jpg');
  });
});

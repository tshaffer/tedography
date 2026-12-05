import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, it } from 'node:test';
import sharp from 'sharp';
import {
  MediaType,
  PhotoState,
  SUPPLIED_DISPLAY_MANIFEST_KIND,
  type MediaAsset,
  type SuppliedDisplayManifestEntry
} from '@tedography/domain';
import type { StorageRootConfig } from '../config.js';
import type { CreateMediaAssetInput, SuppliedDisplayAssetUpdate } from '../repositories/assetRepository.js';
import { moveArchiveFileToTrash } from './archiveTrash.js';
import { buildDisplayFilePlan } from './displayFilePlanning.js';
import { computeSha256ForFile } from './fileHash.js';
import {
  buildSuppliedDisplayRelativePath,
  checkDisplayJpeg,
  SUPPLIED_DISPLAY_DIRNAME
} from './suppliedDisplay/displayFiles.js';
import {
  importSuppliedDisplayManifest,
  scannerDateFieldsOnAttach,
  SuppliedDisplayImportError,
  type SuppliedDisplayImportDeps
} from './suppliedDisplay/importService.js';
import {
  checkSuppliedDisplayIntact,
  hasSuppliedDisplay,
  refreshSuppliedDisplayAsset,
  rotateSuppliedDisplay,
  type SuppliedDisplayMaintenanceDeps
} from './suppliedDisplay/maintenance.js';
import { parseSuppliedDisplayManifest } from './suppliedDisplay/manifest.js';

const SCANNER_CLOCK = new Date('2026-03-18T19:26:10Z');

let workDir: string;
let rootDir: string;
let derivedDir: string;
let exportDir: string;
let root: StorageRootConfig;

// ---------- in-memory stand-ins for the database and side effects ----------

class FakeAssets {
  readonly byId = new Map<string, MediaAsset>();
  failCreate = false;
  failUpdate = false;

  all(): MediaAsset[] {
    return [...this.byId.values()];
  }

  async create(input: CreateMediaAssetInput): Promise<MediaAsset> {
    if (this.failCreate) throw new Error('database unavailable');
    const asset: MediaAsset = {
      ...(input as unknown as MediaAsset),
      id: randomUUID(),
      captureDateTime: input.captureDateTime?.toISOString() ?? null,
      exifCaptureDateTime: input.exifCaptureDateTime?.toISOString() ?? null,
      importedAt: input.importedAt.toISOString(),
      albumIds: input.albumIds ?? [],
      keywordIds: [],
      albumMemberships: [],
      people: []
    };
    this.byId.set(asset.id, asset);
    return asset;
  }

  async update(id: string, fields: SuppliedDisplayAssetUpdate): Promise<MediaAsset | null> {
    if (this.failUpdate) throw new Error('database unavailable');
    const current = this.byId.get(id);
    if (!current) return null;
    const next = { ...current, ...Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined)) } as MediaAsset;
    this.byId.set(id, next);
    return next;
  }

  async findByOriginalPath(rootId: string, relativePath: string): Promise<MediaAsset | null> {
    return this.all().find((a) => a.originalStorageRootId === rootId && a.originalArchivePath === relativePath) ?? null;
  }
}

let assets: FakeAssets;
let failThumbnail: boolean;

async function generateThumbnail(source: string, target: string): Promise<void> {
  if (failThumbnail) throw new Error('thumbnail failed');
  await fs.mkdir(path.dirname(target), { recursive: true });
  await sharp(source).resize(100).jpeg().toFile(target);
}

function sharedDeps() {
  return {
    getStorageRoot: (id: string) => (id === root.id ? root : null),
    updateAsset: (id: string, fields: SuppliedDisplayAssetUpdate) => assets.update(id, fields),
    hashFile: computeSha256ForFile,
    readOriginalMetadata: async () => ({ exifCaptureDateTime: SCANNER_CLOCK, cameraMake: 'SONY', cameraModel: 'ILCE-5100' }),
    generateThumbnail,
    thumbnailRelativePathFor: (hash: string) => `thumbnails/${hash}.jpg`,
    resolveDerivedAbsolutePath: (relative: string) => path.join(derivedDir, relative),
    moveToTrash: async (storageRoot: StorageRootConfig, relative: string) => {
      await moveArchiveFileToTrash(storageRoot, relative);
    }
  };
}

function importDeps(): SuppliedDisplayImportDeps {
  return {
    ...sharedDeps(),
    findAssetByOriginalPath: (rootId, relative) => assets.findByOriginalPath(rootId, relative),
    albumExists: async (albumId) => albumId === 'album-1',
    createAsset: (input) => assets.create(input),
    now: () => new Date('2026-12-04T12:00:00Z')
  };
}

function maintenanceDeps(): SuppliedDisplayMaintenanceDeps {
  return {
    ...sharedDeps(),
    rotateJpeg: async (source, target, degrees) => {
      await sharp(source).rotate(degrees).jpeg({ quality: 90 }).toFile(target);
    }
  };
}

// ---------- fixtures ----------

async function writeFakeRaw(relative: string): Promise<string> {
  const absolute = path.join(rootDir, relative);
  await fs.mkdir(path.dirname(absolute), { recursive: true });
  await fs.writeFile(absolute, randomBytes(4096));
  return computeSha256ForFile(absolute);
}

async function writeJpeg(absolute: string, width = 1600, height = 1000, seed = 40): Promise<string> {
  await fs.mkdir(path.dirname(absolute), { recursive: true });
  await sharp({ create: { width, height, channels: 3, background: { r: seed, g: 120, b: 200 } } })
    .jpeg({ quality: 85 })
    .toFile(absolute);
  return computeSha256ForFile(absolute);
}

interface Slide {
  originalRelativePath: string;
  originalSha256: string;
  displayPath: string;
  displaySha256: string;
}

let nextSeed = 0;

async function makeSlide(name: string, options: { seed?: number; width?: number; height?: number } = {}): Promise<Slide> {
  const originalRelativePath = `Slides/Batch 1/${name}.ARW`;
  const originalSha256 = await writeFakeRaw(originalRelativePath);
  const displayPath = `display/${name}.jpg`;
  // Each slide gets distinct pixels, as real scans do (identical displays are rejected).
  nextSeed = (nextSeed + 7) % 256;
  const displaySha256 = await writeJpeg(path.join(exportDir, displayPath), options.width, options.height, options.seed ?? nextSeed);
  return { originalRelativePath, originalSha256, displayPath, displaySha256 };
}

async function writeManifest(
  entries: Array<Partial<SuppliedDisplayManifestEntry>>,
  overrides: Record<string, unknown> = {}
): Promise<string> {
  const manifestPath = path.join(exportDir, 'manifest.json');
  await fs.writeFile(
    manifestPath,
    JSON.stringify({
      kind: SUPPLIED_DISPLAY_MANIFEST_KIND,
      manifestVersion: 1,
      generatedBy: 'slidescan',
      storageRootId: root.id,
      cameraRole: 'scanner',
      entries,
      ...overrides
    })
  );
  return manifestPath;
}

async function exists(absolute: string): Promise<boolean> {
  return fs.stat(absolute).then(
    () => true,
    () => false
  );
}

async function listFiles(directory: string): Promise<string[]> {
  if (!(await exists(directory))) return [];
  const entries = await fs.readdir(directory, { recursive: true, withFileTypes: true });
  return entries.filter((entry) => entry.isFile()).map((entry) => path.relative(directory, path.join(entry.parentPath, entry.name)));
}

async function importOne(slide: Slide, extra: Partial<SuppliedDisplayManifestEntry> = {}): Promise<MediaAsset> {
  const manifestPath = await writeManifest([{ ...slide, ...extra }]);
  const response = await importSuppliedDisplayManifest({ manifestPath, dryRun: false }, importDeps());
  assert.equal(response.results[0]?.status, 'Imported', response.results[0]?.message);
  return assets.byId.get(response.results[0]!.assetId!)!;
}

beforeEach(async () => {
  workDir = await fs.mkdtemp(path.join(os.tmpdir(), 'tdg-supplied-'));
  rootDir = path.join(workDir, 'archive');
  derivedDir = path.join(workDir, 'derived');
  exportDir = path.join(workDir, 'slidescan-export');
  await Promise.all([rootDir, derivedDir, exportDir].map((dir) => fs.mkdir(dir, { recursive: true })));
  root = { id: 'slides', label: 'Slides', absolutePath: rootDir };
  assets = new FakeAssets();
  failThumbnail = false;
});

afterEach(async () => {
  await fs.rm(workDir, { recursive: true, force: true });
});

// ---------- manifest ----------

describe('manifest parsing', () => {
  const valid = {
    kind: SUPPLIED_DISPLAY_MANIFEST_KIND,
    manifestVersion: 1,
    storageRootId: 'slides',
    entries: [] as unknown[]
  };
  const sha = 'a'.repeat(64);
  const entry = { originalRelativePath: 'Slides/DSC1.ARW', originalSha256: sha, displayPath: 'd/1.jpg', displaySha256: 'b'.repeat(64) };

  it('rejects a manifest of the wrong kind or version as a whole', () => {
    assert.throws(() => parseSuppliedDisplayManifest('not json'), /valid JSON/);
    assert.throws(() => parseSuppliedDisplayManifest(JSON.stringify({ ...valid, kind: 'other' })), /kind/);
    assert.throws(() => parseSuppliedDisplayManifest(JSON.stringify({ ...valid, manifestVersion: 2 })), /manifestVersion/);
    assert.throws(() => parseSuppliedDisplayManifest(JSON.stringify({ ...valid, storageRootId: '' })), /storageRootId/);
    assert.throws(() => parseSuppliedDisplayManifest(JSON.stringify({ ...valid, entries: {} })), /entries/);
  });

  it('flags bad entries individually and keeps the good ones', () => {
    const parsed = parseSuppliedDisplayManifest(
      JSON.stringify({
        ...valid,
        entries: [
          entry,
          { ...entry, originalRelativePath: '../outside/DSC2.ARW', displayPath: 'd/2.jpg', displaySha256: 'c'.repeat(64) },
          { ...entry, originalRelativePath: '/abs/DSC3.ARW', displayPath: 'd/3.jpg', displaySha256: 'd'.repeat(64) },
          { ...entry, originalRelativePath: 'Slides/DSC4.ARW', originalSha256: 'xyz', displayPath: 'd/4.jpg', displaySha256: 'e'.repeat(64) },
          { ...entry, originalRelativePath: 'Slides/DSC5.ARW', displayPath: 'd/5.jpg', displaySha256: 'f'.repeat(64), historicalDate: { value: 'June 1982' } }
        ]
      })
    );
    assert.equal(parsed.entries[0]!.problem, null);
    assert.match(parsed.entries[1]!.problem!, /traversal/);
    assert.match(parsed.entries[2]!.problem!, /relative/);
    assert.match(parsed.entries[3]!.problem!, /originalSha256/);
    assert.match(parsed.entries[4]!.problem!, /historicalDate/);
  });

  it('marks every entry that repeats an original or a display', () => {
    const parsed = parseSuppliedDisplayManifest(
      JSON.stringify({
        ...valid,
        entries: [
          entry,
          { ...entry, displayPath: 'd/other.jpg', displaySha256: 'c'.repeat(64) },
          { ...entry, originalRelativePath: 'Slides/DSC9.ARW' }
        ]
      })
    );
    for (const parsedEntry of parsed.entries) {
      assert.match(parsedEntry.problem!, /more than one entry/);
    }
  });
});

// ---------- import ----------

describe('supplied-display import', () => {
  it('imports one asset per entry, pointing at the ARW and a verified archive copy of the JPEG', async () => {
    const slide = await makeSlide('DSC04068');
    const arwBefore = await fs.readFile(path.join(rootDir, slide.originalRelativePath));
    const manifestPath = await writeManifest([{ ...slide, externalId: 'cap_123' }]);

    const response = await importSuppliedDisplayManifest({ manifestPath, dryRun: false, albumId: 'album-1' }, importDeps());
    assert.equal(response.counts.Imported, 1);
    assert.equal(assets.all().length, 1);

    const asset = assets.all()[0]!;
    assert.equal(asset.originalArchivePath, slide.originalRelativePath);
    assert.equal(asset.originalContentHash, slide.originalSha256);
    assert.equal(asset.originalFileFormat, 'arw');
    assert.equal(asset.displaySource, 'supplied');
    assert.equal(asset.displayStorageType, 'archive-root');
    assert.equal(asset.displayDerivedPath, null);
    assert.equal(asset.displayArchivePath, buildSuppliedDisplayRelativePath(slide.originalRelativePath, slide.displaySha256));
    assert.ok(asset.displayArchivePath!.includes(`/${SUPPLIED_DISPLAY_DIRNAME}/`));
    assert.equal(asset.displayContentHash, slide.displaySha256);
    assert.equal(await computeSha256ForFile(path.join(rootDir, asset.displayArchivePath!)), slide.displaySha256);
    assert.equal(asset.width, 1600);
    assert.equal(asset.height, 1000);
    assert.ok(await exists(path.join(derivedDir, asset.thumbnailDerivedPath!)));
    assert.deepEqual(asset.albumIds, ['album-1']);
    assert.equal(asset.externalSourceId, 'cap_123');
    assert.equal(asset.photoState, PhotoState.New);
    assert.equal(asset.mediaType, MediaType.Photo);
    // The ARW is untouched, and nothing was written to derived display-jpegs.
    assert.deepEqual(await fs.readFile(path.join(rootDir, slide.originalRelativePath)), arwBefore);
    assert.ok(!(await exists(path.join(derivedDir, 'display-jpegs'))));
  });

  it('never uses the scanning camera clock as the photo date', async () => {
    const asset = await importOne(await makeSlide('DSC1'));
    assert.equal(asset.captureDateTime, null);
    assert.equal(asset.captureDateTimeSource, 'none');
    assert.equal(asset.exifCaptureDateTime, SCANNER_CLOCK.toISOString());
    assert.equal(asset.captureDateTimeMarkedWrong, true);
    assert.equal(asset.cameraModel, 'ILCE-5100');
    assert.equal(asset.cameraRole, 'scanner');
  });

  it('uses a historical date from the manifest when one is given', async () => {
    const asset = await importOne(await makeSlide('DSC2'), { historicalDate: { value: '1982-06-15' } });
    assert.equal(asset.captureDateTime, '1982-06-15T00:00:00.000Z');
    assert.equal(asset.captureDateTimeSource, 'manual');
  });

  it('leaves the asset independent of the SlideScan export folder and manifest', async () => {
    const asset = await importOne(await makeSlide('DSC3'));
    await fs.rm(exportDir, { recursive: true, force: true });
    const problem = await checkSuppliedDisplayIntact(asset, maintenanceDeps());
    assert.equal(problem, null);
  });

  it('a dry run reports what would happen and writes nothing', async () => {
    const slide = await makeSlide('DSC5');
    const manifestPath = await writeManifest([slide]);
    const response = await importSuppliedDisplayManifest({ manifestPath, dryRun: true }, importDeps());
    assert.equal(response.results[0]!.status, 'WouldImport');
    assert.equal(assets.all().length, 0);
    assert.deepEqual(await listFiles(derivedDir), []);
    assert.ok(!(await exists(path.join(rootDir, 'Slides/Batch 1', SUPPLIED_DISPLAY_DIRNAME))));
  });

  it('is idempotent: re-running the same manifest creates nothing new', async () => {
    const slide = await makeSlide('DSC6');
    const manifestPath = await writeManifest([slide]);
    await importSuppliedDisplayManifest({ manifestPath, dryRun: false }, importDeps());
    const again = await importSuppliedDisplayManifest({ manifestPath, dryRun: false }, importDeps());
    assert.equal(again.results[0]!.status, 'AlreadyImported');
    assert.equal(assets.all().length, 1);
    const displayFolder = path.join(rootDir, 'Slides/Batch 1', SUPPLIED_DISPLAY_DIRNAME);
    assert.equal((await listFiles(displayFolder)).length, 1);
  });

  it('imports in batches, and a retried batch skips what it already imported', async () => {
    const slides = [];
    for (const name of ['B1', 'B2', 'B3', 'B4', 'B5']) slides.push(await makeSlide(name));
    const manifestPath = await writeManifest(slides);

    const first = await importSuppliedDisplayManifest({ manifestPath, dryRun: false, offset: 0, limit: 2 }, importDeps());
    assert.deepEqual(first.results.map((r) => r.index), [0, 1]);
    assert.equal(first.totalEntries, 5);
    assert.equal(first.nextOffset, 2);

    // The same batch again, as after a lost response: nothing is created twice.
    const retried = await importSuppliedDisplayManifest({ manifestPath, dryRun: false, offset: 0, limit: 2 }, importDeps());
    assert.deepEqual(retried.results.map((r) => r.status), ['AlreadyImported', 'AlreadyImported']);

    const second = await importSuppliedDisplayManifest({ manifestPath, dryRun: false, offset: 2, limit: 2 }, importDeps());
    assert.equal(second.nextOffset, 4);
    const last = await importSuppliedDisplayManifest({ manifestPath, dryRun: false, offset: 4, limit: 2 }, importDeps());
    assert.deepEqual(last.results.map((r) => r.index), [4]);
    assert.equal(last.nextOffset, null);
    assert.equal(assets.all().length, 5);

    await assert.rejects(
      importSuppliedDisplayManifest({ manifestPath, dryRun: true, offset: -1, limit: 2 }, importDeps()),
      (error: unknown) => error instanceof SuppliedDisplayImportError
    );
  });

  it('rejects invalid entries without writing anything for them', async () => {
    const good = await makeSlide('GOOD');
    const missingDisplay = await makeSlide('NODISPLAY');
    await fs.rm(path.join(exportDir, missingDisplay.displayPath));
    const png = await makeSlide('PNG');
    await sharp({ create: { width: 1600, height: 1000, channels: 3, background: '#888' } })
      .png()
      .toFile(path.join(exportDir, png.displayPath));
    png.displaySha256 = await computeSha256ForFile(path.join(exportDir, png.displayPath));
    const truncated = await makeSlide('TRUNC');
    const full = await fs.readFile(path.join(exportDir, truncated.displayPath));
    await fs.writeFile(path.join(exportDir, truncated.displayPath), full.subarray(0, Math.floor(full.length / 2)));
    truncated.displaySha256 = await computeSha256ForFile(path.join(exportDir, truncated.displayPath));
    const small = await makeSlide('SMALL', { width: 600, height: 400 });
    const wrongDisplayHash = await makeSlide('WRONGDISPLAY');
    wrongDisplayHash.displaySha256 = 'f'.repeat(64);
    // Same filename and path as a real ARW, but the manifest's hash is for different content.
    const wrongOriginal = await makeSlide('WRONGARW');
    wrongOriginal.originalSha256 = 'e'.repeat(64);
    const missingOriginal = await makeSlide('NOARW');
    await fs.rm(path.join(rootDir, missingOriginal.originalRelativePath));
    const notRaw = await makeSlide('NOTRAW');
    const jpgOriginal = 'Slides/Batch 1/NOTRAW.JPG';
    await writeJpeg(path.join(rootDir, jpgOriginal));
    notRaw.originalRelativePath = jpgOriginal;
    notRaw.originalSha256 = await computeSha256ForFile(path.join(rootDir, jpgOriginal));

    const manifestPath = await writeManifest([
      good,
      missingDisplay,
      png,
      truncated,
      small,
      wrongDisplayHash,
      wrongOriginal,
      missingOriginal,
      notRaw
    ]);
    const response = await importSuppliedDisplayManifest({ manifestPath, dryRun: false }, importDeps());
    const byName = new Map(response.results.map((r) => [path.posix.basename(r.originalRelativePath), r]));

    assert.equal(byName.get('GOOD.ARW')!.status, 'Imported');
    assert.match(byName.get('NODISPLAY.ARW')!.message!, /not found/);
    assert.match(byName.get('PNG.ARW')!.message!, /not a JPEG/);
    assert.match(byName.get('TRUNC.ARW')!.message!, /damaged or incomplete/);
    assert.match(byName.get('SMALL.ARW')!.message!, /too small/);
    assert.match(byName.get('WRONGDISPLAY.ARW')!.message!, /displaySha256/);
    assert.match(byName.get('WRONGARW.ARW')!.message!, /originalSha256/);
    assert.match(byName.get('NOARW.ARW')!.message!, /not found/);
    assert.match(byName.get('NOTRAW.JPG')!.message!, /RAW/);
    assert.equal(response.counts.Error, 8);

    assert.equal(assets.all().length, 1);
    const displayFolder = path.join(rootDir, 'Slides/Batch 1', SUPPLIED_DISPLAY_DIRNAME);
    assert.equal((await listFiles(displayFolder)).length, 1);
    assert.equal((await listFiles(path.join(derivedDir, 'thumbnails'))).length, 1);
  });

  it('rejects a manifest for an unknown storage root or album', async () => {
    const slide = await makeSlide('DSC7');
    const manifestPath = await writeManifest([slide], { storageRootId: 'nope' });
    await assert.rejects(
      importSuppliedDisplayManifest({ manifestPath, dryRun: true }, importDeps()),
      (error: unknown) => error instanceof SuppliedDisplayImportError && /not configured/.test(error.message)
    );
    const goodManifest = await writeManifest([slide]);
    await assert.rejects(
      importSuppliedDisplayManifest({ manifestPath: goodManifest, dryRun: true, albumId: 'missing' }, importDeps()),
      /album/
    );
  });

  it('removes its copy when creating the asset fails', async () => {
    const slide = await makeSlide('DSC8');
    const manifestPath = await writeManifest([slide]);
    assets.failCreate = true;
    const response = await importSuppliedDisplayManifest({ manifestPath, dryRun: false }, importDeps());
    assert.equal(response.results[0]!.status, 'Error');
    const displayFolder = path.join(rootDir, 'Slides/Batch 1', SUPPLIED_DISPLAY_DIRNAME);
    assert.deepEqual(await listFiles(displayFolder), []);
  });
});

// ---------- replacement ----------

describe('display replacement', () => {
  async function importThenChange(): Promise<{ asset: MediaAsset; manifestPath: string; newSha: string }> {
    const slide = await makeSlide('DSC10');
    const asset = await importOne(slide);
    const newSha = await writeJpeg(path.join(exportDir, slide.displayPath), 1000, 1600, 200);
    const manifestPath = await writeManifest([{ ...slide, displaySha256: newSha }]);
    return { asset, manifestPath, newSha };
  }

  it('requires explicit approval for a changed display', async () => {
    const { asset, manifestPath } = await importThenChange();
    const response = await importSuppliedDisplayManifest({ manifestPath, dryRun: false }, importDeps());
    assert.equal(response.results[0]!.status, 'DisplayChanged');
    assert.deepEqual(assets.byId.get(asset.id), asset);

    const dryRun = await importSuppliedDisplayManifest({ manifestPath, dryRun: true, replaceDisplays: true }, importDeps());
    assert.equal(dryRun.results[0]!.status, 'WouldReplaceDisplay');
    assert.deepEqual(assets.byId.get(asset.id), asset);
  });

  it('with approval, switches to the new image and retires the old one to Trash', async () => {
    const { asset, manifestPath, newSha } = await importThenChange();
    const oldDisplay = asset.displayArchivePath!;
    const response = await importSuppliedDisplayManifest({ manifestPath, dryRun: false, replaceDisplays: true }, importDeps());
    assert.equal(response.results[0]!.status, 'DisplayReplaced');

    const updated = assets.byId.get(asset.id)!;
    assert.equal(updated.displayContentHash, newSha);
    assert.notEqual(updated.displayArchivePath, oldDisplay);
    assert.equal(await computeSha256ForFile(path.join(rootDir, updated.displayArchivePath!)), newSha);
    assert.equal(updated.width, 1000);
    assert.equal(updated.height, 1600);
    assert.equal(updated.captureDateTime, asset.captureDateTime);
    assert.ok(!(await exists(path.join(rootDir, oldDisplay))));
    assert.ok(await exists(path.join(rootDir, 'Trash', oldDisplay)));
    assert.equal(assets.all().length, 1);
  });

  it('leaves the asset and the old image untouched when replacement fails', async () => {
    const { asset, manifestPath } = await importThenChange();
    failThumbnail = true;
    const response = await importSuppliedDisplayManifest({ manifestPath, dryRun: false, replaceDisplays: true }, importDeps());
    assert.equal(response.results[0]!.status, 'Error');
    assert.deepEqual(assets.byId.get(asset.id), asset);
    const displayFolder = path.join(rootDir, 'Slides/Batch 1', SUPPLIED_DISPLAY_DIRNAME);
    assert.deepEqual(await listFiles(displayFolder), [path.basename(asset.displayArchivePath!)]);

    failThumbnail = false;
    assets.failUpdate = true;
    const second = await importSuppliedDisplayManifest({ manifestPath, dryRun: false, replaceDisplays: true }, importDeps());
    assert.equal(second.results[0]!.status, 'Error');
    assert.deepEqual(await listFiles(displayFolder), [path.basename(asset.displayArchivePath!)]);
  });
});

// ---------- reimport, rebuild, rotation ----------

describe('attaching a supplied display to an asset imported without one', () => {
  const plainImport = {
    displaySource: null,
    captureDateTime: '2026-03-19T00:26:13.000Z',
    captureDateTimeSource: 'exif-original' as const,
    exifCaptureDateTime: '2026-03-19T00:26:13.000Z'
  };

  it('replaces the scanner-clock date with the unknown date and keeps it as evidence', () => {
    assert.deepEqual(scannerDateFieldsOnAttach(plainImport, null, 'scanner'), {
      captureDateTime: null,
      captureDateTimeSource: 'none',
      exifCaptureDateTime: '2026-03-19T00:26:13.000Z',
      captureDateTimeMarkedWrong: true
    });
  });

  it("uses the manifest's historical date when there is one", () => {
    const fields = scannerDateFieldsOnAttach(plainImport, new Date('1981-06-20T00:00:00Z'), 'scanner');
    assert.equal(fields.captureDateTime, '1981-06-20T00:00:00.000Z');
    assert.equal(fields.captureDateTimeSource, 'manual');
  });

  it('leaves a manual date, a later replacement, and non-scanner manifests alone', () => {
    assert.deepEqual(scannerDateFieldsOnAttach({ ...plainImport, captureDateTimeSource: 'manual' }, null, 'scanner'), {});
    assert.deepEqual(scannerDateFieldsOnAttach({ ...plainImport, displaySource: 'supplied' }, null, 'scanner'), {});
    assert.deepEqual(scannerDateFieldsOnAttach(plainImport, null, null), {});
  });
});

describe('maintenance of supplied displays', () => {
  async function importedWithUserDate(): Promise<MediaAsset> {
    const asset = await importOne(await makeSlide('DSC20'));
    // The user later sets the historical date and a location.
    const corrected = {
      ...asset,
      captureDateTime: '1979-08-02T00:00:00.000Z',
      captureDateTimeSource: 'manual' as const,
      city: 'Moab'
    };
    assets.byId.set(asset.id, corrected);
    return corrected;
  }

  it('reimport keeps the supplied display, the user date and location', async () => {
    const asset = await importedWithUserDate();
    const originalAbsolute = path.join(rootDir, asset.originalArchivePath);
    const outcome = await refreshSuppliedDisplayAsset(asset, 'reimport', originalAbsolute, maintenanceDeps());
    assert.equal(outcome.status, 'Reimported');

    const after = assets.byId.get(asset.id)!;
    assert.equal(after.captureDateTime, '1979-08-02T00:00:00.000Z');
    assert.equal(after.captureDateTimeSource, 'manual');
    assert.equal(after.city, 'Moab');
    assert.equal(after.displayArchivePath, asset.displayArchivePath);
    assert.equal(after.displayContentHash, asset.displayContentHash);
    assert.equal(after.width, asset.width);
    assert.equal(after.exifCaptureDateTime, SCANNER_CLOCK.toISOString());
    assert.ok(!(await exists(path.join(derivedDir, 'display-jpegs'))));
  });

  it('rebuild regenerates only the thumbnail', async () => {
    const asset = await importedWithUserDate();
    const thumbnail = path.join(derivedDir, asset.thumbnailDerivedPath!);
    await fs.rm(thumbnail);
    const outcome = await refreshSuppliedDisplayAsset(
      asset,
      'rebuild-derived',
      path.join(rootDir, asset.originalArchivePath),
      maintenanceDeps()
    );
    assert.equal(outcome.status, 'RebuiltDerivedFiles');
    assert.ok(await exists(thumbnail));
    assert.equal(await computeSha256ForFile(path.join(rootDir, asset.displayArchivePath!)), asset.displayContentHash);
    assert.equal(assets.byId.get(asset.id)!.captureDateTime, asset.captureDateTime);
    assert.ok(!(await exists(path.join(derivedDir, 'display-jpegs'))));
  });

  it('refuses to refresh when the supplied display is missing or changed, and changes nothing', async () => {
    const asset = await importedWithUserDate();
    const displayAbsolute = path.join(rootDir, asset.displayArchivePath!);
    const original = path.join(rootDir, asset.originalArchivePath);

    await writeJpeg(displayAbsolute, 1600, 1000, 250);
    const changed = await refreshSuppliedDisplayAsset(asset, 'reimport', original, maintenanceDeps());
    assert.equal(changed.status, 'Error');
    assert.match((changed as { message: string }).message, /changed since import/);

    await fs.rm(displayAbsolute);
    const missing = await refreshSuppliedDisplayAsset(asset, 'rebuild-derived', original, maintenanceDeps());
    assert.equal(missing.status, 'Error');
    assert.match((missing as { message: string }).message, /missing.*never regenerated/);
    assert.deepEqual(assets.byId.get(asset.id), asset);
    assert.ok(!(await exists(displayAbsolute)));
  });

  it('rotation turns the display image and never touches the ARW', async () => {
    const asset = await importedWithUserDate();
    const arwPath = path.join(rootDir, asset.originalArchivePath);
    const arwBefore = await computeSha256ForFile(arwPath);
    const oldDisplay = asset.displayArchivePath!;

    const rotated = await rotateSuppliedDisplay(asset, 90, maintenanceDeps());
    assert.equal(await computeSha256ForFile(arwPath), arwBefore);
    assert.equal(rotated.width, 1000);
    assert.equal(rotated.height, 1600);
    assert.notEqual(rotated.displayArchivePath, oldDisplay);
    assert.equal(await computeSha256ForFile(path.join(rootDir, rotated.displayArchivePath!)), rotated.displayContentHash);
    assert.ok(await exists(path.join(rootDir, 'Trash', oldDisplay)));
    assert.equal(rotated.captureDateTime, '1979-08-02T00:00:00.000Z');
    const check = await checkDisplayJpeg(path.join(rootDir, rotated.displayArchivePath!));
    assert.ok(check.ok && check.width === 1000);
  });

  it('a failed rotation leaves the asset and its image as they were', async () => {
    const asset = await importedWithUserDate();
    assets.failUpdate = true;
    await assert.rejects(rotateSuppliedDisplay(asset, 180, maintenanceDeps()), /database unavailable/);
    assert.deepEqual(assets.byId.get(asset.id), asset);
    const displayFolder = path.join(rootDir, 'Slides/Batch 1', SUPPLIED_DISPLAY_DIRNAME);
    assert.deepEqual(await listFiles(displayFolder), [path.basename(asset.displayArchivePath!)]);
    assert.equal(await computeSha256ForFile(path.join(rootDir, asset.displayArchivePath!)), asset.displayContentHash);
  });
});

// ---------- Trash ----------

describe('archive Trash', () => {
  it('moves a file under Trash/ with its relative path, never overwriting', async () => {
    const relative = `Slides/${SUPPLIED_DISPLAY_DIRNAME}/A.jpg`;
    await writeJpeg(path.join(rootDir, relative));
    assert.ok(await moveArchiveFileToTrash(root, relative));
    await writeJpeg(path.join(rootDir, relative), 1600, 1000, 99);
    const second = await moveArchiveFileToTrash(root, relative);
    assert.equal(second, path.join(rootDir, 'Trash', `Slides/${SUPPLIED_DISPLAY_DIRNAME}/A (1).jpg`));
    assert.equal(await moveArchiveFileToTrash(root, relative), null);
  });
});

// ---------- regression: everything else is unchanged ----------

describe('other assets are unaffected', () => {
  it('assets without a supplied display take the existing code paths', () => {
    assert.equal(hasSuppliedDisplay({}), false);
    assert.equal(hasSuppliedDisplay({ displaySource: null }), false);
    assert.equal(hasSuppliedDisplay({ displaySource: 'supplied' }), true);
  });

  it('display planning for ordinary imports is unchanged', () => {
    const base = { originalStorageRootId: 'r', originalArchivePath: 'a/IMG', originalContentHash: 'c'.repeat(64) };
    for (const format of ['jpg', 'jpeg', 'png']) {
      const plan = buildDisplayFilePlan({ ...base, originalFileFormat: format });
      assert.equal(plan.displayStorageType, 'archive-root', format);
      assert.equal(plan.displayArchivePath, 'a/IMG', format);
    }
    for (const format of ['heic', 'tif', 'tiff', 'nef', 'dng', 'arw']) {
      const plan = buildDisplayFilePlan({ ...base, originalFileFormat: format });
      assert.equal(plan.displayStorageType, 'derived-root', format);
      assert.equal(plan.displayDerivedPath, `display-jpegs/${'c'.repeat(64)}.jpg`, format);
    }
  });
});

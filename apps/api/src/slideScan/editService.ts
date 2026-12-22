import fs from 'node:fs/promises';
import path from 'node:path';
import type {
  MediaAsset,
  SlideScanCheck,
  SlideScanCheckRequest,
  SlideScanDisplayHistoryResponse,
  SlideScanDisplayVersion,
  SlideScanEditInfo,
  SlideScanOpenResponse,
  SlideScanOpenTarget,
  SlideScanReplaceRequest,
  SlideScanReplaceResponse,
  SlideScanReplaceVerification,
  SlideScanRestoreRequest,
  SlideScanStatusResponse,
  SuppliedDisplayImportResponse
} from '@tedography/domain';

/**
 * Editing a slide's display through SlideScan. Tedography never touches
 * SlideScan's database or folders itself: it runs SlideScan's CLI
 * (`raw-edit`, `display-update`) with `--json`, for a scanner photo named only
 * by its asset ID, and imports the one-slide manifest SlideScan stages. The
 * slide is identified by the asset's SlideScan capture ID; files the browser
 * names are accepted only if SlideScan lists them for that slide.
 */

export interface SlideScanRun {
  code: number;
  stdout: string;
  stderr: string;
}

export interface SlideScanEditDeps {
  slideScanDir: string | null;
  photoshopApp: string | null;
  pathExists(absolutePath: string): Promise<boolean>;
  runSlideScan(args: string[]): Promise<SlideScanRun>;
  findAsset(id: string): Promise<MediaAsset | null>;
  /** A storage root's folder, to show a photo's files with full paths. */
  storageRootPath(rootId: string): string | null;
  /** Imports a manifest with "Replace changed displays" on (under the shared import lock). */
  importManifest(manifestPath: string): Promise<SuppliedDisplayImportResponse>;
  openInApp(appPath: string, file: string): Promise<void>;
  revealInFinder(file: string): Promise<void>;
}

export type SlideScanEditErrorCode = 'DISABLED' | 'NOT_FOUND' | 'NOT_A_SLIDE' | 'INVALID_INPUT' | 'SLIDESCAN_FAILED' | 'BUSY';

export class SlideScanEditError extends Error {
  constructor(
    public readonly code: SlideScanEditErrorCode,
    message: string
  ) {
    super(message);
  }
}

/** What `display-update --json` prints (the parts used here). */
interface DisplayUpdateJson {
  slide: { captureId: string; name: string };
  candidates: Array<{ path: string; modified: string }>;
  suggested: string | null;
  file: SlideScanEditInfo['file'];
  checks: SlideScanCheck[];
  warnings: string[];
  problems: string[];
  ok: boolean;
  work: { recorded: Array<{ path: string; exists: boolean }>; found: string[]; final: string[] };
  previous: { path: string; sha256: string; note: string | null; registeredAt: string } | null;
  note: string | null;
  registration: SlideScanEditInfo['registration'];
  renderPath: string;
  currentDisplay: SlideScanEditInfo['slideScanDisplay'];
  pending?: SlideScanEditInfo['pending'];
  rawEdit?: SlideScanEditInfo['rawEdit'];
  masterPath?: string | null;
  backup: string | null;
  registered: { sha256: string } | null;
  stage: { manifest: string | null; report: string } | null;
}

interface RawEditJson {
  ok: boolean;
  problems?: string[];
  slides?: Array<{ ok: boolean; arwPath: string | null; xmpPath: string | null; arw: 'copied' | 'present' | null; xmp: 'created' | 'current' | 'updated' | 'kept' | null; notes: string[]; error: string | null }>;
}

const CAPTURE_ID = /^cap_[A-Za-z0-9-]+$/;
const LAYERED = /\.(psd|psb)$/i;

export async function slideScanStatus(deps: SlideScanEditDeps): Promise<SlideScanStatusResponse> {
  let problem: string | null = null;
  if (!deps.slideScanDir) problem = 'TEDOGRAPHY_SLIDESCAN_DIR is not set';
  else if (!(await deps.pathExists(path.join(deps.slideScanDir, 'src', 'cli.ts')))) problem = `${deps.slideScanDir} is not a SlideScan folder`;
  let photoshopProblem: string | null = null;
  if (!deps.photoshopApp) photoshopProblem = 'TEDOGRAPHY_PHOTOSHOP_APP is not set';
  else if (!deps.photoshopApp.endsWith('.app') || !(await deps.pathExists(deps.photoshopApp))) photoshopProblem = `${deps.photoshopApp} isn't there`;
  return {
    enabled: problem === null,
    problem,
    photoshop: { appPath: deps.photoshopApp, available: photoshopProblem === null, problem: photoshopProblem }
  };
}

async function requireEnabled(deps: SlideScanEditDeps): Promise<SlideScanStatusResponse> {
  const status = await slideScanStatus(deps);
  if (!status.enabled) throw new SlideScanEditError('DISABLED', `SlideScan editing is off: ${status.problem}`);
  return status;
}

/** The asset, if it's a slide SlideScan supplied: its capture ID names the slide. */
async function slideAsset(deps: SlideScanEditDeps, assetId: string): Promise<{ asset: MediaAsset; captureId: string }> {
  const asset = await deps.findAsset(assetId);
  if (!asset) throw new SlideScanEditError('NOT_FOUND', 'Asset not found');
  const captureId = asset.externalSourceId ?? '';
  if (asset.cameraRole !== 'scanner' || asset.displaySource !== 'supplied' || !CAPTURE_ID.test(captureId)) {
    throw new SlideScanEditError('NOT_A_SLIDE', 'This photo is not a slide imported from SlideScan');
  }
  return { asset, captureId };
}

async function runJson<T>(deps: SlideScanEditDeps, args: string[]): Promise<T> {
  let run: SlideScanRun;
  try {
    run = await deps.runSlideScan(args);
  } catch (error) {
    throw new SlideScanEditError('SLIDESCAN_FAILED', `SlideScan could not be run: ${(error as Error).message}`);
  }
  try {
    return JSON.parse(run.stdout) as T;
  } catch {
    const detail = (run.stderr || run.stdout).trim().split('\n').slice(-5).join('\n');
    throw new SlideScanEditError('SLIDESCAN_FAILED', `SlideScan ${args[0]} failed${detail ? `: ${detail}` : ` (exit ${run.code})`}`);
  }
}

/** `<root folder>/<relative path>`, or null when either is unknown. */
function fullPath(deps: SlideScanEditDeps, rootId: string | null | undefined, relative: string | null | undefined): string | null {
  const root = rootId ? deps.storageRootPath(rootId) : null;
  return root && relative ? path.join(root, relative) : null;
}

function toInfo(deps: SlideScanEditDeps, asset: MediaAsset, r: DisplayUpdateJson): SlideScanEditInfo {
  const recorded = r.work.recorded;
  const psds = [...recorded.filter((w) => w.exists).map((w) => w.path), ...r.work.found].filter((p) => LAYERED.test(p));
  const tedographySha = asset.displayContentHash ?? null;
  return {
    assetId: asset.id,
    slideName: r.slide.name,
    captureId: r.slide.captureId,
    candidates: r.candidates,
    suggested: r.suggested,
    file: r.file,
    checks: r.checks,
    warnings: r.warnings,
    problems: r.problems,
    ok: r.ok,
    work: { recorded, found: r.work.found },
    psds,
    previous: r.previous ? { path: r.previous.path, sha256: r.previous.sha256, note: r.previous.note, registeredAt: r.previous.registeredAt } : null,
    note: r.note,
    registration: r.registration,
    renderPath: r.renderPath,
    slideScanDisplay: r.currentDisplay,
    tedographyDisplaySha256: tedographySha,
    displaysDiffer: tedographySha !== r.currentDisplay.sha256,
    pending: r.pending ?? [],
    rawEdit: r.rawEdit ?? null,
    masterPath: r.masterPath ?? null,
    tedographyOriginalPath: fullPath(deps, asset.originalStorageRootId, asset.originalArchivePath),
    tedographyDisplayPath: asset.displayStorageType === 'archive-root' ? fullPath(deps, asset.displayStorageRootId, asset.displayArchivePath) : null
  };
}

async function check(deps: SlideScanEditDeps, asset: MediaAsset, captureId: string, request: SlideScanCheckRequest = {}): Promise<{ info: SlideScanEditInfo; raw: DisplayUpdateJson }> {
  const args = ['display-update', captureId, ...(request.file ? [request.file] : []), '--check', '--json'];
  if (request.note?.trim()) args.push('--note', request.note.trim());
  if (request.allowMismatch) args.push('--allow-mismatch');
  const raw = await runJson<DisplayUpdateJson & { problems: string[] }>(deps, args);
  if (!raw.slide) throw new SlideScanEditError('SLIDESCAN_FAILED', raw.problems?.join('; ') || 'SlideScan returned no slide');
  if (request.file && !raw.candidates.some((c) => c.path === request.file)) {
    throw new SlideScanEditError('INVALID_INPUT', `${request.file} is not one of this slide's JPEGs in its hand-edits folders`);
  }
  return { info: toInfo(deps, asset, raw), raw };
}

export async function getSlideEditInfo(deps: SlideScanEditDeps, assetId: string, request: SlideScanCheckRequest = {}): Promise<SlideScanEditInfo> {
  await requireEnabled(deps);
  const { asset, captureId } = await slideAsset(deps, assetId);
  return (await check(deps, asset, captureId, request)).info;
}

async function launch(deps: SlideScanEditDeps, status: SlideScanStatusResponse, file: string, target: SlideScanOpenTarget): Promise<Pick<SlideScanOpenResponse, 'openedIn' | 'path' | 'photoshopProblem'>> {
  if (target === 'photoshop' && status.photoshop.available) {
    await deps.openInApp(status.photoshop.appPath!, file);
    return { openedIn: 'photoshop', path: file, photoshopProblem: null };
  }
  if (target === 'none') return { openedIn: 'none', path: file, photoshopProblem: null };
  await deps.revealInFinder(file);
  return { openedIn: 'finder', path: file, photoshopProblem: target === 'photoshop' ? status.photoshop.problem : null };
}

/** raw-edit: the working ARW and sidecar (made the first time, reused after), opened in Photoshop, shown in Finder, or only prepared. */
export async function openRawEdit(deps: SlideScanEditDeps, assetId: string, target: SlideScanOpenTarget = 'photoshop'): Promise<SlideScanOpenResponse> {
  const status = await requireEnabled(deps);
  const { captureId } = await slideAsset(deps, assetId);
  const r = await runJson<RawEditJson>(deps, ['raw-edit', captureId, '--json']);
  const line = r.slides?.[0];
  if (!line || !line.ok || !line.arwPath) throw new SlideScanEditError('SLIDESCAN_FAILED', line?.error ?? r.problems?.join('; ') ?? 'raw-edit failed');
  return {
    ...(await launch(deps, status, line.arwPath, target)),
    firstTime: line.arw === 'copied' || line.xmp === 'created',
    sidecar: line.xmp ?? 'kept',
    notes: line.notes
  };
}

/**
 * A JPEG of the slide that the browser may preview: one of its candidates in
 * the hand-edits folders. Anything else is refused.
 */
export async function previewableFile(deps: SlideScanEditDeps, assetId: string, file: string): Promise<string> {
  await requireEnabled(deps);
  const { asset, captureId } = await slideAsset(deps, assetId);
  const { info } = await check(deps, asset, captureId);
  if (info.candidates.some((c) => c.path === file)) return file;
  const history = await historyOf(deps, captureId);
  if (history.versions.some((v) => v.path === file && v.status !== 'missing')) return file;
  throw new SlideScanEditError('INVALID_INPUT', "Not one of this slide's JPEGs");
}

/** Continue Photoshop Edit: one of the slide's recorded or found PSDs. */
export async function openPsd(deps: SlideScanEditDeps, assetId: string, psd: string | undefined): Promise<SlideScanOpenResponse> {
  const status = await requireEnabled(deps);
  const { asset, captureId } = await slideAsset(deps, assetId);
  const { info } = await check(deps, asset, captureId);
  const chosen = psd ?? (info.psds.length === 1 ? info.psds[0] : undefined);
  if (!chosen || !info.psds.includes(chosen)) {
    throw new SlideScanEditError('INVALID_INPUT', info.psds.length ? 'Choose one of this slide\'s PSDs' : 'This slide has no PSD yet');
  }
  return launch(deps, status, chosen, 'photoshop');
}

/** Edit Render in Photoshop: SlideScan's render, or its accepted automatic cleanup. */
export async function openRender(deps: SlideScanEditDeps, assetId: string): Promise<SlideScanOpenResponse> {
  const status = await requireEnabled(deps);
  const { asset, captureId } = await slideAsset(deps, assetId);
  const { info } = await check(deps, asset, captureId);
  const file = info.slideScanDisplay.kind === 'cleaned' ? info.slideScanDisplay.path : info.renderPath;
  return launch(deps, status, file, 'photoshop');
}

const inProgress = new Set<string>();

async function exclusive<T>(assetId: string, fn: () => Promise<T>): Promise<T> {
  if (inProgress.has(assetId)) throw new SlideScanEditError('BUSY', 'A replacement for this photo is already running');
  inProgress.add(assetId);
  try {
    return await fn();
  } finally {
    inProgress.delete(assetId);
  }
}

const sameSet = (a: string[], b: string[]) => a.length === b.length && [...a].sort().join('\n') === [...b].sort().join('\n');
const dateOf = (d: Date | string | null | undefined) => (d ? new Date(d).toISOString() : null);

/** Imports the one-slide manifest SlideScan staged for this asset, then reads the asset back. */
async function importAndVerify(
  deps: SlideScanEditDeps,
  before: MediaAsset,
  manifestPath: string,
  expectedSha: string
): Promise<{ problems: string[]; verification: SlideScanReplaceVerification | null }> {
  let manifest: { storageRootId?: string; entries?: Array<{ originalRelativePath: string; externalId?: string | null; displaySha256: string }> };
  try {
    manifest = JSON.parse(await fs.readFile(manifestPath, 'utf-8')) as typeof manifest;
  } catch (error) {
    return { problems: [`The manifest can't be read: ${(error as Error).message}`], verification: null };
  }
  const entries = manifest.entries ?? [];
  const entry = entries[0];
  if (
    entries.length !== 1 ||
    !entry ||
    entry.externalId !== before.externalSourceId ||
    entry.originalRelativePath !== before.originalArchivePath ||
    manifest.storageRootId !== before.originalStorageRootId ||
    entry.displaySha256 !== expectedSha
  ) {
    return { problems: ['The staged manifest is not for exactly this photo and display; nothing was imported'], verification: null };
  }

  let result: SuppliedDisplayImportResponse;
  try {
    result = await deps.importManifest(manifestPath);
  } catch (error) {
    return { problems: [`The import didn't run: ${(error as Error).message}`], verification: null };
  }
  const line = result.results[0];
  const problems: string[] = [];
  if (!line || (line.status !== 'DisplayReplaced' && line.status !== 'AlreadyImported')) {
    problems.push(`The import didn't replace the display (${line?.status ?? 'no result'}${line?.message ? `: ${line.message}` : ''})`);
  } else if (line.assetId !== before.id) {
    problems.push('The import matched a different photo');
  }

  const after = await deps.findAsset(before.id);
  if (!after) return { problems: [...problems, 'The photo could not be read back'], verification: null };
  const verification: SlideScanReplaceVerification = {
    displayMatches: after.displaySource === 'supplied' && after.displayContentHash === expectedSha,
    sameAsset: after.id === before.id && after.externalSourceId === before.externalSourceId,
    originalUnchanged: after.originalContentHash === before.originalContentHash && after.originalArchivePath === before.originalArchivePath,
    albumsUnchanged: sameSet(after.albumIds ?? [], before.albumIds ?? []),
    captureDateUnchanged: dateOf(after.captureDateTime) === dateOf(before.captureDateTime)
  };
  const labels: Record<keyof SlideScanReplaceVerification, string> = {
    displayMatches: "Tedography's display doesn't match the new JPEG",
    sameAsset: "the photo's identity changed",
    originalUnchanged: 'the original ARW record changed',
    albumsUnchanged: "the photo's albums changed",
    captureDateUnchanged: "the photo's capture date changed"
  };
  for (const key of Object.keys(labels) as Array<keyof SlideScanReplaceVerification>) if (!verification[key]) problems.push(labels[key]);
  return { problems, verification };
}

/**
 * Use Finished Edit as Display: SlideScan checks, backs up, registers and
 * stages the JPEG; Tedography imports that one-slide manifest and reads the
 * photo back. "replaced" only when both systems agree.
 */
export async function replaceDisplay(deps: SlideScanEditDeps, assetId: string, request: SlideScanReplaceRequest): Promise<SlideScanReplaceResponse> {
  await requireEnabled(deps);
  const { asset, captureId } = await slideAsset(deps, assetId);
  if (typeof request.file !== 'string' || !path.isAbsolute(request.file)) throw new SlideScanEditError('INVALID_INPUT', 'file must be an absolute path');
  if (typeof request.expectSha256 !== 'string' || !/^[0-9a-f]{64}$/.test(request.expectSha256)) throw new SlideScanEditError('INVALID_INPUT', 'expectSha256 must be the checked SHA-256');
  return exclusive(asset.id, async () => {
    const { info } = await check(deps, asset, captureId, { file: request.file });
    for (const w of request.skipWork ?? []) if (!info.work.found.includes(w)) throw new SlideScanEditError('INVALID_INPUT', `Not a newly found working file: ${w}`);
    for (const w of request.removeWork ?? []) if (!info.work.recorded.some((r) => r.path === w)) throw new SlideScanEditError('INVALID_INPUT', `Not a recorded working file: ${w}`);

    const args = ['display-update', captureId, request.file, '--expect-sha', request.expectSha256, '--json'];
    if (request.note?.trim()) args.push('--note', request.note.trim());
    if (request.allowMismatch) args.push('--allow-mismatch');
    for (const w of request.skipWork ?? []) args.push('--skip-work', w);
    for (const w of request.removeWork ?? []) args.push('--remove-work', w);
    const r = await runJson<DisplayUpdateJson>(deps, args);
    const base = {
      warnings: r.warnings ?? [],
      checks: r.checks ?? [],
      backupPath: r.backup ?? null,
      registeredSha256: r.registered?.sha256 ?? null,
      manifestPath: r.stage?.manifest ?? null
    };
    if (!r.registered) {
      return { status: 'refused', problems: r.problems ?? ['SlideScan refused the JPEG'], verification: null, info: r.slide ? toInfo(deps, asset, r) : null, ...base };
    }
    if (!r.stage?.manifest || !r.ok) {
      return { status: 'incomplete', problems: r.problems, verification: null, info: (await check(deps, asset, captureId)).info, ...base };
    }
    const imported = await importAndVerify(deps, asset, r.stage.manifest, r.registered.sha256);
    const refreshed = (await deps.findAsset(asset.id)) ?? asset;
    return {
      status: imported.problems.length === 0 ? 'replaced' : 'incomplete',
      problems: imported.problems,
      verification: imported.verification,
      info: (await check(deps, refreshed, captureId)).info,
      ...base
    };
  });
}

interface HistoryJson {
  ok?: boolean;
  problems?: string[];
  slide: { captureId: string; name: string };
  versions: SlideScanDisplayVersion[];
  events: SlideScanDisplayHistoryResponse['events'];
}

interface RestoreJson {
  ok: boolean;
  problems: string[];
  warnings?: string[];
  backup: string | null;
  currentDisplay?: SlideScanEditInfo['slideScanDisplay'];
  stage: { manifest: string | null; report: string } | null;
}

async function historyOf(deps: SlideScanEditDeps, captureId: string): Promise<HistoryJson> {
  const h = await runJson<HistoryJson>(deps, ['display-history', captureId, '--json']);
  if (!h.versions) throw new SlideScanEditError('SLIDESCAN_FAILED', h.problems?.join('; ') || 'SlideScan returned no history');
  return h;
}

/** Display History: every display the slide has had, newest first, the render last. */
export async function getDisplayHistory(deps: SlideScanEditDeps, assetId: string): Promise<SlideScanDisplayHistoryResponse> {
  await requireEnabled(deps);
  const { asset, captureId } = await slideAsset(deps, assetId);
  const h = await historyOf(deps, captureId);
  return { assetId: asset.id, slideName: h.slide.name, versions: h.versions, events: h.events, tedographyDisplaySha256: asset.displayContentHash ?? null };
}

/** Finishes a registration SlideScan has made: imports its manifest and reads the photo back. */
async function finish(
  deps: SlideScanEditDeps,
  asset: MediaAsset,
  captureId: string,
  r: RestoreJson,
  base: Omit<SlideScanReplaceResponse, 'status' | 'problems' | 'verification' | 'info'>
): Promise<SlideScanReplaceResponse> {
  if (!r.backup && !r.stage) return { status: 'refused', problems: r.problems?.length ? r.problems : ['SlideScan refused'], verification: null, info: null, ...base };
  if (!r.ok || !r.stage?.manifest || !r.currentDisplay) {
    return { status: 'incomplete', problems: r.problems ?? [], verification: null, info: (await check(deps, asset, captureId)).info, ...base };
  }
  const imported = await importAndVerify(deps, asset, r.stage.manifest, r.currentDisplay.sha256);
  const refreshed = (await deps.findAsset(asset.id)) ?? asset;
  return {
    status: imported.problems.length === 0 ? 'replaced' : 'incomplete',
    problems: imported.problems,
    verification: imported.verification,
    info: (await check(deps, refreshed, captureId)).info,
    ...base
  };
}

/**
 * Restore an earlier display: SlideScan checks it, backs up, registers it (or
 * goes back to the render) and stages the slide; Tedography imports and reads
 * the photo back, as for a replacement.
 */
export async function restoreDisplay(deps: SlideScanEditDeps, assetId: string, request: SlideScanRestoreRequest): Promise<SlideScanReplaceResponse> {
  await requireEnabled(deps);
  const { asset, captureId } = await slideAsset(deps, assetId);
  if (typeof request.to !== 'string' || (request.to !== 'render' && !path.isAbsolute(request.to))) throw new SlideScanEditError('INVALID_INPUT', "to must be 'render' or a version's path");
  if (typeof request.expectSha256 !== 'string' || !/^[0-9a-f]{64}$/.test(request.expectSha256)) throw new SlideScanEditError('INVALID_INPUT', "expectSha256 must be the version's SHA-256");
  return exclusive(asset.id, async () => {
    const h = await historyOf(deps, captureId);
    const v = h.versions.find((x) => (request.to === 'render' ? x.kind === 'render' : x.path === request.to));
    if (!v) throw new SlideScanEditError('INVALID_INPUT', "Not one of this slide's displays");
    const args = ['display-restore', captureId, '--to', request.to, '--expect-sha', request.expectSha256, '--json'];
    if (request.note?.trim()) args.push('--note', request.note.trim());
    const r = await runJson<RestoreJson>(deps, args);
    const base = { warnings: r.warnings ?? [], checks: [], backupPath: r.backup ?? null, registeredSha256: r.backup ? (r.currentDisplay?.sha256 ?? null) : null, manifestPath: r.stage?.manifest ?? null };
    return finish(deps, asset, captureId, r, base);
  });
}

/**
 * Retry import: SlideScan's display for the slide isn't the one Tedography
 * shows. Stages the slide again with that display, changing no registration,
 * and imports it.
 */
export async function retryImport(deps: SlideScanEditDeps, assetId: string): Promise<SlideScanReplaceResponse> {
  await requireEnabled(deps);
  const { asset, captureId } = await slideAsset(deps, assetId);
  return exclusive(asset.id, async () => {
    const { info } = await check(deps, asset, captureId);
    const empty = { warnings: [], checks: [], backupPath: null, manifestPath: null, verification: null };
    if (!info.displaysDiffer) return { status: 'replaced', problems: [], registeredSha256: info.slideScanDisplay.sha256, info, ...empty };
    const r = await runJson<RestoreJson>(deps, ['display-restage', captureId, '--json']);
    const base = { warnings: [], checks: [], backupPath: null, registeredSha256: r.currentDisplay?.sha256 ?? null, manifestPath: r.stage?.manifest ?? null };
    if (!r.ok || !r.stage?.manifest || !r.currentDisplay) {
      return { status: 'incomplete', problems: r.problems?.length ? r.problems : ['SlideScan could not stage it'], verification: null, info, ...base };
    }
    return finish(deps, asset, captureId, r, base);
  });
}

/**
 * Dismiss "Edit in progress": the slide's files changed up to `through` (the
 * newest time the reminder showed) are no edit. A file changed later shows again.
 */
export async function dismissPendingEdit(deps: SlideScanEditDeps, assetId: string, through: string): Promise<SlideScanEditInfo> {
  await requireEnabled(deps);
  const { asset, captureId } = await slideAsset(deps, assetId);
  if (typeof through !== 'string' || Number.isNaN(Date.parse(through))) throw new SlideScanEditError('INVALID_INPUT', 'through must be a time');
  const r = await runJson<{ ok: boolean; problems?: string[] }>(deps, ['display-dismiss-pending', captureId, '--through', through, '--json']);
  if (!r.ok) throw new SlideScanEditError('SLIDESCAN_FAILED', r.problems?.join('; ') || 'SlideScan could not dismiss it');
  return (await check(deps, asset, captureId)).info;
}

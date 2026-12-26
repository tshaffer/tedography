import fs from 'node:fs/promises';
import path from 'node:path';
import type { MediaAsset, MoveFilesItem, MoveFilesRequest, MoveFilesResponse, MoveFilesStatus } from '@tedography/domain';
import type { StorageRootConfig } from '../config.js';
import { TRASH_SUBFOLDER } from '../import/archiveTrash.js';
import { normalizeRelativePath, resolveSafeAbsolutePath } from '../import/storagePathUtils.js';
import { isThere, moveFile, recoverMoves, removeJournal, settleFiles, writeJournal, type RecoveryResult } from './moveJournal.js';

// Moves photos to another folder of their storage root. Everything stored beside a photo
// goes with it: an attached RAW file, supplied and earlier displays, linked audio, a Live
// Photo's movie, and the copy kept from before a rotation. Thumbnails and derived
// displays are named by content, so they stay. A photo moves completely or not at all,
// and nothing is ever overwritten or renamed.

export class MoveFilesError extends Error {
  constructor(public readonly code: 'INVALID_INPUT' | 'BUSY', message: string) {
    super(message);
  }
}

export type LocationFields = Pick<MediaAsset, 'originalArchivePath' | 'displayArchivePath' | 'rawOriginal' | 'displayVersions' | 'linkedAudioArchivePath'>;

export interface MoveFilesDeps {
  getStorageRoot(id: string): StorageRootConfig | null | undefined;
  unrotatedRoot: string | null;
  journalDir: string;
  findAssets(ids: string[]): Promise<MediaAsset[]>;
  // Every location Tedography has recorded in this storage.
  listUsedPaths(rootId: string): Promise<string[]>;
  // Photos exported for PhotoBridge that aren't finished.
  findBeingEdited(): Promise<ReadonlySet<string>>;
  // Changes the record only if the photo is still as `before` has it. Null if it isn't.
  updateLocation(before: MediaAsset, fields: Partial<LocationFields>): Promise<MediaAsset | null>;
  hashFile(file: string): Promise<string>;
}

interface PlannedFile {
  from: string;
  to: string;
  // The name to show.
  label: string;
}

interface Planned {
  asset: MediaAsset;
  item: MoveFilesItem;
  files: PlannedFile[];
  fields: Partial<LocationFields>;
}

const MAX_PHOTOS = 2000;
const folderOf = (archivePath: string): string => {
  const dir = path.posix.dirname(archivePath);
  return dir === '.' ? '' : dir;
};
const same = (a: string, b: string): boolean => keyOf(a) === keyOf(b);
const keyOf = (archivePath: string): string => archivePath.normalize('NFC').toLowerCase();
const stemOf = (name: string): string => path.posix.parse(name).name.toLowerCase();

/** The folder as it is spelled on disk, so "pnw 2024" never becomes a second name for "PNW 2024". */
export async function resolveFolder(root: StorageRootConfig, folder: string): Promise<{ folder: string; exists: boolean }> {
  let normalized: string;
  try {
    normalized = normalizeRelativePath(folder);
    resolveSafeAbsolutePath(root, normalized);
  } catch {
    throw new MoveFilesError('INVALID_INPUT', 'That folder is outside the photo storage');
  }
  if (!normalized) throw new MoveFilesError('INVALID_INPUT', 'Choose a folder');
  const segments = normalized.split('/');
  // eslint-disable-next-line no-control-regex
  if (segments.some((s) => s.startsWith('.') || s.endsWith('.') || /[\\:*?"<>|\u0000-\u001f]/.test(s))) {
    throw new MoveFilesError('INVALID_INPUT', 'A folder name can\'t start or end with a period, or contain \\ : * ? " < > |');
  }
  if (same(segments[0]!, TRASH_SUBFOLDER)) throw new MoveFilesError('INVALID_INPUT', 'Photos can\'t be moved into the Trash folder this way');

  if (!(await isThere(root.absolutePath))) throw new MoveFilesError('INVALID_INPUT', `${root.label} isn't available. Is its drive connected?`);
  const actual: string[] = [];
  let exists = true;
  for (const segment of segments) {
    if (exists) {
      const entries = await fs.readdir(path.join(root.absolutePath, ...actual), { withFileTypes: true });
      const found = entries.find((e) => e.name === segment) ?? entries.find((e) => same(e.name, segment));
      if (found && !found.isDirectory()) throw new MoveFilesError('INVALID_INPUT', `${found.name} is a file, not a folder`);
      exists = Boolean(found);
      actual.push(found?.name ?? segment);
    } else actual.push(segment);
  }
  return { folder: actual.join('/'), exists };
}

/** A photo's edited copies move with it, and a copy's original with the copy. */
async function withEditedCopies(assets: MediaAsset[], deps: MoveFilesDeps): Promise<MediaAsset[]> {
  const all = new Map(assets.map((a) => [a.id, a]));
  for (;;) {
    const wanted = [...all.values()].flatMap((a) => [...(a.editedAssetIds ?? []), ...(a.sourceAssetId ? [a.sourceAssetId] : [])]).filter((id) => !all.has(id));
    const found = wanted.length > 0 ? await deps.findAssets([...new Set(wanted)]) : [];
    if (found.length === 0) return [...all.values()];
    // Only those kept in the same folder; others were put elsewhere on purpose.
    const folders = new Map([...all.values()].flatMap((a) => [a.id, ...(a.editedAssetIds ?? []), ...(a.sourceAssetId ? [a.sourceAssetId] : [])].map((id) => [id, folderOf(a.originalArchivePath)])));
    const near = found.filter((f) => f.originalStorageRootId === assets[0]?.originalStorageRootId && folders.get(f.id) === folderOf(f.originalArchivePath));
    if (near.length === 0) return [...all.values()];
    for (const a of near) all.set(a.id, a);
  }
}

interface Context {
  root: StorageRootConfig;
  folder: string;
  deps: MoveFilesDeps;
  editing: ReadonlySet<string>;
  unfinished: ReadonlyMap<string, string>;
  // Lowercased file names in a folder, with their real spelling.
  listing(folder: string): Promise<Map<string, string>>;
  // Whether a photo is recorded there. The drive ignores case, so this does too.
  isUsed(archivePath: string): boolean;
}

/** Everything that moves with the photo, or why its files can't be worked out. */
async function filesOf(asset: MediaAsset, ctx: Context): Promise<{ files: PlannedFile[]; fields: Partial<LocationFields> } | { problem: string }> {
  const { root, folder, deps } = ctx;
  const here = folderOf(asset.originalArchivePath);
  const moved = new Map<string, string>();
  const place = (archivePath: string): string => {
    const relative = path.posix.relative(here || '.', archivePath);
    if (relative.startsWith('..') || path.posix.isAbsolute(relative)) throw new Error(`${path.posix.basename(archivePath)} is stored in another folder`);
    const to = path.posix.join(folder, relative);
    moved.set(archivePath, to);
    return to;
  };
  const inRoot = (rootId: string | null | undefined): void => {
    if (rootId !== root.id) throw new Error('one of its files is on different storage');
  };

  const fields: Partial<LocationFields> = {};
  try {
    fields.originalArchivePath = place(asset.originalArchivePath);
    if (asset.displayStorageType === 'archive-root' && asset.displayArchivePath) {
      inRoot(asset.displayStorageRootId);
      fields.displayArchivePath = place(asset.displayArchivePath);
    }
    if (asset.rawOriginal) {
      inRoot(asset.rawOriginal.storageRootId);
      fields.rawOriginal = { ...asset.rawOriginal, archivePath: place(asset.rawOriginal.archivePath) };
    }
    if (asset.displayVersions?.length) {
      fields.displayVersions = asset.displayVersions.map((v) => {
        inRoot(v.storageRootId);
        return { ...v, archivePath: place(v.archivePath) };
      });
    }
    if (asset.linkedAudioArchivePath) {
      inRoot(asset.linkedAudioStorageRootId);
      fields.linkedAudioArchivePath = place(asset.linkedAudioArchivePath);
    }
  } catch (error) {
    return { problem: `Can't be moved: ${(error as Error).message}.` };
  }

  // A Live Photo's movie, which has no record of its own. With several photos of that name it isn't clear whose it is.
  const names = await ctx.listing(here);
  const stem = stemOf(path.posix.basename(asset.originalArchivePath));
  const movie = names.get(`${stem}.mov`);
  const photos = [...names.keys()].filter((n) => stemOf(n) === stem && /\.(heic|heif|jpe?g)$/.test(n));
  const owner = photos.find((n) => /\.hei[cf]$/.test(n)) ?? (photos.length === 1 ? photos[0] : undefined);
  if (movie && owner === path.posix.basename(asset.originalArchivePath).toLowerCase()) {
    const movieAt = path.posix.join(here, movie);
    if (!moved.has(movieAt) && !ctx.isUsed(movieAt)) place(movieAt);
  }

  const files = [...moved].map(([from, to]) => ({ from: resolveSafeAbsolutePath(root, from), to: resolveSafeAbsolutePath(root, to), label: path.posix.basename(from) }));
  if (deps.unrotatedRoot) {
    const kept = path.join(deps.unrotatedRoot, asset.originalArchivePath);
    if (await isThere(kept)) files.push({ from: kept, to: path.join(deps.unrotatedRoot, fields.originalArchivePath), label: `${path.posix.basename(asset.originalArchivePath)} (before rotation)` });
  }
  return { files, fields };
}

async function planOne(asset: MediaAsset, added: boolean, ctx: Context, claimed: Set<string>): Promise<Planned> {
  const from = folderOf(asset.originalArchivePath);
  const plan = (status: MoveFilesStatus, message: string, files: PlannedFile[] = [], fields: Partial<LocationFields> = {}): Planned => ({
    asset,
    files,
    fields,
    item: { assetId: asset.id, filename: asset.filename, from, status, message, files: files.map((f) => f.label), added }
  });
  const { root, folder, deps } = ctx;

  if (asset.cameraRole === 'scanner' || asset.externalSourceId) return plan('slide', 'SlideScan finds its slides by their folder, so scanned slides can\'t be moved.');
  if (asset.originalStorageRootId !== root.id) return plan('error', `It isn't stored in ${root.label}.`);
  if (same(from, folder)) return plan('alreadyThere', 'It is already in this folder.');
  const unfinished = ctx.unfinished.get(asset.id);
  if (unfinished) return plan('error', unfinished);
  if (ctx.editing.has(asset.id)) return plan('editing', 'It has been exported for editing. Import the finished edit first, or remove it from the Edit Queue.');

  const found = await filesOf(asset, ctx);
  if ('problem' in found) return plan('error', found.problem);
  const { files, fields } = found;

  const present = await Promise.all(files.map((f) => isThere(f.from)));
  const missing = files.filter((_, i) => !present[i]);
  if (missing.length > 0) return plan('missing', `Not found where Tedography has it: ${missing.map((f) => f.label).join(', ')}.`);

  const keys = files.map((f) => keyOf(f.to));
  const inSelection = files.filter((_, i) => claimed.has(keys[i]!));
  if (inSelection.length > 0) return plan('nameTaken', `Another photo in this move is also named ${inSelection[0]!.label}.`);

  const taken: PlannedFile[] = [];
  for (const f of files) if (await isThere(f.to)) taken.push(f);
  if (taken.length > 0) {
    const f = taken[0]!;
    const [a, b] = await Promise.all([fs.stat(f.from), fs.stat(f.to)]);
    const identical = b.isFile() && a.size === b.size && (await deps.hashFile(f.from)) === (await deps.hashFile(f.to));
    if (!identical) return plan('nameTaken', `A different file there is already named ${f.label}.`);
    const relative = path.relative(root.absolutePath, f.to).split(path.sep).join('/');
    const recorded = !relative.startsWith('..') && ctx.isUsed(relative);
    return plan('identical', `An identical ${f.label} is already there, ${recorded ? 'as a separate photo in Tedography' : 'as a file that isn\'t in Tedography'}.`);
  }
  if (ctx.isUsed(fields.originalArchivePath!)) return plan('nameTaken', `Tedography has another photo recorded at ${folder}/${asset.filename}, though its file is missing.`);

  for (const key of keys) claimed.add(key);
  return plan('ready', 'Will move.', files, fields);
}

/** An original and its edited copies are kept together: if one can't move, none do. */
function holdBackGroups(plans: Planned[]): void {
  const byId = new Map(plans.map((p) => [p.asset.id, p]));
  const seen = new Set<string>();
  for (const start of plans) {
    if (seen.has(start.asset.id)) continue;
    const group: Planned[] = [];
    const next = [start];
    while (next.length > 0) {
      const p = next.pop()!;
      if (seen.has(p.asset.id)) continue;
      seen.add(p.asset.id);
      group.push(p);
      const related = [...(p.asset.editedAssetIds ?? []), p.asset.sourceAssetId, ...plans.filter((q) => q.asset.sourceAssetId === p.asset.id).map((q) => q.asset.id)];
      for (const id of related) {
        const q = id ? byId.get(id) : undefined;
        if (q && !seen.has(q.asset.id)) next.push(q);
      }
    }
    const stuck = group.find((p) => p.item.status !== 'ready' && p.item.status !== 'alreadyThere');
    if (!stuck) continue;
    for (const p of group) if (p.item.status === 'ready') p.item = { ...p.item, status: 'heldBack', message: `Kept with ${stuck.item.filename}, which can't move.`, files: [] };
  }
}

async function buildPlan(request: MoveFilesRequest, deps: MoveFilesDeps, unfinished: ReadonlyMap<string, string>): Promise<{ root: StorageRootConfig; folder: string; exists: boolean; plans: Planned[]; gone: MoveFilesItem[] }> {
  const root = deps.getStorageRoot(request.rootId);
  if (!root) throw new MoveFilesError('INVALID_INPUT', 'Unknown storage');
  const ids = [...new Set(request.assetIds)];
  if (ids.length === 0) throw new MoveFilesError('INVALID_INPUT', 'Select one or more photos');
  if (ids.length > MAX_PHOTOS) throw new MoveFilesError('INVALID_INPUT', `Move up to ${MAX_PHOTOS} photos at a time`);
  const { folder, exists } = await resolveFolder(root, request.folder);

  const found = new Map((await deps.findAssets(ids)).map((a) => [a.id, a]));
  const selected = ids.flatMap((id) => found.get(id) ?? []);
  const gone = ids.filter((id) => !found.has(id)).map((id): MoveFilesItem => ({ assetId: id, filename: id, from: '', status: 'missing', message: 'It is no longer in Tedography.', files: [], added: false }));
  const assets = request.includeEditedCopies ? await withEditedCopies(selected, deps) : selected;

  const listings = new Map<string, Promise<Map<string, string>>>();
  const [editing, usedPaths] = await Promise.all([deps.findBeingEdited(), deps.listUsedPaths(root.id)]);
  const used = new Set(usedPaths.map(keyOf));
  const ctx: Context = {
    root,
    folder,
    deps,
    unfinished,
    editing,
    isUsed: (archivePath) => used.has(keyOf(archivePath)),
    listing: (dir) => {
      let names = listings.get(dir);
      if (!names) {
        names = fs.readdir(path.join(root.absolutePath, dir)).then(
          (all) => new Map(all.filter((n) => !n.startsWith('.')).map((n) => [n.toLowerCase(), n])),
          () => new Map<string, string>()
        );
        listings.set(dir, names);
      }
      return names;
    }
  };
  const claimed = new Set<string>();
  const plans: Planned[] = [];
  for (const asset of assets) plans.push(await planOne(asset, !found.has(asset.id), ctx, claimed));
  if (request.includeEditedCopies) holdBackGroups(plans);
  return { root, folder, exists, plans, gone };
}

const locationOf = (deps: MoveFilesDeps) => async (assetId: string): Promise<string | null> => (await deps.findAssets([assetId]))[0]?.originalArchivePath ?? null;

let moving = false;

/** One at a time: a repair must never meet a move that is still running. */
async function exclusive<T>(run: () => Promise<T>): Promise<T> {
  if (moving) throw new MoveFilesError('BUSY', 'Another move is still running. Try again when it has finished.');
  moving = true;
  try {
    return await run();
  } finally {
    moving = false;
  }
}

/** Repairs moves interrupted by a crash or restart. */
export const recoverInterruptedMoves = (deps: MoveFilesDeps): Promise<RecoveryResult> => exclusive(() => recoverMoves(deps.journalDir, locationOf(deps)));

async function moveOne(plan: Planned, deps: MoveFilesDeps): Promise<{ status: MoveFilesStatus; message: string }> {
  const { asset, files, fields } = plan;
  const target = fields.originalArchivePath!;
  const entry = await writeJournal(deps.journalDir, {
    assetId: asset.id,
    filename: asset.filename,
    from: asset.originalArchivePath,
    to: target,
    files: files.map(({ from, to }) => ({ from, to }))
  });
  try {
    for (const f of files) {
      await fs.mkdir(path.dirname(f.to), { recursive: true });
      await moveFile(f.from, f.to);
    }
    if (!(await deps.updateLocation(asset, fields))) throw new Error('the photo was changed meanwhile');
  } catch (error) {
    const why = (error as Error).message;
    try {
      // An update that seemed to fail may still have been saved, so the record decides.
      const at = await locationOf(deps)(asset.id);
      const done = at === target;
      if (!done && at !== asset.originalArchivePath) throw new Error('its record has neither location');
      await settleFiles(entry.files, done ? 'forward' : 'back');
      await removeJournal(deps.journalDir, entry.id);
      return done ? { status: 'moved', message: 'Moved.' } : { status: 'error', message: `Not moved, and its files are back where they were: ${why}.` };
    } catch (repair) {
      return { status: 'error', message: `The move was interrupted (${why}) and couldn't be undone yet (${(repair as Error).message}). Tedography will repair it the next time it starts or you move photos.` };
    }
  }
  await removeJournal(deps.journalDir, entry.id).catch(() => undefined); // Left behind, it is found finished and removed.
  return { status: 'moved', message: 'Moved.' };
}

/** What a move would do. Changes nothing. */
export async function planMove(request: MoveFilesRequest, deps: MoveFilesDeps): Promise<MoveFilesResponse> {
  const { folder, exists, plans, gone } = await buildPlan(request, deps, new Map());
  return { folder, folderExists: exists, items: [...plans.map((p) => p.item), ...gone] };
}

/** Plans again, since files may have changed since the review, and moves what can move. */
export const movePhotos = (request: MoveFilesRequest, deps: MoveFilesDeps): Promise<MoveFilesResponse> =>
  exclusive(async () => {
    const { problems } = await recoverMoves(deps.journalDir, locationOf(deps));
    const { folder, exists, plans, gone } = await buildPlan(request, deps, problems);
    for (const plan of plans) {
      if (plan.item.status !== 'ready') continue;
      let outcome: { status: MoveFilesStatus; message: string };
      try {
        outcome = await moveOne(plan, deps);
      } catch (error) {
        outcome = { status: 'error', message: `Not moved: ${(error as Error).message}.` }; // Its journal couldn't be written; nothing was touched.
      }
      plan.item = { ...plan.item, ...outcome };
      if (outcome.status === 'moved') {
        // The hidden folder that held its displays, if that is now empty.
        for (const dir of new Set(plan.files.map((f) => path.dirname(f.from)))) if (path.basename(dir).startsWith('.')) await fs.rmdir(dir).catch(() => undefined);
      }
    }
    return { folder, folderExists: exists || plans.some((p) => p.item.status === 'moved'), items: [...plans.map((p) => p.item), ...gone] };
  });

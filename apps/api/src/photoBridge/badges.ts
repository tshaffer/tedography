import fs from 'node:fs/promises';
import path from 'node:path';
import type { MediaAsset, PhotoBridgeBadges } from '@tedography/domain';
import { nameKeyOf, type ExportNameRecord } from '../editQueue/exportNames.js';

// Which photos were edited with PhotoBridge, and which are ready to be. Nothing is
// stored for this: it is worked out from PhotoBridge's own delivery records, the Edit
// Queue and the prepared slides' files, so it also covers edits made before the badges
// existed. Strictly read-only.

/** PhotoBridge's record of one finished picture. */
export interface PhotoBridgeRecord {
  // The folder it is kept under: the working name without its extension.
  workingName: string;
  originalSha: string | null;
  jpegSha: string;
  jpegName: string;
}

export type BadgeAsset = Pick<
  MediaAsset,
  'id' | 'filename' | 'originalContentHash' | 'displaySource' | 'displayContentHash' | 'displayVersions' | 'sourceAssetId' | 'editedAssetIds'
>;

export interface PhotoBridgeBadgeDeps {
  // PhotoBridge Masters: Slides/<name>/<session>/record.json, and the same under Digital Photos.
  mastersPath: string | null;
  // Where Export puts working copies ("Active Edits").
  exportPath: string | null;
  // SlideScan's Hand Edits: <batch>/work/ holds a prepared slide's RAW and its sidecar.
  handEditsPath: string | null;
  listExportNames(): Promise<ExportNameRecord[]>;
  listQueuedAssetIds(): Promise<string[]>;
  findAssets(by: { ids: string[]; originalHashes: string[] }): Promise<BadgeAsset[]>;
  // The slides with these originals, given as <batch>/<file>.
  findSlideIds(archivePaths: string[]): Promise<string[]>;
}

/** The files Export hands over that PhotoBridge can edit. */
const EDITABLE = /\.(heic|heif|nef)$/i;
const LAYERED = /\.(psd|psb)$/i;

/** A folder's entries, or none when it isn't there (its drive may not be connected). */
async function list(dir: string) {
  const entries = await fs.readdir(dir, { withFileTypes: true }).catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return [];
    throw error;
  });
  return entries.filter((e) => !e.name.startsWith('.'));
}

// A record is written once, when a picture is delivered, so each is read only once.
const readRecords = new Map<string, PhotoBridgeRecord>();

async function readRecord(file: string, workingName: string): Promise<PhotoBridgeRecord | null> {
  const known = readRecords.get(file);
  if (known) return known;
  try {
    const raw = JSON.parse(await fs.readFile(file, 'utf-8')) as {
      original?: { sha?: string };
      files?: Array<{ role?: string; path?: string; sha?: string }>;
    };
    const jpeg = raw.files?.find((f) => f.role === 'finished JPEG');
    if (!jpeg?.sha || !jpeg.path) return null;
    const record = { workingName, originalSha: raw.original?.sha ?? null, jpegSha: jpeg.sha, jpegName: path.posix.basename(jpeg.path) };
    readRecords.set(file, record);
    return record;
  } catch {
    return null; // Not delivered (no record), or unreadable: no badge rather than no badges at all.
  }
}

export async function loadRecords(mastersPath: string): Promise<PhotoBridgeRecord[]> {
  const kinds = await Promise.all(
    ['Slides', 'Digital Photos'].map(async (kind) => {
      const pictures = (await list(path.join(mastersPath, kind))).filter((e) => e.isDirectory());
      return Promise.all(
        pictures.map(async ({ name }) => {
          const dir = path.join(mastersPath, kind, name);
          const sessions = (await list(dir)).filter((e) => e.isDirectory());
          return Promise.all(sessions.map((s) => readRecord(path.join(dir, s.name, 'record.json'), name)));
        })
      );
    })
  );
  return kinds.flat(2).filter((r): r is PhotoBridgeRecord => r !== null);
}

/** The picture this photo shows is one PhotoBridge finished. */
export function showsPhotoBridgeEdit(asset: BadgeAsset, jpegShas: ReadonlySet<string>, jpegNames: ReadonlySet<string>): boolean {
  // A finished HEIC edit is a photo of its own. The name still tells after a rotation, which rewrites the file.
  if (asset.sourceAssetId && ((asset.originalContentHash && jpegShas.has(asset.originalContentHash)) || jpegNames.has(asset.filename))) return true;
  // A slide or RAW photo shows the edit in place. Restoring an earlier display takes the badge away.
  if (asset.displaySource !== 'supplied' || !asset.displayContentHash) return false;
  if (jpegShas.has(asset.displayContentHash)) return true;
  const versions = asset.displayVersions ?? [];
  const shown = versions.findIndex((v) => v.contentHash === asset.displayContentHash);
  return shown > 0 && versions[shown]!.source === 'rotation' && versions.slice(0, shown).some((v) => jpegShas.has(v.contentHash));
}

async function editedAssetIds(deps: PhotoBridgeBadgeDeps, names: ExportNameRecord[]): Promise<string[]> {
  if (!deps.mastersPath) return [];
  const records = await loadRecords(deps.mastersPath);
  if (records.length === 0) return [];
  const jpegShas = new Set(records.map((r) => r.jpegSha));
  const jpegNames = new Set(records.map((r) => r.jpegName));
  const workingNames = new Set(records.map((r) => r.workingName.toLowerCase()));

  const found = await deps.findAssets({
    ids: names.filter((n) => workingNames.has(nameKeyOf(n.exportedFilename))).map((n) => n.assetId),
    originalHashes: [...new Set([...jpegShas, ...records.flatMap((r) => (r.originalSha ? [r.originalSha] : []))])]
  });
  const have = new Set(found.map((a) => a.id));
  const copies = [...new Set(found.flatMap((a) => a.editedAssetIds ?? []))].filter((id) => !have.has(id));
  const all = copies.length > 0 ? [...found, ...(await deps.findAssets({ ids: copies, originalHashes: [] }))] : found;

  // The edited copy, and the photo it was made from.
  const edited = all.filter((a) => showsPhotoBridgeEdit(a, jpegShas, jpegNames));
  return [...new Set(edited.flatMap((a) => (a.sourceAssetId ? [a.id, a.sourceAssetId] : [a.id])))];
}

/** Still in the Edit Queue, with a working copy PhotoBridge can edit in the export folder. */
async function exportedAssetIds(deps: PhotoBridgeBadgeDeps, names: ExportNameRecord[]): Promise<string[]> {
  if (!deps.exportPath) return [];
  const [queued, files] = await Promise.all([deps.listQueuedAssetIds(), list(deps.exportPath)]);
  const queue = new Set(queued);
  const present = new Set(files.filter((f) => f.isFile()).map((f) => f.name.toLowerCase()));
  return names
    .filter((n) => n.exported && queue.has(n.assetId) && EDITABLE.test(n.exportedFilename) && present.has(n.exportedFilename.toLowerCase()))
    .map((n) => n.assetId);
}

/** Digital photos exported for PhotoBridge and not finished. */
export const getExportedForPhotoBridge = async (deps: PhotoBridgeBadgeDeps): Promise<string[]> => exportedAssetIds(deps, await deps.listExportNames());

/**
 * Prepared slides nobody has edited: the working RAW and its sidecar are there, the
 * sidecar is still as SlideScan wrote it, and nothing newer has been made. The same
 * test as `preparedOnly` in the web app, without running SlideScan for every slide.
 */
export async function preparedSlides(handEditsPath: string): Promise<string[]> {
  const batches = (await list(handEditsPath)).filter((e) => e.isDirectory() && !e.name.startsWith('_'));
  const found = await Promise.all(
    batches.map(async ({ name: batch }) => {
      const dir = path.join(handEditsPath, batch);
      const work = path.join(dir, 'work');
      const [inBatch, inWork] = await Promise.all([list(dir), list(work)]);
      const files = [...inBatch.map((e) => ({ e, dir })), ...inWork.map((e) => ({ e, dir: work }))].filter((f) => f.e.isFile());
      const raws = inWork.filter((e) => e.isFile() && /\.arw$/i.test(e.name));
      const ready = await Promise.all(
        raws.map(async ({ name: raw }) => {
          const stem = path.parse(raw).name;
          const sidecar = path.join(work, `${stem}.xmp`);
          const others = files.filter(
            (f) => f.e.name.toUpperCase().startsWith(stem.toUpperCase()) && !(f.dir === work && (f.e.name === raw || f.e.name === `${stem}.xmp`))
          );
          if (others.some((f) => LAYERED.test(f.e.name))) return null;
          try {
            const [xml, written] = await Promise.all([fs.readFile(sidecar, 'utf-8'), fs.stat(sidecar)]);
            // Camera Raw and Lightroom sign the sidecars they save.
            if (/xmptk="Adobe/i.test(xml)) return null;
            const times = await Promise.all(others.map(async (f) => (await fs.stat(path.join(f.dir, f.e.name))).mtimeMs));
            return times.some((t) => t > written.mtimeMs) ? null : `${batch}/${raw}`;
          } catch {
            return null;
          }
        })
      );
      return ready.filter((r): r is string => r !== null);
    })
  );
  return found.flat();
}

async function preparedAssetIds(deps: PhotoBridgeBadgeDeps): Promise<string[]> {
  const slides = deps.handEditsPath ? await preparedSlides(deps.handEditsPath) : [];
  return slides.length > 0 ? deps.findSlideIds(slides) : [];
}

export async function getPhotoBridgeBadges(deps: PhotoBridgeBadgeDeps): Promise<PhotoBridgeBadges> {
  const names = await deps.listExportNames();
  const [edited, exported, prepared] = await Promise.all([editedAssetIds(deps, names), exportedAssetIds(deps, names), preparedAssetIds(deps)]);
  return { edited, ready: [...new Set([...exported, ...prepared])] };
}

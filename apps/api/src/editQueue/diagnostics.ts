import type { Dirent } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import type {
  EditDiagnosticCheck,
  EditDiagnosticItem,
  EditDiagnosticStatus,
  EditDiagnosticsReport,
  EditHistoryEntry,
  EditQueueEntry,
} from '@tedography/domain';
import { getMediaSupport } from '../import/supportedMedia.js';
import { isSameOrInside, type EditFolders, type EditFoldersResult } from './editFolders.js';
import { extractEditedStem, isIgnoredFolderFile, matchEditedFilename } from './editedFilenameMatch.js';
import { entriesMissingFromManifest, nameKeyOf, type ExportNameRecord } from './exportNames.js';
import { exportedNameOf, readManifestState, type ManifestEntry, type ManifestState } from './manifest.js';
import { listReturnFiles, scanReturnFolder } from './returnFiles.js';

// "Check Edit Queue": compares the Edit Queue, Edit History, export name records,
// manifest.json and the files on disk, and reports what disagrees.
//
// Everything here only reads. It must stay that way: Lightroom and the user own
// the working files, and a check that repairs things could destroy the evidence
// of what went wrong.

export interface DiagnosticAsset {
  id: string;
  filename: string;
  // Absolute path of the original file; null when its storage reference can't be resolved.
  originalPath: string | null;
  contentHash: string | null;
}

export interface EditDiagnosticsInput {
  folders: EditFoldersResult;
  queue: EditQueueEntry[];
  history: EditHistoryEntry[];
  records: ExportNameRecord[];
  // Returns whichever of these photos are still in the library.
  findAssets: (assetIds: string[]) => Promise<DiagnosticAsset[]>;
  hashFile: (absolutePath: string) => Promise<string>;
  // Findings the user has dismissed. They are still reported, marked as such.
  dismissedKeys?: ReadonlySet<string>;
  now?: () => Date;
}

interface FoundFile {
  name: string;
  directory: string;
  absolutePath: string;
}

// The documented place for files the user is about to delete. Its contents are
// expected to be leftovers, so they aren't reported.
const DISCARD_FOLDER = 'pending deletion';
const MAX_DEPTH = 8;
const OTHER_PHOTO_EXTENSIONS = new Set([
  '.psd', '.psb', '.cr2', '.cr3', '.arw', '.raf', '.orf', '.rw2', '.raw', '.mov', '.mp4',
]);

function isPhotoFile(filename: string): boolean {
  return (
    getMediaSupport(filename).isSupportedMedia || OTHER_PHOTO_EXTENSIONS.has(path.extname(filename).toLowerCase())
  );
}

function count(n: number, singular: string, plural = `${singular}s`): string {
  return `${n} ${n === 1 ? singular : plural}`;
}

function result(
  id: string,
  title: string,
  status: EditDiagnosticStatus,
  summary: string,
  items: EditDiagnosticItem[] = [],
  advice?: string
): EditDiagnosticCheck {
  const sorted = [...items].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  return { id, title, status, summary, items: sorted, ...(advice ? { advice } : {}) };
}

type Presence = 'file' | 'missing' | { error: string };

async function presenceOf(target: string): Promise<Presence> {
  try {
    const stat = await fs.stat(target);
    return stat.isFile() ? 'file' : { error: 'It is not a regular file.' };
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (code === 'ENOENT' || code === 'ENOTDIR') return 'missing';
    return { error: err instanceof Error ? err.message : String(err) };
  }
}

async function isDirectory(target: string): Promise<boolean> {
  return fs.stat(target).then(
    (stat) => stat.isDirectory(),
    () => false
  );
}

/** Every file under a folder. Symbolic links and hidden entries are not followed. */
async function walk(directory: string, depth: number, found: Map<string, FoundFile>, unreadable: string[]): Promise<void> {
  let entries: Dirent[];
  try {
    entries = await fs.readdir(directory, { withFileTypes: true });
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'ENOENT') unreadable.push(directory);
    return;
  }
  for (const entry of entries) {
    if (isIgnoredFolderFile(entry.name)) continue;
    const absolutePath = path.join(directory, entry.name);
    if (entry.isDirectory() && depth < MAX_DEPTH) {
      await walk(absolutePath, depth + 1, found, unreadable);
    } else if (entry.isFile()) {
      found.set(absolutePath, { name: entry.name, directory, absolutePath });
    }
  }
}

function sameFolder(a: string, b: string): boolean {
  return path.resolve(a).toLowerCase() === path.resolve(b).toLowerCase();
}

function folderLabel(folders: EditFolders, directory: string): string {
  if (sameFolder(directory, folders.editPath)) return `the ${path.basename(folders.editPath)} folder itself`;
  return isSameOrInside(directory, folders.editPath) ? path.relative(folders.editPath, directory) : directory;
}

function isInDiscardFolder(folders: EditFolders, directory: string): boolean {
  return path
    .relative(folders.editPath, directory)
    .split(path.sep)
    .some((segment) => segment.toLowerCase() === DISCARD_FOLDER);
}

interface FolderState {
  check: EditDiagnosticCheck;
  // Null when the edit folder itself can't be looked at.
  folders: EditFolders | null;
  returnAvailable: boolean;
}

async function checkFolders(input: EditFoldersResult): Promise<FolderState> {
  const title = 'Edit folders';
  const id = 'folders';
  if (!input.ok) {
    return {
      check: result(id, title, 'attention', input.error, [], 'Correct the edit folder settings in apps/api/.env.'),
      folders: null,
      returnAvailable: false,
    };
  }
  const { folders } = input;
  const named: Array<[string, string]> = [
    ['Edit folder', folders.editPath],
    ['Export folder', folders.exportPath],
    ['Finished-edits folder', folders.returnPath],
  ];
  const missing: EditDiagnosticItem[] = [];
  const seen = new Set<string>();
  for (const [label, folder] of named) {
    // The single-folder layout uses one folder for all three.
    if (seen.has(folder)) continue;
    seen.add(folder);
    if (!(await isDirectory(folder))) {
      missing.push({ name: label, detail: `Not found: ${folder}` });
    }
  }
  const editAvailable = await isDirectory(folders.editPath);
  return {
    check:
      missing.length === 0
        ? result(id, title, 'passed', 'All edit folders are available.')
        : result(
            id,
            title,
            'attention',
            `${count(missing.length, 'folder')} could not be found.`,
            missing,
            'Check that the drive is mounted. If it is, create the missing folder or correct apps/api/.env.'
          ),
    folders: editAvailable ? folders : null,
    returnAvailable: editAvailable && (await isDirectory(folders.returnPath)),
  };
}

function checkManifest(manifest: ManifestState, records: ExportNameRecord[]): EditDiagnosticCheck {
  const id = 'manifest';
  const title = 'manifest.json';
  if (manifest.status === 'ok') {
    return result(id, title, 'passed', `Readable, with ${count(manifest.entries.length, 'entry', 'entries')}.`);
  }
  if (manifest.status === 'unreadable') {
    return result(
      id,
      title,
      'attention',
      'manifest.json exists but can’t be read. Export and Import are blocked until it is fixed.',
      [],
      'Repair the file, or restore it from a backup. Tedography leaves it as it is.'
    );
  }
  if (records.some((r) => r.exported)) {
    return result(
      id,
      title,
      'attention',
      'manifest.json is missing, although photos have been exported.',
      [],
      'It is rebuilt from the database at the next Export or Import. Find out why it disappeared.'
    );
  }
  return result(id, title, 'passed', 'Not created yet; nothing has been exported.');
}

function checkRecords(manifest: ManifestState, records: ExportNameRecord[]): EditDiagnosticCheck[] {
  if (manifest.status !== 'ok') {
    return [
      result(
        'records',
        'manifest.json and the export records',
        'skipped',
        'Not compared, because manifest.json is not available.'
      ),
    ];
  }
  const recordsById = new Map(records.map((r) => [r.assetId, r]));
  const listed = new Map<string, number>();
  const conflicts: EditDiagnosticItem[] = [];
  const unrecorded: EditDiagnosticItem[] = [];
  for (const entry of manifest.entries) {
    listed.set(entry.sourceAssetId, (listed.get(entry.sourceAssetId) ?? 0) + 1);
    const record = recordsById.get(entry.sourceAssetId);
    if (!record) {
      unrecorded.push({
        name: exportedNameOf(entry),
        detail: 'In manifest.json but not yet in the database. The next Export records it.',
        dismissKey: `records-pending:${entry.sourceAssetId}:unrecorded`,
      });
    } else if (record.exportedFilename.toLowerCase() !== exportedNameOf(entry).toLowerCase()) {
      conflicts.push({
        name: entry.originalFilename,
        detail: `manifest.json calls the working file ${exportedNameOf(entry)}; the database calls it ${record.exportedFilename}.`,
      });
    }
  }
  for (const entry of manifest.entries) {
    if ((listed.get(entry.sourceAssetId) ?? 0) > 1) {
      listed.delete(entry.sourceAssetId);
      conflicts.push({ name: entry.originalFilename, detail: 'This photo has more than one entry in manifest.json.' });
    }
  }
  const inManifest = new Set(manifest.entries.map((e) => e.sourceAssetId));
  const unlisted = records
    .filter((r) => !inManifest.has(r.assetId))
    .map((r) => ({
      name: r.exportedFilename,
      detail: r.exported
        ? 'In the database but not in manifest.json. The next Export or Import adds it back.'
        : 'A name was reserved, but no working copy was made. Exporting the photo again uses this name.',
      dismissKey: `records-pending:${r.assetId}:${r.exported ? 'unlisted' : 'reserved'}`,
    }));

  const checks: EditDiagnosticCheck[] = [];
  const pending = [...unrecorded, ...unlisted];
  if (conflicts.length > 0) {
    checks.push(
      result(
        'records-conflict',
        'manifest.json disagrees with the export records',
        'attention',
        `${count(conflicts.length, 'disagreement')}. A finished edit could fail to import.`,
        conflicts,
        'Compare the names with the files you are editing before importing. Tedography doesn’t correct this automatically.'
      )
    );
  }
  if (pending.length > 0) {
    checks.push(
      result(
        'records-pending',
        'Entries in only one of manifest.json and the database',
        'info',
        'These normally sort themselves out.',
        pending
      )
    );
  }
  if (checks.length === 0) {
    checks.push(result('records', 'manifest.json and the export records', 'passed', 'They agree.'));
  }
  return checks;
}

function checkNames(links: ManifestEntry[]): EditDiagnosticCheck {
  const byKey = new Map<string, Map<string, ManifestEntry>>();
  for (const link of links) {
    const key = nameKeyOf(exportedNameOf(link));
    const claimants = byKey.get(key) ?? new Map<string, ManifestEntry>();
    claimants.set(link.sourceAssetId, link);
    byKey.set(key, claimants);
  }
  const clashes = [...byKey.values()]
    .filter((claimants) => claimants.size > 1)
    .map((claimants) => {
      const entries = [...claimants.values()];
      return {
        name: exportedNameOf(entries[0]!),
        detail: `${claimants.size} different photos use this working name: ${entries
          .map((e) => `${e.originalFilename} (${e.sourceAssetId.slice(0, 8)})`)
          .join(', ')}.`,
      };
    });
  return clashes.length === 0
    ? result('names', 'Working filenames', 'passed', 'No two photos share a working filename.')
    : result(
        'names',
        'Photos sharing a working filename',
        'attention',
        `${count(clashes.length, 'name')} used by more than one photo. Finished edits for these can’t be told apart.`,
        clashes,
        'Don’t import edits under these names until you know which photo each file came from.'
      );
}

function checkQueue(queue: EditQueueEntry[], assets: Map<string, DiagnosticAsset>): EditDiagnosticCheck {
  const missing = queue
    .filter((e) => !assets.has(e.assetId))
    .map((e) => ({
      name: e.assetId,
      detail: `Queued photo is no longer in the library${e.note ? ` (note: “${e.note}”)` : ''}.`,
    }));
  if (missing.length > 0) {
    return result(
      'queue',
      'Queued photos missing from the library',
      'attention',
      `${count(missing.length, 'queued photo')} no longer in the library.`,
      missing,
      'Remove them from the Edit Queue.'
    );
  }
  return result(
    'queue',
    'Queued photos',
    'passed',
    queue.length === 0 ? 'The Edit Queue is empty.' : `${count(queue.length, 'queued photo')}, all in the library.`
  );
}

async function checkOriginals(
  queued: DiagnosticAsset[],
  hashFile: EditDiagnosticsInput['hashFile']
): Promise<EditDiagnosticCheck> {
  const problems: EditDiagnosticItem[] = [];
  // One at a time: these usually sit on a single external drive.
  for (const asset of queued) {
    const report = (detail: string): void => {
      problems.push({ name: asset.filename, detail });
    };
    if (!asset.originalPath) {
      report('Its storage location can’t be worked out.');
      continue;
    }
    const presence = await presenceOf(asset.originalPath);
    if (presence === 'missing') {
      report(`Original file is missing: ${asset.originalPath}`);
    } else if (presence !== 'file') {
      report(`Original can’t be checked: ${presence.error}`);
    } else if (asset.contentHash) {
      try {
        if ((await hashFile(asset.originalPath)) !== asset.contentHash) {
          report(`Original has changed since Tedography recorded it: ${asset.originalPath}`);
        }
      } catch (err) {
        report(`Original can’t be read: ${err instanceof Error ? err.message : String(err)}`);
      }
    }
  }
  return problems.length === 0
    ? result(
        'originals',
        'Originals of queued photos',
        'passed',
        queued.length === 0 ? 'Nothing to check.' : `${count(queued.length, 'original')} checked, all present and unchanged.`
      )
    : result(
        'originals',
        'Problems with originals of queued photos',
        'attention',
        `${count(problems.length, 'original')} missing, changed or unreadable.`,
        problems,
        'Check that the drive is mounted, or restore the file from a backup. If you changed a file on purpose, reimport its folder from Maintenance.'
      );
}

interface FileContext {
  folders: EditFolders;
  files: FoundFile[];
  // Source-to-working-copy links: manifest.json's plus any only the database has.
  links: ManifestEntry[];
  records: ExportNameRecord[];
  queuedIds: Set<string>;
  queued: DiagnosticAsset[];
}

function checkWorkingFiles(ctx: FileContext): EditDiagnosticCheck[] {
  const { folders } = ctx;
  const exportName = path.basename(folders.exportPath);
  const linkById = new Map(ctx.links.map((l) => [l.sourceAssetId, l]));
  const elsewhere: EditDiagnosticItem[] = [];
  let linked = 0;
  let inPlace = 0;
  for (const asset of ctx.queued) {
    const link = linkById.get(asset.id);
    if (!link) continue;
    linked++;
    const name = exportedNameOf(link);
    const matches = ctx.files.filter((f) => f.name.toLowerCase() === name.toLowerCase());
    if (matches.some((f) => sameFolder(f.directory, folders.exportPath))) {
      inPlace++;
      continue;
    }
    const found = matches.map((f) => folderLabel(folders, f.directory)).sort().join(', ');
    elsewhere.push({
      name,
      detail: found ? `Found in ${found}.` : 'No file with this name is under the edit folders.',
      dismissKey: `working-files:${asset.id}:${found}`,
    });
  }
  const notExported = ctx.queued.length - linked;
  const rest = notExported > 0 ? ` ${count(notExported, 'queued photo has', 'queued photos have')} no recorded export.` : '';
  if (elsewhere.length === 0) {
    const summary =
      linked === 0
        ? 'No queued photo has been exported.'
        : `${count(inPlace, 'working file')}, all in ${exportName}.${rest}`;
    return [result('working-files', 'Working files of queued photos', 'passed', summary)];
  }
  return [
    result(
      'working-files',
      `Working files not in ${exportName}`,
      'info',
      `These queued photos were exported, but their working files aren’t in ${exportName}.${rest}`,
      elsewhere,
      'Nothing to do if you moved or removed the file on purpose. For a new copy, export the photo again and choose to export anyway.'
    ),
  ];
}

/** Queued photos with a same-named file that no record ties to them. */
function findUnlinkedCopies(ctx: FileContext): { check: EditDiagnosticCheck; paths: Set<string> } {
  const { folders } = ctx;
  const exportName = path.basename(folders.exportPath);
  const linkedIds = new Set(ctx.links.map((l) => l.sourceAssetId));
  const claimedNames = new Set(ctx.links.map((l) => exportedNameOf(l).toLowerCase()));
  const items: EditDiagnosticItem[] = [];
  const paths = new Set<string>();
  let inExportFolder = false;
  for (const asset of ctx.queued) {
    const lower = asset.filename.toLowerCase();
    if (linkedIds.has(asset.id) || claimedNames.has(lower)) continue;
    const matches = ctx.files.filter(
      (f) => f.name.toLowerCase() === lower && !isInDiscardFolder(folders, f.directory)
    );
    if (matches.length === 0) continue;
    for (const match of matches) paths.add(match.absolutePath);
    const found = matches.map((f) => folderLabel(folders, f.directory)).sort().join(', ');
    // One in the export folder is a problem to fix, not something to dismiss.
    const blocking = matches.some((f) => sameFolder(f.directory, folders.exportPath));
    inExportFolder ||= blocking;
    items.push({
      name: asset.filename,
      detail: `A file with this name is in ${found}, but nothing records that it is this photo’s copy.`,
      ...(blocking ? {} : { dismissKey: `unlinked:${asset.id}:${found}` }),
    });
  }
  const check =
    items.length === 0
      ? result('unlinked', 'Unlinked copies of queued photos', 'passed', 'None found.')
      : result(
          'unlinked',
          'Unlinked copies of queued photos',
          inExportFolder ? 'attention' : 'info',
          'These queued photos may have a copy whose finished edit couldn’t be imported.',
          items,
          `Export the photo from the Edit Queue. A file in ${exportName} is linked if Tedography can confirm it is a copy; otherwise Export reports a conflict. A file elsewhere stays unlinked, and Export makes a new copy.`
        );
  return { check, paths };
}

function checkOtherFiles(ctx: FileContext, alreadyReported: Set<string>): EditDiagnosticCheck[] {
  const { folders } = ctx;
  const returnName = path.basename(folders.returnPath);
  const workingNames = new Set<string>();
  const stems = new Set<string>();
  for (const name of [...ctx.links.map(exportedNameOf), ...ctx.records.map((r) => r.exportedFilename)]) {
    workingNames.add(name.toLowerCase());
    stems.add(nameKeyOf(name));
  }
  // A working copy, or a file derived from one: IMG_1-Edit.tif, IMG_1-anything.psd.
  const isRecognized = (filename: string): boolean => {
    const stem = nameKeyOf(filename);
    if (stems.has(stem)) return true;
    for (let i = stem.indexOf('-'); i > 0; i = stem.indexOf('-', i + 1)) {
      if (stems.has(stem.slice(0, i))) return true;
    }
    return false;
  };

  const misplaced: EditDiagnosticItem[] = [];
  let misplacedForQueued = false;
  const unknown: EditDiagnosticItem[] = [];
  for (const file of ctx.files) {
    if (!isPhotoFile(file.name) || isInDiscardFolder(folders, file.directory)) continue;
    // The finished-edits folder has its own check. In the single-folder layout it
    // is also where working copies live, so only edit output is left to that check.
    const isEditOutput = extractEditedStem(file.name) != null;
    if (folders.legacy) {
      if (isEditOutput && sameFolder(file.directory, folders.returnPath)) continue;
    } else if (isSameOrInside(file.directory, folders.returnPath)) {
      continue;
    }
    if (workingNames.has(file.name.toLowerCase()) || alreadyReported.has(file.absolutePath)) continue;
    const where = folderLabel(folders, file.directory);
    const location = path.relative(folders.editPath, file.absolutePath);

    if (isEditOutput) {
      const match = matchEditedFilename(file.name, ctx.links);
      if (match.kind === 'matched' || match.kind === 'ambiguous') {
        const sources = match.kind === 'matched' ? [match.entry] : match.candidates;
        const awaited = sources.some((s) => ctx.queuedIds.has(s.sourceAssetId));
        misplacedForQueued ||= awaited;
        misplaced.push({
          name: file.name,
          detail: `In ${where}. Looks like a finished edit, but Import only reads ${returnName}.`,
          ...(awaited ? {} : { dismissKey: `misplaced:${location}` }),
        });
        continue;
      }
    }
    if (!isRecognized(file.name)) {
      unknown.push({ name: file.name, detail: `In ${where}.`, dismissKey: `unknown-files:${location}` });
    }
  }

  const checks: EditDiagnosticCheck[] = [];
  if (misplaced.length > 0) {
    checks.push(
      result(
        'misplaced',
        `Finished edits outside ${returnName}`,
        misplacedForQueued ? 'attention' : 'info',
        'Files named like finished edits won’t be imported from where they are.',
        misplaced,
        `To import one, move it to ${returnName}.`
      )
    );
  }
  checks.push(
    unknown.length === 0
      ? result('unknown-files', 'Unrecognized photo files', 'passed', 'Every photo file under the edit folders is accounted for.')
      : result(
          'unknown-files',
          'Unrecognized photo files',
          'info',
          'These can’t be traced to a library photo, so a finished edit made from one wouldn’t be imported.',
          unknown,
          'Nothing to do unless you plan to import an edit made from one of them.'
        )
  );
  return checks;
}

async function checkReturnFolder(
  folders: EditFolders,
  files: FoundFile[],
  links: ManifestEntry[],
  assets: Map<string, DiagnosticAsset>
): Promise<EditDiagnosticCheck[]> {
  const returnName = path.basename(folders.returnPath);
  const returned = await listReturnFiles(folders.returnPath);
  const scan = await scanReturnFolder(folders.returnPath, links);

  const problems: EditDiagnosticItem[] = [];
  const ready: EditDiagnosticItem[] = [];
  const ignored: EditDiagnosticItem[] = [];
  for (const item of scan.ambiguous) {
    problems.push({
      name: item.filename,
      detail: `Could be an edit of more than one photo: ${item.candidates.map((c) => c.originalFilename).join(', ')}.`,
    });
  }
  for (const item of scan.unmatched) {
    problems.push({ name: item.filename, detail: 'No exported photo matches this name.' });
  }
  for (const { filename, entry } of scan.matched) {
    const source = assets.get(entry.sourceAssetId);
    if (!source) {
      problems.push({ name: filename, detail: `Its source photo, ${entry.originalFilename}, is no longer in the library.` });
    } else if (!getMediaSupport(filename).isSupportedMedia) {
      problems.push({ name: filename, detail: 'Tedography can’t import this file type.' });
    } else if (
      source.originalPath &&
      (await presenceOf(path.join(path.dirname(source.originalPath), filename))) !== 'missing'
    ) {
      problems.push({ name: filename, detail: 'The library already has a file with this name next to the original.' });
    } else {
      ready.push({ name: filename, detail: `Ready to import as an edit of ${source.filename}.` });
    }
  }
  // In the single-folder layout everything else here is a working file.
  if (!folders.legacy) {
    for (const file of returned.filter((f) => !f.isEditOutput)) {
      ignored.push({
        name: file.filename,
        detail: 'The name has no “_edited”, so Import ignores it.',
        dismissKey: `return-ignored:${path.relative(folders.editPath, path.join(folders.returnPath, file.filename))}`,
      });
    }
    for (const file of files) {
      if (!sameFolder(file.directory, folders.returnPath) && isSameOrInside(file.directory, folders.returnPath)) {
        ignored.push({
          name: file.name,
          detail: `In the subfolder ${folderLabel(folders, file.directory)}. Import doesn’t look in subfolders.`,
          dismissKey: `return-ignored:${path.relative(folders.editPath, file.absolutePath)}`,
        });
      }
    }
  }

  const checks: EditDiagnosticCheck[] = [];
  if (problems.length > 0) {
    checks.push(
      result(
        'return-problems',
        `Files in ${returnName} that can’t be imported`,
        'attention',
        `${count(problems.length, 'file')} would not import.`,
        problems,
        'Name a finished edit after its working file, followed by “_edited”. For a revised version, add a suffix such as “_v2”.'
      )
    );
  }
  if (ignored.length > 0) {
    checks.push(
      result(
        'return-ignored',
        `Other files in ${returnName}`,
        'info',
        'Import will ignore these files.',
        ignored
      )
    );
  }
  if (ready.length > 0) {
    checks.push(
      result(
        'return-ready',
        'Finished edits waiting to import',
        'info',
        `${count(ready.length, 'file')} ready.`,
        ready,
        'Use Import Edited Files in the Edit Queue.'
      )
    );
  }
  if (checks.length === 0) {
    checks.push(result('return', `Files in ${returnName}`, 'passed', 'Nothing is waiting to be imported.'));
  }
  return checks;
}

async function checkHistory(
  history: EditHistoryEntry[],
  assets: Map<string, DiagnosticAsset>
): Promise<EditDiagnosticCheck[]> {
  const broken: EditDiagnosticItem[] = [];
  const removed: EditDiagnosticItem[] = [];
  const failed: EditDiagnosticItem[] = [];
  const succeeded = new Set(
    history.filter((e) => e.status === 'succeeded').map((e) => `${e.sourceAssetId}\n${e.editedFilename}`)
  );
  for (const entry of history) {
    if (entry.status === 'failed') {
      // Archiving a failed entry is how the user says it has been dealt with.
      if (!entry.archiveId && !succeeded.has(`${entry.sourceAssetId}\n${entry.editedFilename}`)) {
        failed.push({
          name: entry.editedFilename,
          detail: `Import failed${entry.errorMessage ? `: ${entry.errorMessage}` : '.'}`,
          dismissKey: `history-failed:${entry.id}`,
        });
      }
      continue;
    }
    if (!assets.has(entry.sourceAssetId)) {
      removed.push({
        name: entry.sourceFilename,
        detail: `The source of ${entry.editedFilename} is no longer in the library.`,
        dismissKey: `history-removed:${entry.id}:source`,
      });
    }
    // Entries made before edits were linked have no edited photo to look for.
    if (!entry.editedAssetId) continue;
    const edited = assets.get(entry.editedAssetId);
    if (!edited) {
      removed.push({
        name: entry.editedFilename,
        detail: 'This imported edit is no longer in the library.',
        dismissKey: `history-removed:${entry.id}:edit`,
      });
      continue;
    }
    const presence = edited.originalPath ? await presenceOf(edited.originalPath) : null;
    if (presence !== 'file') {
      broken.push({
        name: entry.editedFilename,
        detail: edited.originalPath
          ? `In the library, but its file ${presence === 'missing' ? 'is missing' : 'can’t be checked'}: ${edited.originalPath}`
          : 'In the library, but its storage location can’t be worked out.',
      });
    }
  }

  const checks: EditDiagnosticCheck[] = [
    broken.length === 0
      ? result(
          'history',
          'Imported edits in Edit History',
          'passed',
          history.length === 0 ? 'Edit History is empty.' : 'Every imported edit still in the library has its file.'
        )
      : result(
          'history',
          'Imported edits with missing files',
          'attention',
          `${count(broken.length, 'imported edit')} without a usable file.`,
          broken,
          'Check that the drive is mounted, or restore the file from a backup.'
        ),
  ];
  if (removed.length > 0) {
    checks.push(
      result(
        'history-removed',
        'Edit History entries for photos no longer in the library',
        'info',
        'This is expected if you removed the photos on purpose.',
        removed
      )
    );
  }
  if (failed.length > 0) {
    checks.push(
      result(
        'history-failed',
        'Imports that failed and weren’t retried successfully',
        'info',
        'These imports failed and haven’t succeeded since.',
        failed,
        'Once you have dealt with one, dismiss it.'
      )
    );
  }
  return checks;
}

export async function runEditDiagnostics(input: EditDiagnosticsInput): Promise<EditDiagnosticsReport> {
  const { queue, history, records } = input;
  const folderState = await checkFolders(input.folders);
  const { folders } = folderState;
  const manifest = folders ? await readManifestState(folders.editPath) : null;
  const manifestEntries = manifest?.entries ?? [];
  const links = [...manifestEntries, ...entriesMissingFromManifest(records, manifestEntries)];

  const assetIds = new Set<string>([
    ...queue.map((e) => e.assetId),
    ...links.map((l) => l.sourceAssetId),
    ...history.flatMap((e) => [e.sourceAssetId, ...(e.editedAssetId ? [e.editedAssetId] : [])]),
  ]);
  const assets = new Map((await input.findAssets([...assetIds])).map((a) => [a.id, a]));
  const queued = queue.flatMap((e) => assets.get(e.assetId) ?? []);

  const found = new Map<string, FoundFile>();
  const unreadable: string[] = [];
  if (folders) {
    for (const root of [folders.editPath, folders.exportPath, folders.returnPath]) {
      await walk(root, 0, found, unreadable);
    }
  }
  const files = [...found.values()];

  const checks: EditDiagnosticCheck[] = [folderState.check];
  if (unreadable.length > 0) {
    checks.push(
      result(
        'unreadable-folders',
        'Folders that couldn’t be read',
        'attention',
        `${count(new Set(unreadable).size, 'folder')} couldn’t be read, so the file checks may be incomplete.`,
        [...new Set(unreadable)].map((folder) => ({ name: path.basename(folder), detail: folder }))
      )
    );
  }
  if (manifest) {
    checks.push(checkManifest(manifest, records), ...checkRecords(manifest, records));
  }
  checks.push(checkNames(links), checkQueue(queue, assets), await checkOriginals(queued, input.hashFile));

  const orphanedLinks = manifestEntries
    .filter((e) => !assets.has(e.sourceAssetId))
    .map((e) => ({
      name: exportedNameOf(e),
      detail: `Its source photo, ${e.originalFilename}, is no longer in the library.`,
      dismissKey: `orphaned-links:${e.sourceAssetId}`,
    }));
  if (orphanedLinks.length > 0) {
    checks.push(
      result(
        'orphaned-links',
        'Working files whose photo is gone',
        'info',
        'These manifest.json entries are for photos no longer in the library.',
        orphanedLinks
      )
    );
  }

  const skip = (id: string, title: string, why: string): EditDiagnosticCheck => result(id, title, 'skipped', why);
  if (!folders || !manifest) {
    checks.push(skip('files', 'Working files and finished edits', 'Not checked, because the edit folder is not available.'));
  } else {
    const ctx: FileContext = {
      folders,
      files,
      links,
      records,
      queuedIds: new Set(queue.map((e) => e.assetId)),
      queued,
    };
    checks.push(...checkWorkingFiles(ctx));
    if (manifest.status === 'unreadable') {
      // Without it, older working files would all look unlinked or unknown.
      checks.push(skip('files', 'Other files and finished edits', 'Not checked until manifest.json can be read.'));
    } else {
      const unlinked = findUnlinkedCopies(ctx);
      checks.push(unlinked.check, ...checkOtherFiles(ctx, unlinked.paths));
      checks.push(
        ...(folderState.returnAvailable
          ? await checkReturnFolder(folders, files, links, assets)
          : [skip('return', 'Finished edits', 'Not checked, because the finished-edits folder is not available.')])
      );
    }
  }
  checks.push(...(await checkHistory(history, assets)));

  const dismissed = input.dismissedKeys ?? new Set<string>();
  const markDismissed = (item: EditDiagnosticItem): EditDiagnosticItem =>
    item.dismissKey && dismissed.has(item.dismissKey) ? { ...item, dismissed: true } : item;

  return {
    generatedAt: (input.now?.() ?? new Date()).toISOString(),
    totals: {
      queued: queue.length,
      workingFileLinks: links.length,
      historyEntries: history.length,
      filesScanned: files.filter((f) => isPhotoFile(f.name)).length,
    },
    checks: checks.map((check) => ({ ...check, items: check.items.map(markDismissed) })),
  };
}

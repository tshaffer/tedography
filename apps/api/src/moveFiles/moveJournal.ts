import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

// Before a photo's files are touched, the move is written down. If it is interrupted,
// the photo's record says which way to finish it: the record is changed after every
// file has moved, so if it has the new location the move is completed, and otherwise
// the files go back.

export interface MoveJournalEntry {
  id: string;
  assetId: string;
  filename: string;
  // The photo's own location, relative to its storage root.
  from: string;
  to: string;
  // Absolute paths.
  files: Array<{ from: string; to: string }>;
}

export interface RecoveryResult {
  finished: string[];
  undone: string[];
  // Moves that need looking at, by asset id. Their journal is kept.
  problems: Map<string, string>;
}

/** lstat, so that nothing at all may be at a destination. */
export async function isThere(file: string): Promise<boolean> {
  try {
    await fs.lstat(file);
    return true;
  } catch (error) {
    if (['ENOENT', 'ENOTDIR'].includes((error as NodeJS.ErrnoException).code ?? '')) return false;
    throw error;
  }
}

/** A rename that never replaces a file. */
export async function moveFile(from: string, to: string): Promise<void> {
  if (await isThere(to)) throw new Error(`${path.basename(to)} is already in the new folder`);
  await fs.rename(from, to);
}

export async function writeJournal(dir: string, entry: Omit<MoveJournalEntry, 'id'>): Promise<MoveJournalEntry> {
  const full = { id: randomUUID(), ...entry };
  await fs.mkdir(dir, { recursive: true });
  // Complete and on the disk before any file moves.
  const temporary = path.join(dir, `.${full.id}.tmp`);
  const handle = await fs.open(temporary, 'wx');
  try {
    await handle.writeFile(JSON.stringify(full, null, 1));
    await handle.sync();
  } finally {
    await handle.close();
  }
  await fs.rename(temporary, path.join(dir, `${full.id}.json`));
  return full;
}

export const removeJournal = (dir: string, id: string): Promise<void> => fs.rm(path.join(dir, `${id}.json`), { force: true });

/** Brings every file to one end of its move. Files already there are left alone. */
export async function settleFiles(files: MoveJournalEntry['files'], direction: 'forward' | 'back'): Promise<void> {
  for (const f of direction === 'forward' ? files : [...files].reverse()) {
    const [start, end] = direction === 'forward' ? [f.from, f.to] : [f.to, f.from];
    const [atStart, atEnd] = await Promise.all([isThere(start), isThere(end)]);
    if (atStart && atEnd) throw new Error(`there is a file at both ${start} and ${end}`);
    if (!atStart && !atEnd) throw new Error(`the file is at neither ${start} nor ${end}`);
    if (atStart) {
      await fs.mkdir(path.dirname(end), { recursive: true });
      await moveFile(start, end);
    }
  }
}

/** Finishes or undoes interrupted moves. `locationOf` gives where the photo's record says it is, or null if it has none. */
export async function recoverMoves(dir: string, locationOf: (assetId: string) => Promise<string | null>): Promise<RecoveryResult> {
  const result: RecoveryResult = { finished: [], undone: [], problems: new Map() };
  const names = await fs.readdir(dir).catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return [];
    throw error;
  });
  for (const name of names.filter((n) => n.endsWith('.json') && !n.startsWith('.'))) {
    const entry = JSON.parse(await fs.readFile(path.join(dir, name), 'utf-8')) as MoveJournalEntry;
    try {
      const at = await locationOf(entry.assetId);
      if (at !== entry.to && at !== entry.from) throw new Error('its record has neither location');
      await settleFiles(entry.files, at === entry.to ? 'forward' : 'back');
      await removeJournal(dir, entry.id);
      (at === entry.to ? result.finished : result.undone).push(entry.filename);
    } catch (error) {
      result.problems.set(entry.assetId, `An earlier move of ${entry.filename} was interrupted and could not be repaired: ${(error as Error).message}. Details are in ${path.join(dir, name)}.`);
    }
  }
  return result;
}

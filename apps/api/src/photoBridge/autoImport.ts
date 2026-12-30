import fs from 'node:fs/promises';
import path from 'node:path';
import type { PhotoBridgeAutoImportStatus } from '@tedography/domain';
import type { ImportOutcome, ImportRequest } from '../editQueue/importService.js';
import { readRecord } from './badges.js';

// Imports finished PhotoBridge edits without a click. Ted has already approved the exact
// picture with a code, and PhotoBridge's delivery record holds that picture's fingerprint:
// only a file with exactly that content is imported. Everything else waits for
// Import Edited Files, as before.

const FINISHED = /^(.+)_edited_photobridge(?:_v\d+)?\.jpg$/i;
// PhotoBridge writes its record just after the picture, so a missing one is normal at first.
const RECORD_GRACE_MS = 60_000;
const RETRY_MS = 15_000;
const MAX_ATTEMPTS = 2;
const KEEP_RECENT = 50;

export interface AutoImportDeps {
  /** PhotoBridge Masters, or null when there is no edit folder. */
  mastersPath: string | null;
  /** The folder finished edits arrive in; null when it isn't configured or usable. */
  returnPath(): Promise<string | null>;
  hashFile(file: string): Promise<string>;
  importFiles(files: ImportRequest[]): Promise<ImportOutcome>;
  now?(): number;
}

interface Seen {
  stamp: string; // Size and time: a changed file is looked at afresh.
  firstSeen: number;
  sha: string | null;
  attempts: number;
  nextTry: number;
  done: boolean; // Imported, though the file could not be removed.
  problem: string | null;
}

/** Fingerprints of the pictures approved under this name. */
async function approvedShas(mastersPath: string, filename: string, working: string): Promise<Set<string>> {
  const dir = path.join(mastersPath, 'Digital Photos', working);
  const sessions = await fs.readdir(dir, { withFileTypes: true }).catch(() => []);
  const records = await Promise.all(
    sessions.filter((e) => e.isDirectory() && !e.name.startsWith('.')).map((e) => readRecord(path.join(dir, e.name, 'record.json'), working))
  );
  return new Set(records.flatMap((r) => (r && r.jpegName.toLowerCase() === filename.toLowerCase() ? [r.jpegSha] : [])));
}

export function createAutoImporter(deps: AutoImportDeps) {
  const now = (): number => deps.now?.() ?? Date.now();
  const seen = new Map<string, Seen>();
  const recent: PhotoBridgeAutoImportStatus['imported'] = [];
  let busy = false;

  async function look(returnPath: string, mastersPath: string, filename: string, working: string): Promise<void> {
    const file = path.join(returnPath, filename);
    const stat = await fs.lstat(file).catch(() => null);
    if (!stat?.isFile() || stat.size === 0) return; // Gone, or still being written.
    const stamp = `${stat.size}/${stat.mtimeMs}`;
    let s = seen.get(filename);
    if (!s || s.stamp !== stamp) {
      s = { stamp, firstSeen: now(), sha: null, attempts: 0, nextTry: 0, done: false, problem: null };
      seen.set(filename, s);
    }
    if (s.done || s.attempts >= MAX_ATTEMPTS || now() < s.nextTry) return;

    const approved = await approvedShas(mastersPath, filename, working);
    if (approved.size > 0) s.sha ??= await deps.hashFile(file);
    if (!s.sha || !approved.has(s.sha)) {
      if (now() - s.firstSeen >= RECORD_GRACE_MS) {
        s.problem = 'PhotoBridge has no approval for exactly this picture, so it was not imported by itself. Check it, then use Import Edited Files.';
        s.nextTry = now() + RETRY_MS;
      }
      return;
    }

    // Manual: Photoshop and Camera Raw made the changes. AI is for pictures AI generated.
    const outcome = await deps.importFiles([{ filename, editMethod: 'manual', expectedSha: s.sha }]);
    const result = outcome.results?.[0];
    if (result?.status === 'imported') {
      s.done = true;
      s.problem = null;
      recent.push({ at: new Date(now()).toISOString(), filename, assetId: result.assetId ?? null, message: result.message ?? null });
      recent.splice(0, recent.length - KEEP_RECENT);
      return;
    }
    s.problem = outcome.blocker ?? result?.message ?? 'It could not be imported.';
    s.nextTry = now() + RETRY_MS;
    // Each failure is written to Edit History, so it isn't repeated for ever. The Import button still works.
    if (result?.status === 'error') s.attempts += 1;
  }

  /** Looks once at the folder. Never runs twice at the same time. */
  async function tick(): Promise<void> {
    if (busy) return;
    busy = true;
    try {
      const returnPath = deps.mastersPath ? await deps.returnPath() : null;
      if (!returnPath || !deps.mastersPath) return;
      const names = await fs.readdir(returnPath).catch(() => null);
      if (!names) return; // The drive isn't connected.
      const waiting = names.flatMap((name) => {
        const m = name.startsWith('.') ? null : FINISHED.exec(name);
        return m ? [{ name, working: m[1]! }] : [];
      });
      for (const name of [...seen.keys()]) if (!waiting.some((w) => w.name === name)) seen.delete(name);
      for (const { name, working } of waiting) {
        try {
          await look(returnPath, deps.mastersPath, name, working);
        } catch (error) {
          const s = seen.get(name);
          if (s) {
            s.problem = error instanceof Error ? error.message : String(error);
            s.nextTry = now() + RETRY_MS;
          }
        }
      }
    } finally {
      busy = false;
    }
  }

  return {
    tick,
    status: (): PhotoBridgeAutoImportStatus => ({
      now: new Date(now()).toISOString(),
      imported: [...recent],
      attention: [...seen].flatMap(([filename, s]) => (s.problem ? [{ filename, message: s.problem }] : []))
    })
  };
}

export type AutoImporter = ReturnType<typeof createAutoImporter>;

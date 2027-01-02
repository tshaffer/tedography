import fs from 'node:fs/promises';
import path from 'node:path';
import type { FrameShowSummary } from '@tedography/domain';
import { FrameError, type FrameDeps } from './frameShow.js';

/**
 * The shows the Tedography Frame app plays. Tedography is the only one that changes this
 * folder; the app watches it. See Docs/FRAME_APP_DESIGN.md.
 */

const EXTENSION = '.tedframe';

interface Manifest {
  formatVersion?: number;
  name: string;
  createdAt?: string;
  settings?: { secondsPerPhoto?: number; shuffle?: boolean; loop?: boolean; captions?: boolean };
  photos: unknown[];
}

interface StoredShow {
  // The package's filename without its extension. It stays the same when the show is renamed.
  id: string;
  folder: string;
  manifest: Manifest;
}

export function libraryFolder(deps: FrameDeps): string {
  if (!deps.library) throw new FrameError('DISABLED', 'The frame is not set up (TEDOGRAPHY_FRAME_LIBRARY)');
  return deps.library;
}

/** Every readable show. Hidden folders are shows still being written. */
async function readShows(library: string): Promise<StoredShow[]> {
  const entries = await fs.readdir(library).catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return [];
    throw error;
  });
  const shows = await Promise.all(
    entries
      .filter((entry) => entry.endsWith(EXTENSION) && !entry.startsWith('.'))
      .map(async (entry): Promise<StoredShow | null> => {
        const folder = path.join(library, entry);
        try {
          const manifest = JSON.parse(await fs.readFile(path.join(folder, 'show.json'), 'utf8')) as Manifest;
          if (typeof manifest.name !== 'string' || !Array.isArray(manifest.photos)) return null;
          return { id: entry.slice(0, -EXTENSION.length), folder, manifest };
        } catch {
          return null;
        }
      })
  );
  return shows.filter((show) => show !== null);
}

/** Looked up among the shows that are there, so an ID can never become a path to something else. */
async function findShow(deps: FrameDeps, id: string): Promise<StoredShow> {
  const show = (await readShows(libraryFolder(deps))).find((candidate) => candidate.id === id);
  if (!show) throw new FrameError('NOT_FOUND', 'That show is no longer there.');
  return show;
}

export async function listFrameShows(deps: FrameDeps): Promise<FrameShowSummary[]> {
  const shows = await readShows(libraryFolder(deps));
  return shows
    .map(({ id, manifest }) => ({
      id,
      name: manifest.name,
      photoCount: manifest.photos.length,
      createdAt: manifest.createdAt ?? null,
      secondsPerPhoto: manifest.settings?.secondsPerPhoto ?? 30,
      shuffle: manifest.settings?.shuffle === true,
      captions: manifest.settings?.captions === true,
      links: (manifest.formatVersion ?? 1) >= 2
    }))
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));
}

/** Throws if another show has the name. Capitals don't make a name different. */
export async function requireFreeName(deps: FrameDeps, name: string, exceptId?: string): Promise<void> {
  const taken = (await readShows(libraryFolder(deps))).some(
    (show) => show.id !== exceptId && show.manifest.name.toLowerCase() === name.toLowerCase()
  );
  if (taken) throw new FrameError('NAME_TAKEN', `There's already a show called “${name}”. Choose another name.`);
}

export async function renameFrameShow(deps: FrameDeps, id: string, newName: unknown): Promise<void> {
  const name = typeof newName === 'string' ? newName.trim().slice(0, 200) : '';
  if (!name) throw new FrameError('INVALID_INPUT', 'Give the show a name');
  const show = await findShow(deps, id);
  await requireFreeName(deps, name, id);
  // Replaced in one step, so the app never reads half of it.
  const file = path.join(show.folder, 'show.json');
  const partial = path.join(show.folder, '.show.json.partial');
  try {
    await fs.writeFile(partial, `${JSON.stringify({ ...show.manifest, name }, null, 2)}\n`);
    await fs.rename(partial, file);
  } finally {
    await fs.rm(partial, { force: true });
  }
}

/** Moves the show to the Trash, never the photos it links to. */
export async function deleteFrameShow(deps: FrameDeps, id: string): Promise<void> {
  const show = await findShow(deps, id);
  // Under its own name there, as most are stored under an ID.
  const named = path.join(libraryFolder(deps), `${packageName(show.manifest.name)}${EXTENSION}`);
  const renamed = named !== show.folder && !(await exists(named));
  if (renamed) await fs.rename(show.folder, named);
  try {
    await deps.moveToTrash(renamed ? named : show.folder);
  } catch (error) {
    if (renamed) await fs.rename(named, show.folder);
    throw error;
  }
}

export async function playFrameShow(deps: FrameDeps, id: string): Promise<void> {
  const show = await findShow(deps, id);
  await deps.openShow(show.folder);
}

const exists = (file: string): Promise<boolean> =>
  fs.access(file).then(
    () => true,
    () => false
  );

/** A filename for the show's name. */
function packageName(name: string): string {
  return name.replace(/[/\\:\p{Cc}]/gu, '-').replace(/^\.+/, '').trim().slice(0, 80) || 'Show';
}

import fs from 'node:fs/promises';
import path from 'node:path';
import type { StorageRootConfig } from '../config.js';
import { resolveSafeAbsolutePath } from './storagePathUtils.js';

// Files are moved into a "Trash" subfolder inside their own storage root
// (mirroring their relative path), never deleted outright, so an accidental
// Trash can still be recovered manually from disk.
export const TRASH_SUBFOLDER = 'Trash';

async function pathExists(absolutePath: string): Promise<boolean> {
  try {
    await fs.stat(absolutePath);
    return true;
  } catch {
    return false;
  }
}

async function findAvailableTrashDestination(preferredAbsolutePath: string): Promise<string> {
  if (!(await pathExists(preferredAbsolutePath))) {
    return preferredAbsolutePath;
  }

  const dir = path.dirname(preferredAbsolutePath);
  const extension = path.extname(preferredAbsolutePath);
  const base = path.basename(preferredAbsolutePath, extension);

  for (let attempt = 1; attempt < 1000; attempt += 1) {
    const candidate = path.join(dir, `${base} (${attempt})${extension}`);
    if (!(await pathExists(candidate))) {
      return candidate;
    }
  }

  throw new Error('Could not find an available Trash destination filename');
}

/**
 * Moves a file inside a storage root to <root>/Trash/<relativePath>, adding
 * " (n)" when that name is taken. Returns the destination, or null when the
 * file is already gone.
 */
export async function moveArchiveFileToTrash(
  storageRoot: StorageRootConfig,
  relativePath: string,
  absolutePath: string = resolveSafeAbsolutePath(storageRoot, relativePath)
): Promise<string | null> {
  let sourceIsFile = false;
  try {
    sourceIsFile = (await fs.stat(absolutePath)).isFile();
  } catch {
    sourceIsFile = false;
  }

  if (!sourceIsFile) {
    return null;
  }

  const preferredDestination = resolveSafeAbsolutePath(storageRoot, `${TRASH_SUBFOLDER}/${relativePath}`);
  const destination = await findAvailableTrashDestination(preferredDestination);
  await fs.mkdir(path.dirname(destination), { recursive: true });

  try {
    await fs.rename(absolutePath, destination);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EXDEV') {
      await fs.copyFile(absolutePath, destination);
      await fs.unlink(absolutePath);
    } else {
      throw error;
    }
  }

  return destination;
}

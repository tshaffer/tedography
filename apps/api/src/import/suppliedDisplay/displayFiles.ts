import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { computeSha256ForFile } from '../fileHash.js';

// Supplied display images live beside their originals, in a hidden folder that
// Import's folder scan and browse already skip (names starting with ".").
export const SUPPLIED_DISPLAY_DIRNAME = '.tedography-display';

// A supplied display smaller than this on its long edge is almost certainly a
// thumbnail or a mistake, not a processed full-size image.
export const MIN_SUPPLIED_DISPLAY_LONG_EDGE = 1000;

/** `<original folder>/.tedography-display/<original stem>__<first 12 of sha>.jpg` */
export function buildSuppliedDisplayRelativePath(originalRelativePath: string, displaySha256: string): string {
  const posixPath = originalRelativePath.replace(/\\/g, '/');
  const directory = path.posix.dirname(posixPath);
  const stem = path.posix.basename(posixPath, path.posix.extname(posixPath));
  const filename = `${stem}__${displaySha256.toLowerCase().slice(0, 12)}.jpg`;
  return directory === '.' || directory === ''
    ? `${SUPPLIED_DISPLAY_DIRNAME}/${filename}`
    : `${directory}/${SUPPLIED_DISPLAY_DIRNAME}/${filename}`;
}

export function isInSuppliedDisplayFolder(relativePath: string): boolean {
  return relativePath.replace(/\\/g, '/').split('/').includes(SUPPLIED_DISPLAY_DIRNAME);
}

export type DisplayJpegCheck =
  | { ok: true; width: number; height: number }
  | { ok: false; reason: string };

/**
 * Confirms a file is a complete, decodable JPEG of a usable size. Dimensions
 * are as displayed, i.e. after any EXIF orientation.
 */
export async function checkDisplayJpeg(
  absolutePath: string,
  minLongEdge: number = MIN_SUPPLIED_DISPLAY_LONG_EDGE
): Promise<DisplayJpegCheck> {
  let handle: fs.FileHandle | null = null;
  try {
    const stat = await fs.stat(absolutePath);
    if (!stat.isFile()) {
      return { ok: false, reason: 'Display file is not a file' };
    }
    handle = await fs.open(absolutePath, 'r');
    const header = Buffer.alloc(3);
    await handle.read(header, 0, 3, 0);
    if (header[0] !== 0xff || header[1] !== 0xd8 || header[2] !== 0xff) {
      return { ok: false, reason: 'Display file is not a JPEG' };
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return { ok: false, reason: 'Display file not found' };
    }
    return { ok: false, reason: `Display file could not be read: ${(error as Error).message}` };
  } finally {
    await handle?.close();
  }

  let width: number;
  let height: number;
  try {
    const metadata = await sharp(absolutePath, { failOn: 'truncated' }).metadata();
    if (metadata.format !== 'jpeg' || !metadata.width || !metadata.height) {
      return { ok: false, reason: 'Display file is not a readable JPEG' };
    }
    // Decode every pixel so a truncated or corrupt file fails here, not later.
    await sharp(absolutePath, { failOn: 'truncated' }).raw().toBuffer();
    const rotated = (metadata.orientation ?? 1) >= 5;
    width = rotated ? metadata.height : metadata.width;
    height = rotated ? metadata.width : metadata.height;
  } catch (error) {
    return { ok: false, reason: `Display file is damaged or incomplete: ${(error as Error).message}` };
  }

  if (Math.max(width, height) < minLongEdge) {
    return { ok: false, reason: `Display image is too small (${width}×${height}; at least ${minLongEdge} px on the long edge is required)` };
  }

  return { ok: true, width, height };
}

async function fileExists(absolutePath: string): Promise<boolean> {
  try {
    await fs.stat(absolutePath);
    return true;
  } catch {
    return false;
  }
}

export async function removeFileQuietly(absolutePath: string | null | undefined): Promise<void> {
  if (!absolutePath) return;
  await fs.rm(absolutePath, { force: true }).catch(() => undefined);
}

/**
 * Copies a display image to its archive location without ever overwriting:
 * the copy goes to a temporary name, is verified against the expected hash,
 * and only then takes its final name. If an identical file is already there it
 * is reused. Returns whether a new file was created (so a caller can undo it).
 */
export async function storeSuppliedDisplayCopy(input: {
  sourceAbsolutePath: string;
  destinationAbsolutePath: string;
  expectedSha256: string;
}): Promise<{ created: boolean }> {
  const expected = input.expectedSha256.toLowerCase();

  if (await fileExists(input.destinationAbsolutePath)) {
    const existingHash = await computeSha256ForFile(input.destinationAbsolutePath);
    if (existingHash === expected) {
      return { created: false };
    }
    throw new Error(`A different file already exists at ${input.destinationAbsolutePath}`);
  }

  await fs.mkdir(path.dirname(input.destinationAbsolutePath), { recursive: true });
  const temporaryPath = path.join(path.dirname(input.destinationAbsolutePath), `.partial-${randomUUID()}.jpg`);
  try {
    await fs.copyFile(input.sourceAbsolutePath, temporaryPath, fs.constants.COPYFILE_EXCL);
    const copiedHash = await computeSha256ForFile(temporaryPath);
    if (copiedHash !== expected) {
      throw new Error('The copied display file does not match its expected SHA-256');
    }
    await promoteTemporaryFile(temporaryPath, input.destinationAbsolutePath);
  } catch (error) {
    await removeFileQuietly(temporaryPath);
    throw error;
  }

  return { created: true };
}

/** Renames a finished temporary file into place, refusing to overwrite anything. */
export async function promoteTemporaryFile(temporaryPath: string, destinationPath: string): Promise<void> {
  if (await fileExists(destinationPath)) {
    throw new Error(`A file already exists at ${destinationPath}`);
  }
  await fs.rename(temporaryPath, destinationPath);
}

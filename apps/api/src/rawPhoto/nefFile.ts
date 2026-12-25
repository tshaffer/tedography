import fs from 'node:fs/promises';
import path from 'node:path';
import { exiftool } from 'exiftool-vendored';
import sharp from 'sharp';

/**
 * What Nikon RAW files need that other photos don't:
 * - many files named .NEF are JPEGs or web pages, so the content decides;
 * - a picture turned in Nikon Transfer or Nikon Capture is turned only in
 *   Nikon's private data, which Camera Raw applies and macOS ignores.
 */

export const isNefFilename = (filename: string): boolean => /\.nef$/i.test(filename);

/** Why a file isn't a Nikon RAW file, or null if it is. */
export async function nefProblem(absolutePath: string): Promise<string | null> {
  const handle = await fs.open(absolutePath, 'r');
  const header = Buffer.alloc(4);
  try {
    await handle.read(header, 0, 4, 0);
  } finally {
    await handle.close();
  }
  if (header[0] === 0xff && header[1] === 0xd8) return 'It is a JPEG with a .NEF name, not a Nikon RAW file';
  if (!['4d4d002a', '49492a00'].includes(header.toString('hex'))) return 'It is not a Nikon RAW file, whatever its name says';
  const tags = await exiftool.readRaw(absolutePath, ['-fast', '-FileType', '-Make']);
  return tags.FileType === 'NEF' && /nikon/i.test(String(tags.Make ?? '')) ? null : 'It is not a Nikon RAW file';
}

/** Quarter turns (clockwise degrees) recorded only in Nikon's private data. */
export async function nefHiddenRotation(absolutePath: string): Promise<0 | 90 | 180 | 270> {
  const tags = await exiftool.readRaw(absolutePath, ['-n', '-NikonCapture:Rotation']);
  const rotation = Number(tags.Rotation ?? 0);
  return rotation === 90 || rotation === 180 || rotation === 270 ? rotation : 0;
}

const ORIENTATION_DEGREES: Record<number, number> = { 1: 0, 3: 180, 6: 90, 8: 270 };

/** A small, upright picture of a NEF, from the camera's JPEG inside it. */
export async function nefPreviewJpeg(absolutePath: string, longEdge: number): Promise<Buffer> {
  const inside = await exiftool
    .extractBinaryTagToBuffer('JpgFromRaw', absolutePath)
    .catch(() => exiftool.extractBinaryTagToBuffer('PreviewImage', absolutePath));
  const tags = await exiftool.readRaw(absolutePath, ['-n', '-IFD0:Orientation', '-NikonCapture:Rotation']);
  const turn = Number(tags.Rotation ?? 0) || ORIENTATION_DEGREES[Number(tags.Orientation ?? 1)] || 0;
  const { width = 0, height = 0 } = await sharp(inside).metadata();
  // Nikon's software turned some of these JPEGs along with the picture.
  const alreadyTurned = turn % 180 === 90 && height > width;
  return sharp(inside)
    .rotate(alreadyTurned ? 0 : turn)
    .resize(longEdge, longEdge, { fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 82 })
    .toBuffer();
}

/** An image's size as displayed, after its orientation tag. */
export async function displayedSize(absolutePath: string): Promise<{ width: number; height: number }> {
  const { width = 0, height = 0, orientation = 1 } = await sharp(absolutePath).metadata();
  return orientation >= 5 ? { width: height, height: width } : { width, height };
}

/** The number a camera gave a picture: the last group of 3 to 5 digits in its name. */
export function pictureNumber(filename: string): string | null {
  const stem = path.basename(filename, path.extname(filename));
  return stem.match(/\d{3,5}(?!\d)(?!.*\d{3,5}(?!\d))/)?.[0] ?? null;
}

export function hasPictureNumber(filename: string, number: string): boolean {
  return new RegExp(`(^|\\D)${number}(\\D|$)`).test(path.basename(filename, path.extname(filename)));
}

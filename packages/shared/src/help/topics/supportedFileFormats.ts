import type { HelpTopic } from '../types.js';

export const supportedFileFormats: HelpTopic = {
  slug: 'supported-file-formats',
  title: 'Supported File Formats',
  category: 'Basics',
  order: 5,
  keywords: ['format', 'file type', 'extension', 'tiff', 'tif', 'raw', 'nef', 'dng', 'arw', 'sony', 'heic', 'jpg', 'jpeg', 'png', 'video', 'unsupported'],
  body: `Tedography recognizes these photo file types on import: **JPG/JPEG**, **PNG**, **HEIC**, **TIFF** (\`.tif\` / \`.tiff\`), and three RAW formats — **Nikon NEF**, **Adobe DNG** and **Sony ARW**. A file with any other extension is skipped during Scan and Import and reported as unsupported.

**Video is not supported yet.** No video file type (e.g. \`.mp4\`, \`.mov\`) is currently recognized during import.

**How each format displays once imported:**

- **JPG/JPEG and PNG** — served as-is for both the thumbnail and the full-size view.
- **HEIC, TIFF, NEF, DNG, and ARW** — automatically converted to a JPEG for the full-size display view (and thumbnail), so they display normally in any browser, the same as a JPG or PNG. Downloading the **original** file (as opposed to the display view) always gives you back the true, untouched source file — HEIC, TIFF, NEF, DNG, or ARW, whichever it started as.

**RAW files display with default processing.** The display JPEG is macOS's own rendering of the RAW file. Adjustments made in Lightroom or another RAW editor (crop, exposure, color) live in that editor's catalog or sidecar files, which Tedography doesn't read, so they don't appear.

Photos imported before this conversion was added for TIFF/NEF/DNG won't have a display JPEG yet — use **Maintenance → Reimport** (or **Rebuild Derived Files**) on their folder to generate one.`,
};

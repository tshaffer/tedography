import type { HelpTopic } from '../types.js';

export const importingPhotos: HelpTopic = {
  slug: 'importing-photos',
  title: 'Importing Photos',
  category: 'Basics',
  order: 2,
  keywords: ['import', 'scan', 'storage root', 'heic', 'thumbnail', 'format', 'tiff', 'raw', 'audio', 'loudphoto', 'linked audio', 'slidescan', 'slides', 'manifest', 'arw', 'processed', 'display image'],
  body: `Photos enter Tedography through the Import dialog. Click the **Import** button (cloud-download icon) in the toolbar to open it.

**Steps:**

1. **Choose a source folder** — the left panel shows your configured storage roots. Click one to expand it, then navigate to the folder you want to import from.
2. **Scan the folder** — click **Scan**. Tedography reads the folder and shows total files, recognized media files, and files it will skip (unsupported formats, already-imported files). See **Supported File Formats** for exactly which file types are recognized.
3. **Assign to an album** — in the right panel, choose **No album**, an **Existing album**, or **New album** (enter a name; it's created under the selected parent group).
4. **Register** — click **Import**. For each photo, Tedography:
   - Computes a SHA-256 hash and checks for duplicates
   - Extracts EXIF metadata (capture date/time, camera info, GPS with reverse-geocoding)
   - Converts HEIC, TIFF and RAW files to a display JPEG
   - Generates a thumbnail
   - Creates the database record
   - Schedules the People pipeline, if enabled

Imported photos appear in Library with state **New** — the start of the review workflow.

**Note:** Import only picks up new files. If already-imported photos have changed on disk (e.g. moved), use **Maintenance → Reimport** instead of Import.

**Linked audio (LoudPhoto captures):** a photo exported from the LoudPhoto companion app alongside a matching \`.m4a\` audio file and \`.json\` metadata sidecar (same base filename) is linked automatically during import. The audio and sidecar aren't imported as separate media items — they attach to the photo. See **Viewing and Browsing** for how a linked capture appears and plays back.

**Scanned slides (SlideScan manifest):** to import RAW originals together with processed display images (cropped, straightened, color-corrected), click **Import from SlideScan Manifest…** at the top of the Import dialog. Each RAW file must already be in a storage root. Enter the manifest file's full path, optionally pick an album, and click **Check** — nothing changes until you click **Import**. Tedography matches every RAW file and display image by both path and SHA-256, copies the display image into a hidden \`.tedography-display\` folder beside the RAW file (back it up with your originals), and creates one photo per slide that shows the processed image. **Download Original** returns the RAW file. The scanning camera's date is kept only as evidence: the photo's date stays unknown until you set it, or comes from the manifest. Large manifests run in batches with a running count; if an import stops partway, Check and Import again and finished slides are skipped. Re-running a manifest never creates duplicates; a changed display image is only swapped in when **Replace changed displays** is checked. Reimport and Rebuild Derived Files never regenerate these display images from the RAW file, and never change the photo's date or location. To retouch a slide or go back to an earlier version afterward, see **Editing Scanned Slides**.`,
};

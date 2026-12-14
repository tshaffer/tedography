import type { HelpTopic } from '../types.js';

export const editingScannedSlides: HelpTopic = {
  slug: 'editing-scanned-slides',
  title: 'Editing Scanned Slides',
  category: 'Editing',
  order: 3,
  keywords: [
    'slidescan',
    'slide',
    'slides',
    'scan',
    'scanner',
    'edit slide',
    'camera raw',
    'photoshop',
    'lightroom',
    'psd',
    'arw',
    'raw',
    'render',
    'hand edit',
    'finished edit',
    'replace display',
    'display history',
    'restore',
    'retry import',
    'edit in progress',
    'dismiss',
    'working files'
  ],
  body: `A slide imported from SlideScan (see **Importing Photos**) shows SlideScan's processed image. To retouch or regrade one, use the **Edit Slide (SlideScan)** section near the bottom of the Inspector. Tedography runs SlideScan for you: it prepares the files, opens them in Photoshop, checks the finished JPEG, and replaces the slide's display. The photo keeps its RAW original, albums, keywords, people, rating, capture date and location. Nothing in the slide scans folder is ever changed, and no file is deleted.

The Edit Queue is a different workflow: it adds an edited copy as a new photo. For a SlideScan slide, use Edit Slide, which replaces the slide's display instead.

**When the section appears:** only for a slide imported from a SlideScan manifest, when SlideScan editing is set up (see **Setup** below) and your role has the import permission.

**The buttons:**

- **Edit RAW in Camera Raw** — opens the slide's working copy of its RAW file in Photoshop's Camera Raw, upright and cropped the way SlideScan rendered it. The first time, SlideScan makes the copy and its settings sidecar in the slide's hand-edits folder (\`Hand Edits/<batch>/work/\`). After that, your Camera Raw settings are kept.
- **Reopen RAW in Camera Raw** — takes the place of Edit RAW once you've saved Camera Raw settings (clicking **Done** or **Open** in Camera Raw saves them into the sidecar), or once the slide has a PSD. It opens the same working RAW with your saved settings, to continue or redo tone, white balance or color. Nothing is reset; to start over from SlideScan's framing, move the \`.xmp\` sidecar aside first.
- **Continue Photoshop Edit** — once the slide has a PSD: opens your layered PSD. If there's more than one, it asks which.
- **Edit Render in Photoshop** — the quicker route: starts from SlideScan's processed image instead of the RAW. Save it as a PSD under a new name before changing anything; never save over the render.
- **Prepare RAW for Lightroom** — makes the working RAW and sidecar and selects them in Finder, for editing in Lightroom Classic instead.
- **Use Finished Edit as Display…** — after you've exported a finished JPEG: checks it and replaces the slide's display.
- **Display History…** — every display the slide has had, and restoring an earlier one.

**Next steps:** each button that opens something ends with a **Next steps** message saying exactly where to save your PSD, where to export the JPEG and what to name it, with **Copy Path** for the folder. It stays until you close it.

**Slide Files:** **Advanced Details** lists every file the slide's editing involves, with full paths. Needed for the photo, keep these:

- **Master Scan** — SlideScan's source scan (\`Slides/Scans\`). Read-only; never changed.
- **Original** — Tedography's copy of the master scan.
- **SlideScan Render** — SlideScan's processed image. Every finished edit is checked against it, and Display History can go back to it.
- **Finished Edit** — the JPEG you exported, in Hand Edits. **Retry Import** and **Display History** rebuild the display from it; if it's gone, that version can't be restored.
- **Display Shown** — Tedography's copy of the finished edit, in the original's \`.tedography-display\` folder: the image you see. Tedography manages it; a replaced one moves to the storage root's \`Trash\`.

**Working Files** (collapsed) are only needed to revise the edit: the PSD (your retouching layers), the \`.xmp\` (your Camera Raw settings), the working ARW (a copy of the master scan, made again by Edit RAW if missing) and any TIFFs. If you delete one SlideScan recorded with the display, SlideScan warns that it's missing each time it checks the slide.

**Which button is highlighted:** the next step, if there is one. A finished JPEG saved since the display was registered highlights **Use Finished Edit as Display…**; changed working files highlight **Continue Photoshop Edit** (or, with no PSD yet, **Reopen RAW** or **Edit RAW in Camera Raw**). When neither applies, the section says **Up to date** with the file it's showing, and no button is highlighted. **Use Finished Edit as Display…** is then grayed out, since your latest JPEG is already the display; use **Display History…** to go back to an earlier one. The other buttons stay available, to edit again.

**Editing a slide, start to finish:**

1. Click **Edit RAW in Camera Raw** (or **Continue Photoshop Edit**, or **Edit Render in Photoshop**).
2. Edit. From Camera Raw, click **Open** to continue in Photoshop.
3. Save your PSD (and any TIFFs) in the slide's \`Hand Edits/<batch>\` folder, with names starting with the slide's filename (for example \`DSC02587\`).
4. Export the finished JPEG into the same folder: full size, sRGB, upright, and a **new name** starting with the slide's filename, such as \`DSC02587-v3.jpg\`. Never save over an earlier JPEG; earlier versions are the slide's history.
5. Back in Tedography, select the slide and click **Use Finished Edit as Display…**, then **Replace**.

**With Lightroom Classic:** click **Prepare RAW for Lightroom**. In Lightroom, right-click the Hand Edits folder in the Folders panel and choose **Synchronize Folder** (or **Import → Add** the RAW file). Edit in Develop (⌘E to retouch in Photoshop). Then choose **Metadata → Save Metadata to File** (⌘S), export with your SlideScan display preset (full size, sRGB, a new name starting with the slide's filename), and use **Use Finished Edit as Display…** as above.

**The Use Finished Edit as Display dialog:**

- **Finished JPEG** lists the slide's JPEGs in its hand-edits folder and \`work/\`, newest first. The newest is selected only as a suggestion: make sure it's the version you mean.
- **Current display** and **New** show the two images side by side.
- **Checks:** **Decodes**, **Size**, **Upright** (no EXIF rotation), **sRGB**, and **Matches the render** (it was made from this slide, not another). A failed check blocks **Replace**. Only **Matches the render** can be overridden, with **Allow mismatch**, for a deliberate difference such as a much heavier crop. That needs a note saying why, and it's recorded.
- **Working files:** files already recorded with the slide are kept (**Remove** drops one from the record, not from disk). Newly found PSDs, TIFFs, RAW files and sidecars are added unless you untick them.
- **Note:** required when replacing a different JPEG. Say what this version changed. The previous version's note is shown below the field.
- If the chosen JPEG is already the display, the dialog says so and **Replace** stays disabled.

**After Replace**, you see one of three results:

- **The display is replaced** — Tedography read the photo back and confirmed its display matches the JPEG, and that its identity, albums, capture date and RAW original are unchanged. The previous display moves to the storage root's \`Trash\` folder and stays in the slide's history.
- **Replacement incomplete** — SlideScan registered the new display, but Tedography doesn't show it yet (for example, another import was running). Nothing needs undoing: click **Retry Import**.
- **Not replaced** — a check failed or something was refused. Nothing was changed; the reasons are listed.

**When Tedography and SlideScan disagree:** if the slide's display in Tedography isn't the one SlideScan has, the section says so and offers **Retry import**, which imports SlideScan's display again without registering anything. If you rotated the photo in Tedography, that's also why they differ, and Retry import would undo the rotation.

**Display History:** lists the slide's displays, newest first, with SlideScan's original render last. Each shows a preview, when it was registered, its note, and badges: **Current** (SlideScan's display), **Shown in Tedography**, or **File missing** / **File changed since registered** (those can't be restored). **Restore…** asks you to confirm and takes an optional note; left empty, SlideScan notes which version was restored. A restore is checked, backed up and logged like a replacement, and the version you leave stays in the history.

**Edit in progress:** a yellow line in the section when the slide's PSD, TIFFs, sidecars or JPEGs were saved after its current display was registered, so an edit you set aside isn't forgotten. If a newer JPEG is waiting, it names it. If you didn't actually edit anything (Photoshop sometimes asks to save an unchanged file), click **Dismiss**. The reminder comes back if a file changes again.

**Setup** (in \`apps/api/.env\`, then restart the API):

- \`TEDOGRAPHY_SLIDESCAN_DIR\` — the SlideScan folder. Without it, the section doesn't appear.
- \`TEDOGRAPHY_PHOTOSHOP_APP\` — the full path of the Photoshop app to use, such as \`/Applications/Adobe Photoshop 2027/Adobe Photoshop 2027.app\`. It's needed when more than one version is installed. Without it, files are selected in Finder instead, and the section says so.

Files open on the Mac running Tedography's API.`
};

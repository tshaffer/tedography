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
    'working files',
    'dustmagic',
    'dust',
    'tiff',
    'acr',
    'mask',
    'photobridge',
    'chatgpt'
  ],
  body: `A slide imported from SlideScan (see **Importing Photos**) shows SlideScan's processed image. To retouch or regrade one, use the **Edit Slide (SlideScan)** section near the bottom of the Inspector. Tedography runs SlideScan for you: it prepares the files, opens them in Photoshop, checks the finished JPEG, and replaces the slide's display. The photo keeps its RAW original, albums, keywords, people, rating, capture date and location. Nothing in the slide scans folder is ever changed, and no file is deleted.

The Edit Queue is a different workflow: it adds an edited copy as a new photo. For a SlideScan slide, use Edit Slide, which replaces the slide's display instead.

**When the section appears:** only for a slide imported from a SlideScan manifest, when SlideScan editing is set up (see **Setup** below) and your role has the import permission.

**The buttons:**

- **Edit RAW in Camera Raw** — opens the slide's working copy of its RAW file in Photoshop's Camera Raw, upright and cropped the way SlideScan rendered it. The first time, SlideScan makes the copy and its settings sidecar in the slide's hand-edits folder (\`Hand Edits/<batch>/work/\`). After that, your Camera Raw settings are kept.
- **Reopen RAW in Camera Raw** — takes the place of Edit RAW once you've saved Camera Raw settings (clicking **Done** or **Open** in Camera Raw saves them into the sidecar), or once the slide has a PSD. It opens the same working RAW with your saved settings, to continue or redo tone, white balance or color. Nothing is reset; to start over from SlideScan's framing, move the \`.xmp\` sidecar (and its \`.acr\`, if there is one) aside first.
- **Continue Photoshop Edit** — once the slide has a PSD: opens your layered PSD. If there's more than one, it asks which.
- **Edit Render in Photoshop** — the quicker route: starts from SlideScan's processed image instead of the RAW. Save it as a PSD under a new name before changing anything; never save over the render.
- **Prepare RAW for Lightroom** — makes the working RAW and sidecar and selects them in Finder, for editing in Lightroom Classic instead.
- **Prepare for PhotoBridge** — makes the same working RAW and sidecar but opens nothing, for ChatGPT to edit through PhotoBridge. PhotoBridge needs an untouched copy, so it can't start if you've already saved RAW settings for the slide. For several slides at once, select them first; the button then prepares them all, and ends with the request to copy into ChatGPT. PhotoBridge also edits digital photos; see **Editing Photos with PhotoBridge (ChatGPT)**.
- **Use Finished Edit as Display…** — after you've exported a finished JPEG: checks it and replaces the slide's display.
- **Display History…** — every display the slide has had, and restoring an earlier one.

**Next steps:** each button that opens something ends with a **Next steps** message saying exactly where to save your PSD, where to export the JPEG and what to name it, with **Copy Path** for the folder. It stays until you close it.

**Slide Files:** **Advanced Details** lists every file the slide's editing involves, with full paths. Needed for the photo, keep these:

- **Master Scan** — SlideScan's source scan (\`Slides/Scans\`). Read-only; never changed.
- **Original** — Tedography's copy of the master scan.
- **SlideScan Render** — SlideScan's processed image. Every finished edit is checked against it, and Display History can go back to it.
- **Finished Edit** — the JPEG you exported, in Hand Edits. **Retry Import** and **Display History** rebuild the display from it; if it's gone, that version can't be restored.
- **Display Shown** — Tedography's copy of the finished edit, in the original's \`.tedography-display\` folder: the image you see. Tedography manages it; a replaced one moves to the storage root's \`Trash\`.

**Working Files** (collapsed) are only needed to revise the edit: the PSD (your retouching layers), the \`.xmp\` (your Camera Raw settings), the \`.acr\` if you used AI masks such as Facial Skin or Sky (the mask data), the working ARW (a copy of the master scan, made again by Edit RAW if missing) and any TIFFs saved in Hand Edits (the workflow below keeps DustMagic's TIFFs out of it). If you delete one SlideScan recorded with the display, SlideScan warns that it's missing each time it checks the slide.

**Which button is highlighted:** the next step, if there is one. A finished JPEG saved since the display was registered highlights **Use Finished Edit as Display…**; changed working files highlight **Continue Photoshop Edit** (or, with no PSD yet, **Reopen RAW** or **Edit RAW in Camera Raw**). When neither applies, the section says **Up to date** with the file it's showing, and no button is highlighted. **Use Finished Edit as Display…** is then grayed out, since your latest JPEG is already the display; use **Display History…** to go back to an earlier one. The other buttons stay available, to edit again.

**Editing a slide, start to finish:**

The order matters: overall tone and color in Camera Raw, dust removal in DustMagic, then retouching in Photoshop on top of the cleaned image. The first Photoshop session only makes a temporary TIFF for DustMagic. The permanent PSD is made afterward, from DustMagic's cleaned TIFF.

1. **Tedography:** select the slide and click **Edit RAW in Camera Raw** (or **Reopen RAW in Camera Raw**).
2. **Camera Raw:** adjust exposure, color, highlights, shadows and crop, then click **Open** to continue in Photoshop. This saves your settings in the slide's \`.xmp\` sidecar, in \`Hand Edits/<batch>/work/\`. If you used AI masks (Facial Skin, Subject, Sky and so on), Camera Raw also saves their data in a matching \`.acr\` file there.
3. **Photoshop, temporary TIFF:** choose **File → Save a Copy…** → TIFF (16-bit, with its Display P3 profile embedded), into \`Slides/DustMagic Temp/\`, named with the slide's filename only, such as \`DSC02590.tif\`. Then close the image and choose **Don't Save**. Nothing is lost: your Camera Raw settings are already in the sidecar, and no PSD is needed yet.
4. **DustMagic:** open that one TIFF, not the folder (if it asks about subfolders, say no). Review the detections, especially near fine real detail such as stars, lettering or petroglyphs; the Mask Only view helps. DustMagic writes the cleaned copy, under the same name, to \`Slides/DustMagic Temp/cleaned/\`.
5. **Photoshop, the permanent PSD:** open the cleaned TIFF. Check that the title bar shows **RGB/16** and that the profile is Display P3 (if Photoshop asks about a profile mismatch, choose **Use the embedded profile**). Choose **File → Save As…** → Photoshop format, with **ICC Profile** ticked, into the slide's \`Hand Edits/<batch>/\` folder, with a name starting with the slide's filename, such as \`DSC02590-Restored.psd\`. This is the slide's **master**. Rename its bottom layer \`DustMagic Cleaned\`.
6. **Retouch on separate layers:** person removal, scratches DustMagic missed and local color corrections go on new layers or adjustment layers above the cleaned layer. For healing and cloning, use an empty layer with **Sample All Layers**. Leave the cleaned layer itself untouched; change it directly only deliberately, for a tool that needs it. Save the master (⌘S).
7. **Export the finished JPEG** from a duplicate, so the master can't be overwritten:
   1. With the master saved, choose **Image → Duplicate…** and tick **Duplicate Merged Layers Only**.
   2. In the duplicate, choose **Edit → Convert to Profile…** → **sRGB IEC61966-2.1** (Relative Colorimetric, Black Point Compensation). Not Assign Profile.
   3. **File → Save a Copy…** → JPEG, quality 12, into \`Hand Edits/<batch>/\`, with a **new name** starting with the slide's filename, such as \`DSC02590-Restored-v1.jpg\`. Never save over an earlier JPEG; earlier versions are the slide's history.
   4. Close the duplicate and choose **Don't Save**.
8. **Check, then clean up:** reopen the master to make sure it's intact, and look at the JPEG. Only when both are right, delete both TIFFs from \`Slides/DustMagic Temp/\` (the one you exported and the one in \`cleaned/\`).
9. **Tedography:** select the slide, click **Use Finished Edit as Display…**, check the JPEG, add a note and click **Replace**. The section should then say **Up to date**, and **Slide Files** in Advanced Details should list the working files: the PSD, the \`.xmp\` and the working ARW, plus the \`.acr\` if you used AI masks.

**Why \`Slides/DustMagic Temp\`:** SlideScan records working files only from the slide's \`Hand Edits/<batch>/\` folder and its subfolders (except subfolders whose names start with \`.\` or \`_\`). Files in \`Slides/DustMagic Temp/\` are never recorded, never show as **Edit in progress** and aren't backed up, so deleting them causes no warnings. TIFFs saved inside Hand Edits would be recorded as working files.

**Starting from SlideScan's render** (**Edit Render in Photoshop**): save it as a PSD in \`Hand Edits/<batch>/\` before changing anything, then follow steps 6–9.

**Revising a finished slide:** To change a finished slide later, you don't need DustMagic again:

1. Click **Continue Photoshop Edit** to open the master PSD.
2. Make your changes on layers, as in step 6, and save.
3. Export a new JPEG as in step 7, with the next version number, such as \`-v2.jpg\`.
4. Click **Use Finished Edit as Display…**, with a note saying what changed.

To redo the RAW development itself (tone, white balance, crop), click **Reopen RAW in Camera Raw** and follow steps 2–9 again. That makes a new cleaned image and a new master, so retouching has to be redone.

**Files to keep:**

| File | Where | Keep? |
|---|---|---|
| Master scan (ARW) | \`Slides/Scans/<batch>/\` | Permanently. Read-only. |
| Tedography's original (ARW) | \`Slides/Library/<batch>/\` | Permanently. Tedography manages it. |
| SlideScan's render | \`Slides/Processed/<batch>/\` | Permanently. Every finished edit is checked against it. |
| Camera Raw settings (\`.xmp\`) | \`Hand Edits/<batch>/work/\` | Permanently. |
| Camera Raw mask data (\`.acr\`) | \`Hand Edits/<batch>/work/\` | Permanently, if there is one. Camera Raw writes it when you use AI masks; Reopen RAW needs it to restore them. |
| Working ARW | \`Hand Edits/<batch>/work/\` | Keep for now. It's a copy of the master scan; Edit RAW makes it again if it's missing. |
| Master PSD | \`Hand Edits/<batch>/\` | Permanently. |
| Current finished JPEG | \`Hand Edits/<batch>/\` | Permanently. Retry Import, Display History and later imports need it. |
| Earlier finished JPEGs | \`Hand Edits/<batch>/\` | Optional. Without one, Display History can't restore that version. |
| TIFF exported for DustMagic | \`Slides/DustMagic Temp/\` | Temporary. Delete after step 8. |
| DustMagic's cleaned TIFF | \`Slides/DustMagic Temp/cleaned/\` | Temporary. Delete after step 8. |
| Tedography's display copy | \`Slides/Library/<batch>/.tedography-display/\` | Tedography manages it. Never move or delete it by hand. |
| Replaced display copies | \`Slides/Library/Trash/\` | Can be deleted at any time. |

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

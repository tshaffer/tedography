import type { HelpTopic } from '../types.js';

export const photoBridge: HelpTopic = {
  slug: 'photobridge',
  title: 'Editing Photos with PhotoBridge (ChatGPT)',
  category: 'Editing',
  order: 4,
  keywords: [
    'photobridge',
    'chatgpt',
    'ai edit',
    'digital photo',
    'heic',
    'jpeg',
    'jpg',
    'tiff',
    'iphone',
    'nikon',
    'nef',
    'raw',
    'attach raw',
    'slide',
    'batch',
    'approval code',
    'copy for chatgpt',
    'import edited files',
    'display history',
    'restore',
    'badge'
  ],
  body: `PhotoBridge is a separate app on your Mac that lets ChatGPT edit a picture for you in Photoshop and Camera Raw. It works with **digital photos** as well as **scanned slides**. Your originals are never changed, and nothing is delivered until you approve the finished picture.

**What it can edit:**

| Picture | Works? | How to send it | Where the finished edit goes |
|---|---|---|---|
| HEIC photo (iPhone) | Yes | Edit Queue | A new photo beside the original |
| JPEG or TIFF photo | Yes | Edit Queue | A new photo beside the original, always a JPEG |
| Nikon RAW photo (NEF) | Yes | Edit Queue | Replaces what Tedography shows for the photo; earlier versions stay in **Display History** |
| Scanned slide from SlideScan | Yes | **Prepare for PhotoBridge** | Replaces the slide's display; earlier versions stay in **Display History** |
| PNG, DNG and other digital photos | No | — | — |

**Edit a digital photo:**

1. Open the **PhotoBridge** app on your Mac.
2. In Tedography, select the photo and click **Edit with ChatGPT** (the robot button in the toolbar). Tedography adds it to the Edit Queue, exports it and copies the request, such as "Edit IMG_1234".
3. Paste the request into ChatGPT. You can add what you want changed.
4. ChatGPT edits the picture, opens a before and after in Preview, and gives you an approval code. Reply "approve" and the code, or ask for changes.
5. That's all. Tedography imports the approved picture by itself, and ChatGPT checks it and tells you whether everything is right.

**Several photos at once:** select them all before you click **Edit with ChatGPT**. The request asks for a batch of exactly these photos, whatever else is in the Edit Queue. A batch holds up to 20 pictures; with more, you get several requests, and you finish one batch before you start the next.

**Photos you want to edit later:** click **Add to Edit Queue** instead. You can add a note, such as "faces too dark"; ChatGPT reads it, also if you change it later. The photo is exported, but nothing is copied. When you're ready, open the **Edit Queue**, check the photos and click **Edit with ChatGPT** there. Or select them in the library again and use the toolbar button.

**Automatic import:** Tedography has to be running. It imports only the exact picture you approved, and marks it as a **Manual** edit; you can change **Edit Method** in the Inspector. If something isn't right, the picture stays where it is and the Edit Queue says why. You can then import it with **Import Edited Files**. Edits you make yourself, in Photoshop or Lightroom, are never imported by themselves.

**Nikon photos:** ChatGPT edits the RAW file, so the photo needs one.

- **If the library has only the JPEG,** open the **Import** dialog, click **Attach Nikon RAW Files…**, enter the folder that holds the NEF files, check the pairs and click **Attach**. You do this once per photo. It stays one photo, with the same date, albums, people and caption.
- **To go back to an earlier version,** select the photo and choose **Display History…** in the Inspector's Nikon RAW section, then **Restore…**.
- **To have ChatGPT edit any version,** open **Display History…** and click **Prepare for PhotoBridge** on that version, then **Copy for ChatGPT**. Paste it into ChatGPT and say what you want changed. A version PhotoBridge made opens with its layers or settings. Any other edit starts from the finished picture, so detail already lost in very bright or dark areas can't come back. The original starts again from the untouched RAW file. When you've approved the result, Tedography imports it by itself as a new version; the others stay.
- **To have ChatGPT change its latest version,** you can also just say "revise" and the photo's name, such as "revise _DSC1299".
- **To edit any version by hand,** open **Display History…** and click **Edit This Version**, or **Edit RAW File** on the original to start again from the untouched RAW file. Photoshop opens the version's layered file if there is one, otherwise a copy of the picture. Export the JPEG to the folder and name shown, and click **Import Edited Files**. It's added as a new version; the others stay.
- **To carry on with the current version,** choose **Continue Photoshop Edit** in the same section. Save your changes, export a full-size sRGB JPEG to the folder and name it gives you, and click **Import Edited Files**.

**JPEG photos:** if you have the Nikon RAW file of a JPEG, attach it first (see above). The RAW file holds much more detail in very bright and very dark areas, so it can be improved more. PhotoBridge can't edit CMYK pictures (made for printing), TIFFs with several pages, or pictures with transparent parts, and says so.

**HEIC, JPEG and TIFF photos:** the edit is a separate photo, so if you don't want it, delete the edited copy. The original is still there.

**Edit a scanned slide:** slides don't use the Edit Queue. Select one or more slides and click **Edit with ChatGPT**, or **Prepare for PhotoBridge** in the Inspector's Edit Slide (SlideScan) section, then paste the request into ChatGPT. When you've approved the finished picture, click **Use Finished Edit as Display…**, check it and click **Replace**, and tell ChatGPT "Replaced". See **Editing Scanned Slides**.

**See where each photo stands:** two of the **Photo Badges** in the view settings are for PhotoBridge. **Ready for PhotoBridge** (orange clock) marks a photo you have exported (adding it to the Edit Queue does that), or a slide you have prepared, that isn't finished yet. It means only that the files are ready, so it also appears if you plan to edit them yourself. **Edited with PhotoBridge** (dark blue) marks photos that show a picture finished with PhotoBridge; if the edit is a photo of its own, the original gets it too.

**Find what's left to edit:** in **Search**, set **PhotoBridge** to **Not edited**. Add **RAW File: Has a NEF** to see only Nikon photos. **Waiting** finds photos you've sent that aren't finished, and **Edited** finds the finished ones.`
};

import type { HelpTopic } from '../types.js';

export const sharingAndPrinting: HelpTopic = {
  slug: 'sharing-and-printing',
  title: 'Sharing and Printing',
  category: 'Sharing',
  order: 1,
  keywords: ['publish', 'google photos', 'print', 'order prints', 'audio', 'loudphoto', 'linked audio', 'frame', 'send to frame', 'frame shows', 'picture frame', 'external monitor'],
  body: `**Publish to Google Photos** — click **Publish** (toolbar or ⋯ → Publish to Google Photos). On first use, click **Connect Google Photos…** and sign in; on Google's permission screen, tick the Google Photos box (or **Select all**), or publishing can't upload. If the permission is missing or your sign-in has expired, the dialog says so and asks you to connect again. Configure the **album title**, **source** (current selection or the whole current view), and **upload version** (Original file — HEIC falls back to the display JPEG when the original can't be uploaded — or Display JPEG, which always converts to JPEG). Click **Publish** to upload and create the album. To share it, open the album in Google Photos and use its own Share button — Tedography doesn't manage sharing links.

**Print** — click **Print** (toolbar or ⋯ → Print) with photos selected. Choose a print provider, configure default size/finish/quantity, adjust per-photo size/finish/quantity and crop mode (fill vs. fit), then **Order** to export to the provider, or **Go to Crop** first if you want to adjust crops. Print is subject to role permissions — Limited users can print only in albums where they've been granted write access.

**Send to Frame** (⋯ → Send to Frame…) sends a show to **Tedography Frame**, a separate Mac app that plays photos on an external monitor like a digital picture frame. It sends the selected photos if two or more are selected, otherwise everything in the current view. Set the **show name**, **time per photo** and **Shuffle**, then click **Send**; the app opens and starts the show. The show plays full screen on the external monitor, with its controls in the app's window on the main one. Check **Show captions** to show each photo's date and place at the bottom left; you can turn them on or off while the show plays. A new show can't have the name of an existing one, and videos are skipped. To play a show you sent before, choose **Play an earlier show**. Choose **Send copies** or **Send links**. With copies, the show plays without Tedography or the photo drive. With links, it uses almost no space, but the photo drive has to stay connected. Either way, after editing, moving or trashing its photos, refresh the show in Frame Shows; a linked photo may look out of date or be missing until you do.

**Frame Shows** (⋯ → Frame Shows) lists every show, to **Play**, **Edit**, **Rename** or **Delete**. Deleted shows go to the Mac's Trash; your photos aren't affected. In **Edit**, drag photos to reorder them, **Remove** them, or **Refresh** them to pick up changes made in Tedography, then click **Save**. A show that's playing changes at the next screen. Copies sent before January 2027 can't be refreshed; remove them and add them again.

**Add to Show** (⋯ → Add to Show…) adds the selected photos to the end of a show, skipping any already in it. These items appear only when the server has the Frame library folder set and your role can import photos.

**Note:** A photo's linked audio (see **Importing Photos**) isn't included in Google Photos publishing, prints, or Slideshow playback — it plays only from the Inspector's Audio section.`,
};

import type { HelpTopic } from '../types.js';

export const sharingAndPrinting: HelpTopic = {
  slug: 'sharing-and-printing',
  title: 'Sharing and Printing',
  category: 'Sharing',
  order: 1,
  keywords: ['publish', 'google photos', 'print', 'order prints', 'audio', 'loudphoto', 'linked audio', 'frame', 'send to frame', 'picture frame', 'external monitor'],
  body: `**Publish to Google Photos** — click **Publish** (toolbar or ⋯ → Publish to Google Photos). On first use, click **Connect Google Photos…** and sign in; on Google's permission screen, tick the Google Photos box (or **Select all**), or publishing can't upload. If the permission is missing or your sign-in has expired, the dialog says so and asks you to connect again. Configure the **album title**, **source** (current selection or the whole current view), and **upload version** (Original file — HEIC falls back to the display JPEG when the original can't be uploaded — or Display JPEG, which always converts to JPEG). Click **Publish** to upload and create the album. To share it, open the album in Google Photos and use its own Share button — Tedography doesn't manage sharing links.

**Print** — click **Print** (toolbar or ⋯ → Print) with photos selected. Choose a print provider, configure default size/finish/quantity, adjust per-photo size/finish/quantity and crop mode (fill vs. fit), then **Order** to export to the provider, or **Go to Crop** first if you want to adjust crops. Print is subject to role permissions — Limited users can print only in albums where they've been granted write access.

**Send to Frame** (⋯ → Send to Frame…) sends a show to **Tedography Frame**, a separate Mac app that plays photos on an external monitor like a digital picture frame. It sends the selected photos if two or more are selected, otherwise everything in the current view. Set the **show name**, **time per photo** and **Shuffle**, then click **Send**; the app opens and starts the show. The first time, drag its window to the external monitor and press F for full screen; after that, shows open there by themselves. Check **Include captions** to show each photo's date and place at the bottom left; press C in the app to turn them on or off. A show with the same name is replaced, and videos are skipped. Choose **Send copies** or **Send links**. With copies, the show plays without Tedography or the photo drive. With links, it uses almost no space, but the photo drive has to stay connected. Either way, send the show again after editing, moving or trashing its photos; a linked photo may look out of date or be missing until you do. The item appears only when the server has a Frame folder set and your role can import photos.

**Note:** A photo's linked audio (see **Importing Photos**) isn't included in Google Photos publishing, prints, or Slideshow playback — it plays only from the Inspector's Audio section.`,
};

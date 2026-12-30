import type { HelpTopic } from '../types.js';

export const searching: HelpTopic = {
  slug: 'searching',
  title: 'Searching',
  category: 'Search',
  order: 1,
  keywords: ['search', 'filter', 'natural language search', 'people search', 'date range', 'filename pattern', 'regex', 'regular expression', 'nef', 'raw', 'file type', 'extension', 'photobridge', 'not edited', 'waiting'],
  body: `Open **Search** from the top navigation.

**Filters:** photo state, album, keyword (hierarchy-aware), people (Any/All match), date range, capture date availability (**Dated only** / **Undated only** / **Dated or undated** — useful for finding photos that need a manual date), five Edit Queue filters (is manually/AI edited import, has manually/AI edited version, in edit queue — each Any/Yes/No, combined with a Match AND/OR toggle), rating (at least N stars), RAW file and PhotoBridge (both explained below), filename pattern, and publication status.

A photo must match every filter you set. After changing a filter, click **Search**: until you do, the photos shown are still the results of the previous search.

**RAW File** finds photos by their Nikon RAW file (NEF). A photo can have one in two ways: the NEF itself was imported, or it was attached later to a photo already in the library.
- **Any** — every photo; the menu has no effect.
- **Has a NEF** — imported or attached. This is the usual choice.
- **Imported NEF** — the photo came into Tedography as a NEF, so its filename ends in .NEF.
- **Attached NEF** — the photo has a NEF attached to it. It is usually a JPEG and keeps its own filename; the Inspector names the attached NEF.
- **No NEF (could take one)** — photos without a NEF that you could attach one to. Scanned slides, videos, and HEIC, ARW and DNG photos can't take one, so they are left out.

**PhotoBridge** finds photos by whether they were edited with PhotoBridge (ChatGPT). It uses the same information as the two PhotoBridge badges, even if those are turned off.
- **Any** — every photo; the menu has no effect.
- **Edited** — photos that show a picture finished with PhotoBridge. If the edit is a photo of its own, the original is found too.
- **Waiting** — exported photos and prepared slides that aren't finished yet, including any you plan to edit yourself.
- **Not edited** — neither edited nor waiting. Videos are left out.

**Nikon photos still to edit:** set **RAW File** to **Has a NEF** and **PhotoBridge** to **Not edited**. Photos leave the results once you send them.

**Filename pattern** is a case-insensitive regular expression matched anywhere in the filename. Use \`|\` for OR: \`429|182\` finds filenames containing either number; \`-(429|182)\\.\` matches only those exact numbers right before the extension.

**Finding a file type:** end the pattern with the extension: \`\\.arw$\` finds Sony RAW files, \`\\.dng$\` Adobe DNG files, \`\\.tiff?$\` TIFFs, and \`\\.heic$\` HEICs. For Nikon RAW files, use the **RAW File** menu instead. A filename search for \`\\.nef$\` finds only imported NEFs; a photo with an attached NEF keeps its own filename, so it is missed.

**Saving a search:** a Smart Album can't include the RAW File or PhotoBridge filter, a filename pattern, albums, the Edit Queue filters, reviewable faces, **Has keywords**, **Has confirmed people**, excluded keywords, or more than one keyword or photo state. While any of these is set, **Save as Smart Album** is unavailable.

**People search:** Has person, Has any of these people (Match: Any), Has all of these people (Match: All), Has no confirmed people, Has reviewable faces (unresolved face detections still needing review).

**Natural language search:** the Search panel has a plain-English input at the top. Type a description and press Enter — Tedography translates it into search filters using Claude AI and overlays the result onto your current filters, changing only the fields it could identify. Examples: "Show me kept photos of Lori from Hawaii", "Find photos from 2019 with the keyword Nature", "Photos that are still pending review".

The results header shows context: **Search** (ad hoc), **Smart Album: \\<label\\>** (an exact saved Smart Album), or **Search (from Smart Album: \\<label\\>)** (a Smart Album with modified filters).

**Show in Library:** with one or more photos selected in Search results, click **Show in Library** to switch to Albums mode, check the album(s) containing them, and scroll to the first selected photo.`,
};

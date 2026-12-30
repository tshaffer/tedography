import type { HelpTopic } from '../types.js';

export const searching: HelpTopic = {
  slug: 'searching',
  title: 'Searching',
  category: 'Search',
  order: 1,
  keywords: ['search', 'filter', 'natural language search', 'people search', 'date range', 'filename pattern', 'regex', 'regular expression', 'nef', 'raw', 'file type', 'extension'],
  body: `Open **Search** from the top navigation.

**Filters:** photo state, album, keyword (hierarchy-aware), people (Any/All match), date range, capture date availability (**Dated only** / **Undated only** / **Dated or undated** — useful for finding photos that need a manual date), five Edit Queue filters (is manually/AI edited import, has manually/AI edited version, in edit queue — each Any/Yes/No, combined with a Match AND/OR toggle), rating (at least N stars), RAW file (**Has a NEF**, **Imported NEF**, **Attached NEF**, or **No NEF** for photos that could still take one), PhotoBridge (**Edited**, **Waiting**, or **Not edited** — with **Has a NEF**, **Not edited** shows the Nikon photos still to send to ChatGPT), filename pattern, and publication status.

**Filename pattern** is a case-insensitive regular expression matched anywhere in the filename. Use \`|\` for OR: \`429|182\` finds filenames containing either number; \`-(429|182)\\.\` matches only those exact numbers right before the extension.

**Finding a file type:** end the pattern with the extension: \`\\.arw$\` finds Sony RAW files, \`\\.dng$\` Adobe DNG files, \`\\.tiff?$\` TIFFs, and \`\\.heic$\` HEICs. For Nikon RAW files, use the **RAW file** menu instead. A filename search for \`\\.nef$\` finds only imported NEFs; a photo with an attached NEF keeps its own filename, so it is missed.

**Saving a search:** a Smart Album can't include the RAW file filter, a filename pattern, albums, the Edit Queue filters, reviewable faces, **Has keywords**, **Has confirmed people**, excluded keywords, or more than one keyword or photo state. While any of these is set, **Save as Smart Album** is unavailable.

**People search:** Has person, Has any of these people (Match: Any), Has all of these people (Match: All), Has no confirmed people, Has reviewable faces (unresolved face detections still needing review).

**Natural language search:** the Search panel has a plain-English input at the top. Type a description and press Enter — Tedography translates it into search filters using Claude AI and overlays the result onto your current filters, changing only the fields it could identify. Examples: "Show me kept photos of Lori from Hawaii", "Find photos from 2019 with the keyword Nature", "Photos that are still pending review".

The results header shows context: **Search** (ad hoc), **Smart Album: \\<label\\>** (an exact saved Smart Album), or **Search (from Smart Album: \\<label\\>)** (a Smart Album with modified filters).

**Show in Library:** with one or more photos selected in Search results, click **Show in Library** to switch to Albums mode, check the album(s) containing them, and scroll to the first selected photo.`,
};

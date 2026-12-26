import type { HelpTopic } from '../types.js';

export const movingFiles: HelpTopic = {
  slug: 'moving-files',
  title: 'Moving Photos to Another Storage Folder',
  category: 'Organizing',
  order: 5,
  keywords: ['move', 'folder', 'storage', 'move to folder', 'file location', 'original path', 'reorganize', 'relocate', 'rename folder', 'disk'],
  body: `**Move to Folder…** moves the files of the selected photos to another folder in Tedography's photo storage, and updates Tedography to match. It changes only where the files are kept. Albums, dates, keywords, people, ratings and edits stay as they are. To put photos in a different album, use **Move to Album…** instead.

1. Select one or more photos, right-click one and choose **Move to Folder…**.
2. Click through the folders to the one you want. To make a new one, open the folder it belongs in and type a name.
3. Click **Review**. It lists what will move and what can't, and changes nothing.
4. Click **Move**.

**What goes with a photo:** its attached Nikon RAW file, its earlier versions in Display History, linked audio, a Live Photo's movie, and the copy kept from before a rotation. Edited copies and their originals also move together, unless you clear **Keep originals and their edited copies together**.

**Nothing is overwritten or renamed.** A photo stays where it is when:

- It is already in that folder.
- A different file there has the same name. Choose another folder. Upper and lower case count as the same name.
- An identical file is already there. The review says whether that one is a separate photo in Tedography.
- It has been exported from the Edit Queue for PhotoBridge and isn't finished. Import the finished edit first, and tell ChatGPT "Imported" before you move the photo.
- It is a scanned slide. SlideScan finds slides by their folder.

**If a move is interrupted,** for example by a restart, Tedography finishes or undoes it the next time it starts or you move photos. The old folder is kept, even if it is now empty.

To see where a photo is stored, look at **Original Path** in the Inspector.`
};

# Tedography User Manual

Tedography is a personal photo archive and curation system. The primary workflow is:

**Import → Review (New / Pending / Keep / Discard) → Organize → Browse**

---

## Table of Contents

1. [Importing Photos](#1-importing-photos)
2. [Reviewing Photos](#2-reviewing-photos)
   - 2.1 [Photo States](#21-photo-states)
   - 2.2 [Setting Photo State](#22-setting-photo-state)
   - 2.3 [Keyboard Shortcuts](#23-keyboard-shortcuts)
   - 2.4 [Ratings](#24-ratings)
3. [Viewing and Browsing](#3-viewing-and-browsing)
   - 3.1 [Library Browse Modes](#31-library-browse-modes)
   - 3.2 [Viewing Modes](#32-viewing-modes)
   - 3.3 [Selection Behavior](#33-selection-behavior)
   - 3.4 [Timeline Navigation and Thumbnail Size](#34-timeline-navigation-and-thumbnail-size)
   - 3.5 [Albums Mode Options](#35-albums-mode-options)
   - 3.6 [Thumbnail Badges](#36-thumbnail-badges)
   - 3.7 [Slideshow](#37-slideshow)
   - 3.8 [Presentation Mode](#38-presentation-mode)
   - 3.9 [Photo Context Menu](#39-photo-context-menu)
4. [Album Management](#4-album-management)
   - 4.1 [Album Tree Structure](#41-album-tree-structure)
   - 4.2 [Creating Groups and Albums](#42-creating-groups-and-albums)
   - 4.3 [Album Tree Context Menu](#43-album-tree-context-menu)
   - 4.4 [Moving Albums in the Tree](#44-moving-albums-in-the-tree)
   - 4.5 [Album Tree Sort Mode](#45-album-tree-sort-mode)
   - 4.6 [Album Photo Ordering](#46-album-photo-ordering)
   - 4.7 [Show in Album](#47-show-in-album)
5. [Organizing Your Library](#5-organizing-your-library)
   - 5.1 [Keywords](#51-keywords)
   - 5.2 [Smart Albums](#52-smart-albums)
6. [Searching](#6-searching)
   - 6.1 [Search Filters](#61-search-filters)
   - 6.2 [People Search](#62-people-search)
   - 6.3 [Natural Language Search](#63-natural-language-search)
   - 6.4 [Show in Library from Search](#64-show-in-library-from-search)
7. [Photo Adjustments](#7-photo-adjustments)
   - 7.1 [Rotate](#71-rotate)
   - 7.2 [Crop](#72-crop)
   - 7.3 [Set Capture Date](#73-set-capture-date)
8. [Sharing and Printing](#8-sharing-and-printing)
   - 8.1 [Publish to Google Photos](#81-publish-to-google-photos)
   - 8.2 [Print](#82-print)
   - 8.3 [Send to Frame](#83-send-to-frame)
9. [People — Concepts and Browsing](#9-people--concepts-and-browsing)
   - 9.1 [Core Concepts](#91-core-concepts)
   - 9.2 [People in Library](#92-people-in-library)
   - 9.3 [Asset Review Dialog](#93-asset-review-dialog)
   - 9.4 [People Browse](#94-people-browse)
   - 9.5 [Person Detail](#95-person-detail)
10. [People — Review, Quality, and Maintenance](#10-people--review-quality-and-maintenance)
    - 10.1 [People Review Queue](#101-people-review-queue)
    - 10.2 [Scoped People Work](#102-scoped-people-work)
    - 10.3 [Recognition Run Summary](#103-recognition-run-summary)
    - 10.4 [Enrollment and Recognition Quality](#104-enrollment-and-recognition-quality)
    - 10.5 [People Maintenance](#105-people-maintenance)
    - 10.6 [Getting Started with a Large Library](#106-getting-started-with-a-large-library)
11. [Editing Photos](#11-editing-photos)
    - 11.1 [Edit Queue](#111-edit-queue)
    - 11.2 [Edit History](#112-edit-history)
    - 11.3 [Check Edit Queue](#113-check-edit-queue)
    - 11.4 [Editing Scanned Slides](#114-editing-scanned-slides)
    - 11.5 [Photos with a Nikon RAW File](#115-photos-with-a-nikon-raw-file)
12. [Duplicate Management *(not yet available)*](#12-duplicate-management)
13. [Maintenance](#13-maintenance)
    - 13.1 [Maintenance Dialog](#131-maintenance-dialog)
    - 13.2 [Per-Asset Inspector Actions](#132-per-asset-inspector-actions)
14. [Users and Permissions](#14-users-and-permissions)
    - 14.1 [Roles](#141-roles)
    - 14.2 [Logging In and Managing Your Account](#142-logging-in-and-managing-your-account)
    - 14.3 [What Each Role Can Do](#143-what-each-role-can-do)
    - 14.4 [Admin Tools](#144-admin-tools)

---

**Using Help.** The toolbar **?** icon opens Help in a floating window that you can leave open while you work. Drag its title bar to move it and its bottom-right corner to resize it; the browser remembers both. It stays on top of dialogs such as the Edit Queue, so open Help first, then the dialog. You can also drag a dialog by its title bar to move it out from under Help; it opens centered again next time. Keys pressed while working in Help don't act on your photos; click back in the app to use keyboard shortcuts again. Close it with **Close** or **Escape**.

---

## 1. Importing Photos

Photos enter Tedography through the Import dialog. Click the **Import** button (cloud-download icon) in the toolbar to open it.

**Step-by-step:**

**1. Choose a source folder**

The left panel shows your configured storage roots — the top-level directories where your photos live. Click any root to expand it, then navigate into subdirectories to select the folder you want to import from.

**2. Scan the folder**

Click **Scan**. Tedography reads the selected folder and shows you what it found: total files, media files it recognizes, and any files that will be skipped (unsupported formats, already-imported files, etc.).

**3. Assign to an album**

In the right panel, choose where to put the imported photos:
- **No album** — photos are imported without an album assignment
- **Existing album** — pick a destination album from the tree
- **New album** — enter a name; Tedography creates the album under the selected parent group

**4. Register**

Click **Import**. For each photo Tedography:
1. Computes a SHA-256 hash and checks for duplicates
2. Extracts EXIF metadata (capture date/time, camera info, GPS coordinates with reverse-geocoding to city/state/country)
3. Converts HEIC, TIFF and RAW (NEF, DNG, ARW) files to a display JPEG (stored in the derived root)
4. Generates a JPEG thumbnail
5. Creates a record in the database
6. Schedules the People pipeline for the new asset (if enabled)

**5. After import**

Imported photos appear in Library with the state **New** — the starting point of the review workflow. The import dialog shows a results summary (imported / skipped / errors) before you close it.

**Note:** Import only picks up new files. If you have already-imported photos whose source files have changed (e.g. you moved them on disk), use **Maintenance → Reimport** rather than Import.

**Linked audio (LoudPhoto captures):** if a photo sits alongside a matching audio recording and metadata sidecar exported from the LoudPhoto companion app (same base filename, `.m4a` + `.json`), Tedography detects and links them automatically during import — no separate step needed. The audio and sidecar files aren't imported as their own media items; they ride along with the photo. See [3.6 Thumbnail Badges](#36-thumbnail-badges) for how a linked capture is shown.

**Scanned slides with processed display images (SlideScan manifest).** Slides digitized as RAW files (e.g. Sony ARW) can be imported together with processed JPEGs (cropped, straightened, color-corrected) produced by the separate SlideScan tool. Each slide becomes one photo: the RAW file is its original and the processed JPEG is what Tedography shows everywhere.

1. Put the RAW files you're keeping in a storage root, as for any import.
2. In the Import dialog, click **Import from SlideScan Manifest…**.
3. Enter the full path of SlideScan's manifest file, optionally choose an album, and click **Check**. To choose the album, click the album field: open groups as in the Library sidebar, or type part of an album's name to find it. The table lists every entry: *Ready to import*, *Already imported*, *Display changed*, or *Error* with the reason.
4. Click **Import**. Large manifests are processed in batches of 25 with a running count; a batch that fails is retried automatically. If an import stops partway, click **Check** and **Import** again: finished slides are skipped.

What Tedography does and guarantees:

- Each RAW file and display image is matched by **both path and SHA-256**; a matching filename alone is never enough. Display images must be complete JPEGs at least 1,000 px on the long edge.
- The display image is **copied** (never moved) into a hidden `.tedography-display` folder beside the RAW file, and verified after copying. Imported photos don't depend on the SlideScan folder or the manifest afterward. These copies are archival — they can't be recreated from the RAW file — so back them up with your originals. Import's folder scan never lists them.
- **Dates:** the scanning camera's clock is recorded only as evidence ("Scanner Clock Date" in the Inspector). The photo's capture date stays unknown unless the manifest supplies one or you set it with **Set Capture Date**.
- **Camera:** the Inspector shows the scanning camera as **Scanned With**, not **Camera**.
- Re-running a manifest never creates duplicates. If a display image has changed, the entry is reported as *Display changed* and nothing happens unless you check **Replace changed displays**; the old image then moves to the storage root's `Trash` folder.
- **Reimport** and **Rebuild Derived Files** verify the display image and rebuild only the thumbnail; they never regenerate it from the RAW file and never change the photo's date or location. A missing or changed display image is reported as an error — restore it from backup.
- **Rotate** turns the display image, never the RAW file. **Trash** moves both files to the `Trash` folder.
- **Verify** (Maintenance) and `pnpm --filter @tedography/api assets:verify` check each display image's SHA-256, not just that it exists.

To retouch a slide or go back to an earlier version afterward, see [11.4 Editing Scanned Slides](#114-editing-scanned-slides).

---

## 2. Reviewing Photos

### 2.1 Photo States

Every photo in Tedography has one of four states:

| State | Meaning |
|---|---|
| **New** | Freshly imported; not yet reviewed |
| **Pending** | Deferred — you want to decide later |
| **Keep** | Confirmed keeper |
| **Discard** | Rejected — hidden from normal browsing but not deleted |

Photos start as **New**. The review workflow moves them toward **Keep** or **Discard**. **Pending** is a holding state for photos you are not ready to decide on yet. Discarded photos are hidden by default but can be found by searching for the Discard state; the original file is never deleted.

### 2.2 Setting Photo State

With one or more photos selected, use the state buttons in the toolbar (Keep, Pending, Discard, New), the keyboard shortcuts below, or right-click a thumbnail (see [Photo Context Menu](#39-photo-context-menu)). The buttons can be shown as icon-only or with text labels — toggle between the two from **⋯ → Show State Labels / Show Icons Only**.

In **Survey mode** (multi-photo side-by-side view), the state buttons apply to the currently focused photo in the survey, not to the whole selection.

### 2.3 Keyboard Shortcuts

These shortcuts work throughout Library and in Survey and Loupe modes when focus is not in a text field.

**Photo state:**

| Key | Action |
|---|---|
| `s` | Set selected photo to Keep |
| `p` | Set selected photo to Pending |
| `r` | Set selected photo to Discard |
| `Delete` / `Backspace` | Discard (same as `r`; applies to all selected photos if multiple are selected) |
| `u` | Reset selected photo to New |

**Navigation:**

| Key | Context | Action |
|---|---|---|
| `←` `→` `↑` `↓` | Grid | Move selection one cell in that direction |
| `←` `→` | Loupe / Filmstrip | Previous / next photo |
| `Home` | Any | Jump to first visible photo |
| `End` | Any | Jump to last visible photo |
| `Enter` or `Space` | Grid / Loupe | Open the selected photo in the Immersive (full-screen overlay) |
| `Escape` | Immersive open | Close Immersive |
| `Escape` | Survey open | Close Survey |
| `Escape` | Slideshow active | Exit Slideshow |
| `Escape` | Photos selected | Clear selection |
| `Cmd+A` / `Ctrl+A` | Grid | Select all visible photos |

**Immersive overlay navigation:**

| Key | Action |
|---|---|
| `←` `→` | Previous / next photo |
| `s` `p` `r` `u` `Delete` | Same state shortcuts as above |

### 2.4 Ratings

Independent of Photo State, every photo can carry a **0–5 star rating** — a way to rank quality among the photos you've already decided to keep, rather than a triage state.

Set a rating from the Inspector panel: click a star to rate the photo 1–5. Click the currently-set star again to clear the rating back to unrated. There are no keyboard shortcuts for ratings yet — they're set from the Inspector only.

Rated photos can show a small amber badge with the star count on their thumbnail — off by default; enable it from **View Options → Photo Badges → Ratings**. Ratings can be filtered on in Search (**6.1 Search Filters**) and saved as a Smart Album criterion (**5.2 Smart Albums**).

---

## 3. Viewing and Browsing

### 3.1 Library Browse Modes

The Library has three fundamentally different **browse modes**, switchable from **⋯ → Browse Mode** in the toolbar overflow:

**Timeline** (default) — photos are grouped by capture month, displayed in chronological sections with sticky month/year headers. This is the best mode for a broad chronological view of your archive.

**Albums** — shows photos from whichever albums you have checked in the left sidebar. You can check one album or many. Useful for focused work within a specific event or time period.

**Flat** — all currently visible photos in a single unsectioned grid, with no grouping. Useful when you have filters active and just want a plain list.

### 3.2 Viewing Modes

Within whichever browse mode is active, the toolbar lets you switch how photos are displayed:

| Mode | Description |
|---|---|
| **Grid** | Thumbnail grid — the default browsing view |
| **Loupe** | Single photo, full-size, with arrow-key navigation through the visible set |
| **Filmstrip** | Loupe view with a horizontal strip of thumbnails below for quick jumping |
| **Survey** | Side-by-side comparison of selected photos; each photo can be zoomed independently |
| **Slideshow** | Full-screen auto-advancing playback (see [Section 3.7](#37-slideshow)) |

In Grid and Loupe modes the **Inspector** panel on the right shows metadata for the selected photo: filename, capture date, location, album membership, ordering mode, keywords, people, and per-asset action buttons. If the photo has a linked audio recording (see [1. Importing Photos](#1-importing-photos)), the Inspector also shows an **Audio** section with an inline player.

Double-clicking a photo in Grid mode, or pressing `Enter` / `Space`, opens the **Immersive overlay** — a full-screen view of that photo with arrow-key navigation. Press `Escape` to close it.

### 3.3 Selection Behavior

Tedography maintains an ordered list of selected photos.

| Action | Result |
|---|---|
| Single click | Selects that photo only |
| Cmd/Ctrl + click | Adds or removes that photo from the selection |
| Shift + click | Range-selects from the last selected photo to the clicked photo |
| Cmd+A / Ctrl+A | Selects all currently visible photos |
| Long-press (touch) | Enters touch multi-select mode; subsequent taps toggle without needing Cmd/Ctrl |
| Drag across grid | Drag-selects all photos the drag rectangle passes over |
| Right-click | Opens the [Photo Context Menu](#39-photo-context-menu); if the photo isn't already selected, selects it alone first |

When you use Cmd/Ctrl to build a selection incrementally, photos are added in click order. When you use Shift or Cmd+A, the selection follows the current visible display order. Features that use the selection (e.g. the first photo in Loupe mode) use display order, not click order.

### 3.4 Timeline Navigation and Thumbnail Size

In **Timeline** browse mode, the left sidebar shows a year/month navigator. Each year can be expanded to reveal its months. Click any month entry to scroll the main grid to that section.

**Thumbnail size** is adjustable in Timeline and Albums modes. Open **⋯ → Thumbnail Size** and choose a size level. The setting persists across sessions.

### 3.5 Albums Mode Options

When in **Albums** browse mode with one or more albums checked:

**Presentation** — from **⋯ → Albums Presentation** (or equivalent in the overflow) you can choose:
- **Merged** — all selected albums shown as a single combined grid, sorted by the album ordering rules
- **Grouped by Album** — each checked album appears as its own section with a header showing the album name and photo count

**Album tree sort mode** — controls the order of albums in the left sidebar tree. Choose from **⋯ → Album Sort**:
- **Custom** — the manually assigned order (set via Reorder Up / Down in the context menu)
- **Name** — alphabetical by album name
- **Month/Name** — alphabetical treating names that start with month numbers numerically first

### 3.6 Thumbnail Badges

Photo thumbnails in the grid can show small status badges. The visible badges are:

| Badge | Meaning |
|---|---|
| State badge | Small colored indicator showing Keep (green), Discard (red), or Pending (blue). New photos show no badge. |
| Has Keywords badge | Slate `#` icon — the photo has one or more keywords assigned (hover for the count). Off by default. |
| Keyword Status badge | Tag icon showing the photo's keyword *review* status, set by hand from the Inspector's Keywords **⋯** button: gray = Not started, amber = In progress, green = Complete. Photos with no status show no badge, even if they have keywords — use the Has Keywords badge for that. |
| Edit Queue badge | Photo is currently in the (human) Edit Queue — awaiting export/editing |
| Edited import badge | This photo was imported via the Edit Queue as an `_edited` file |
| Has edited version badge | Shown on an original that has one or more edited versions imported from the Edit Queue |
| Edit method badge | Shown alongside the Edited import / Has edited version badges — a sparkle icon for AI-edited, a brush icon for manually edited (Lightroom, Photoshop, etc.); see [11.1 Edit Queue](#111-edit-queue) |
| Rating badge | Amber badge showing the star count (1-5) for any rated photo; see 2.4 Ratings |
| People badge | Photo has confirmed people data |
| Linked audio badge | Orange speaker icon — this photo has a linked audio recording (a LoudPhoto capture). Always shown when present; not one of the toggleable badges. |

Badges can be toggled on or off individually from the toolbar overflow menu under **Badges** (the linked audio badge is always on when applicable and isn't part of this toggle list).

### 3.7 Slideshow

Slideshow plays photos full-screen with auto-advance. Start it from **⋯ → Slideshow**. If photos are selected, the slideshow plays the selection; otherwise it plays all visible photos.

| Control | Description |
|---|---|
| Play / Pause | Start or pause playback |
| Next / Previous | Move one photo forward or back |
| Skip to first / last | Jump to the beginning or end |
| Adjustable speed | Time per slide (e.g. 2s, 5s, 10s) |
| Loop toggle | Loop continuously or stop at the end |
| Shuffle | Play in random order |
| Info overlay | Shows title, date, location, people, keywords; fades in on hover |
| Progress bar | Position in the slideshow |

**Keyboard shortcuts during slideshow:**

| Key | Action |
|---|---|
| `Space` | Pause / resume |
| `←` `→` | Previous / next |
| `Home` / `End` | First / last |
| `F` | Toggle browser fullscreen |
| `S` | Toggle shuffle |
| `Escape` | Exit slideshow |

Originals are never modified. **Planned for a future release:** transitions (fade, crossfade, Ken Burns), background music, export to video, screensaver mode.

### 3.8 Presentation Mode

**Presentation** is a separate second-window mode designed for displaying photos on an external screen (e.g. a TV). Open it from **⋯ → Present**. A new popup window opens at `/present`.

Drag the presentation window to your TV or external display, then make it fullscreen. As you navigate photos in the main Library window, the presentation window updates automatically to show the currently selected photo. This lets you control what's shown on the big screen from your laptop without the audience seeing your browser UI.

The two windows stay connected via a browser BroadcastChannel — no server round-trips required. Closing the presentation window or the main window ends the connection.

### 3.9 Photo Context Menu

Right-click (or Ctrl+click on a Mac) a thumbnail in Grid mode, the photo in Loupe mode, a thumbnail in the filmstrip, or the photo in the full-screen Immersive view to open a context menu of actions. Most of these are also available from the toolbar or the **⋯** menu; rotate and crop are available only here.

**What the menu applies to (Grid mode):**
- Right-clicking a photo that's already part of the selection applies the menu to the **whole selection**.
- Right-clicking a photo outside the selection selects **that photo alone** first, then opens the menu for it.

| Item | Action |
|---|---|
| Keep / Discard / Pending / New | Sets the photo state of every selected photo |
| Move to Trash | Moves the selection to Trash and permanently deletes their Tedography records. Only shown when **⋯ → Show Trash Icon** is on; there's no confirmation, same as the toolbar icon |
| Move to Album… | Opens the Move to Album dialog |
| Add to Edit Queue… | Opens the Add to Edit Queue dialog (maintenance roles only; disabled if every selected photo is already queued) |
| Set Capture Date… | Opens the [Set Capture Date](#73-set-capture-date) dialog |
| Set Location… | Opens the Set Location dialog |
| Rotate Counterclockwise / Rotate 180° / Rotate Clockwise | [Rotates](#71-rotate) every selected photo |
| Crop in Preview | Opens the photo in macOS Preview to [crop](#72-crop) it (exactly one photo selected) |

Items your role can't use (or that you don't have write access to in the current album) appear grayed out, with a tooltip explaining why.

**In Loupe mode**, the menu mirrors the toolbar's Loupe behavior: Keep / Discard / Pending / New and Move to Trash apply to the photo on screen, while the other items apply to the selection (which is just the photo on screen unless you entered Loupe with several photos selected). Right-clicking a filmstrip thumbnail in Loupe first shows that photo, then opens the menu for it.

**In the full-screen Immersive view**, the menu works the same way as in Loupe: it acts on the photo on screen (or, for state and Trash, on that photo while the other items cover the whole set if you opened Immersive with several photos selected). **Crop in Preview** isn't offered here, because Preview would open outside the fullscreen space; exit Immersive to crop. Pressing Escape exits fullscreen and closes the menu along with it.

Close the menu without choosing anything by clicking elsewhere, pressing **Escape** (or any other key), or scrolling.

**On touch devices**, long-press the photo in Loupe mode or in the Immersive view to open the menu. In Grid mode long-press still enters touch multi-select mode instead, so the menu isn't available there.

---

## 4. Album Management

### 4.1 Album Tree Structure

The album tree is hierarchical:
- **Groups** are folders that contain albums or other groups. Assets cannot be directly placed in a group.
- **Albums** are leaf nodes that hold photos.

Photos belong to albums, not groups. Groups exist only to organize the tree.

### 4.2 Creating Groups and Albums

**From the toolbar** (when in Library → Albums mode):
- **New Group** — creates a top-level group, or a child group under the currently selected tree node
- **New Album** — creates an album under the currently selected group

**From the album tree context menu** (right-click any node):
- **Create Child Album** — creates an album directly under the right-clicked group
- **Create Top-Level Group** — creates a new root-level group

When importing photos you can also create a new album inline in the Import dialog without leaving it.

### 4.3 Album Tree Context Menu

Right-clicking any album tree node opens a context menu with:

| Action | Description |
|---|---|
| Rename | Edit the album or group label inline |
| Delete | Delete the node; albums must be empty before they can be deleted |
| Move… | Open the Move dialog to reposition this node elsewhere in the tree |
| Reorder Up / Down | Move this node one position within its parent |
| Set Child Order Mode | Set how children of this group are sorted (Custom, Name, NumericThenName) |
| Import Photos Here | Open the Import dialog pre-targeted to this album |
| Manage Writers… | (Admin only) Grant or revoke per-album write access for Limited users |

**Child order modes for groups:**
- **Custom** — children stay in the order you set with Reorder Up / Down
- **Name** — alphabetical by label
- **NumericThenName** — entries that start with numbers sort first numerically, then alphabetically

### 4.4 Moving Albums in the Tree

Right-click a node and choose **Move…** to open the Move dialog. Select the destination parent group (or root level) and confirm. The node and all its contents move to the new location.

You can also reorder siblings within a group using **Reorder Up** and **Reorder Down** from the context menu (when the group's child order mode is Custom).

### 4.5 Album Tree Sort Mode

The left sidebar tree itself can be sorted differently from the child-order-mode of individual groups. Choose from **⋯ → Album Sort** in the toolbar overflow:
- **Custom** — manual order as set in the tree
- **Name** — alphabetical
- **Month/Name** — numeric-month-first, then alphabetical

This affects only the sidebar display order; it does not change where photos appear in the grid.

### 4.6 Album Photo Ordering

Albums use a single interleaved timeline:

- Photos with a capture date sort **chronologically** by default.
- Any photo can be **manually placed** anywhere in the album — including between two dated photos — and it holds that position. Undated photos you haven't placed appear at the end.

When exactly one album is checked and one photo is selected, the Inspector shows the current ordering mode (`Capture Time`, `Manual`, or `Manual (No Capture Time)`), and its Advanced section shows the capture date's provenance (where the date came from, the camera, the date in the file, and the marked-wrong flag).

**Drag and drop** (the primary way to reorder; requires exactly one checked album):
- Drag any thumbnail and drop it onto any other. A blue bar on the target's left or right edge shows whether it lands before or after it. Dropping is what converts a photo to manual placement — no mode switch needed first.
- **Drag a multi-selection as a block**: select several photos, drag any of them, and the whole selection lands together in display order.

**⋯ → Order in Album** (works on multi-selections):
- **Use Manual Order** — pins the selected photos at their current positions (nothing visibly moves).
- **Use Capture Time** — returns the selection to chronological ordering.
- **Arrange by Filename** — reorders the selection by filename sequence (numeric-aware; `(n)` download suffixes group as separate rolls) and keeps it where the selection starts. The roll workflow: select a roll → Arrange by Filename → drag the block into position.
- Move to Top / Up / Down / Bottom — single-photo nudges across the whole album.

**Capture-date trust** (⋯ menu, next to Set Capture Date…):
- **Mark Capture Date Wrong / Correct** — flags the selection's dates as inaccurate (e.g. a camera with a wrong clock) without changing them. Flagged photos count as "suspect" in the ordering badge.

**Ordering badge** (off by default; View badges → Ordering): an amber `!` marks photos with suspect capture dates (weak EXIF pedigree, changed after import, or marked wrong); a blue pin marks photos manually placed in the checked album.

Ordering is album-specific. The same photo can use capture-time in one album and manual placement in another.

### 4.7 Show in Album

When one photo is selected in Library and that photo belongs to an album, the Inspector shows a **Show in Album** link. Clicking it navigates to Albums mode with that album checked and scrolls the grid to the selected photo. Useful for quickly finding where a photo lives in your album tree after navigating to it from Search or a Smart Album.

---

## 5. Organizing Your Library

### 5.1 Keywords

Keywords are descriptive metadata attached to photos, separate from albums. A photo can belong to any album and simultaneously have any number of keywords.

Keywords are hierarchical. Examples:
- `People / Lori`
- `Nature / Flowers`
- `Places / Hawaii`
- `Activities / Hiking`

Searching for a parent keyword (e.g. `Nature`) returns all photos tagged with that keyword or any of its children (`Nature / Flowers`, `Nature / Gardens`, etc.).

**Managing the keyword hierarchy:**

Open **Maintenance → Keyword Hierarchy** to:

- Create a root keyword (top-level category)
- Create a child keyword under a selected keyword
- Rename a keyword — the same ID is preserved and all existing assignments update automatically
- Reparent a keyword — move it under a different parent, or clear its parent to make it a root keyword

Keyword names are globally unique (case-insensitive, whitespace-normalized). You cannot have two different keywords with the same label in different branches.

**Assigning keywords to photos:**

Select one or more photos, then use the **Keywords** section in the Inspector.

- Existing keywords are shown as chips. Click **×** on a chip to remove it.
- Use the **Add Keywords** field to search for and add existing keywords, or type a new name to create one inline. Inline-created keywords are root keywords; reparent them in Maintenance if needed.

When **multiple photos** are selected:
- Only keywords common to all selected photos are shown.
- Adding a keyword applies it to all selected photos.
- Removing a shown keyword removes it from all selected photos.

The Inspector also shows a **Recent Keywords** section — up to 8 keywords you have most recently assigned, shown as clickable chips for fast re-use. Recent keywords are stored locally in your browser.

**Keyword search is hierarchy-aware:**
- Searching for a leaf keyword matches only that keyword.
- Searching for a parent keyword matches that parent and all its descendants.

### 5.2 Smart Albums

Smart Albums are saved searches that reopen a filtered result set with one click.

**Supported filters:**
- Keyword (one)
- Photo state (one)
- Year group (one)
- People
- Capture dates
- Location
- Rating (at least N stars)

**Creating a Smart Album:**
1. Open **Search** and set the filters you want to save.
2. Click **Save as Smart Album**.

**What can't be saved:** the RAW File and PhotoBridge filters, a filename pattern, albums, the Edit Queue filters, reviewable faces, **Has keywords**, **Has confirmed people**, excluded keywords, or more than one keyword or photo state. While any of these is set in Search, **Save as Smart Album** is unavailable.

**Sub-keywords:** a Smart Album remembers whether its keyword includes sub-keywords (**+desc** on the keyword in Search). Smart Albums saved before this was added match only the keyword itself; to change one, tick **Include sub-keywords** in **Maintenance → Smart Albums** and save.

**Managing Smart Albums:**
Open **Maintenance → Smart Albums** to rename, edit, open, or delete any Smart Album.

When a Smart Album is active in Search, the header shows **Smart Album: \<label\>**. If you modify the filters, it changes to **Search (from Smart Album: \<label\>)** — your view has diverged. Use **Exit Smart Album** to return to ordinary search.

Photos are not stored in a Smart Album — it is a saved filter, not a manual album.

---

## 6. Searching

### 6.1 Search Filters

Open **Search** from the top navigation. Available filters:

- **Photo state** — New, Pending, Keep, Discard (select one or more)
- **Album** — one or more albums from the album tree
- **Keyword** — one keyword (hierarchy-aware: parent matches all descendants)
- **People** — one or more confirmed people, with Any or All matching
- **Date range** — From and/or To (capture date)
- **Capture date availability** — filter to photos with a capture date, photos without, or either
- **Edit Queue filters** — five independent filters, each set to Any / Yes / No, combined with a **Match: AND / OR** toggle:
  - **Is manually edited import** — this photo was imported as a manually edited version (Lightroom, Photoshop, etc.)
  - **Is AI edited import** — this photo was imported as an AI-edited version
  - **Has manually edited version** — this original has at least one manually edited version imported from the Edit Queue
  - **Has AI edited version** — this original has at least one AI-edited version imported from the Edit Queue
  - **In edit queue** — photo is currently queued in the Edit Queue

  Set Match to **OR** to combine filters (e.g. "Is manually edited import" + "Is AI edited import" with OR finds any edited import regardless of method); leave it on **AND** (the default) to require all the filters you've set.
- **Rating** — at least N stars (0 = off, no minimum)
- **RAW File** — finds photos by their Nikon RAW file (NEF):
  - **Has a NEF** — imported or attached
  - **Imported NEF** — the photo came in as a NEF
  - **Attached NEF** — the photo has a NEF attached to it
  - **No NEF (could take one)** — photos without a NEF that one could be attached to; leaves out slides, videos, and HEIC, ARW and DNG photos

  A search that uses this filter can't be saved as a Smart Album.
- **PhotoBridge** — finds photos by whether ChatGPT has edited them through PhotoBridge. It goes by the same information as the two PhotoBridge badges, even if you've turned those off:
  - **Edited** — photos that show a picture finished with PhotoBridge, and the originals of edits that are photos of their own
  - **Waiting** — exported photos and prepared slides that aren't finished yet
  - **Not edited** — photos that are neither; leaves out videos

  Set **RAW File** to **Has a NEF** and **PhotoBridge** to **Not edited** to see which Nikon photos are left to send. A photo leaves the results once you send it. This filter can't be saved in a Smart Album either.
- **Filename pattern** — a case-insensitive regular expression matched anywhere in the filename. Use `|` for OR: `429|182` finds filenames containing either number; `-(429|182)\.` matches only those exact numbers before the extension.

  To find a file type, end the pattern with the extension: `\.arw$` (Sony RAW), `\.dng$` (Adobe DNG), `\.tiff?$` (TIFF), `\.heic$` (HEIC). For Nikon RAW files use the **RAW File** menu instead: `\.nef$` finds only imported NEFs, because a photo with an attached NEF keeps its own filename.
- **Publication status**

**Capture date availability** is especially useful for finding undated photos that may need their date set manually. The three options are:
- **Dated only** — show only photos that have a capture date (default)
- **Undated only** — show only photos with no capture date
- **Dated or undated** — show all photos regardless of date

When a keyword filter is active, a **Keyword: …** chip appears above the results. Clear it with the chip's remove control or **Clear Keyword**.

The results header shows context:
- **Search** — ordinary ad hoc search
- **Smart Album: \<label\>** — an exact saved Smart Album
- **Search (from Smart Album: \<label\>)** — a search derived from a Smart Album with modified filters

### 6.2 People Search

The **People** section in Search lets you find photos by confirmed person data and face-review state.

| Filter | What it finds |
|---|---|
| Has person | Photos where one selected person is confirmed |
| Has any of these people | At least one of the selected people is confirmed (Match: Any) |
| Has all of these people | Every selected person is confirmed in the same photo (Match: All) |
| Has no confirmed people | Photos with no confirmed people data yet |
| Has reviewable faces | Photos that still have unresolved face detections needing review |

**Examples:**
- *Show me photos with Lori* — select Lori
- *Show me Ted and Lori together* — select both, set Match: All
- *Show me photos that still need people review* — enable Has reviewable faces

### 6.3 Natural Language Search

The Search panel includes a natural language input at the top. Type a plain-English description and press Enter. Tedography translates the query into search filters using Claude AI and overlays the result onto your current filters — only the fields Claude could identify in your query are changed.

Examples:
- *Show me kept photos of Lori from Hawaii*
- *Find photos from 2019 with the keyword Nature*
- *Photos that are still pending review*

### 6.4 Show in Library from Search

When you have one or more photos selected in Search results, the toolbar shows a **Show in Library** button (library/album icon). Clicking it:

1. Switches to Library → Albums mode
2. Checks the album(s) that contain the selected photos
3. Scrolls to the first selected photo

This is useful for finding out where a search result lives in your album tree, or for doing album-context work (like reordering) on a photo you found via search.

---

## 7. Photo Adjustments

### 7.1 Rotate

Select one or more photos, right-click one of them (in Grid or Loupe mode, or in the filmstrip), and choose a rotation from the [Photo Context Menu](#39-photo-context-menu). Three options are available:

- **Rotate Clockwise** — 90° clockwise
- **Rotate Counterclockwise** — 90° counterclockwise
- **Rotate 180°** — flip upside down

Rotation is a non-destructive metadata operation — the original file is updated in-place and derived files (display JPEG and thumbnail) are regenerated. Multiple selected photos are all rotated simultaneously. For a scanned slide imported with a processed display image (see [1. Importing Photos](#1-importing-photos)), rotation turns that display image instead; the RAW original is never changed.

### 7.2 Crop

Crop is available when exactly one photo is selected: right-click it (in Grid or Loupe mode, or in the filmstrip) and choose **Crop in Preview** from the [Photo Context Menu](#39-photo-context-menu). This opens the photo's source file in **macOS Preview**.

Make your crop in Preview and save the file (`Cmd+S`). Tedography watches the file for changes. When it detects the save, it updates the asset's stored file and regenerates the display JPEG and thumbnail automatically. Close Preview when you are done.

**Important:** Crop modifies the original source file on disk. It is a destructive operation. Tedography does not keep a copy of the pre-crop original unless you export one beforehand via the Edit Queue.

### 7.3 Set Capture Date

If a photo has a missing or incorrect capture date, you can set it manually. Select one or more photos and choose **⋯ → Set Capture Date…**.

In the dialog you can:
- Enter a date and time to assign as the capture date
- Clear the capture date entirely

Setting a capture date affects how the photo appears in Timeline mode and how album ordering works for that photo. The change is written to the database; the original file's EXIF data is not modified.

---

## 8. Sharing and Printing

### 8.1 Publish to Google Photos

Click the **Publish** button in the toolbar (or **⋯ → Publish to Google Photos**) to upload photos to a new Google Photos album.

**Steps:**

1. **Connect** — on first use, click **Connect Google Photos…** and sign in. On Google's permission screen, tick the Google Photos box (or **Select all**); without it, nothing can be uploaded. If that permission is missing, or your sign-in has expired or was revoked, the dialog says so and asks you to connect again.
2. **Configure the upload:**
   - **Album title** — the name for the new Google Photos album
   - **Source** — upload the current selection, or all photos in the current view
   - **Upload version** — Original file (HEIC originals fall back to the display JPEG when the original cannot be uploaded), or Display JPEG (always converts to JPEG)
3. Click **Publish**. Tedography uploads the photos and creates the album.

To share the resulting album, open it in Google Photos and use the Share button there — Tedography does not manage sharing links directly.

### 8.2 Print

Click the **Print** button in the toolbar (or **⋯ → Print**) with one or more photos selected.

**Steps:**

1. **Choose a print provider** — select a provider from the list.
2. **Configure defaults** — set the default size, finish, and quantity that apply to all photos in this order.
3. **Per-photo adjustments** — each photo is listed with its own size/finish/quantity controls. You can also set a crop mode for each photo (fill vs. fit).
4. **Review and order** — click **Order** to export the photos to the print provider, or **Go to Crop** if you want to adjust crops before ordering.

The Print feature is subject to role-based permissions. Limited users can print only in albums where they have been granted write access.

**Note:** A photo's linked audio (see [1. Importing Photos](#1-importing-photos)) is not currently included in Google Photos publishing, prints, or Slideshow playback — it plays only from the Inspector's Audio section.

### 8.3 Send to Frame

**Tedography Frame** is a separate Mac app that plays a show on an external monitor, like a digital picture frame. It plays on its own, even when Tedography is stopped. Unless you send links, it keeps its own copies of the photos, so the photo drive can be unplugged too.

1. Open an album, or select two or more photos. With fewer than two selected, everything in the current view is sent, in the order shown.
2. Choose **⋯ → Send to Frame…**.
3. Set the show's name, the time per photo, whether to shuffle, and whether to **send copies** or **send links**. The last settings you used are remembered.
4. Click **Send**. When the show is ready, Tedography Frame opens and starts the show, and the dialog closes after 3 seconds. If something went wrong, it stays open and says what.
5. Shows play full screen on the other monitor, and their controls are in Tedography Frame's window on the main one. If you have more than one other monitor, choose which with **Play on** there.

To play a show you sent before, choose **Play an earlier show** in the same dialog. Nothing is sent again.

**⋯ → Frame Shows** lists every show, to **Play**, **Edit**, **Rename** or **Delete**. Deleted shows go to the Mac's Trash.

**To add photos to a show,** select them, choose **⋯ → Add to Show…**, pick the show and click **Add**. They go at the end. Photos already in the show are skipped.

**To change a show's photos,** click **Edit** in Frame Shows. Nothing changes until you click **Save**; **Undo Changes** goes back to the saved show.

- **Reorder:** drag photos, or use **Earlier**, **Later**, **To Start** and **To End**. Hold Shift or ⌘ to select several.
- **Remove:** select photos and click **Remove**, or press Delete. This only takes them out of the show.
- **Refresh:** brings photos and their captions up to date after you've changed them in Tedography, and finds linked photos that have moved. It refreshes the selected photos, or all of them if none are selected.
- **Copies or links:** switch the whole show from one to the other.

If the show is playing, it changes at the next screen.

- **Same name:** a new show can't have the name of an existing one. To change a show, edit it in **Frame Shows**.
- **Monitor disconnected:** a full-screen show pauses, and continues when the monitor is back. To use a different monitor, choose it with **Play on**.
- **Copies or links:** copies use about 2 MB per photo. Links use almost no space and send much faster, but the show plays only while the photo drive is connected. If the drive is disconnected, the show pauses, says which drive it needs, and continues when it's back.
- **Changes while watching**, such as the time per photo, captions or layouts, are remembered for that show.
- **Later edits:** after changing a show's photos in Tedography, refresh them: **Frame Shows → Edit → Refresh All → Save**. Until then, a copy stays as it was. A linked photo may show the change, show the old version, or be missing, depending on the photo and the change. Missing photos are skipped, and the app's controls say how many there are.
- **Older shows:** copies sent before January 2027 can be reordered and removed, but not refreshed or changed to links. To update one, remove it and add it again.
- **Videos** are skipped, and the dialog says how many.
- **Captions** (date and place) appear at the bottom left of each photo. They fade after about 8 seconds, or stay for the photo's whole time if that's 5 seconds or less. To turn them on or off during a show, press `C` or use the captions button. **Show captions** in the dialog sets how the show starts. Shows sent before January 2027 have captions only if they were sent with them.
- **Your originals** are only read, and deleting a show never deletes them. Copies are JPEGs of the versions you see in Tedography, without GPS or other hidden details.

The menu items appear when `TEDOGRAPHY_FRAME_LIBRARY` is set in `apps/api/.env` to Tedography Frame's folder of shows, `/Users/<you>/Library/Application Support/Tedography Frame/Shows`, and your role can import photos. Tedography Frame must be on the Mac that runs the Tedography API.

---

## 9. People — Concepts and Browsing

### 9.1 Core Concepts

Tedography uses three related but distinct concepts for People:

**Confirmed face detection** — a specific detected face in a specific photo has been reviewed and confirmed as belonging to a person. This is the atomic unit of people data.

**Example face** — a confirmed face that is also being used as a reference to improve future recognition. Not every confirmed face needs to become an example.

**Asset people** (`mediaAsset.people`) — the confirmed people list for a whole photo, derived from confirmed detections. This is the trusted result used by Search and the Inspector.

The key rule: **confirmed = trusted; reviewable = still needs work.** Only confirmed data flows into search results and the Inspector's people list.

### 9.2 People in Library

When one photo is selected in **Library**, the Inspector shows a **People** section with:
- Number of face detections
- Number of reviewable (unresolved) faces
- Confirmed people names

From the Inspector you can:
- Click **Review Faces** to open the asset review dialog without leaving Library
- Click **Open Full People Review** to go to the standalone review queue filtered to that asset

The top toolbar in Library also supports:
- **Run People Recognition** — run face detection and matching on the current selection
- **People Scope** — open scoped people tools for the current selection or checked album

### 9.3 Asset Review Dialog

From Library, clicking **Review Faces** opens an in-context review dialog for the selected photo.

**Actions available per face:**
- Confirm suggested/current person
- Reject a wrong suggestion
- Assign to an existing person
- Create a new person and assign
- Ignore a face
- Add a confirmed face as an example

**Optional face boxes:** Enable **Show Face Boxes** to overlay colored bounding boxes on the source image. The box for the currently selected review card is highlighted. Clicking a box selects its review card. Colors indicate status: Confirmed, Suggested, Auto Matched, Unmatched, Rejected, Ignored.

Use the in-context dialog for one-photo review while staying in Library. Use the **standalone People Review page** when you want to work through many photos at once.

### 9.4 People Browse

The People browse page at `/people` shows a card for every known person with:
- Display name
- Confirmed photo count
- Representative thumbnail (or a placeholder initial)
- Last-seen date
- "Needs review" badge when related faces still need work
- Hidden / archived badges when applicable

**Sort and filter options:**
- Search by name
- Sort: alphabetical, most photos, most recently seen, needs review
- Show or hide archived people
- Show or hide hidden people

Clicking **View Photos** on a person card opens the main app in Search with that person applied as a People filter.

### 9.5 Person Detail

Each person has a detail page at `/people/:personId`. Reach it by clicking any person card in People Browse.

**The page shows:**
- Display name, representative image, confirmed photo count, last-seen date
- Review-needed count (unresolved faces still associated with this person)
- A grid of confirmed photos
- An example-face strip
- Enrollment status: `Not enrolled`, `Enrolled: N examples`, or `Enrolled: N examples (thin set)`

**Actions available:**
- **View In Search** — opens Search filtered to this person
- **Review Related Faces** — opens People Review filtered to this person
- Rename display name
- Hide / unhide
- Archive / unarchive
- Remove an example face
- Add a confirmed face as an example
- Remove a confirmed face from this person
- Reassign a confirmed face to another person
- **Split Selected Faces** — move a subset of confirmed faces to a different person (see [Section 10.5](#105-people-maintenance))
- **Merge Person** — merge this person record into another (see [Section 10.5](#105-people-maintenance))
- **Reprocess Related Assets** — re-run recognition on a bounded set of recent confirmed assets for this person

---

## 10. People — Review, Quality, and Maintenance

### 10.1 People Review Queue

The standalone People Review page at `/people/review` is a queue-based workbench for reviewing many face detections at once.

**Each review card shows:**
- Face crop preview and source asset thumbnail
- Detection status (suggested, auto-matched, unmatched, confirmed, rejected, ignored)
- Suggested person and confidence
- Assigned person if already confirmed
- Current derived `mediaAsset.people` for that asset

**Actions per card:**
- Confirm, reject, ignore
- Assign to an existing person
- Create a new person and assign
- Add confirmed face as an example (enroll)

**Keyboard shortcuts** (when focus is not in a text field):

| Key | Action |
|---|---|
| J or ↓ | Next face |
| K or ↑ | Previous face |
| C | Confirm current face |
| X | Reject current face |
| I | Ignore current face |
| A | Focus the assign-existing picker |
| N | Focus the create-new-person input |

**Batch actions:**
- Check one or more cards (or use **Select All Visible**)
- Use the batch bar to **Confirm Selected**, **Reject Selected**, or **Ignore Selected**

**Queue controls:**
- Status filters: suggested, auto-matched, unmatched, confirmed, rejected, ignored
- Sort: newest first, highest confidence, lowest confidence, filename, asset ID
- Person filter within the current queue
- Auto-advance after action (optional)

### 10.2 Scoped People Work

Rather than processing your entire library at once, use **People Scope** to work on a manageable subset.

**Available scopes:**
- Current Library selection
- Checked album(s) in Library Albums mode
- Current Search results
- Search date-range scope (when From and/or To are set)

**To start scoped work:**
1. In Library, select assets — or switch to Albums mode and check albums — or go to Search and set filters.
2. Click **People Scope** in the toolbar.
3. The dialog shows: scope type, scope label, asset count, confirmed people count, reviewable faces count.
4. Choose an action:
   - **Run People Recognition** — detect and match faces for the scope
   - **Reprocess People Recognition** — re-run recognition on already-processed assets
   - **Review Faces In Scope** — open People Review filtered to this scope

For large scopes, the dialog asks for confirmation before processing.

### 10.3 Recognition Run Summary

After **Run People Recognition** or **Reprocess People Recognition** completes, Tedography shows a **People Recognition Run Summary** dialog.

| Bucket | Meaning |
|---|---|
| Assets processed | Recognition ran and completed |
| Faces detected | At least one face found |
| Suggested matches | At least one face needing human review |
| Confirmed people | At least one already-confirmed face |
| Unmatched faces | At least one face detected but not matched to anyone |
| Ignored faces | At least one face filtered out (too small, low quality, etc.) |
| No faces detected | Engine ran and found zero faces |
| Failed | Recognition threw an error (shown in red) |
| Not processed | Engine skipped (already processed, force not set) |

"No faces detected" ≠ "Not processed" — the former means the engine ran and found nothing; the latter means it did not run at all.

**Action buttons:**
- **Review Suggested Matches (n)** — go to People Review for suggested-match assets
- **Review Unmatched Faces (n)** — go to People Review for unmatched-face assets
- **Review Ignored Faces (n)** — go to People Review for ignored-face assets
- **Show No-Face Assets (n)** — select no-face assets in the current grid
- **Show Failed Assets (n)** — select failed assets in the current grid
- **Return to Album** — dismiss

The summary persists across navigation. If you click **Review Suggested Matches** and return to Library, the summary reappears. It is cleared only when explicitly dismissed.

### 10.4 Enrollment and Recognition Quality

Every confirmed face *can* be promoted to an **example face** that the recognition engine uses to improve future matching.

**Enrollment status on Person Detail:**
- `Not enrolled` — no example faces yet
- `Enrolled: N examples` — actively used examples
- `Enrolled: N examples (thin set)` — very few active examples

**Adding an example:**
1. Confirm a face as belonging to a person.
2. Click **Add As Example** (available in People Review, the asset review dialog, and Person Detail).
3. The action is idempotent — clicking the same confirmed face multiple times does not create duplicates.

**Removing a bad example:**
From Person Detail, click the remove control on an example face. This removes it from recognition enrollment but does not erase the original confirmed detection.

**Reprocessing after example changes:**
Use **Reprocess Related Assets** on Person Detail to re-run recognition on a bounded set of recent confirmed assets. This is intentionally scoped — it is not a full-library reprocess.

### 10.5 People Maintenance

#### Merge Duplicate People

Use **Merge Person** on Person Detail when two person records represent the same real person.

- The target person survives.
- Confirmed detections from the source are reassigned to the target.
- Example faces from the source are moved to the target when possible.
- The source person is hidden and archived (not deleted).

#### Split Person

Use **Split Selected Faces** on Person Detail when a person record is mostly correct but some confirmed faces belong to a different person.

1. In **Confirmed Faces**, check the faces you want to move.
2. Click **Split Selected Faces**.
3. Choose an existing destination person or enter a new person name.
4. Confirm.

#### Reassign or Remove a Confirmed Face

Individual confirmed faces on Person Detail support:
- **Reassign** — move this face to another person
- **Remove from Person** — remove the confirmation (updates the asset's derived people list)
- **Add as Example** — promote to an example face

### 10.6 Getting Started with a Large Library

Work in small, inspectable chunks — do not run People recognition across thousands of photos in one pass.

**Good starting scopes:** one small album, one trip, one year/month date range.

**Recommended first pass:**
1. Pick a small familiar scope. Use **People Scope**.
2. Run **Run People Recognition**.
3. Open **Review Faces In Scope**.
4. Confirm only people you are confident about.
5. For important people, add a few clean confirmed faces as examples (sharp, front-facing, well-lit).
6. Reject wrong suggestions. Ignore non-useful faces.

**After each chunk:**
- In Search, filter by a person and spot-check that returned photos really contain them.
- Use **Has no confirmed people** to find photos that may still need processing.
- Use **Has reviewable faces** to find photos with unresolved detections.
- On Person Detail, check example faces before reprocessing more assets.

**Hide vs. Archive:**
- **Hidden** — excluded from normal People Browse unless "Show hidden people" is enabled.
- **Archived** — treated as inactive in People Browse unless "Show archived people" is enabled.

Neither deletes the person or removes them from confirmed photos.

---

## 11. Editing Photos

The Lightroom Classic and Photoshop workflow, from export to cleanup, is described in the [External Editing guide](EXTERNAL_EDITING.md). It also appears in the app's Help under **External Editing**.

### 11.1 Edit Queue

The Edit Queue exports original photos to an external folder so you can edit them in any tool — a traditional editor (Lightroom, Photoshop, etc.) or an AI tool — then imports the results back into Tedography. Imported files inherit key metadata from their source. There's no limit on how many edited versions an original can have — for example, several manual edits and several AI edits can all coexist. Note that the thumbnail badge only shows one indicator per method (Manual / AI) regardless of how many versions of that method exist; to see the actual count, use Search or browse the album.

**Setup:** add to `apps/api/.env`:
```
TEDOGRAPHY_EDIT_PATH=/absolute/path/to/your/edit/folder
```
This folder holds `manifest.json` and `notes.txt` and is created automatically. Optionally separate where originals are exported to and where finished edits are imported from (for example when Lightroom watches one folder and you export finished TIFFs to another):
```
TEDOGRAPHY_EDIT_EXPORT_PATH=/absolute/path/to/Edit/Active Edits
TEDOGRAPHY_EDIT_RETURN_PATH=/absolute/path/to/Edit/Exported TIFFs
```
Set both or neither. With neither set, exports, finished edits and the manifest all share `TEDOGRAPHY_EDIT_PATH` (the original single-folder layout). The export and Exported TIFFs folders must be separate from each other (neither inside the other), must not contain the manifest folder, and must not overlap your storage roots, derived folder or unrotated folder — otherwise Tedography reports a configuration error and refuses to export, import or delete anything. Restart the API after editing `.env`.

**What Tedography does and doesn't touch.** Tedography only ever *adds* files to the export folder (and never overwrites). It never deletes, renames or modifies anything in the export folder or in any subfolder — Lightroom catalogs, `.acr`/`.xmp` sidecars, PSDs, layered TIFFs and project folders there are yours. The only files Tedography deletes are finished `_edited` files in the Exported TIFFs folder (on import, or when you ask via **Delete Waiting Edits**).

**Workflow:**

**1. Add to queue** — Select a photo and click the **Add to Edit Queue** toolbar button. Optionally add an editing note, then confirm. The photo is also exported at once (step 2); a message appears only if something needs attention. To have ChatGPT edit the photo now, click **Edit with ChatGPT** instead: it queues and exports the selected photos and copies a request for exactly those photos, in batches of up to 20. **Add to Edit Queue** is grayed out whenever the selected photo is already in the queue — that's not an error, it just means there's nothing to add. To update an existing note, or to re-export/re-import for a photo already queued, select it and use **Open Queue** or **Edit Note** from the **Edit Queue** toolbar menu (brain icon) instead.

**Finding a photo in the queue.** Type in the **Find in queue** box at the top of the Edit Queue dialog. The list scrolls to the first match and highlights it; **Enter** and **Shift+Enter** (or the arrow buttons) move between matches. It searches filenames, working filenames, albums and notes. `*` matches any text and `?` matches one character.

**2. Export** — This happens by itself when you add a photo. To export again, open the **Edit Queue** dialog (**Open Queue** from the same toolbar menu), check the photos and click **Export (N)**. For photos you queued earlier, **Edit with ChatGPT (N)** beside it also copies the request. Tedography copies the originals to your export folder under their *working filenames* (below), writes `notes.txt`, and merges into `manifest.json` (do not delete or rename it). **An existing file is never overwritten.** Each photo is reported as one of: *exported* (new copy made); *already exported* (a file is verifiably this photo's working copy — recorded by Tedography, identical to the original, or, for a JPEG, the same image data with only the metadata changed, as Lightroom does — so it's left alone); *exported before, working copy not found* (it may have been moved into a project subfolder, so nothing is copied until you choose **Export anyway**, which recreates it under the same name); *filename conflict* (a file Tedography can't confirm as this photo's copy already uses the name — nothing is changed; move or rename it yourself); or *failed*. Photos that were exported or already had a working copy are then unchecked; any that need attention stay checked. Exporting a different subset later adds/updates entries rather than replacing the file, so an original you exported previously — and haven't imported its edit for yet — stays matchable even if it's no longer checked (or no longer in the queue at all) in a later export. Entries are never removed automatically, and nothing in the app deletes `manifest.json`, so you can resume an old project or produce a later version at any time, even after you've moved the working files to a "completed" folder.

**Working filenames.** Many photos share a library filename (`IMG_3161.jpg`), so a new export is named after the photo plus a code that identifies it: `IMG_3161__tdg0f1023d0.jpg`. The extension is unchanged and the library photo keeps its own name. The code comes from the photo's internal ID, lengthened if another photo already has that name. Each photo gets one working filename, recorded permanently in the database and reused every time, even if the file was moved or deleted, or `manifest.json` was lost (a missing manifest is rebuilt from those records on the next export or import; one that can't be read is left untouched and reported). Copies exported before codes were introduced keep their plain names, as does a verified copy already sitting in the export folder under the library name. When you export a photo that is itself an edit, the new name drops the earlier code and `_edited` text and uses that photo's own code, so names don't grow with each round. The export result gives the request to paste into ChatGPT (**Copy for ChatGPT**) when PhotoBridge can edit the photos (HEIC, JPEG, TIFF and NEF), and the steps for Lightroom Classic. It also lists renamed files, the queue shows **Working file** under a photo whose working name differs, `notes.txt` leads with it, and **Find in Queue & History** finds it.

To recover a lost working copy, put the photo back in the queue if needed, export it, choose **Export anyway**, and point Lightroom's **Locate** at the new file. This recreates the original only — not derivatives such as `-Edit.tif` or PSDs, sidecar files, or metadata that had been written into the lost file.

In the Edit Queue dialog's list, a photo's filename normally links in blue. A green **✓** next to it means that photo currently has a `manifest.json` entry — it's been exported and is linked, ready for Import to pick up an edit once you produce one. No checkmark just means it hasn't been exported yet — not a problem on its own. The dialog's title bar shows how many photos in the queue have a checkmark (for example **✓ 7 exported**).

If the filename turns **amber** instead, there's an `_edited` file already sitting in the folder for it that Import can't currently see — its manifest link is missing (most often because it hasn't been exported since a manifest overwrite predating the fix above, or it was never exported at all after producing the edit). Hover the filename to see which file(s) are stuck; checking the box and clicking **Export** again restores the link. A queued photo is never both checkmarked and amber at once — if it's currently linked, any edit for it would already be matched, not stuck.

**3. Edit externally** — Open the exported files in any tool. Save finished results into the Exported TIFFs folder as `<workingName>_edited.<ext>`, where `<workingName>` is the working filename without its extension (e.g. `IMG_1234__tdg0f1023d0_edited.tif`). Names produced by a Lightroom → Photoshop round trip are also recognized: `…-Edit_edited.tif`, `…-Edit-2_edited.tif`, `…-Edit-2_edited_v2.tif` (supported Adobe suffixes: `-Edit`, `-Edit-N`, `-Enhanced`, `-Enhanced-NR`, `-Enhanced-SR`, `-HDR`, `-Pano`). After a coded name you may also add your own description, starting with `-` and not containing `_edited`: `IMG_1234__tdg0f1023d0-restoration_edited.tif`. Plain (uncoded) names don't allow descriptions before `_edited`. Matching is exact against these patterns, not a loose prefix search. If a file could belong to more than one exported photo (possible only with plain names, for example when two were exported as `IMG_1234`), it is **not** imported; it stays in the Exported TIFFs folder, flagged *ambiguous* — rename it so only one photo matches. Intermediate working files in the export folder are never imported, whatever they're called. To produce more than one edited version of the same original (e.g. a manual edit and an AI edit), give each a distinct ending after `_edited` — for example `…_edited_ai.png` and `…_edited_manual.jpg`.

**Which photo an edit belongs to** is decided by the working file you edit. Further versions from the same Lightroom project belong to the original. If you queue an imported edit and export it, it gets a working file of its own, and results from that file belong to the edit, not to its ancestor.

**4. Import** — Edits you approve in ChatGPT (PhotoBridge) are imported by themselves within a few seconds, marked **Manual**, while Tedography is running. Only the exact picture you approved is imported; anything else waits here, and the dialog says why. To turn this off, set `TEDOGRAPHY_PHOTOBRIDGE_AUTO_IMPORT=false` in `apps/api/.env` and restart the API. For all other edits: back in the Edit Queue dialog, click **Import Edited Files**. If the dialog stayed open while you edited, first click the **Refresh** icon next to its close button so it sees the new files. This button shows a live count of matched files and is disabled (with "No matching `_edited` files found in the Exported TIFFs folder") whenever it has none — it scans only the Exported TIFFs folder, independent of which queue entries are checked; the queue's checkboxes only scope Export and Clear Queue. If matches are found, a **Classify Edited Files** dialog opens before anything is imported:

- Every listed file is checked by default. Uncheck any you don't want to import in this pass — for example if one edit needs more work — and its **Manual / AI** toggle grays out while unchecked. A **Select all** checkbox and a **Set all to** batch toggle (Manual/AI) apply to the whole list. Since this list is built only from files the scan actually matched to a source, you can never select something with no corresponding `_edited` file — deselecting only removes files from *this* import batch, it never deletes them.
- Click **Confirm Import (N)** to commit the checked files (disabled when nothing is checked). Each imported file becomes a new asset inheriting:

| Property | Source |
|---|---|
| Album memberships | Copied from original |
| Keywords | Copied from original |
| Location | From edited file EXIF if present; otherwise from original |
| Capture date/time | From edited file EXIF if present; otherwise from original |
| People tags | Copied from original |
| Photo state | Always starts as **New** |
| Edit method | As classified in the dialog — shown as a badge (sparkle = AI, brush = Manual) on both the new asset and the original |

As part of import, the edited file is placed in the same folder on disk as its source original, keeping its `_edited` filename (an existing file is never overwritten — the import fails instead), and is deleted from the Exported TIFFs folder only after the import has fully succeeded. If anything goes wrong it stays in the Exported TIFFs folder, unchanged, for a retry. The source original is never modified or moved, and the *exported working copy* in the export folder is untouched. If you classify a file incorrectly, open the edited asset and change **Edit Method** in the Inspector — no need to re-import.

Each queue entry is automatically removed once its file is successfully imported — there's no manual cleanup step for completed items.

**5. Clean up** — To remove a single queue entry without touching the rest of the queue, click the **×** next to that entry in the Edit Queue dialog (this only removes the queue entry — it never touches any file). To remove every queue entry at once, use **Clear Queue** (requires confirmation, either a **Clear entire queue?** inline prompt in the dialog or a confirmation dialog from the toolbar menu).

The dialog lists the folders in use, and a **Waiting to Import** list of everything in the Exported TIFFs folder, each marked *ready to import*, *ambiguous*, *no matching export*, or *not an edit*; it refreshes after Export, Import and Clear. Click the **×** next to a file to delete just that one (confirmation required). macOS `._filename` metadata files are ignored.

**Delete Waiting Edits** (two-step confirmation) shows the exact list of `_edited` files it will delete from the Exported TIFFs folder and deletes only those. It never deletes subfolders, files that aren't named like finished edits, `manifest.json`, `notes.txt`, or anything in the export folder. (In the legacy single-folder layout it applies the same rules, so exported originals sitting in the shared folder are not deleted.)

**Import result statuses:**

| Status | Meaning |
|---|---|
| `imported` | Successfully created a new asset |
| `skipped` | No matching manifest entry, or unsupported format |
| `error` | Import failed (duplicate, missing storage root, etc.) |

### 11.2 Edit History

Every file processed by Import (succeeded or failed) is recorded in **Edit History**. Open it from **Edit Queue → View Edit History**.

The Edit History dialog shows each entry with its source filename, edited filename, import status, date, edit method (manual or AI), working filename, folder, album, and a Note field. It also shows when the source photo is in the Edit Queue again, or is no longer in the library. Archive views show the same details. You can **edit the Note** on any entry (click the ✎ button) to record what you actually did during editing. Notes are saved to the database immediately.

The list shows the 200 most recent entries that aren't archived.

**Edit History archives** are named groups you move entries into to keep the main list short.

- **To archive entries:** check them in Edit History, then click **Create Archive** (a new archive; the name is optional and defaults to the date and time) or **Append to Archive…** (an existing one). These buttons appear only while entries are checked.
- **The Archives button** at the bottom of Edit History shows, in parentheses, the number of archives (not the number of entries in them). It opens **Edit History Archives**, which lists each archive's name, number of entries and creation date.
- **View** shows an archive's entries (read-only). **Rename** changes its name. **Delete** asks for confirmation, then permanently deletes the archive and its history entries; photos are not affected.
- Archived entries leave the main list and can't be moved back. **Find in Queue & History** still finds them, marked *archived*.

### 11.3 Check Edit Queue

**Edit Queue → Check Edit Queue…** (needs the maintenance permission) checks that the queue, Edit History, the export records, `manifest.json` and the files on disk agree. It runs as soon as you open it. Checking is read-only: it never changes a photo, a file or a library record, and it never repairs anything.

It opens in a floating window that you can leave open while you work, for example with the Edit Queue dialog. Drag its title bar to move it and its bottom-right corner to resize it; the browser remembers both. Click it to bring it in front of Help. Close it with **×** or, while working in it, **Escape**. The results don't update by themselves, so click **Refresh** after changing something.

| Result | Meaning |
|---|---|
| **Needs attention** | Something is broken, or an import could fail |
| **For your information** | Unusual but possibly intentional, such as a working file you moved |
| **Not checked** | Couldn't be examined, for example because a drive isn't mounted |
| **Passed** | Checked and found in order |

| Area | What is checked |
|---|---|
| Setup | The edit folders are available |
| Records | `manifest.json` is readable and agrees with the database's export names |
| Names | No two photos share a working filename |
| Queue | Queued photos are in the library; their originals are present and unchanged (checksum) |
| Working files | Where the working files of queued photos are; unlinked copies of queued photos |
| Other files | Photo files under the edit folder that can't be traced to a library photo; finished edits saved outside the finished-edits folder |
| Finished edits | Which files waiting in the finished-edits folder can be imported, and why others can't |
| Edit History | Imported edits still have their files; photos since removed from the library; failed imports |

**Refresh** runs the check again; **Copy Report** copies the results as plain text. Limits:

- The Lightroom catalog isn't examined.
- Files in **Pending Deletion** aren't reported.
- File contents are verified only for the originals of queued photos.
- A failed import stays listed until the same file imports successfully, or you dismiss it or archive its Edit History entry.

**Dismissing findings.** When you have dealt with, or accepted, something under **For your information**, click **Dismiss** beside it, or **Dismiss all** at the bottom of its card. It is then left out of the results and of Copy Report, on every device. **Show dismissed** at the bottom of the window lists dismissed findings, each with **Restore**. A dismissed finding comes back if the situation changes, for example if the file moves to another folder. Findings that could block an import, or that mean something is broken, can't be dismissed.


### 11.4 Editing Scanned Slides

A slide imported from SlideScan (see [1. Importing Photos](#1-importing-photos)) shows SlideScan's processed image. To retouch or regrade one, use the **Edit Slide (SlideScan)** section near the bottom of the Inspector. Tedography runs SlideScan for you: it prepares the files, opens them in Photoshop, checks the finished JPEG, and replaces the slide's display. The photo keeps its RAW original, albums, keywords, people, rating, capture date and location. Nothing in the slide scans folder is ever changed, and no file is deleted.

The Edit Queue ([11.1](#111-edit-queue)) is a different workflow: it adds an edited copy as a new photo. For a SlideScan slide, use Edit Slide, which replaces the slide's display instead.

The section appears only for a slide imported from a SlideScan manifest, when SlideScan editing is set up (see **Setup** at the end of this section) and your role has the import permission.

#### The buttons

| Button | What it does |
|---|---|
| **Edit RAW in Camera Raw** | Opens the slide's working copy of its RAW file in Photoshop's Camera Raw, upright and cropped the way SlideScan rendered it. The first time, SlideScan makes the copy and its settings sidecar in `Hand Edits/<batch>/work/`; after that your Camera Raw settings are kept. |
| **Reopen RAW in Camera Raw** | Takes the place of Edit RAW once you've saved Camera Raw settings (**Done** or **Open** in Camera Raw saves them into the sidecar), or once the slide has a PSD: opens the same working RAW with your saved settings, to continue or redo tone, white balance or color. Nothing is reset; to start over from SlideScan's framing, move the `.xmp` sidecar (and its `.acr`, if there is one) aside first. |
| **Continue Photoshop Edit** | Once the slide has a PSD: opens your layered PSD (asks which, if there's more than one). |
| **Edit Render in Photoshop** | The quicker route: starts from SlideScan's processed image instead of the RAW. Save it as a PSD under a new name before changing anything; never save over the render. |
| **Prepare RAW for Lightroom** | Makes the working RAW and sidecar and selects them in Finder, for editing in Lightroom Classic. |
| **Prepare for PhotoBridge** | Makes the same working RAW and sidecar but opens nothing, for ChatGPT to edit through PhotoBridge. It can't start if you've already saved RAW settings for the slide. For several slides at once, see below. |
| **Use Finished Edit as Display…** | After you've exported a finished JPEG: checks it and replaces the slide's display. |
| **Display History…** | Every display the slide has had; restores an earlier one. |

Each button that opens something ends with a **Next steps** message saying where to save your PSD, where to export the JPEG and what to name it, with **Copy Path** for the folder. It stays until you close it.

**Several slides for PhotoBridge:** select the slides and click **Prepare … Slides for PhotoBridge** in the Inspector, or right-click one and choose the same. (The Inspector's other buttons are only for the slide it's showing.) Tedography prepares them one after another and then shows the request to give ChatGPT, such as "Edit these slides as a batch: T001/DSC02595, T001/DSC02596", with **Copy for ChatGPT**. Slides that already have saved RAW settings, or can't be prepared, are listed and left out. Selected photos that aren't scanned slides are left out too; digital photos go through the Edit Queue.

**Slide Files:** **Advanced Details** lists every file the slide's editing involves, with full paths. Needed for the photo, keep these:

- **Master Scan** — SlideScan's source scan (`Slides/Scans`). Read-only; never changed.
- **Original** — Tedography's copy of the master scan.
- **SlideScan Render** — SlideScan's processed image. Every finished edit is checked against it, and Display History can go back to it.
- **Finished Edit** — the JPEG you exported, in Hand Edits. **Retry Import** and **Display History** rebuild the display from it; if it's gone, that version can't be restored.
- **Display Shown** — Tedography's copy of the finished edit, in the original's `.tedography-display` folder: the image you see. Tedography manages it; a replaced one moves to the storage root's `Trash`.

**Working Files** (collapsed) are only needed to revise the edit: the PSD (your retouching layers), the `.xmp` (your Camera Raw settings), the `.acr` if you used AI masks such as Facial Skin or Sky (the mask data), the working ARW (a copy of the master scan, made again by Edit RAW if missing) and any TIFFs saved in Hand Edits (the workflow below keeps DustMagic's TIFFs out of it). If you delete one SlideScan recorded with the display, SlideScan warns that it's missing each time it checks the slide.

**Which button is highlighted:** the next step, if there is one. A finished JPEG saved since the display was registered highlights **Use Finished Edit as Display…**; changed working files highlight **Continue Photoshop Edit** (or, with no PSD yet, **Reopen RAW** or **Edit RAW in Camera Raw**). A slide that has only been prepared (for PhotoBridge or Lightroom) and not edited yet has no highlighted button. When nothing is waiting, the section says **Up to date** with the file it's showing, and no button is highlighted. **Use Finished Edit as Display…** is then grayed out, since your latest JPEG is already the display; use **Display History…** to go back to an earlier one. The other buttons stay available, to edit again.

#### Editing a slide, start to finish

The order matters: overall tone and color in Camera Raw, dust removal in DustMagic, then retouching in Photoshop on top of the cleaned image. The first Photoshop session only makes a temporary TIFF for DustMagic. The permanent PSD is made afterward, from DustMagic's cleaned TIFF.

1. **Tedography:** select the slide and click **Edit RAW in Camera Raw** (or **Reopen RAW in Camera Raw**).
2. **Camera Raw:** adjust exposure, color, highlights, shadows and crop, then click **Open** to continue in Photoshop. This saves your settings in the slide's `.xmp` sidecar, in `Hand Edits/<batch>/work/`. If you used AI masks (Facial Skin, Subject, Sky and so on), Camera Raw also saves their data in a matching `.acr` file there.
3. **Photoshop, temporary TIFF:** choose **File → Save a Copy…** → TIFF (16-bit, with its Display P3 profile embedded), into `Slides/DustMagic Temp/`, named with the slide's filename only, such as `DSC02590.tif`. Then close the image and choose **Don't Save**. Nothing is lost: your Camera Raw settings are already in the sidecar, and no PSD is needed yet.
4. **DustMagic:** open that one TIFF, not the folder (if it asks about subfolders, say no). Review the detections, especially near fine real detail such as stars, lettering or petroglyphs; the Mask Only view helps. DustMagic writes the cleaned copy, under the same name, to `Slides/DustMagic Temp/cleaned/`.
5. **Photoshop, the permanent PSD:** open the cleaned TIFF. Check that the title bar shows **RGB/16** and that the profile is Display P3 (if Photoshop asks about a profile mismatch, choose **Use the embedded profile**). Choose **File → Save As…** → Photoshop format, with **ICC Profile** ticked, into the slide's `Hand Edits/<batch>/` folder, with a name starting with the slide's filename, such as `DSC02590-Restored.psd`. This is the slide's **master**. Rename its bottom layer `DustMagic Cleaned`.
6. **Retouch on separate layers:** person removal, scratches DustMagic missed and local color corrections go on new layers or adjustment layers above the cleaned layer. For healing and cloning, use an empty layer with **Sample All Layers**. Leave the cleaned layer itself untouched; change it directly only deliberately, for a tool that needs it. Save the master (⌘S).
7. **Export the finished JPEG** from a duplicate, so the master can't be overwritten:
   1. With the master saved, choose **Image → Duplicate…** and tick **Duplicate Merged Layers Only**.
   2. In the duplicate, choose **Edit → Convert to Profile…** → **sRGB IEC61966-2.1** (Relative Colorimetric, Black Point Compensation). Not Assign Profile.
   3. **File → Save a Copy…** → JPEG, quality 12, into `Hand Edits/<batch>/`, with a **new name** starting with the slide's filename, such as `DSC02590-Restored-v1.jpg`. Never save over an earlier JPEG; earlier versions are the slide's history.
   4. Close the duplicate and choose **Don't Save**.
8. **Check, then clean up:** reopen the master to make sure it's intact, and look at the JPEG. Only when both are right, delete both TIFFs from `Slides/DustMagic Temp/` (the one you exported and the one in `cleaned/`).
9. **Tedography:** select the slide, click **Use Finished Edit as Display…**, check the JPEG, add a note and click **Replace**. The section should then say **Up to date**, and **Slide Files** in Advanced Details should list the working files: the PSD, the `.xmp` and the working ARW, plus the `.acr` if you used AI masks.

**Why `Slides/DustMagic Temp`:** SlideScan records working files only from the slide's `Hand Edits/<batch>/` folder and its subfolders (except subfolders whose names start with `.` or `_`). Files in `Slides/DustMagic Temp/` are never recorded, never show as **Edit in progress** and aren't backed up, so deleting them causes no warnings. TIFFs saved inside Hand Edits would be recorded as working files.

**Starting from SlideScan's render** (**Edit Render in Photoshop**): save it as a PSD in `Hand Edits/<batch>/` before changing anything, then follow steps 6–9.

**Revising a finished slide:** To change a finished slide later, you don't need DustMagic again:

1. Click **Continue Photoshop Edit** to open the master PSD.
2. Make your changes on layers, as in step 6, and save.
3. Export a new JPEG as in step 7, with the next version number, such as `-v2.jpg`.
4. Click **Use Finished Edit as Display…**, with a note saying what changed.

To redo the RAW development itself (tone, white balance, crop), click **Reopen RAW in Camera Raw** and follow steps 2–9 again. That makes a new cleaned image and a new master, so retouching has to be redone.

**Files to keep:**

| File | Where | Keep? |
|---|---|---|
| Master scan (ARW) | `Slides/Scans/<batch>/` | Permanently. Read-only. |
| Tedography's original (ARW) | `Slides/Library/<batch>/` | Permanently. Tedography manages it. |
| SlideScan's render | `Slides/Processed/<batch>/` | Permanently. Every finished edit is checked against it. |
| Camera Raw settings (`.xmp`) | `Hand Edits/<batch>/work/` | Permanently. |
| Camera Raw mask data (`.acr`) | `Hand Edits/<batch>/work/` | Permanently, if there is one. Camera Raw writes it when you use AI masks; Reopen RAW needs it to restore them. |
| Working ARW | `Hand Edits/<batch>/work/` | Keep for now. It's a copy of the master scan; Edit RAW makes it again if it's missing. |
| Master PSD | `Hand Edits/<batch>/` | Permanently. |
| Current finished JPEG | `Hand Edits/<batch>/` | Permanently. Retry Import, Display History and later imports need it. |
| Earlier finished JPEGs | `Hand Edits/<batch>/` | Optional. Without one, Display History can't restore that version. |
| TIFF exported for DustMagic | `Slides/DustMagic Temp/` | Temporary. Delete after step 8. |
| DustMagic's cleaned TIFF | `Slides/DustMagic Temp/cleaned/` | Temporary. Delete after step 8. |
| Tedography's display copy | `Slides/Library/<batch>/.tedography-display/` | Tedography manages it. Never move or delete it by hand. |
| Replaced display copies | `Slides/Library/Trash/` | Can be deleted at any time. |

**With Lightroom Classic:** click **Prepare RAW for Lightroom**. In Lightroom, right-click the Hand Edits folder in the Folders panel and choose **Synchronize Folder** (or **Import → Add** the RAW file). Edit in Develop (⌘E to retouch in Photoshop). Then choose **Metadata → Save Metadata to File** (⌘S), export with your SlideScan display preset (full size, sRGB, a new name starting with the slide's filename), and use **Use Finished Edit as Display…** as above.

#### Use Finished Edit as Display

- **Finished JPEG** lists the slide's JPEGs in its hand-edits folder and `work/`, newest first. The newest is selected only as a suggestion: make sure it's the version you mean.
- **Current display** and **New** show the two images side by side.
- **Checks:** **Decodes**, **Size**, **Upright** (no EXIF rotation), **sRGB**, and **Matches the render** (it was made from this slide, not another). A failed check blocks **Replace**. Only **Matches the render** can be overridden, with **Allow mismatch**, for a deliberate difference such as a much heavier crop. That needs a note saying why, and it's recorded.
- **Working files:** files already recorded with the slide are kept (**Remove** drops one from the record, not from disk). Newly found PSDs, TIFFs, RAW files and sidecars are added unless you untick them.
- **Note:** required when replacing a different JPEG. Say what this version changed. The previous version's note is shown below the field.
- If the chosen JPEG is already the display, the dialog says so and **Replace** stays disabled.

After **Replace**, you see one of three results:

- **The display is replaced** — Tedography read the photo back and confirmed its display matches the JPEG, and that its identity, albums, capture date and RAW original are unchanged. The previous display moves to the storage root's `Trash` folder and stays in the slide's history.
- **Replacement incomplete** — SlideScan registered the new display, but Tedography doesn't show it yet (for example, another import was running). Nothing needs undoing: click **Retry Import**.
- **Not replaced** — a check failed or something was refused. Nothing was changed; the reasons are listed.

If the slide's display in Tedography isn't the one SlideScan has, the section says so and offers **Retry import**, which imports SlideScan's display again without registering anything. If you rotated the photo in Tedography, that's also why they differ, and Retry import would undo the rotation.

#### Display History

**Display History…** lists the slide's displays, newest first, with SlideScan's original render last. Each shows a preview, when it was registered, its note, and badges: **Current** (SlideScan's display), **Shown in Tedography**, or **File missing** / **File changed since registered** (those can't be restored). **Restore…** asks you to confirm and takes an optional note; left empty, SlideScan notes which version was restored. A restore is checked, backed up and logged like a replacement, and the version you leave stays in the history.

#### Edit in progress

A yellow **Edit in progress** line appears in the section when the slide's PSD, TIFFs, sidecars or JPEGs were saved after its current display was registered, so an edit you set aside isn't forgotten. If a newer JPEG is waiting, it names it. If you didn't actually edit anything (Photoshop sometimes asks to save an unchanged file), click **Dismiss**. The reminder comes back if a file changes again.

If the slide has only been prepared, the line says **Prepared, not edited yet** instead, with what to tell ChatGPT. You don't need to dismiss it.

#### Setup

Add these to `apps/api/.env`, then restart the API:

- `TEDOGRAPHY_SLIDESCAN_DIR` — the SlideScan folder. Without it, the section doesn't appear.
- `TEDOGRAPHY_PHOTOSHOP_APP` — the full path of the Photoshop app to use, such as `/Applications/Adobe Photoshop 2027/Adobe Photoshop 2027.app`. It's needed when more than one version is installed. Without it, files are selected in Finder instead, and the section says so.

Files open on the Mac running Tedography's API.

### 11.5 Photos with a Nikon RAW File

A photo can have its Nikon RAW file (NEF) attached. It stays one photo in the library: the RAW file is what gets edited, and the finished edit replaces what Tedography shows.

**Attach RAW files to photos already in the library**

1. In the Import dialog, click **Attach Nikon RAW Files…**.
2. Enter the full path of a folder and click **Find**. Subfolders are included.
3. Check the pairs. Each shows the RAW file beside the library photo. A pair is ticked for you only when the capture time and the picture number both match and nothing else competes. For the others, choose the photo and tick it yourself.
4. Click **Attach**.

Each NEF is copied beside its photo, and the files in the folder you chose are left alone. The photo's JPEG, date, albums, people and caption don't change. Files named `.NEF` that are really JPEGs or web pages are listed and skipped.

A NEF with no matching photo can be imported in the usual way. It then becomes a photo of its own, and everything below works for it too.

**Edit**

Use the Edit Queue as for any photo. **Export** copies the NEF. When you import the finished JPEG, it replaces the photo's display, and no second photo is created. Finished edits in other formats, such as TIFF, are skipped with a message.

**The Nikon RAW section of the Inspector**

- **Display History…** lists every display the photo has had, with the original last. **Restore…** shows an earlier one again. Nothing is deleted.
- **Edit This Version** (in Display History) starts a new edit from that version in Photoshop. If PhotoBridge made a layered Photoshop file for it, that file opens. Otherwise Tedography opens a copy of the picture, placed in the Edit Queue's export folder. On the original, the button is **Edit RAW File**, which opens a copy of the untouched NEF in Camera Raw. When you're done, export a full-size sRGB JPEG to the folder and name shown and click **Import Edited Files** in the Edit Queue. It becomes the newest version, and the one you started from is kept. The photo doesn't need to be in the Edit Queue first.
- **Prepare for PhotoBridge** (in Display History) lets ChatGPT start from that version. Tedography puts a copy of the NEF in the Edit Queue's export folder, if it isn't there already, and shows what to tell ChatGPT; click **Copy for ChatGPT**. A version PhotoBridge made continues from its layers or settings, any other edit from the finished picture, and the original from the untouched NEF. After you approve the result, Tedography imports it by itself: it becomes the newest version, and the one you started from is kept. If an earlier edit of the photo is still waiting to be imported, import it first. These requests are for one photo at a time, not a batch.
- **Continue Photoshop Edit** opens the layered Photoshop file of the current display, if PhotoBridge made one. Save your changes, then export a full-size sRGB JPEG to the folder and name it gives you, and click **Import Edited Files** in the Edit Queue.
- **Detach RAW File…** undoes an attachment. It appears only while the photo has no edits. The library's copy of the NEF goes to Trash.

**Good to know**

- The NEF and the original JPEG are never changed. Edited displays are kept in a hidden `.tedography-display` folder beside them, so back that folder up with your originals.
- **Rotate** adds a turned display to the history.
- **Trash** moves the photo with its RAW file and all its displays.

---

## 12. Duplicate Management

> **Not yet available.** Duplicate detection tooling exists in the codebase (`apps/duplicate-cli`, `apps/duplicate-worker`, `apps/duplicate-review-web`) but is not integrated into the main Tedography app. The CLI can scan assets and generate candidate pairs; the review web app is currently a placeholder. This feature is planned for a future release.

---

## 13. Maintenance

### 13.1 Maintenance Dialog

Open the **Maintenance** dialog from **⋯ → Maintenance** (Admin only). It provides folder-level operations for keeping already-imported assets healthy.

**Source Browser (left panel)**

Navigate your storage roots to select a target folder. Maintenance only operates on already-known assets — for new files, use Import.

**Verify Known Assets in Folder** — scans the selected folder and checks that each known asset's source file and derived files (display JPEG, thumbnail) are present and intact. Non-mutating: nothing is changed. Results list each asset with its verification status.

**Reimport Known Assets in Folder** — re-reads the source files for all known assets in the selected folder and updates their metadata (EXIF, dimensions, location, etc.) from the current file state. Use this after moving files on disk or after external metadata changes. Mutates existing asset records.

**Rebuild Derived Files in Folder** — regenerates the display JPEG and thumbnail for all known assets in the selected folder. Use after derived files become corrupted or after rotating images that need their thumbnails refreshed. Mutates derived files.

**Smart Albums** — the Maintenance dialog also contains the Smart Albums management section (create, rename, edit, delete saved Smart Albums).

**Keyword Hierarchy** — accessible from the Maintenance dialog: create, rename, reparent, and organize your keyword tree.

### 13.2 Per-Asset Inspector Actions

When one photo is selected, the Inspector includes two asset-level maintenance actions (Admin only):

**Reimport** — re-reads this specific asset's source file and updates its metadata record. Equivalent to the folder-level reimport but for a single asset.

**Rebuild Derived Files** — regenerates the display JPEG and thumbnail for this specific asset.

Both actions are available directly in the Inspector without opening the full Maintenance dialog, making them convenient for fixing individual assets you notice while browsing.

---

## 14. Users and Permissions

### 14.1 Roles

Tedography supports multiple users with role-based access control. Every action is tied to a **feature**, and each role has one of three permission values for each feature:

| Permission | Meaning |
|---|---|
| **allow** | Role can always use this feature |
| **deny** | Role can never use this feature |
| **per-album** | Role can use this feature only in albums where they have been explicitly granted write access |

**Built-in role permission table:**

| Feature | Admin | Full | Limited |
|---|---|---|---|
| Import | allow | allow | deny |
| Rotate and crop | allow | allow | per-album |
| Set photo state | allow | allow | per-album |
| Create albums | allow | allow | allow |
| Move photos to album | allow | allow | per-album |
| Remove from album | allow | allow | per-album |
| Keyword management | allow | allow | deny |
| People face review | allow | allow | per-album |
| Print | allow | allow | per-album |
| Maintenance | allow | deny | deny |

Custom roles can be created with any combination of permissions.

### 14.2 Logging In and Managing Your Account

A login screen appears before the application loads. Select your name from the list and enter your PIN.

Once logged in:
- Your **name** appears in the top-right corner of the toolbar.
- **Log out** ends your session and returns to the login screen.
- **Change PIN** opens a dialog to update your PIN. You must supply your current PIN; the new PIN must be at least 4 characters.

### 14.3 What Each Role Can Do

**All users** (regardless of role):
- See the login screen and log in
- Change their own PIN

**Limited users** see locked albums (🔒 icon) where they have no write access. Controls for state changes, moving/removing photos, rotating, printing, and people review are enabled only in albums they have been explicitly granted write access to. Import, keyword management, and maintenance tools are hidden entirely.

**Full users** have access to all features except Maintenance. The Maintenance menu item and the Reimport/Rebuild Derived Files buttons in the Inspector are hidden.

**Admin users** have access to all features, including Maintenance, all import operations, and user/role management.

### 14.4 Admin Tools

**Managing album writers:**
Right-click any album in the album tree and choose **Manage Writers…**. This dialog shows Admin and Full users (always have access) and lets you grant or revoke write access for Limited users on that album.

**Users page (`/admin/users`):**
Accessible from **⋯ → Users** for Admin users only.
- View all users (name, role, ID)
- Change a user's role — select a new role in the inline dropdown and click Save; an admin cannot change their own role
- Create a user — enter display name, role, and initial PIN (minimum 4 characters)
- Delete a user — click × and confirm; an admin cannot delete their own account

**Roles page (`/admin/roles`):**
Accessible via **Manage Roles →** in the Users page header. Shows every role as a card with a full permission grid. Click **Edit** to modify a role's name and permissions inline. The three built-in roles (admin, full, limited) can be edited but not deleted. Custom roles can be deleted when no users are assigned to them.

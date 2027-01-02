# Tedography Frame: Design

Status: January 2, 2027. Step 1, the player, is built in `~/src/tedography-frame` and awaits its overnight test. Step 2, Send to Frame, is built in Tedography. Step 3, captions and the remembered display, is built too. Step 4, showing several photos at once, is built in the Frame app but not yet tried on the Thunderbolt Display; steps 5 and 6 are proposed: see [Layouts](#layouts-several-photos-at-once). A show can be sent as links instead of copies: see [Copies or links](#copies-or-links).

[The control window](#the-control-window), step 7, is built: it moves the controls to the main display. So is step 8, the shared library: [Tedography manages the shows](#managing-shows-in-tedography) and the Frame app only plays them. Step 10, editing shows in Tedography, is built too. Step 9, setting layouts there, is designed but not built.

A small Mac app that plays photos on an external monitor like a digital picture frame, while the main display stays free for other work. The frame will be the Thunderbolt Display (2560 × 1440); the 4K Samsung stays the main display. Tedography sends it a show; after that it runs on its own, with Tedography stopped and, unless the show uses links, the photo drive unplugged.

## How it's used

1. In Tedography, select photos or open an album and choose **⋯ → Send to Frame…**.
2. Choose the show's name, time per photo, shuffle, captions on or off, and copies or links. Click **Send**.
3. Tedography Frame opens and starts the show.
4. The show plays full screen on the external monitor, and its controls appear on the main display. To use a different monitor, choose it there; the app remembers it.

Or choose **Play an earlier show** there, or play one from the **Frame Shows** page. A new show can't have the name of an existing one.

## Parts

| Part | Does | Where |
|---|---|---|
| Send to Frame dialog | Collects the photos, order, captions and settings | `apps/web` |
| Frame Shows page | Plays, edits, renames and deletes shows | `apps/web` |
| Show export and library | Makes the photo copies, writes the package, changes shows, opens the app | `apps/api`, `/api/frame` route |
| Tedography Frame | Plays shows | New repository, `~/src/tedography-frame` |

The show package is the only thing the two sides share. Both use [one library](#one-library), which only Tedography changes. The app never calls Tedography's API or database, and Tedography only starts a show; it doesn't control playback after that.

## The show package

A folder, which macOS shows as a single file:

```
Italy 2019.tedframe/
  show.json
  photos/
    0001.jpg
    0002.jpg
```

```json
{
  "formatVersion": 1,
  "showId": "b0c5…",
  "name": "Italy 2019",
  "createdAt": "2026-12-19T18:00:00Z",
  "settings": { "secondsPerPhoto": 30, "shuffle": true, "loop": true, "captions": false },
  "photos": [
    { "file": "photos/0001.jpg", "date": "June 4, 2019", "place": "Florence" }
  ]
}
```

- **Copies by default.** Each photo comes from its display JPEG, so edited and SlideScan versions are used. Photos larger than 3840 × 3840 are scaled down to fit that; smaller ones keep their size, and the app enlarges them on screen. Copies are JPEGs with their color profile kept. Originals are only read.
- **No private extras.** GPS and other metadata are stripped from the copies. Captions hold only the text shown on screen.
- **Captions are finished text.** The web app already works out which place name to show for each photo, so it sends that text.
- **Later edits:** a photo edited, rotated or trashed in Tedography stays as it was in the show until the show is [refreshed](#managing-shows-in-tedography).
- **Size:** roughly 1–2 MB per photo (an estimate, to be measured).

### Copies or links

Asked for and built on January 1, 2027. The Send to Frame dialog offers **Send copies**, the default, and **Send links**.

- **Copies** keep a show playing when the photo drive is unplugged and when photos are edited, moved or trashed. They cost disk space and take longer to send.
- **Links** use almost no space and send much faster, but the show needs the photo drive.

A linked show has `formatVersion` 2, no `photos` folder, and the full path of each photo's display image as its `file`:

```json
{ "file": "/Volumes/ShMedia/Tedography/Media/2019/IMG_0412.jpg", "date": "June 4, 2019", "place": "Florence" }
```

An app that knows only version 1 says the show needs a newer one. Shows with copies stay at version 1, where a path outside the package is still refused.

**Links are fixed when the show is sent** (decided). Nothing updates them afterwards by itself. Refreshing them in the show editor does. Until then:

| Change in Tedography | A linked show |
|---|---|
| JPEG or PNG rotated | Shows it rotated |
| HEIC, TIFF or similar rotated | Shows the old version |
| Photo with a RAW file edited or rotated | Shows the old version |
| Slide's display replaced or rotated | Photo is missing: the old display is in `Trash` |
| Photo moved to another folder | Usually missing |
| Photo trashed | Usually missing |
| Captions | Stay as they were sent |

- **Missing photos** are skipped, and the app's controls say how many there are. If all of them are missing, it says so and stops.
- **Drive not connected:** the show pauses, keeps what's on screen, and names the drive it needs. It continues when the drive is connected. Renaming the drive breaks the links.
- **A photo whose shape has changed** is shown whole, and grouped by its new shape from the next screen on.
- **Only read.** The app never changes or deletes a photo it links to, including when a show is deleted or replaced.
- **Metadata** stays in linked photos, GPS included, though the app shows none of it. The package contains the names of folders.
- **Same Mac only**, or one with the same drive and paths.

## Sending

1. The API checks that every photo exists and is readable, for links too. Videos are skipped and counted.
2. It builds the package in a temporary folder next to the destination, then renames it into place, so the app never sees a half-written show.
3. It runs `open -g -b com.tedography.frame <package>`, which leaves the browser in front.
4. The dialog shows progress, then what was sent and what was skipped.

Packages go in the app's library, set by `TEDOGRAPHY_FRAME_LIBRARY`; unset means the feature is off. It replaced `TEDOGRAPHY_FRAME_OUTBOX`, a folder the app copied shows from. Packages left there aren't used.

The API and the app must be on the same Mac. To use another Mac, send copies, move the package there and double-click it.

## The frame app

A native Swift app (SwiftUI, with AppKit for windows and displays).

- **Library:** shows live in `~/Library/Application Support/Tedography Frame/`. A simple list lets you play them. Tedography [makes, renames and deletes them](#managing-shows-in-tedography).
- **A change to the show that's playing** takes over at the next screen. Deleting it stops the show.
- **Playback:** crossfade, shuffle, loop, and 1, 3, 5, 10, 15 or 30 seconds per photo. The crossfade is shorter when photos change quickly. Shuffle shows every photo once before repeating any. Only the current and next screens' photos are held in memory.
- **Fit on Screen:** a photo shown alone is scaled up or down to be as large as the screen allows, keeping its aspect ratio. The whole photo always shows, centered, never cropped or stretched. Any space left over is black, such as at the sides of a portrait photo.
- **Controls:** pause, next, previous and time per photo. They appear when the mouse moves and hide after 3 seconds. Space, ← →, F and Esc work as in Tedography's slideshow. This is how it works with only one display; with two, see [The control window](#the-control-window).
- **Display:** remembers the display chosen in the control window, by the ID macOS gives it, and opens shows there full screen. Until one is chosen, it uses the first that isn't the main display. If that display is disconnected during a full-screen show, the show pauses and waits instead of taking over the main one, then continues when the display is back. A show started while it's disconnected opens in an ordinary window. Working on the main display doesn't interrupt the show.
- **Staying awake:** prevents display sleep only while a show is playing.
- **Bad files:** an unreadable photo is skipped and logged; the show keeps going. For linked photos, see [Copies or links](#copies-or-links).

**Captions** are optional small text over the photo, off by default: the date it was taken and the place, such as "June 4, 2019 · Florence". When on, a caption fades in at the bottom left with each photo and fades out after about 8 seconds; at 5 seconds per photo or less, it stays as long as the photo. The C key and a button turn captions on or off while a show plays. Shows sent before step 8 have them only if they were sent with captions on. A photo with no date or place shows only what it has, or nothing. People's names aren't included.

## Layouts: several photos at once

Status: January 1, 2027. Step 4 is built in the Frame app: the layouts, the Layouts panel, click to enlarge, and layout settings that survive sending again. Steps 5 and 6 are not built. The Step column under [Controls](#controls) shows which is which. **Asked for** and **Decided** mark what Ted has asked for or settled. The rest is suggested.

**Why:** the screen is large enough that a photo doesn't need all of it. The aim is to see several photos at once, each at a comfortable size, and not to fill the screen. Black space is fine.

**Decided:**

- Usually 2 to 4 photos at once, sometimes 1.
- Sized for someone at a desk, 2 to 3 feet away.
- Whether the photos are equal in size depends on the mix of portraits and landscapes.
- The app chooses the layouts automatically, within the controls below.
- Layout settings survive sending the show again.
- "Always full screen" is set on a photo once and applies in every show.
- With shuffle off, photos may move a few places to make better groups.
- Clicking to enlarge a photo pauses the show until it's clicked again.
- The whole screen changes at once, not one photo at a time.
- All the layouts below are approved as they appear in the mockup.
- The Frame app's controls for step 4 are approved as they appear in the mockup: see [The Layouts panel](#the-layouts-panel).

### The layouts

Every photo is still shown whole, never cropped. Sizes are for the 27-inch Thunderbolt Display with uncropped 4:3 and 3:4 photos, before a small gap between them.

| Photos | Layout | Size of each photo, in inches |
|---|---|---|
| 1 landscape | Alone | 17.6 × 13.2 |
| 1 portrait | Alone | 9.9 × 13.2 |
| 2 portraits | Side by side | 9.9 × 13.2 |
| 2 landscapes | Side by side | 11.8 × 8.8 |
| 1 landscape, 1 portrait | Side by side, same height | 15.1 × 11.3 and 8.5 × 11.3 |
| 3 portraits | In a row | 7.8 × 10.5 |
| 3 landscapes | One large, two stacked beside it | 15.7 × 11.8 and 7.8 × 5.9 |
| 1 landscape, 2 portraits | Landscape large, portraits stacked beside it | 17.6 × 13.2 and 5.0 × 6.6 |
| 1 portrait, 2 landscapes | Portrait large, landscapes stacked beside it | 9.9 × 13.2 and 8.8 × 6.6 |
| 4 portraits | In a row | 5.9 × 7.8 |
| 4 landscapes, or any mix of 4 | Two rows of two, all the same height | Landscapes 8.8 × 6.6, portraits 5.0 × 6.6 |

- **Equal or not:** two or four photos are the same height. Three are equal when all are portraits; otherwise one is large, with two smaller ones beside it.
- **Smallest size:** the smallest photos here are about a 5 × 7 print, comfortable from a desk. The app uses a layout only if every photo's short side is at least about 4.5 inches, which also rules out layouts that don't suit a cropped photo. This is a fixed rule, not a control.
- **Actual shape decides**, because crops vary. The table's "portrait" and "landscape" are only the common cases.
- **Panoramas** are shown alone or stacked in twos: two at 2.27:1 are each 15.0 × 6.6.

### Choosing what to show

- **Planned one cycle at a time.** Each cycle through the show gets new groupings, settled before it starts, so ← returns to the same screen and the next one loads early.
- **Every photo appears once per cycle**, as now.
- **Singles** are occasional: about one screen in six when "1 photo" is allowed, plus photos marked always full screen and any that suit no group.
- **Shuffle on:** photos can be matched from anywhere in the show. **Shuffle off:** a photo may move a few places, about five at most, to join a better group, so the order stays nearly the same. In step 4, before the app has keywords or capture times, it groups only photos that are next to each other in the show, and shuffles the groups.
- **Photos that belong together** (asked for: by keyword). Most screens show a group, so how well its photos go together matters more than which layout it uses. Shared keywords come first, then date, then place in the show:
  - A specific keyword counts more than a broad one, such as `Flowers` over `Nature`.
  - A keyword that is rare in the show counts more. One that every photo has can't help choose.
  - Related keywords, such as `Nature / Flowers` and `Nature / Birds`, are a weaker match.
- **The whole screen changes at once**, with the crossfade used now. Changing one photo at a time was mocked up too, and not chosen.

### Controls

Tedography controls what's in a show and anything about particular photos. The Frame app controls how the show plays, because that's best adjusted while looking at the screen. These are the new controls; the existing ones stay where they are.

| Control | Does | Where | Step |
|---|---|---|---|
| Allowed layouts (asked for) | A checklist of the layouts above, grouped by number of photos, so a whole number can be turned off at once | Frame app, per show | 4 |
| More time for shared screens | About 1.5× for two photos, 2× for three and 2.5× for four; can be turned off | Frame app, per show | 4 |
| Click to enlarge | Shows one photo of a shared screen at full size and pauses the show; clicking again goes back and carries on, unless the show was already paused | Frame app | 4 |
| Always full screen (asked for) | The photo is always shown alone, as large as the screen allows, in every show. Saved with the photo in Tedography; a change reaches the frame when the show is refreshed | Tedography | 5 |
| Group photos by | Automatic, Same keyword, Same day or Anything that fits | Frame app, per show | 5 |
| Show together (asked for) | These photos share a screen, or follow one another if they don't fit one | Tedography | 6 |
| Never together (asked for) | These photos never share a screen | Tedography | 6 |

When they conflict: always full screen, then never together, then show together, then the automatic choice.

Matching by keyword may cover much of the last two. A keyword given only to certain photos, such as `Frame / Beach trio`, would draw them together, though it wouldn't guarantee it.

Choices about particular photos belong in Tedography because sending a show again replaces the app's copy, and the package knows its photos only by numbered files.

Double-click already turns full screen on or off. Click to enlarge has to wait a moment to be sure a click isn't the first of two, so a double-click never enlarges a photo.

Fixed, with no control: a thin black gap between photos, and the large photo alternating between left and right. Each photo has its own caption.

### The Layouts panel

The control bar gains one button, Layouts, to the right of the time per photo. It opens a panel above the bar, and closes it again. The controls don't fade while the panel is open.

- **Layouts are small pictures**, clicked to turn on or off, in groups by number of photos:
  - **1 photo:** Alone
  - **2 photos:** Portraits, Landscapes, One of each, Panoramas
  - **3 photos:** Portraits, Landscapes, Large landscape, Large portrait
  - **4 photos:** Portraits, Two rows. Two rows covers four landscapes and any mix of four.
- **Each group has a checkbox** that turns all of its layouts on or off. A dash means only some are on.
- **All layouts are on** to start with.
- **More time for shared screens** is a switch, on to start with. Under it are the actual times for the chosen time per photo, such as "15 seconds for 2 photos, 20 for 3, 25 for 4" at 10 seconds.
- **Changes start with the next screen**, so the one on view doesn't rearrange itself.
- **A photo that fits no allowed layout is shown alone**, even with "1 photo" off. Otherwise it would never appear.

**Click to enlarge:** the enlarged photo shows "Paused. Click the photo to go back." just above the control bar. It fades with the controls after 3 seconds.

"Group photos by" joins this panel in step 5. It isn't mocked up yet.

### Keeping layout settings

Settings changed while watching, layouts included, are kept in the Frame app's own file, not in the show: see [Settings](#settings). Before step 8 they were written to the show's `show.json`, so older shows start with the layout settings chosen then.

### Changes to the package

Step 4 needs none from Tedography: the app reads each photo's shape from its file.

Step 5 adds optional fields to each photo, written by `apps/api/src/frame/`:

- **Capture time**, because the caption's date is finished text and is often missing.
- **Keyword IDs, with their parents' IDs, not names.** The app only needs to know that photos match, and this keeps people's names out of the package.
- **Always full screen.**

Optional fields don't need a new `formatVersion`: older copies of the app ignore them, and older shows play without them. Changes to keywords reach the frame when the show is refreshed.

### Open questions

1. How many photos have keywords? Not yet checked. If few do, date will do most of the work.
2. Are "show together" and "never together" still needed after using steps 4 and 5?

Mockup, with real photos at full size: "Tedography Frame layouts", in Ted's Figma drafts. Its layouts and controls were approved on January 1, 2027, including full captions on small photos, which wrap onto two lines. It uses a 20-pixel gap between photos. Its icons and font are stand-ins for Apple's. It has no link here because it contains family photos.

Possible later: favorites that appear more often or get the large position, and a key that flags a bad grouping while watching. The second would need a way to send choices back to Tedography, which the design avoids now.

## Managing shows in Tedography

Status: January 2, 2027. Steps 8 and 10 are built: the one library, the Frame Shows page, playing an earlier show, the show editor, Add to Show… and Refresh. Step 9, setting a show's playback and layouts in Tedography, is not, so the editor doesn't have the show's settings yet. **Asked for** and **Decided** mark what Ted has asked for or settled. The rest is suggested.

**Why:** before this, Send to Frame could only make a show. Playing an earlier one meant going to the Frame app, and changing one meant sending it again.

**Tedography decides which shows exist and what's in them; the Frame app only plays them** (decided).

| Tedography | Frame app |
|---|---|
| Create, rename and delete shows | Choose a show and play it |
| Add, remove and reorder photos | Pause, next, previous, click to enlarge |
| Refresh photos; copies or links | Choose the display |
| Set the initial playback and layout settings | Adjust playback and layouts while watching |

The Frame app lost Rename, Delete and adding shows to its library (decided). It keeps its list, for switching shows.

### In Tedography

- **Send to Frame** offers **New show** or **Play an earlier show** (asked for). Playing an earlier one sends nothing again. A new show can't have the name of an existing one, so nothing is silently replaced.
- **Frame Shows** is a page listing every show with its number of photos, settings, and copies or links. Each has Play, Edit, Rename and Delete.
- **The show editor** is separate from Send to Frame (asked for). It shows the photos in order as thumbnails, with missing ones marked, to reorder, remove or refresh. It can switch between copies and links, and the show's settings will be here too (step 9). Nothing changes until **Save**.
- **Add to Show…** adds the photos selected in the main view, so the usual search, albums and filters can find them. They go at the end, as copies or links like the rest of the show. Photos already in the show, and videos, are skipped and counted.

**Refresh** brings a show's photos and captions up to date, and finds linked photos that have moved. It happens only when asked for (decided); nothing updates by itself. In the editor it marks the selected photos, or all of them, to be refreshed on Save.

### One library

Both apps use the Frame app's library, `~/Library/Application Support/Tedography Frame/Shows/`. **Only Tedography writes to it**, so there is nothing to keep in step and neither app can overwrite the other. `TEDOGRAPHY_FRAME_LIBRARY` is the folder's path. The API and the app must still be on the same Mac.

Two alternatives weren't chosen:

- **Shows in Tedography's database:** every show would exist twice, as a record and as a package, and the two could disagree.
- **Asking the Frame app to make the changes:** it would have to be running to list or edit anything.

The cost is that shows aren't in Tedography's database or its backups.

- **Safe changes.** A new show is built in a temporary folder and renamed into place, as now. In an edit, new photos are written first, under names never used before, then `show.json` is replaced in one step, then files no longer used are removed. If an edit fails, the show stays as it was. An edit based on an out-of-date list of photos is refused.
- **The Frame app watches the folder** and rereads what has changed.
- **Editing a show that's playing** takes effect at the next screen (decided). In order, it carries on from the next photo still in the show; shuffled, it shuffles again. Deleting it stops the show.
- **Deleted shows go to the Mac's Trash.** Original photos are never touched, whether the show has copies or links.
- **Play** asks the app to play a show already in the library, and doesn't bring the app forward, so the browser stays in front.
- **Opening a show file directly** plays it without adding it to the library. This keeps a way to play a show with copies on another Mac.

### Settings

Tedography sets each show's initial settings (asked for):

- **Playback:** time per photo, shuffle, repeat, and captions.
- **Layouts:** the allowed layouts and more time for shared screens, as in [The Layouts panel](#the-layouts-panel).

A new show starts with the settings used last. They can be changed later in the show editor.

**Changes made while watching** are remembered for each show until its settings are changed in Tedography (decided). The Frame app keeps them in `Adjustments.json`, beside the `Shows` folder, with the settings the show had at the time. Once the show's own settings differ from those, they no longer apply. Renaming the show or editing its photos leaves them alone.

### Changes to the package for managing shows

- **Each photo gains its Tedography ID**, so a show can be edited and its links repaired.
- **Caption text is always included**, so captions can be turned on later. Before, it was sent only when they were on.
- **The show's ID never changes** when it's edited. The Frame app uses it to match a show with the changes made while watching.
- **Layout settings** are written by Tedography, in the same place as now.

These are optional additions, so `formatVersion` stays the same. Both apps have to be updated together, though: a Frame app from before step 8 drops anything it doesn't know when it saves a show.

**Shows made before this** can be listed, played, renamed and deleted, and their photos reordered, removed and added to. Linked photos are matched to Tedography's by path, and get their IDs at the next edit. Copies without IDs can't be refreshed or become links; to update one, remove it and add it again. Layout settings already chosen become the show's initial ones. Packages left in the outbox aren't needed, but aren't deleted without asking.

## The control window

Status: January 2, 2027. Built, in the Frame app only.

**Why (asked for):** the pointer should never have to leave the main display. Before this, the controls appeared over the photos, on the Thunderbolt Display.

**The big display shows only photos and captions. Everything to click is in one window on the main display.** It's the Shows window with these added:

- **Preview:** a small live copy of what's on the big display.
- **Playback:** previous, pause, next, time per photo, and captions.
- **Layouts:** the same choices as [the Layouts panel](#the-layouts-panel), in a tab beside the list of shows.
- **Messages:** missing photos, or a drive or display that isn't connected.
- **Shows:** the list.
- **Display** and **Stop:** choose where to play, and end the show.

Everything that needs the pointer on the big display has a replacement:

| Before | Instead |
|---|---|
| Move the mouse there to see the controls | They're in the control window |
| Click a photo there to enlarge it | Click it in the preview; it enlarges on the big display |
| Drag the show there the first time, then make it full screen | Choose the display from a menu; it's remembered |
| Leave full screen or close the show there | Click **Stop** |

- **Nothing appears on the big display** if the pointer strays onto it.
- **Closing or minimizing the window** doesn't stop the show. The Dock icon brings it back, always on a display the show isn't using.
- **Keys** work from this window: Space, ← → and C as now. Esc goes back from an enlarged photo but doesn't end the show. They work only while the Frame app is the active app.
- **With only one display,** the show has to share it, so the controls over the photos stay for that case.

The controls aren't in Tedography because they would stop working whenever it isn't running, and the Frame app plays shows without it.

Possible later: a menu bar icon with pause and next, to use while another app is active.

## Build order

1. **Package and player.** Agree on the format, then build the app against a hand-made package: crossfade, shuffle, loop, controls, staying awake. Done when it runs overnight on the external monitor while the main display is in use.
2. **Send to Frame.** The dialog, API route and export. Done when an album goes from Tedography to the monitor in one step.
3. **Frame behavior.** Remembered display, disconnect and reconnect, captions.

For [layouts](#layouts-several-photos-at-once), with step 4 built and steps 5 and 6 proposed:

4. **Automatic layouts.** Groups of up to four neighboring photos, chosen by shape; the layout checklist, more time for shared screens, click to enlarge, and layout settings that survive sending again. Frame app only.
5. **Better matches.** Keywords, capture times and always full screen, in both apps.
6. **Show together and never together**, if they're still needed.

For [managing shows](#managing-shows-in-tedography) and [the control window](#the-control-window), with steps 7, 8 and 10 built and 9 designed. None of them needs steps 5 or 6.

7. **Control window.** The preview, controls, display menu and Stop on the main display. Frame app only. Done when a show can be started, adjusted and stopped without the pointer leaving the main display.
8. **Shared library.** Photo IDs and captions in every new show; the Frame Shows page with Play, Rename and Delete; Play an earlier show in Send to Frame. Rename, Delete and adding shows leave the Frame app at the same time, and it starts keeping changes made while watching in its own file, because only Tedography writes to shows from then on.
9. **Initial settings.** Playback and layouts set in Tedography, where changing them replaces changes made while watching.
10. **Editing photos.** The show editor, Add to Show… and Refresh.

## Testing

- **Export:** unit tests for order, resizing, color profile, stripped metadata, skipped videos, and a failed send leaving nothing behind.
- **App:** unit tests for reading packages, for shuffle, and for Fit on Screen with landscape, portrait, panoramic and small photos; a newer `formatVersion` gets a clear message instead of a crash.
- **Managing shows:** unit tests for listing, renaming and deleting, for names already taken, and for how long changes made while watching last. For editing: that a failed edit leaves the show as it was, that an out-of-date one is refused, that original photos are never touched, and where a show that's playing carries on.
- **By hand:** overnight run with memory watched, monitor unplugged and replugged, Mac slept and woken.

## Not in the first version

TV-specific features, people's names in captions, videos, music, automatic album updates, several photos at once (since built, in step 4), on/off schedules, starting at login, remote control, and iPad or Apple TV versions. The package format leaves room for them.

A TV connected by HDMI should work as an ordinary external display, but the first version isn't tested on one and does nothing special for it (such as working around a TV that turns itself off).

# Tedography Frame: Design

Status: December 19, 2026. Step 1, the player, is built in `~/src/tedography-frame` and awaits its overnight test. Step 2, Send to Frame, is built in Tedography. From step 3, captions and the remembered display are built; resuming at login isn't.

A small Mac app that plays photos on an external monitor like a digital picture frame, while the main display stays free for other work. The frame will be the Thunderbolt Display (2560 × 1440); the 4K Samsung stays the main display. Tedography sends it a show; after that it runs on its own, with Tedography stopped and the photo drive unplugged.

## How it's used

1. In Tedography, select photos or open an album and choose **⋯ → Send to Frame…**.
2. Choose the show's name, time per photo, shuffle, and captions on or off. Click **Send**.
3. Tedography Frame opens and starts the show.
4. The first time, drag its window to the external monitor and make it full screen. It remembers that display.

Sending a show with the same name replaces it.

## Parts

| Part | Does | Where |
|---|---|---|
| Send to Frame dialog | Collects the photos, order, captions and settings | `apps/web` |
| Show export | Makes the photo copies, writes the package, opens the app | `apps/api`, new `/api/frame` route |
| Tedography Frame | Stores and plays shows | New repository, `~/src/tedography-frame` |

The show package is the only thing the two sides share. The app never calls Tedography's API or database, and Tedography never controls playback.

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

- **Copies, not links.** Each photo comes from its display JPEG, so edited and SlideScan versions are used. Photos larger than 3840 × 3840 are scaled down to fit that; smaller ones keep their size, and the app enlarges them on screen. Copies are JPEGs with their color profile kept. Originals are only read.
- **No private extras.** GPS and other metadata are stripped from the copies. Captions hold only the text shown on screen.
- **Captions are finished text.** The web app already works out which place name to show for each photo, so it sends that text.
- **Later edits:** a photo edited, rotated or trashed in Tedography stays as it was in the show until the show is sent again.
- **Size:** roughly 1–2 MB per photo (an estimate, to be measured).

### Why copies, and changing to links later

Copies keep a show playing when the photo drive is unplugged and when photos are edited, moved or trashed. They cost disk space, and a show has to be sent again to pick up edits.

Links would save the space, but they wouldn't reliably follow edits: replacing a slide's display gives the new JPEG a new filename and moves the old one to `Library/Trash`, so a link to it would break.

If shows grow large enough to make links worthwhile, a later `formatVersion` can let `file` point outside the package. The app should load every photo through one function, so that only that function and the export would need to change.

## Sending

1. The API checks that every photo exists and is readable. Videos are skipped and counted.
2. It builds the package in a temporary folder next to the destination, then renames it into place, so the app never sees a half-written show.
3. It runs `open -b com.tedography.frame <package>`, the way slide files open in Photoshop now.
4. The dialog shows progress, then what was sent and what was skipped.

Packages go in `TEDOGRAPHY_FRAME_OUTBOX`, a new optional setting; unset means the feature is off. The app copies a show into its own library, and Tedography's copy is replaced on the next send. Keep the outbox on the Mac's internal disk: macOS can then share the storage between the two copies instead of using the space twice.

The API and the app must be on the same Mac. To use another Mac, copy the package there and double-click it.

## The frame app

A native Swift app (SwiftUI, with AppKit for windows and displays).

- **Library:** shows live in `~/Library/Application Support/Tedography Frame/`. A simple list lets you play, rename or delete them.
- **Replacing a show that's playing:** the new version takes over at the next photo change.
- **Playback:** crossfade, shuffle, loop, and 1, 3, 5, 10, 15 or 30 seconds per photo. The crossfade is shorter when photos change quickly. Shuffle shows every photo once before repeating any. Only the current and next photos are held in memory.
- **Fit on Screen:** every photo is scaled up or down to be as large as the screen allows, keeping its aspect ratio. The whole photo always shows, centered, never cropped or stretched. Any space left over is black, such as at the sides of a portrait photo.
- **Controls:** pause, next, previous and time per photo. They appear when the mouse moves and hide after 3 seconds. Space, ← →, F and Esc work as in Tedography's slideshow.
- **Display:** remembers the last display a show was full screen on, by the ID macOS gives it, and opens shows there full screen. If that display is disconnected during a full-screen show, the show pauses and waits instead of taking over the main one, then continues when the display is back. A show started while it's disconnected opens in an ordinary window. Working on the main display doesn't interrupt the show.
- **Staying awake:** prevents display sleep only while a show is playing.
- **Restarting:** optionally opens at login and resumes the last show.
- **Bad files:** an unreadable photo is skipped and logged; the show keeps going.

**Captions** are optional small text over the photo, off by default: the date it was taken and the place, such as "June 4, 2019 · Florence". When on, a caption fades in at the bottom left with each photo and fades out after about 8 seconds; at 5 seconds per photo or less, it stays as long as the photo. The C key and a button turn captions on or off while a show plays, if the show was sent with them. A photo with no date or place shows only what it has, or nothing. People's names aren't included.

## Build order

1. **Package and player.** Agree on the format, then build the app against a hand-made package: crossfade, shuffle, loop, controls, staying awake. Done when it runs overnight on the external monitor while the main display is in use.
2. **Send to Frame.** The dialog, API route and export. Done when an album goes from Tedography to the monitor in one step.
3. **Frame behavior.** Remembered display, disconnect and reconnect, resume at login, captions.

## Testing

- **Export:** unit tests for order, resizing, color profile, stripped metadata, skipped videos, and a failed send leaving the old show intact.
- **App:** unit tests for reading packages, for shuffle, and for Fit on Screen with landscape, portrait, panoramic and small photos; a newer `formatVersion` gets a clear message instead of a crash.
- **By hand:** overnight run with memory watched, monitor unplugged and replugged, Mac slept and woken.

## Not in the first version

TV-specific features, people's names in captions, videos, music, automatic album updates, pairs of portrait photos, on/off schedules, remote control, and iPad or Apple TV versions. The package format leaves room for them.

A TV connected by HDMI should work as an ordinary external display, but the first version isn't tested on one and does nothing special for it (such as working around a TV that turns itself off).

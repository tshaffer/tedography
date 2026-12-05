# Supplied Display JPEGs — Design

Status: **implemented** (December 4, 2026) as approved, with the decisions
and implementation notes at the end of this document. Basic Sony ARW import
landed separately (commit 5be7fc3). No slides have been imported.

## Goal

One Tedography asset per accepted slide:

- **Original file:** the untouched Sony ARW, stored in a storage root as today.
- **Display file:** a JPEG processed by SlideScan, so cropping,
  straightening, orientation and color correction are visible.
- Thumbnails, grid, loupe, full screen, people detection and print all use the
  display JPEG. Download Original returns the ARW.
- Edit Queue, edited versions and the import behavior for every other file are
  unchanged.

## What Tedography already has

Every `MediaAsset` already separates its original file
(`originalStorageRootId`, `originalArchivePath`, `originalContentHash`,
`originalFileFormat`) from its display file (`displayStorageType`,
`displayArchivePath` or `displayDerivedPath`, `displayFileFormat`). Thumbnails
are built from the display file. An imported ARW today is one asset whose
display file is a JPEG made by `sips` at `display-jpegs/<original hash>.jpg`
in the derived root.

This feature lets that display file be a JPEG that someone supplies, rather
than one Tedography converts. There is no new versioning model and no second
asset.

## 1. Association: an import manifest

SlideScan writes a manifest once culling and processing are done. Tedography
reads it. Files are matched by path **and** SHA-256, never by filename alone.

```json
{
  "kind": "tedography-supplied-display-manifest",
  "manifestVersion": 1,
  "generatedBy": "slidescan",
  "storageRootId": "slides",
  "entries": [
    {
      "originalRelativePath": "Slides/Batch 1/DSC04068.ARW",
      "originalSha256": "…",
      "displayPath": "display/DSC04068.jpg",
      "displaySha256": "…",
      "externalId": "cap_…",
      "historicalDate": null
    }
  ]
}
```

- `originalRelativePath` is relative to the storage root. The ARW must
  already be in that storage root; Tedography imports in place, as it does now.
- `displayPath` is relative to the manifest file (an absolute path is also
  accepted). It is the source to copy from, not where the file ends up.
- `externalId` is SlideScan's capture ID. It is recorded on the asset so the
  two systems can always be matched up again.
- `historicalDate` is optional. It can carry a date and a precision when
  SlideScan knows one (see section 6). Normally it is null.

## 2. Validation (all-or-nothing for each entry)

Before anything is written, each entry is checked:

| Check | Failure |
|---|---|
| Manifest parses, `kind` and `manifestVersion` are recognized, `storageRootId` exists | Whole manifest rejected |
| `originalRelativePath` is inside the root, exists, and is a recognized RAW type | Entry error |
| The ARW's SHA-256 equals `originalSha256` | Entry error: "original changed or wrong file" |
| The display file exists, is a JPEG (magic bytes, not just the extension), decodes fully with sharp (`failOn: 'truncated'`), and is at least 1,000 px on its long side | Entry error |
| The display file's SHA-256 equals `displaySha256` | Entry error |
| The same original or display appears twice in the manifest | Both entries error |
| The ARW is already an asset | Not an error. See "Re-running a manifest" |

Running with `dryRun: true` reports what would happen without changing anything.
The UI always runs a dry run first.

## 3. Storage: copied into the archive, not the derived root

The derived root is rebuildable by design: thumbnails and converted JPEGs can
be regenerated from originals. A supplied display can't be, so it belongs
with the originals in the storage root, which is what gets backed up.

- It is copied, never moved, to
  `<ARW folder>/.tedography-display/<ARW stem>__<first 12 of display sha>.jpg`.
  The copy never overwrites an existing file and is re-hashed after copying.
- Names starting with `.` are already skipped by Import's folder scan and
  browse (`isIgnorableFileName`). So the copies never show up as new photos
  to import, and scanning needs no changes.
- The asset points to the copy as an ordinary `archive-root` display
  (`displayStorageRootId`, `displayArchivePath`). The media routes, display
  resolution, print and people detection already handle archive-root display
  files, as they do for JPEG originals.

**Alternative:** store the copy in the derived root under
`supplied-displays/<display sha>.jpg`. This is simpler, but only safe if the
derived root is backed up as carefully as the originals. That's for Ted to
decide.

## 4. Data model (additive and optional)

New optional fields on `MediaAsset`. They are absent on every existing asset,
which means the current behavior.

```ts
displaySource?: 'supplied' | null;        // absent = derived from the original as today
displayContentHash?: string | null;       // SHA-256 of the supplied display file
externalSourceId?: string | null;         // e.g. SlideScan capture id
cameraRole?: 'scanner' | null;            // make/model describe the scanning device (see Decisions)
```

For supplied displays, `width` and `height` are the **display JPEG's**
dimensions, because the grid and loupe layout use them. The ARW's dimensions
stay readable from the file.

## 5. Protecting supplied displays

Every place that regenerates or touches display files checks
`displaySource === 'supplied'`:

| Operation | Today | With a supplied display |
|---|---|---|
| Reimport (`refreshService`, mode `reimport`) | Rebuilds the display plan from the original's format, `sips`-converts it, re-reads EXIF, and **overwrites `captureDateTime`, width and height** | Keeps the display file. Verifies it still exists and that its hash matches `displayContentHash` (an error if not, with nothing changed). Rebuilds the thumbnail from it. Re-reads the ARW only for evidence fields (`exifCaptureDateTime`, camera make and model). Never touches `captureDateTime`, its source, width or height |
| Rebuild Derived Files (mode `rebuild-derived`) | Force-regenerates `display-jpegs/<hash>.jpg` | Skips display conversion. Rebuilds only the thumbnail from the supplied display |
| Rotate | Rotates the **original** file with `sips`, keeping a backup in the unrotated root. For an ARW, `sips` can't write RAW (exit 13), so it fails and restores the original | Rotates the **display JPEG**: writes a new rotated copy with a new hash, points the asset at it, and moves the previous copy to the root's `Trash/`. The ARW is never touched. Width and height are swapped as needed |
| `thumbnails:repair` / `thumbnails:rebuild` | Builds from the display file | Unchanged, and already correct |
| Asset integrity verification | Expects a derived display under `display-jpegs/` | Accepts an archive-root supplied display and also checks its hash |
| Verify Service | Checks that the original and display exist | Unchanged |
| Trash | Moves the original to the root's `Trash/` | Also moves the supplied display copy, so it isn't left orphaned |
| `backfillCaptureProvenance` and similar tools | Re-classify the date provenance from the file | Skip assets with `displaySource: 'supplied'` |

Display files that aren't supplied (JPEG, PNG, HEIC, TIFF, NEF, DNG, plain
ARW) follow exactly the current code paths.

## 6. Capture dates: never use the camera's clock

The A5100's clock was about 259 days behind. Its dates (March 18–20, 2026)
are neither scan dates nor photo dates. For manifest imports:

- `captureDateTime` comes from the entry's `historicalDate` if one is given
  (`captureDateTimeSource: 'manual'`). Otherwise it is `null`, with
  `captureDateTimeSource: 'none'`.
- `exifCaptureDateTime` keeps the camera value as evidence, as it does for
  every asset.
- `captureDateTimeMarkedWrong: true`. This existing flag means "a genuine EXIF
  date is inaccurate (e.g. wrong camera clock)".
- Reimport, as described above, never puts the camera date back, and never
  replaces a date set later with Set Capture Date.

Ordinary imports are unchanged: they still take EXIF dates.

## 7. Re-running a manifest

- If the ARW isn't an asset yet, it is imported.
- If the ARW is already an asset with the same `displayContentHash`, it is
  reported as `AlreadyImported` and nothing changes.
- If the ARW is already an asset with a different display hash (SlideScan
  reprocessed the slide), the entry is reported as `DisplayChanged` and
  nothing changes unless the request says `replaceDisplays: true`. With that
  flag, the new display is copied, the old copy moves to `Trash/`, and the
  thumbnail is rebuilt. Asset metadata, albums, keywords, people and dates are
  untouched.
- If the ARW is already a plain asset (imported earlier without a manifest),
  the supplied display is attached the same way, but only with
  `replaceDisplays: true`.

## 8. API and UI

- `POST /api/import/supplied-display-manifest`
  `{ storageRootId, manifestPath, albumId?, dryRun, replaceDisplays? }`
  returns one result per entry: `Imported`, `AlreadyImported`,
  `DisplayChanged`, `DisplayReplaced`, or `Error` with a reason. It uses the
  existing import permission.
- **Import dialog:** a new "Import from SlideScan manifest…" option. It shows
  the dry-run table, then offers Import.
- **Details panel:** "Display: processed image supplied by SlideScan", the
  external ID, and both download options (Original ARW / Display JPEG).

## 9. Unchanged, but worth knowing

- **Edit Queue export** copies the original, which would be the ARW. That is
  fine for Lightroom, but SlideScan's crop and orientation would not carry
  over. Exporting the display JPEG instead would be a separate decision.
- **Duplicate tooling** (`apps/duplicate-cli`) reads the original and falls
  back to a *derived* display JPEG. It can't read ARW or archive-root displays.
  Slide duplicates are handled in SlideScan before import anyway.
- **Camera make and model** will say Sony ILCE-5100, which is the scanning
  camera, not the camera that took the photo.

## 10. Tests

All tests use temporary storage, derived and unrotated roots, plus synthetic
JPEGs and fake RAW bytes. Tests that need a real ARW use one only when the
drive is connected, as SlideScan's tests do.

- **Matching:** path plus hash matching. A filename-only match isn't accepted,
  and an ARW whose hash differs from the manifest is rejected.
- **Validation failures:**
  - display missing
  - display is not a JPEG (a PNG renamed `.jpg`)
  - display truncated
  - display too small
  - display hash mismatch
  - a duplicated entry
  - a path escaping the root
  - unknown `manifestVersion` or storage root
  - in each case, nothing is written
- **Successful import:**
  - one asset per entry
  - original fields point at the ARW
  - the display is an archive-root copy with a matching hash
  - the thumbnail is made from the display
  - width and height come from the display
  - `captureDateTime` is null with `markedWrong` set, while `exifCaptureDateTime` keeps the camera value
  - with a `historicalDate`, the asset gets that date
- **Dry run:** reports the same results and writes nothing.
- **Re-run:** `AlreadyImported`, `DisplayChanged`, and `replaceDisplays`.
- **Reimport:** the supplied display is kept and the date is preserved; a
  missing or changed display is an error.
- **Rebuild derived:** nothing is written to `display-jpegs/`, and the
  thumbnail is rebuilt from the supplied display.
- **Rotation:** the display is rotated and the ARW is byte-identical afterward.
- **Trash:** both files are moved.
- **Integrity verification:** accepts supplied displays.
- **Normal imports, as regression tests:** JPEG, HEIC/TIFF/NEF/DNG and plain
  ARW produce exactly the same records and files as before. Reimport, rebuild
  and rotation of non-supplied assets are unchanged.

## 11. Estimated scope

| Piece | Size |
|---|---|
| Domain fields + Mongoose model | small |
| Manifest parsing and validation | ~250 lines |
| Import service and route | ~300 lines |
| Guards in reimport, rebuild, rotation, trash, integrity check, provenance tools | ~200 lines across 6 files |
| Import dialog option, dry-run table, details panel line | ~250 lines |
| Tests | ~500 lines |
| Docs (user manual, help topic, project summary) | small |

That's about two focused working sessions in Tedography, plus a small manifest
writer in SlideScan when its processing phase exists. Nothing is imported
until Ted runs the manifest import.

## Decisions (approved December 4, 2026)

1. **Storage:** supplied display copies live in the archive, in the hidden
   `.tedography-display/` folder beside each original. They are archival
   assets, backed up and integrity-checked like originals.
2. **Edit Queue:** unchanged. Exporting a slide sends the ARW.
3. **Camera metadata:** the Sony ILCE-5100 make/model is kept as scanning
   provenance. The smallest way to tell scanning-device metadata from
   historical camera metadata is one optional field, `cameraRole: 'scanner'`,
   set from the manifest's top-level `cameraRole`. Absent means "the camera
   that took the photo", so no existing asset changes. The Inspector labels a
   scanner's make/model **Scanned With** (not **Camera**) and its EXIF date
   **Scanner Clock Date** (not **File EXIF Date**).

## Implementation notes

Code: `apps/api/src/import/suppliedDisplay/`:
- `manifest.ts`: parsing and per-entry checks
- `displayFiles.ts`: JPEG validation, verified no-overwrite copies
- `importService.ts`: import, idempotency, replacement
- `maintenance.ts`: reimport, rebuild, rotation, integrity
- `productionDeps.ts`: wiring to MongoDB, storage roots and `sips`

Route: `POST /api/import/supplied-display-manifest`. UI: Import dialog →
**Import from SlideScan Manifest…** (`SuppliedDisplayImportDialog.tsx`).
Tests: `apps/api/src/import/suppliedDisplay.test.ts`.

Refinements made during implementation:

- **`captureDateTimeMarkedWrong: true`** is set when the original has an
  EXIF date, in addition to `captureDateTimeSource: 'none'`. This records
  that the camera date is known to be wrong.
- **A path that is already an asset with different original content** (the
  ARW changed after an earlier import) is reported as an `Error`, not
  silently replaced. Reimport it first.
- **The thumbnail path stays keyed by the original's hash.** Because a
  supplied display can change while the original doesn't, the web app now
  versions display and thumbnail URLs by `displayContentHash` when present
  (falling back to `originalContentHash`). Otherwise browsers would keep
  showing a cached pre-rotation image.
- **Rotation re-encodes the display JPEG** with `sips`, as rotation of JPEG
  originals already does. Each rotation writes a new file and moves the
  previous one to Trash.
- **Integrity checks:** `assets:verify` reports a changed supplied display as
  `DisplayContentMismatch`. Maintenance → Verify reports it under *Other*,
  to avoid changing the shared problem-category type.
- **`backfillCaptureProvenance`** skips supplied-display assets even with
  `--force`.
- **Albums:** the album option applies to newly imported assets only.
  Re-running a manifest doesn't add existing assets to an album.

## Duplicate detection tooling (investigated, unchanged)

`apps/duplicate-cli` tries each asset's original first. `sharp` can't decode
ARW ("unsupported image format"), so for a slide it falls back to the next
candidate. That candidate is the 400-px derived thumbnail, because the tool
only looks for a display JPEG in the *derived* root, not an archive-root
supplied display. Detection still works, at thumbnail resolution, and exact
duplicates are still found by the original's hash. If full-resolution
analysis of slides is ever wanted, the change is small: in `assetSource.ts`,
add an archive-root display candidate when `displaySource === 'supplied'`.
Slide duplicates are being handled in SlideScan before import, so this was
left alone.

## Known limitations

- **Plain reimport overwrites dates and location for all other assets.**
  Reimport of an asset *without* a supplied display re-reads the file and
  overwrites `captureDateTime` and location with the file's values, replacing
  any date set with Set Capture Date. This is existing behavior, left
  unchanged pending discussion; see `Docs/ISSUE_REIMPORT_OVERWRITES_USER_METADATA.md`.
  Supplied-display assets are protected.
- **Edit Queue imports of slides** (resolved). An edited version keeps the
  source's date and location whenever the source's date was established in
  Tedography (manual, marked wrong) or comes from a scanner, so it never picks
  up the scanner clock; ordinary photos keep the old "edited file's EXIF wins"
  behavior (`apps/api/src/editQueue/inheritedMetadata.ts`).
- **Attaching a supplied display to an ARW imported plainly** applies the same
  date rule as a new import (manifest historical date, else unknown) unless the
  user set the date by hand. Later display replacements never touch dates.
- **Large manifests run in batches.** The endpoint takes `offset`/`limit`
  (at most 200 entries per request) and returns `nextOffset`; the dialog sends
  batches of 25, retries a failed batch up to three times, and shows
  "Importing n of N". Every batch is safe to repeat (finished entries come back
  as Already imported), and only one manifest request runs at a time (a second
  gets 409). A stopped import is resumed by checking and importing again. The
  dry run still hashes every ARW, about a second per slide on a USB drive.
- **SlideScan doesn't write manifests yet.** That belongs to its processing
  phase.

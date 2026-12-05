# Issue: Reimport overwrites dates and locations set in Tedography

**Status:** open, recorded 2026-12-04. Behavior deliberately left unchanged pending discussion.
**Scope:** every asset *except* those with a supplied display (SlideScan), which are already protected.

## What happens

**Reimport Asset** (Inspector) and **Reimport Known Assets in Folder** (Maintenance) re-read the
original file and write its metadata over the asset (`refreshSourceAsset` in
`apps/api/src/import/refreshService.ts`, mode `reimport`):

| Field | After reimport |
|---|---|
| `captureDateTime` | the file's EXIF date, or `null` if it has none |
| `captureDateTimeSource` | re-classified from the file (`exif-original` / `exif-weak` / `none`) |
| `locationLatitude` / `locationLongitude` / `locationLabel` / `city` / `state` / `country` | the file's GPS (reverse-geocoded), or `null` |
| `locationSource` | re-classified from the file (`exif` / `none`) |

So any of these, set in Tedography, is lost on reimport:

- a date entered with **Set Capture Date** (`captureDateTimeSource: 'manual'`)
- a location entered with **Set Location** (`locationSource: 'manual'`)
- a location applied by **Fill Missing Locations** or the sibling suggestion (`locationSource: 'inherited'`)

Fields reimport does *not* touch, which can then disagree with the new values:

- `placeName`, `locationDisplayMode`, `customLocationLabel` stay as they were, so a Google place name
  can be shown next to coordinates that came back from the file (or next to none).
- `captureDateTimeMarkedWrong` stays as it was, now flagging a date the user never saw.

Rebuild Derived Files is not affected (it keeps the stored date and location).

## Why it wasn't changed

Reimport's current contract is "trust the file": it is the tool for picking up a file that was
edited or replaced on disk, including a date corrected in another program. Changing it alters what
existing users rely on, so it needs a decision rather than a quiet fix.

## Options for discussion

1. **Protect established values (recommended).** Reimport refreshes the file facts and the evidence
   fields (`exifCaptureDateTime`, camera make/model, size, hash) but leaves `captureDateTime` alone
   when its source is `manual`, and the location alone when its source is `manual` or `inherited`.
   This is the rule the Edit Queue import and supplied-display reimport now follow
   (`apps/api/src/editQueue/inheritedMetadata.ts`, `apps/api/src/import/suppliedDisplay/maintenance.ts`).
   Optionally report "kept your date; the file says …" when they differ.
2. **Ask.** Keep "trust the file" as the default, but have the Reimport dialog list assets whose
   manual date or location would be replaced and let the user choose per run.
3. **Leave as is** and document it in the Reimport help text.

Whichever is chosen, `placeName` / `locationDisplayMode` / `customLocationLabel` should move with
the location they describe, and `captureDateTimeMarkedWrong` should be cleared when the date it
flagged is replaced.

# Tedography — External Photo Editing with Lightroom Classic and Photoshop

## 1. Purpose

Tedography is the primary application for organizing, viewing, reviewing, and managing the user's photo library. Adobe Lightroom Classic and Adobe Photoshop are external applications used to edit photos.

The external editing workflow is designed to:

- Preserve the original photo in tedography.
- Maintain the highest practical image quality throughout editing.
- Associate each finished edit with its original photo.
- Support both simple and complex editing projects.
- Prevent filename collisions between different photos with identical original filenames.
- Retain Lightroom editing history and Photoshop layers when desired.
- Eliminate unnecessary working files when editing is complete.
- Maintain a single, organized Lightroom Classic catalog.

Tedography is the permanent photo library. Lightroom and Photoshop are the editing environment, not a second permanent photo library.

Scanned slides imported from SlideScan don't use this workflow. They're edited from the Inspector's **Edit Slide (SlideScan)** section, which replaces the slide's display rather than adding an edited copy. See **Editing Scanned Slides** in the app's Help, or section 11.4 of the user manual.

---

## 2. Folder organization

The external editing environment is located at:

`/Volumes/ShMedia/Tedography/Edit`

The following folder structure is used:

```text
Tedography/
└── Edit/
    ├── Active Edits/
    ├── Completed Edits/
    ├── Exported TIFFs/
    ├── Pending Deletion/
    ├── manifest.json
    └── notes.txt
```

### 2.1 Active Edits

Path:

`/Volumes/ShMedia/Tedography/Edit/Active Edits`

Contains working files for editing projects that have not yet been completed.

Examples include:

- Original working copies exported from tedography.
- Lightroom-generated Adobe sidecar files.
- Layered Photoshop TIFF working files.
- Photoshop PSD files, when explicitly needed.
- Intermediate editing files.
- Reference images, overlays and other project-specific resources.

Tedography exports original working copies to this folder.

Lightroom Classic catalogs the image files that are being edited. Other supporting files may exist in this folder without being cataloged in Lightroom.

### 2.2 Completed Edits

Path:

`/Volumes/ShMedia/Tedography/Edit/Completed Edits`

Contains working files for completed editing projects whose editing history or editable structure is worth retaining.

A completed project may include:

- The original working image.
- Adobe sidecar files.
- Layered Photoshop TIFFs or PSDs.
- Supporting project resources.

Cataloged images remain in the same Lightroom catalog after being moved to Completed Edits.

### 2.3 Exported TIFFs

Path:

`/Volumes/ShMedia/Tedography/Edit/Exported TIFFs`

Contains finished, rendered TIFF images exported from Lightroom or another external editor for reimport into tedography.

This is a temporary transfer folder, not an archive.

Finished images should not normally be added to the Lightroom catalog from this folder.

After successful import into tedography, the finished file should no longer remain in Exported TIFFs.

### 2.4 Pending Deletion

Path:

`/Volumes/ShMedia/Tedography/Edit/Pending Deletion`

An optional holding area for files believed to be unnecessary but not yet approved for permanent deletion.

This folder is particularly useful when cleaning up older, uncataloged working files.

Files in Pending Deletion should be reviewed before permanent deletion. Cataloged Lightroom working files should not be moved here through Finder without first addressing their catalog associations.

### 2.5 manifest.json

Tedography manages this file automatically.

It records the associations between original tedography assets, exported working filenames and the information required to match finished edits to their source photos.

The manifest may contain records from multiple editing sessions.

Tedography also records each working filename permanently in its database. If entries are missing from the manifest, or the file is lost, Tedography restores them from those records on the next export or import. A damaged, unreadable manifest is never overwritten.

Do not manually delete, rename, edit or relocate this file.

The continued existence of a manifest entry does not necessarily mean that the corresponding photo is still being edited.

### 2.6 notes.txt

Tedography generates this human-readable file during the Edit Queue export operation.

It contains filenames and editing notes associated with the export.

It is useful for reviewing editing instructions outside tedography, but it is not a substitute for manifest.json.

Do not rely on notes.txt as a permanent record of all active or completed projects.

---

## 3. Decide which editing workflow to use

There are three primary workflows.

### Workflow A — Simple Lightroom editing

Use this workflow for edits such as:

- Cropping.
- Straightening.
- Basic exposure adjustments.
- Simple color corrections.
- Minor shadow recovery.
- Straightforward people or object removal.

After importing the finished image into tedography, the Lightroom working files may be deleted if there is no reason to retain the editing history.

### Workflow B — Lightroom editing with retained history

Use this workflow when Lightroom alone is sufficient, but the editing work is worth retaining.

Examples include:

- Complex masking.
- Extensive local adjustments.
- Multiple AI removal operations.
- Significant restoration work.
- Alternative editing versions or virtual copies.
- Experiments that may be useful in the future.

After importing the finished image into tedography, move the working files into Completed Edits.

### Workflow C — Combined Lightroom and Photoshop editing

Use this workflow when editing requires capabilities beyond Lightroom.

Examples include:

- Complex people or object removal.
- Difficult reconstruction of image content.
- Precise Clone Stamp work.
- Layer-based retouching.
- Complex restoration.
- Compositing.
- Detailed manipulation of image elements.

Normally, begin editing in Lightroom, invoke Photoshop from Lightroom, save the Photoshop working file, return to Lightroom and export the finished TIFF from Lightroom.

Retain the working files in Completed Edits when the editing work is worth preserving.

The decision to retain or delete the working files can be made after editing is complete.

---

## 4. Export a photo from tedography

### 4.1 Add the photo to the Edit Queue

1. Locate the original photo in the tedography library.
2. Select the photo.
3. Add it to the Edit Queue.
4. Optionally provide notes describing the desired editing operation.

Examples of notes include cropping and removing people.

### 4.2 Export the working image

Tedography exports the photo when you add it to the Edit Queue. To export it again:

1. Open the Edit Queue.
2. Select the photo or photos to be edited.
3. Click Export.

Tedography creates working copies in:

`/Volumes/ShMedia/Tedography/Edit/Active Edits`

The source photo in the tedography library remains unchanged.

The exported working copy retains the original image format and image contents. A new export is given a filename that differs from the library filename, as described in Section 4.3.

Tedography updates manifest.json with the information required to associate the finished edit with the original photo.

### 4.3 Unique working filenames

Different photos in the tedography library may have identical filenames even though they are stored in different folders.

To keep such photos apart, tedography adds a unique identifier to the working filename of every newly exported photo, whether or not another photo currently shares its name.

Example:

| Role | Filename |
|---|---|
| Original library photo | IMG_5458.HEIC |
| Exported working photo | IMG_5458__tdgd435e48c.HEIC |
| Photoshop working file | IMG_5458__tdgd435e48c-Edit.tif |
| Finished Lightroom export | IMG_5458__tdgd435e48c-Edit_edited.tif |

Each photo has one permanent working filename, which is reused if the photo is exported again.

A working filename without an identifier occurs only for photos exported before identifiers were introduced, or when an unmodified copy under the library filename was already in Active Edits. Such names are kept as they are.

Preserve the identifier throughout editing.

Do not manually remove, replace or modify the identifier.

The working filename appears in the export result, under the photo in the Edit Queue (**Working file**) and in Find in Queue & History.

Photoshop's standard `-Edit` suffix and Lightroom's configured `_edited` suffix are compatible with the tested tedography import workflow.

---

## 5. Add the exported working photo to Lightroom Classic

Exporting from tedography does not automatically add the working image to Lightroom Classic.

### 5.1 Synchronize Active Edits

1. Open Lightroom Classic.
2. Enter the Library module.
3. Locate Active Edits in the Folders panel.
4. Right-click Active Edits.
5. Select Synchronize Folder.

Configure the synchronization dialog as follows:

| Setting | Recommended value |
|---|---|
| Import new photos | Checked |
| Show import dialog before importing | Checked |
| Remove missing photos from catalog | Unchecked |
| Scan for metadata updates | Unchecked |

If Lightroom reports missing photos, investigate them separately. Do not automatically remove missing catalog entries as part of a routine import operation.

### 5.2 Select the files to import

1. Click Synchronize.
2. In the Lightroom Import dialog, verify that the import method is Add.
3. Click Uncheck All if multiple files are selected.
4. Select only the newly exported working photos that are intended for editing.
5. Verify that the filenames match those exported by tedography.
6. Click Import.

The Add import method registers the files in the Lightroom catalog without copying or moving them.

Other files may appear in the Import dialog because Active Edits can contain uncataloged Photoshop files, reference images or other project resources. Do not import these automatically unless they are needed in Lightroom.

### 5.3 Verify the import

Confirm that:

- The imported photo appears in Lightroom.
- Its folder is Active Edits.
- Its filename matches the working filename shown in tedography.
- The photo opens successfully in the Develop module.

Do not create a second working copy using Lightroom's Copy or Move import methods unless there is a specific reason to do so.

---

## 6. Edit the photo in Lightroom Classic

1. Select the working photo.
2. Enter the Develop module by pressing D.
3. Perform the desired editing operations.

Common Lightroom operations include:

- Cropping and straightening.
- Global tone adjustments.
- White balance and color correction.
- Highlight recovery.
- Shadow recovery.
- Local adjustments using masks.
- Texture, clarity and dehaze adjustments.
- Sharpening and noise reduction.
- AI-powered distraction removal.

### 6.1 People removal

For photos containing unwanted people, consider using Lightroom's automatic People Removal feature first.

1. Open the Remove tool.
2. Expand Distraction Removal.
3. Select People.
4. Review the detected people and selection overlays.
5. Exclude any people that should remain in the photo.
6. Apply the removal.
7. Inspect the results.

Lightroom may miss people who are partially obscured, in deep shadows or overlapping other subjects.

Difficult remaining removals can be performed using Lightroom's manual Remove tool or Photoshop.

### 6.2 Masking

Use Lightroom masks when an adjustment should affect only part of an image.

Give meaningful names to important masks, especially for editing projects that will be retained.

Examples:

- Shaded Rock
- Sky
- Foreground
- Mountains
- Face — Left Person
- Water

Lightroom retains its editable adjustment history, masks and other catalog-specific information in its catalog and associated data.

Adobe may also create sidecar files, including files with an `.acr` extension.

Retain associated sidecar files when retaining a working image.

### 6.3 Decide whether Photoshop is necessary

If Lightroom can satisfactorily complete the image, skip the Photoshop workflow and proceed to Section 9.

If additional editing requires Photoshop, continue with Section 7.

---

## 7. Continue editing in Photoshop

### 7.1 Invoke Photoshop from Lightroom

For an ordinary tedography photo-editing project, the recommended practice is to invoke Photoshop from Lightroom rather than opening the working photo independently.

1. Select the photo in Lightroom.
2. Select Photo → Edit In → Edit in Adobe Photoshop.

On a Mac, the keyboard shortcut is Command + E.

If Lightroom presents an external editing options dialog for the initial transfer, select:

**Edit a Copy with Lightroom Adjustments**

This ensures that the image received by Photoshop includes the Lightroom adjustments.

Depending on the source image format and Adobe version, Lightroom may transfer the image directly without displaying this dialog.

### 7.2 Photoshop external editing preferences

The recommended Lightroom external editing preferences for Photoshop are:

| Setting | Recommended value |
|---|---|
| File Format | TIFF |
| Color Space | ProPhoto RGB |
| Bit Depth | 16 bits/component |
| Compression | ZIP, where available |

Use lossless compression.

These settings provide a high-quality working format suitable for continued editing.

### 7.3 Photoshop working filename

Photoshop and Lightroom normally create a working filename containing the `-Edit` suffix.

Example:

```text
Original Lightroom working file:
IMG_5458__tdgd435e48c.HEIC

Photoshop working file:
IMG_5458__tdgd435e48c-Edit.tif
```

Preserve the tedography identifier.

The Photoshop working file should normally reside in the same working folder as the Lightroom source image.

### 7.4 Use non-destructive Photoshop editing techniques

Whenever practical:

- Retain the original Background layer.
- Perform individual editing operations on separate layers.
- Give layers meaningful names.
- Use layer masks and adjustment layers where appropriate.
- Avoid flattening the working image.

For example, a complex people-removal project may contain layers named:

```text
Sky Cleanup
Remove Right Edge Person
Remove Central People
Repair Left Opening Edge
Remove Left Standing Person
Remove Seated Person
Background
```

Separate layers allow individual editing operations to be enabled, disabled, revised or removed later.

### 7.5 Remove Tool and Clone Stamp Tool

When performing retouching on an empty Photoshop layer, ensure the tool samples the underlying image layers.

For the Remove Tool, this normally means enabling Sample All Layers.

For the Clone Stamp Tool, select Current & Below or All Layers, depending on the project.

This allows the original Background layer to remain unchanged.

### 7.6 Save the Photoshop working file

When editing is complete:

1. Press Command + S.
2. Save the TIFF with its layers intact.
3. If TIFF Options are displayed, do not select Discard Layers and Save a Copy.
4. Close the document using Command + W.
5. Return to Lightroom.

Do not normally use Save As or Save a Copy when returning an image to Lightroom. These operations may create additional files that are not associated with the existing Lightroom catalog entry.

### 7.7 TIFF versus PSD

A layered Photoshop TIFF can preserve:

- Pixel layers.
- Adjustment layers.
- Layer masks.
- 16-bit color.
- Embedded color profiles.

A separate PSD is not necessary merely to preserve Photoshop layers.

The tested Lightroom–Photoshop–tedography workflow successfully retained all seven Photoshop layers in a TIFF, including after moving the TIFF into Completed Edits and reopening it.

PSD or PSB files may still be appropriate for specialized Photoshop projects, unusually large documents or workflows requiring them.

Neither TIFF nor PSD normally preserves Photoshop's complete interactive History panel after closing the document. Preserve meaningful editing operations using layers instead.

---

## 8. Verify the Photoshop working file in Lightroom

After saving and closing the Photoshop document, return to Lightroom.

The Active Edits folder should normally contain two cataloged images for the project:

1. The original working image with Lightroom adjustments.
2. The Photoshop-generated working TIFF with the Lightroom and Photoshop edits incorporated.

The original working image retains the editable Lightroom history and masks.

The Photoshop working TIFF retains its Photoshop layers and the rendered appearance of the Lightroom adjustments that were applied when the image was transferred.

### 8.1 Reopen an existing layered TIFF

To continue editing an existing Photoshop working TIFF:

1. Select the TIFF in Lightroom.
2. Press Command + E.
3. If prompted, select Edit Original.
4. Click Edit.

**Edit Original** opens the existing TIFF with its Photoshop layers.

Do not select Edit a Copy with Lightroom Adjustments when the objective is to reopen and continue working on the existing Photoshop layers. That option may render a new copy without the existing layer structure.

### 8.2 Lightroom metadata conflict warning

Lightroom may display a warning similar to:

"This photo has been changed in an external application. Should Lightroom overwrite the settings on disk?"

If the photo's metadata was not intentionally changed externally and the Lightroom catalog contains the desired metadata, select Overwrite Settings.

This writes Lightroom's metadata settings to the file. It does not normally flatten the TIFF or remove Photoshop layers.

If metadata was intentionally changed in Photoshop or another application, determine which metadata should be retained before proceeding.

Leave Don't show again unchecked.

### 8.3 Relationship between Lightroom and Photoshop edits

Lightroom and Photoshop maintain different editable stages of the project.

The Lightroom adjustments applied to the original working image before transfer to Photoshop are rendered into the Photoshop working TIFF.

Subsequent changes to the original Lightroom working image do not automatically propagate into the existing Photoshop working TIFF.

Additional Lightroom adjustments can be applied directly to the Photoshop working TIFF before exporting the final image.

However, those additional Lightroom adjustments will not automatically be visible when opening that TIFF in Photoshop using Edit Original.

---

## 9. Export the finished image from Lightroom

The recommended method for returning a finished image to tedography is to use the saved Lightroom export preset named:

**Export to tedography**

### 9.1 Select the correct image

For a Lightroom-only project, select the edited original working image.

For a combined Lightroom and Photoshop project, select the Photoshop working TIFF.

Do not select both images unless both are intentionally being returned as separate finished versions.

### 9.2 Invoke the export preset

1. Select the finished image in Lightroom.
2. Right-click its thumbnail.
3. Select Export → Export to tedography.

Alternatively, open the Lightroom Export dialog and select the saved preset.

### 9.3 Export preset configuration

The preset should use the following settings.

#### Export Location

| Setting | Value |
|---|---|
| Export To | Specific folder |
| Folder | /Volumes/ShMedia/Tedography/Edit/Exported TIFFs |
| Put in Subfolder | Unchecked |
| Add to This Catalog | Unchecked |
| Existing Files | Ask what to do |

#### File Naming

| Setting | Value |
|---|---|
| Rename To | Enabled |
| Naming template | Existing filename without extension, followed by `_edited` |
| Extensions | Lowercase |

The naming template must preserve any tedography identifier and Photoshop `-Edit` suffix.

Do not substitute a custom name that removes the connection to the original working filename.

#### File Settings

| Setting | Value |
|---|---|
| Image Format | TIFF |
| Compression | ZIP recommended; None is also lossless |
| Color Space | ProPhoto RGB |
| Bit Depth | 16 bits/component |
| Save Transparency | Unchecked |
| HDR Output | Unchecked |

Tedography handles ProPhoto RGB files as follows:

- The imported TIFF is stored unchanged.
- The display image and thumbnail are JPEGs that keep the embedded ProPhoto profile, so a color-managed browser shows them correctly.
- JPEG and PNG photo exports, and print JPEGs, are converted to sRGB.
- Exporting the original format gives you the ProPhoto TIFF itself, so the receiving application must be color-managed.

If a downstream color-management problem is discovered, investigate it before changing the permanent export preset.

#### Image Sizing

| Setting | Value |
|---|---|
| Resize to Fit | Unchecked |
| Resolution | 240 pixels per inch, or another preferred print-resolution metadata value |

When Resize to Fit is unchecked, Lightroom exports the full pixel dimensions of the edited image, subject to intentional cropping and other geometric adjustments.

The resolution field alone does not reduce the number of pixels in the image.

#### Output Sharpening

Disabled.

Any sharpening that is intentionally part of the Lightroom editing process remains incorporated in the exported image.

Additional output sharpening for a specific display or print medium is not applied by this preset.

#### Metadata

| Setting | Value |
|---|---|
| Include | All Metadata |
| Remove Person Info | Unchecked |
| Remove Location Info | Unchecked |
| Write Keywords as Lightroom Hierarchy | Unchecked unless desired |

#### Content Credentials

Do not include, unless explicitly desired.

#### Watermarking

Disabled.

#### Post-Processing

Do nothing.

### 9.4 Expected exported filename

For a Lightroom-only project:

```text
IMG_5461__tdgb01b4504.HEIC
    ↓
IMG_5461__tdgb01b4504_edited.tif
```

For a combined Lightroom and Photoshop project:

```text
IMG_5458__tdgd435e48c.HEIC
    ↓
IMG_5458__tdgd435e48c-Edit.tif
    ↓
IMG_5458__tdgd435e48c-Edit_edited.tif
```

### 9.5 Verify the export

Open Exported TIFFs in Finder and confirm that the expected finished TIFF exists.

Do not manually rename it if the filename is correct.

The Lightroom export is a rendered image incorporating the visible editing results. It is not the same file as the layered Photoshop working TIFF.

The exported TIFF does not preserve the Photoshop layer structure or the full Lightroom editing history.

---

## 10. Import the finished image into tedography

### 10.1 Verify that tedography recognizes the finished file

1. Return to tedography.
2. Open the Edit Queue. If it is already open, click the **Refresh** icon next to the close button.
3. Locate the **Waiting to Import** section.
4. Confirm that the finished TIFF is listed.
5. Confirm that its status is Ready to import.

The Import Edited Files button should indicate that a finished file is available for import.

### 10.2 Import the finished image

1. Click Import Edited Files. The **Classify Edited Files** dialog opens, listing each file that is ready to import.
2. Leave checked the files you want to import.
3. Set each file to **Manual** or **AI**. For Lightroom and Photoshop work, this is normally Manual.
4. Click **Confirm Import**.

Nothing is imported until you confirm.

Do not use tedography's ordinary photo import workflow for an externally edited photo that should be associated with its original.

The Edit Queue import operation uses the filename and manifest information to associate the finished edit with the correct original asset.

### 10.3 Verify the imported image

Confirm that:

- The finished image appears in tedography.
- The original photo still exists.
- The finished image is associated with the correct original.
- The finished image is in the expected album or folder.
- The image dimensions are correct.
- The colors and brightness are consistent with the external editor.
- The original capture date and location information have been retained, when available.

How the capture date and location are chosen: by default they come from the finished file's metadata (Lightroom carries the original's over, and a date corrected in Lightroom is kept), and from the original photo when the finished file has none. A date or location that was set in tedography always wins instead: a date entered with Set Capture Date, a date marked wrong, or a location set with Set Location or Fill Missing Locations. Scanned slides never take a date or location from the finished file, because its metadata holds the scanner's clock, not the slide's date; a slide with an unknown date stays unknown.
- The corresponding Edit Queue entry has been resolved.

The expected behavior is for tedography to generate the appropriate display image and retain the imported TIFF as the finished image asset.

### 10.4 Verify Edit History

1. Open the Edit Queue menu in the toolbar and choose **Find in Queue & History…**.
2. Search for the original basename, working filename or edited filename.

**View Edit History**, in the same menu, shows the same details for each recently processed file.

For example, search for:

`IMG_5458`

The result should associate the following:

| Role | Example |
|---|---|
| Original photo | IMG_5458.HEIC |
| Working photo | IMG_5458__tdgd435e48c.HEIC |
| Finished edit | IMG_5458__tdgd435e48c-Edit_edited.tif |

The editing date, edit method and appropriate album or folder should also be present.

### 10.5 Verify the Exported TIFFs folder

Check Exported TIFFs in Finder.

The successfully imported TIFF should no longer remain in this folder.

If other files are still waiting to be imported, retain them until their corresponding imports have been completed.

Do not use **Delete Waiting Edits** merely as a routine step after every import. It can remove files that have not yet been imported.

---

## 11. Complete the editing project

After successfully importing and verifying the finished image in tedography, decide whether to retain the external editing files.

Do not delete or archive the working files before the finished image has been successfully imported and verified.

### 11.1 Option A — Delete unnecessary working files

Use this option for simple or one-off edits when the Lightroom editing history and Photoshop layers are not worth retaining.

1. Verify that the original and finished images exist in tedography.
2. Open Lightroom Classic.
3. Enter the Library module.
4. Select Active Edits.
5. Select the working image and any associated cataloged working images that are no longer needed.
6. Press Delete.
7. Select Delete from Disk.

Delete from Disk removes the selected working images from the Lightroom catalog and removes their corresponding working files from disk.

This is different from Remove, which removes the catalog entries but leaves the physical working files on disk.

Use Delete from Disk only for disposable working copies, not for the originals stored in tedography's permanent Media folders.

After deleting:

1. Examine Active Edits in Finder.
2. Verify that the unnecessary working files are gone.
3. Check for remaining associated sidecars or intermediate files.
4. Remove confirmed unnecessary leftovers, or move uncertain uncataloged files into Pending Deletion.

Deleting a Lightroom catalog entry discards its catalog-specific editing history unless that history is recoverable from a separate backup.

### 11.2 Option B — Retain Lightroom editing history

Use this option when Lightroom edits are worth preserving.

1. Open Lightroom Classic.
2. Enter the Library module.
3. Select Active Edits.
4. Select the working image and any associated cataloged images or virtual copies that should be retained.
5. Drag the selected image thumbnails onto Completed Edits in the Folders panel.
6. Confirm the move if prompted.

Move cataloged working images using Lightroom, not Finder.

This keeps Lightroom's catalog associations intact.

Lightroom should move the associated recognized sidecar files with the working image. Verify this using Finder when appropriate.

### 11.3 Option C — Retain Lightroom and Photoshop editing history

For a combined Lightroom and Photoshop project:

1. Close any open Photoshop documents associated with the project.
2. Open Lightroom Classic.
3. Enter the Library module.
4. Select Active Edits.
5. Select both the original working image and the layered Photoshop working TIFF.
6. Select any additional cataloged working images that are worth retaining.
7. Drag the selected thumbnails onto Completed Edits.
8. Confirm the move if prompted.

A typical completed project contains:

```text
Completed Edits/
├── IMG_5458__tdgd435e48c.HEIC
├── IMG_5458__tdgd435e48c.acr
└── IMG_5458__tdgd435e48c-Edit.tif
```

The files serve different purposes:

| File | Purpose |
|---|---|
| HEIC | Original Lightroom working image |
| ACR | Additional Adobe editing data |
| Layered TIFF | Editable Photoshop project |

The Lightroom catalog retains the Develop history and editable Lightroom mask information.

The layered TIFF retains the Photoshop layers.

The finished rendered TIFF is stored separately in the tedography library.

### 11.4 Verify the archived project

For important projects, verify the following:

1. Both working images appear in Completed Edits in Lightroom.
2. Both physical working files exist in Completed Edits in Finder.
3. Associated Adobe sidecar files exist alongside the corresponding images.
4. No unnecessary copies remain in Active Edits.
5. The original working image opens in Lightroom Develop.
6. The Lightroom History panel contains the previous editing operations.
7. The Lightroom masks and their adjustment values remain accessible.
8. The Photoshop working TIFF can be reopened using Edit Original.
9. The Photoshop layers remain intact.

It is not necessary to perform every detailed verification for every routine project once confidence in the workflow has been established.

---

## 12. Reopen a completed editing project

A completed project can be edited again without exporting a new working copy from tedography.

### 12.1 Locate the project

In tedography:

1. Open the Edit Queue menu in the toolbar and choose **Find in Queue & History…**.
2. Search for the original or edited filename.
3. Identify the associated working filename.

In Lightroom:

1. Select Completed Edits.
2. Locate the corresponding working image or Photoshop working TIFF.

### 12.2 Return the project to Active Edits

For a substantial new editing session, the recommended practice is to move the retained working images from Completed Edits back into Active Edits using Lightroom's Folders panel.

Move associated cataloged images together.

This makes the project's active status clear.

### 12.3 Resume Lightroom editing

Open the original working image in Develop.

Its retained editing history and masks can be inspected and adjusted.

Changes made to this image will not automatically update an existing Photoshop working TIFF.

### 12.4 Resume Photoshop editing

Select the layered Photoshop working TIFF in Lightroom.

Press Command + E and select Edit Original if prompted.

The retained Photoshop layers should be accessible.

Save the changes using Command + S and return to Lightroom.

### 12.5 Return a revised finished image to tedography

Tedography never replaces an existing edited version. A revision is imported as an additional version, linked to the same original, and the earlier version stays in the library.

The revision therefore needs a filename that is not already used:

1. Export the revised image using Export to tedography.
2. In Exported TIFFs, add a version ending after `_edited`, keeping everything before it. For example:

```text
IMG_5458__tdgd435e48c-Edit_edited_v2.tif
```

3. In tedography, open the Edit Queue, click Import Edited Files and confirm the import.

The photo does not need to be added to the Edit Queue again.

If you import a revision under the same filename as an earlier version, the import fails with the message that a file already exists at the destination. Nothing is overwritten, the revised file stays in Exported TIFFs, and Edit History records the failed attempt. Rename the file with a new version ending and import it again.

To remove an earlier version you no longer want, handle it in the tedography library as a separate step.

---

## 13. Complex editing projects and project-specific subfolders

For ordinary editing projects, storing working files directly in Active Edits is sufficient.

For more complex projects, a dedicated project subfolder may be useful.

Example:

```text
Active Edits/
└── Desert Rock Formation/
    ├── Source working image
    ├── Adobe sidecar
    ├── Layered Photoshop TIFF
    ├── Reference images
    └── Supporting resources
```

### 13.1 Create a project subfolder

Within Lightroom:

1. Right-click Active Edits in the Folders panel.
2. Select the option to create a folder inside Active Edits.
3. Enter a descriptive folder name.
4. Move the relevant cataloged images into the new folder using Lightroom.

Uncataloged project resources can be organized in the project folder using Finder.

Do not move cataloged images using Finder.

### 13.2 Use of Photoshop outside Lightroom

Invoking Photoshop from Lightroom is the preferred workflow for ordinary tedography photo editing.

However, Photoshop may also be used independently when working on:

- Composite images.
- Reference resources.
- Graphics.
- Complex multi-image projects.
- Specialized Photoshop documents.

When a Photoshop file is created independently, it is not necessarily added to Lightroom automatically.

Import it using Lightroom's Add method if cataloging it is desirable.

### 13.3 Archive a project subfolder

When the project is complete, move its cataloged images or the entire project folder using Lightroom, as appropriate.

Verify that all uncataloged supporting resources have also been relocated.

Lightroom's standard export preset should continue to send finished TIFFs to Exported TIFFs regardless of the working project's subfolder.

Tedography's filename and manifest matching requirements still apply.

---

## 14. Understand where editing information is stored

There are several distinct types of editing information.

| Editing information | Primary storage |
|---|---|
| Original library photo | Tedography library |
| Finished rendered edit | Tedography library |
| Association between original and finished edit | Tedography Edit History |
| Working filename association | Tedography database and manifest |
| Lightroom Develop history | Lightroom catalog |
| Lightroom virtual copies | Lightroom catalog |
| Lightroom masks and editable adjustments | Lightroom catalog and associated Adobe data |
| Additional Adobe editing data | Associated sidecars, when present |
| Photoshop layers and layer masks | Layered TIFF, PSD or PSB |
| Photoshop interactive History panel | Normally available only during the open editing session |

Tedography's finished TIFF preserves the appearance of the edited image, not the full editable Lightroom and Photoshop project.

Retaining the working files and maintaining backups of the Lightroom catalog and associated catalog data are necessary to preserve the ability to revisit complex editing work.

A TIFF, HEIC or sidecar file alone is not a complete replacement for the Lightroom catalog.

---

## 15. Troubleshooting

### 15.1 The exported photo does not appear in Lightroom

Possible causes:

- Active Edits has not been synchronized.
- The photo was unchecked in the Import dialog.
- Lightroom believes the image is a duplicate.
- The working file is in a project subfolder.

Recommended action:

Verify the exported file in Finder, then synchronize the appropriate Lightroom folder and import the file using Add.

### 15.2 Lightroom reports a missing photo

A missing photo means Lightroom has a catalog entry but cannot locate the corresponding physical image.

This commonly occurs when a cataloged image is moved, renamed or deleted outside Lightroom.

To recover it:

1. Click the missing-photo exclamation mark.
2. Select Locate.
3. Navigate to the correct matching working file.
4. Select the file.

Relinking preserves the existing catalog entry and its editing history.

Only relink to the actual corresponding source image, not a different photo with a similar filename.

If the physical source file can no longer be found and the editing history is not worth retaining, remove the missing entry from the catalog.

### 15.3 Lightroom still shows a missing-photo count after relinking

The Missing Photographs view may need to be regenerated.

Use Library → Find All Missing Photos to perform a new check.

### 15.4 Photoshop opens a file without the previous layers

Verify that the correct layered working TIFF was selected.

The finished TIFF in tedography or Exported TIFFs is normally a rendered image without editable Photoshop layers.

When opening the layered working TIFF from Lightroom, use Edit Original rather than Edit a Copy with Lightroom Adjustments.

### 15.5 Tedography does not recognize the finished TIFF

Verify that:

- The file is directly in Exported TIFFs, not in a subfolder.
- The filename retains the assigned tedography identifier, if present.
- The filename contains the expected `_edited` marker.
- The file corresponds to an original exported through the Edit Queue.
- The required manifest information is present.
- The filename has not been manually changed in an incompatible manner.

A filename containing `-Edit_edited.tif` is supported by the tested workflow.

The name must be the working filename without its extension, then optionally an Adobe suffix (`-Edit`, `-Edit-2`, `-Enhanced`, `-Enhanced-NR`, `-Enhanced-SR`, `-HDR` or `-Pano`), then `_edited`, then optionally a version ending such as `_v2`.

For a working filename with a tedography identifier, a description beginning with a hyphen may be added before `_edited`, for example `IMG_5458__tdgd435e48c-sky-cleanup_edited.tif`. Older names without an identifier do not allow descriptions.

Do not modify manifest.json manually to resolve the problem.

### 15.6 A finished image has incorrect colors in tedography

Compare the image in Lightroom or Photoshop against its appearance in tedography.

Verify the embedded color profile and the tedography color-conversion workflow.

A high-quality master TIFF may use ProPhoto RGB while tedography generates color-managed display images suitable for browsers and other downstream applications.

Converting a color profile is different from merely assigning or removing a profile.

Investigate color-management problems rather than compensating for them by changing the editing adjustments.

### 15.7 There are more files in Finder than in Lightroom

This is normal.

Lightroom catalogs selected image files, not every file in a working directory.

Additional files may include:

- Adobe sidecars.
- Intermediate TIFFs.
- Uncataloged PSDs.
- Reference images.
- Overlays.
- Temporary files.
- Manifest and notes files.

Review these files individually.

Do not automatically import every file into Lightroom or delete every file that is not cataloged.

### 15.8 Lightroom warns about external metadata changes

If Lightroom's metadata is authoritative and no intentional external metadata changes were made, select Overwrite Settings.

If external metadata changes should be retained, investigate the differences before choosing how to resolve the conflict.

Do not permanently suppress metadata conflict warnings.

### 15.9 Lightroom's catalog becomes cluttered

Review Active Edits periodically.

For each project, determine whether it is:

- Still active.
- Complete and worth retaining.
- Complete and disposable.
- Missing its source file.
- Abandoned.

Archive worthwhile projects in Completed Edits.

Delete disposable working copies using Lightroom's Delete from Disk operation.

Do not use Lightroom's All Photographs view as the primary indicator of pending editing work. Use Active Edits instead.

### 15.10 Check that tedography’s records and the edit folders agree

Open the Edit Queue menu in the toolbar and choose **Check Edit Queue…**. It requires the maintenance permission.

It compares the Edit Queue, Edit History, the export records, `manifest.json` and the files on disk, and groups what it finds under **Needs attention**, **For your information**, **Not checked** and **Passed**. It is read-only. It does not examine the Lightroom Classic catalog, and it does not report files in Pending Deletion.

---

## 16. Permanent file-management rules

1. Tedography is the permanent photo library.
2. Use a single Lightroom Classic catalog for routine editing.
3. Export original working copies through tedography's Edit Queue.
4. Import working images into Lightroom using Add.
5. Use Active Edits for unfinished editing projects.
6. Use Completed Edits for worthwhile completed projects.
7. Use Exported TIFFs only for finished images awaiting import into tedography.
8. Preserve tedography-generated filename identifiers.
9. Invoke Photoshop from Lightroom for ordinary combined editing projects.
10. Retain Photoshop layers in working TIFFs when future editing is desirable.
11. Use the Export to tedography preset for finished images.
12. Import finished images through tedography's Edit Queue.
13. Verify the finished image before deleting working files.
14. Move cataloged files using Lightroom, not Finder.
15. Preserve associated Adobe sidecar files.
16. Do not manually modify manifest.json.
17. Do not flatten layered working files merely to return a finished image to tedography.
18. Maintain backups of the Lightroom catalog, associated catalog data and retained working files.
19. Do not delete original photos from tedography's permanent library as part of Lightroom cleanup.
20. Do not assume that a successful image import verifies every possible color-management, printing or revision-handling scenario.

---

## 17. Quick-reference editing workflows

### 17.1 Simple Lightroom edit — discard working files

```text
Tedography: Select photo
    ↓
Add to Edit Queue
    ↓
Export to Active Edits
    ↓
Lightroom: Synchronize Active Edits
    ↓
Import using Add
    ↓
Edit in Lightroom
    ↓
Export to tedography preset
    ↓
Exported TIFFs
    ↓
Tedography: Import Edited Files → Confirm Import
    ↓
Verify finished image and Edit History
    ↓
Lightroom: Delete from Disk
    ↓
Check for remaining temporary files
```

### 17.2 Lightroom edit — retain editing history

```text
Tedography: Select photo
    ↓
Add to Edit Queue
    ↓
Export to Active Edits
    ↓
Lightroom: Synchronize and import
    ↓
Edit in Lightroom
    ↓
Export to tedography preset
    ↓
Tedography: Import Edited Files → Confirm Import
    ↓
Verify finished image and Edit History
    ↓
Lightroom: Move working image to Completed Edits
```

### 17.3 Lightroom and Photoshop edit — retain editing history

```text
Tedography: Select photo
    ↓
Add to Edit Queue
    ↓
Export to Active Edits
    ↓
Lightroom: Synchronize and import
    ↓
Perform initial Lightroom adjustments
    ↓
Command + E
    ↓
Edit in Photoshop using separate layers
    ↓
Command + S
    ↓
Command + W
    ↓
Return to Lightroom
    ↓
Select Photoshop working TIFF
    ↓
Export to tedography preset
    ↓
Tedography: Import Edited Files → Confirm Import
    ↓
Verify finished image and Edit History
    ↓
Lightroom: Move HEIC and layered TIFF
to Completed Edits
    ↓
Verify sidecars and retained editing information
```

---

## 18. Frequently asked questions

### Do I need a separate Lightroom catalog for completed edits?

No. Use a single Lightroom catalog with Active Edits and Completed Edits folders.

### Does tedography automatically add exported photos to Lightroom?

No. Synchronize Active Edits and import the desired photos using Add.

### Should I import every file found during synchronization?

No. Import only the images that you intend to edit or manage in Lightroom.

### Should I always start editing in Lightroom?

Normally, yes, for individual tedography photo-editing projects. Specialized Photoshop projects may justify starting directly in Photoshop.

### Should I invoke Photoshop from Lightroom?

Normally, yes. This helps maintain the Lightroom catalog association and transfers the Lightroom-adjusted image into Photoshop.

### Do I need a PSD to preserve Photoshop layers?

No. A layered TIFF can preserve the Photoshop layers needed for the normal workflow.

### What is the difference between the Photoshop working TIFF and the finished TIFF?

The Photoshop working TIFF retains editable layers. The finished TIFF is the rendered image returned to tedography.

### Why are there two images in Lightroom after using Photoshop?

One is the original working image with Lightroom history. The other is the Photoshop working image containing the Photoshop edits and the rendered initial Lightroom adjustments.

### How do I reopen the Photoshop layers?

Select the layered working TIFF in Lightroom, press Command + E and choose Edit Original.

### Does the finished TIFF in tedography contain all my Lightroom editing history?

No. Retain the Lightroom working image, catalog and associated data if that history is important.

### What is an ACR file?

An Adobe sidecar containing additional editing data associated with an image. Retain it alongside the corresponding working image when preserving editing work.

### Should I move completed photos using Finder?

No, not if they are cataloged in Lightroom. Move them using Lightroom's Folders panel.

### Can I delete the working image after importing the finished edit?

Yes, provided the original and finished images have been verified in tedography and you do not need the external editing history.

### Should I choose Remove or Delete from Disk in Lightroom?

Choose Delete from Disk when the working copy is no longer needed anywhere. Choose Remove when you intentionally want to retain the physical file but no longer want Lightroom to catalog it.

### Why did tedography add a code to the filename?

The code distinguishes photos that could otherwise have conflicting working filenames. Preserve it throughout editing.

### Can tedography recognize Photoshop's `-Edit` suffix?

Yes. The combined Lightroom and Photoshop workflow has been successfully tested with a finished filename ending in `-Edit_edited.tif`.

### Can I edit several photos at once?

Yes. Export multiple photos from the Edit Queue, import the desired working files into Lightroom and edit them individually or as a batch. Verify the finished files and their associations before importing them.

### What should I do if I find old files that are not in Lightroom?

Determine whether they are needed by an existing editing project, have already been imported into tedography, or are disposable. Use Pending Deletion for uncertain uncataloged files.

### Is moving an image to Completed Edits equivalent to backing it up?

No. Moving a working image organizes it but does not create a backup. Back up the retained working files and Lightroom catalog separately.

---

## 19. Validated workflow examples

### Example 1 — IMG_5461: Lightroom-only crop

Original:

`IMG_5461.HEIC`

Working image:

`IMG_5461__tdgb01b4504.HEIC`

Finished edit:

`IMG_5461__tdgb01b4504_edited.tif`

Verified results:

- Successful export from tedography.
- Successful import into Lightroom.
- Successful cropping.
- Successful export using the saved Lightroom preset.
- Unique working identifier preserved.
- Successful import into tedography.
- Correct Edit History association.
- Original photo retained.

This is the reference example for a simple Lightroom-only editing workflow.

### Example 2 — IMG_5458: Combined Lightroom and Photoshop editing

Original:

`IMG_5458.HEIC`

Lightroom working image:

`IMG_5458__tdgd435e48c.HEIC`

Adobe sidecar:

`IMG_5458__tdgd435e48c.acr`

Photoshop working image:

`IMG_5458__tdgd435e48c-Edit.tif`

Finished edit:

`IMG_5458__tdgd435e48c-Edit_edited.tif`

Editing operations included:

- Lightroom automatic people removal.
- Global Lightroom tone adjustments.
- A complex Lightroom brush mask.
- Local Lightroom lighting and color adjustments.
- Photoshop people removal.
- Photoshop Clone Stamp repairs.
- Photoshop sky cleanup.

Verified results:

- Successful transfer from Lightroom to Photoshop.
- Full 5712 × 4284 pixel dimensions retained.
- Photoshop 16-bit RGB working format retained.
- Seven Photoshop layers saved in a TIFF.
- Photoshop layers successfully reopened from Lightroom.
- Finished TIFF successfully exported.
- Tedography recognized the `-Edit_edited` filename suffix.
- Successful import into tedography.
- Correct association in Edit History.
- Original library photo retained.
- Lightroom working HEIC and layered Photoshop TIFF moved into Completed Edits.
- Associated ACR sidecar present in Completed Edits.
- Lightroom Develop history preserved after moving.
- Lightroom mask geometry and adjustment values preserved after moving.
- All seven Photoshop layers preserved after moving.
- Lightroom metadata conflict resolved without losing Photoshop layers.

This is the reference example for a complex editing project with retained editing information.

A folder check on November 27, 2026 found no leftover files for either example in Active Edits or Exported TIFFs.

These tests validate the ordinary editing, filename matching, reimport and archival workflow. They do not independently validate all possible color-profile conversions, printing workflows, duplicate-name edge cases or repeated-version import behavior.

// Editing a slide's display through SlideScan, from inside Tedography.
// The API runs SlideScan's CLI (TEDOGRAPHY_SLIDESCAN_DIR) for a scanner photo
// identified only by its asset ID; see slidescan/docs/PROPOSED_INTEGRATED_EDITING.md.

export interface SlideScanStatusResponse {
  // TEDOGRAPHY_SLIDESCAN_DIR is set and looks like a SlideScan checkout.
  enabled: boolean;
  problem: string | null;
  photoshop: {
    // The TEDOGRAPHY_PHOTOSHOP_APP path, if set.
    appPath: string | null;
    // Set, and the app exists. Otherwise files are shown in Finder instead.
    available: boolean;
    problem: string | null;
  };
}

export type SlideScanCheckName = 'decode' | 'size' | 'orientation' | 'color' | 'render';

export interface SlideScanCheck {
  name: SlideScanCheckName;
  ok: boolean;
  detail: string;
  // Only the render comparison can be overridden (allowMismatch, with a note).
  overridden?: boolean;
}

export interface SlideScanJpegCandidate {
  path: string;
  modified: string;
}

export interface SlideScanFinishedFile {
  path: string;
  sha256: string;
  bytes: number;
  width: number;
  height: number;
  modified: string;
}

export interface SlideScanDisplayRef {
  kind: 'render' | 'cleaned' | 'hand';
  path: string;
  sha256: string;
}

// Everything the editing actions and the "Use Finished Edit as Display" dialog
// need about one slide. Nothing is written to produce it.
export interface SlideScanEditInfo {
  assetId: string;
  slideName: string;
  captureId: string;
  // The slide's JPEGs in its hand-edits folders, newest first. The first is
  // only a suggestion; a replacement always names its file.
  candidates: SlideScanJpegCandidate[];
  suggested: string | null;
  // The JPEG the checks below are about (the one asked for, or the suggestion).
  file: SlideScanFinishedFile | null;
  checks: SlideScanCheck[];
  warnings: string[];
  // Why it can't be used as it stands (empty when ok).
  problems: string[];
  ok: boolean;
  work: {
    // Recorded with the current registration; kept unless removed.
    recorded: Array<{ path: string; exists: boolean }>;
    // Found in the slide's folders and not recorded yet.
    found: string[];
  };
  // Layered files to offer for "Continue Photoshop Edit".
  psds: string[];
  previous: { path: string; sha256: string; note: string | null; registeredAt: string } | null;
  // Filled from the previous registration when the same JPEG is kept.
  note: string | null;
  registration: 'new' | 'replace' | 'unchanged';
  renderPath: string;
  // The display SlideScan would supply now, and the one Tedography shows.
  slideScanDisplay: SlideScanDisplayRef;
  tedographyDisplaySha256: string | null;
  // They differ: a replacement didn't finish importing, or the photo was
  // rotated in Tedography. "Retry import" finishes the former.
  displaysDiffer: boolean;
  // Edit in progress: the slide's JPEGs and working files changed after its
  // current display was registered (any at all while it uses its render),
  // newest first.
  pending: SlideScanPendingFile[];
  // The slide's working RAW and sidecar (from Edit RAW), if both are still there;
  // edited: the sidecar holds saved Camera Raw or Lightroom settings. Null: none yet.
  rawEdit: { arwPath: string; xmpPath: string; edited: boolean } | null;
  // Where the slide's files are, for the Inspector's Slide Files list: the
  // master scan (SlideScan's source, read-only), and Tedography's original and
  // the display file it shows. Null when unknown.
  masterPath: string | null;
  tedographyOriginalPath: string | null;
  tedographyDisplayPath: string | null;
}

export interface SlideScanPendingFile {
  path: string;
  kind: 'jpeg' | 'work';
  modified: string;
}

// One display a slide has had: each registered JPEG, and SlideScan's render.
export interface SlideScanDisplayVersion {
  kind: 'render' | 'cleaned' | 'hand';
  path: string;
  sha256: string;
  // The note it was first registered with (null for the render).
  note: string | null;
  work: string[];
  firstRegistered: string | null;
  lastRegistered: string | null;
  // SlideScan's current display.
  current: boolean;
  // The file is there unchanged; only an available version can be restored.
  status: 'available' | 'missing' | 'changed';
  mismatchOverride: boolean;
}

export interface SlideScanDisplayHistoryResponse {
  assetId: string;
  slideName: string;
  // Newest registration first; the render last.
  versions: SlideScanDisplayVersion[];
  events: Array<{ at: string; action: 'register' | 'unregister'; kind: 'cleaned' | 'hand' | null; path: string | null; note: string | null }>;
  tedographyDisplaySha256: string | null;
}

export interface SlideScanRestoreRequest {
  // 'render', or the path of a version from the history.
  to: string;
  // The version's SHA-256 as shown: refused if it no longer matches.
  expectSha256: string;
  // Optional: SlideScan writes a default naming the version.
  note?: string;
}

export interface SlideScanCheckRequest {
  // A JPEG from the slide's candidates; omitted: the suggestion.
  file?: string;
  note?: string;
  allowMismatch?: boolean;
}

// 'none' only prepares the files (for PhotoBridge, which finds them itself).
export type SlideScanOpenTarget = 'photoshop' | 'finder' | 'none';

export interface SlideScanOpenRequest {
  // raw-edit: where to open the working ARW. Lightroom users ask for 'finder'.
  open?: SlideScanOpenTarget;
  // open-psd: which of the slide's PSDs.
  path?: string;
}

export interface SlideScanOpenResponse {
  // Where the file was actually opened: Photoshop, or shown in Finder when
  // Photoshop isn't available (photoshopProblem says why).
  openedIn: SlideScanOpenTarget;
  path: string;
  photoshopProblem: string | null;
  // raw-edit only: SlideScan copied the ARW and wrote the sidecar just now,
  // rather than reusing them (and the settings saved in them).
  firstTime?: boolean;
  sidecar?: 'created' | 'current' | 'updated' | 'kept';
  notes?: string[];
}

export interface SlideScanReplaceRequest {
  // The JPEG, which must be one of the slide's candidates, and the SHA-256
  // that was checked: refused if the file changed since.
  file: string;
  expectSha256: string;
  note?: string;
  allowMismatch?: boolean;
  // Newly found working files to leave out, and recorded ones to drop.
  skipWork?: string[];
  removeWork?: string[];
}

export interface SlideScanReplaceVerification {
  displayMatches: boolean;
  sameAsset: boolean;
  originalUnchanged: boolean;
  albumsUnchanged: boolean;
  captureDateUnchanged: boolean;
}

export type SlideScanReplaceStatus =
  // Registered, staged, imported, and read back.
  | 'replaced'
  // Nothing written: a check failed, or a request problem.
  | 'refused'
  // Registered in SlideScan, but Tedography doesn't show it yet. Retry import.
  | 'incomplete';

export interface SlideScanReplaceResponse {
  status: SlideScanReplaceStatus;
  problems: string[];
  warnings: string[];
  checks: SlideScanCheck[];
  manifestPath: string | null;
  backupPath: string | null;
  registeredSha256: string | null;
  verification: SlideScanReplaceVerification | null;
  // The slide's state afterward (as for GET).
  info: SlideScanEditInfo | null;
}

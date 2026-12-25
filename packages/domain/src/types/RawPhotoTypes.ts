/** Nikon RAW (NEF) photos: attaching them to library photos, and replacing or restoring their display. */

export interface RawPhotoVersion {
  // 'original', or the SHA-256 of a display that replaced it.
  id: string;
  kind: 'original' | 'edit' | 'rotation';
  current: boolean;
  status: 'available' | 'missing' | 'changed';
  width: number | null;
  height: number | null;
  addedAt: string | null;
  filename: string;
  // The Photoshop master this version was delivered with, if there is one.
  masterPath: string | null;
}

export interface RawPhotoInfo {
  assetId: string;
  rawFilename: string;
  rawPath: string;
  // The NEF was attached to a JPEG's entry, rather than being the entry's own original.
  attached: boolean;
  canDetach: boolean;
  // Newest first; the original display is last.
  versions: RawPhotoVersion[];
  // Photoshop masters of this photo, newest first.
  masters: string[];
  photoshop: { name: string; available: boolean; problem: string | null };
  // Where a JPEG saved from Photoshop must go, and under what name, for Import Edited Files.
  returnPath: string | null;
  returnFilename: string | null;
}

export interface RawPhotoRestoreRequest {
  versionId: string;
}

export interface NefCandidatePhoto {
  assetId: string;
  filename: string;
  width: number | null;
  height: number | null;
  captureDateTime: string | null;
  isEditedCopy: boolean;
  albumCount: number;
  numberMatches: boolean;
  thumbnailVersion: string;
}

export interface NefProposal {
  nefPath: string;
  filename: string;
  captureDateTime: string | null;
  // 'sure': time and number both match, and nothing else competes. 'check': look before attaching.
  confidence: 'sure' | 'check';
  reason: string | null;
  // Best first.
  candidates: NefCandidatePhoto[];
}

export interface NefScanResponse {
  folder: string;
  nefCount: number;
  proposals: NefProposal[];
  alreadyInLibrary: number;
  withoutPhoto: string[];
  duplicates: number;
  notNef: Array<{ filename: string; reason: string }>;
  notDownloaded: number;
}

export interface NefAttachResult {
  nefPath: string;
  assetId: string;
  status: 'attached' | 'error';
  message: string;
}

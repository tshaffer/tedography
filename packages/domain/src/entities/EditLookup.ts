import type { EditType } from '../enums/EditType.js';

// Which part of a photo's record the search text matched.
export type EditLookupMatchField = 'filename' | 'workingFilename' | 'editedFilename' | 'folder' | 'album' | 'note';

export interface EditLookupQueueInfo {
  editType: EditType;
  note: string;
  createdAt: string;
}

export interface EditLookupHistoryItem {
  id: string;
  editedFilename: string;
  editedAssetId: string | null;
  editMethod?: 'ai' | 'manual';
  status: 'succeeded' | 'failed';
  errorMessage: string | null;
  note: string;
  processedAt: string;
  // True when the entry has been moved into an Edit History archive.
  archived: boolean;
}

// One source photo, with its Edit Queue status, working filename and every Edit
// History entry for it.
export interface EditLookupResult {
  assetId: string;
  filename: string;
  // Name of its copy in the Edit Queue's export folder; null if never exported.
  workingFilename: string | null;
  // False when the source photo no longer exists (e.g. it was trashed) — only history remains.
  assetExists: boolean;
  // Folder of the original file inside its storage root (null when the photo is gone).
  folder: string | null;
  albumId: string | null;
  albumPath: string | null;
  queue: EditLookupQueueInfo | null;
  history: EditLookupHistoryItem[];
  matchedOn: EditLookupMatchField[];
}

export interface EditLookupResponse {
  query: string;
  results: EditLookupResult[];
  totalMatches: number;
  truncated: boolean;
}

// What the Edit History views show about an entry beyond what is stored in it —
// the same details Find in Queue & History shows.
export interface EditHistoryEntryDetails {
  // The photo to show when the entry is clicked: the imported edit if there is one.
  navigateAssetId: string | null;
  albumId: string | null;
  albumPath: string | null;
  // Folder of the source photo's original file inside its storage root.
  folder: string | null;
  workingFilename: string | null;
  // False when the source photo no longer exists.
  sourceAssetExists: boolean;
  // Set when the source photo is in the Edit Queue now.
  queue: EditLookupQueueInfo | null;
}

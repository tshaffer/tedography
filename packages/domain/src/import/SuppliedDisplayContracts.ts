// Import of originals whose display image is supplied by another tool (SlideScan).
// See Docs/SUPPLIED_DISPLAY_DESIGN.md.

export const SUPPLIED_DISPLAY_MANIFEST_KIND = 'tedography-supplied-display-manifest';
export const SUPPLIED_DISPLAY_MANIFEST_VERSION = 1;

export interface SuppliedDisplayHistoricalDate {
  // ISO 8601 date or date-time, e.g. "1982-06-15" or "1982-06-15T10:00:00".
  value: string;
}

export interface SuppliedDisplayManifestEntry {
  // Path of the original (e.g. an ARW) relative to the storage root.
  originalRelativePath: string;
  originalSha256: string;
  // Path of the processed display JPEG, relative to the manifest file or absolute.
  displayPath: string;
  displaySha256: string;
  // Identifier in the supplying system (e.g. a SlideScan capture id).
  externalId?: string | null;
  historicalDate?: SuppliedDisplayHistoricalDate | null;
}

export interface SuppliedDisplayManifest {
  kind: typeof SUPPLIED_DISPLAY_MANIFEST_KIND;
  manifestVersion: number;
  generatedBy?: string;
  storageRootId: string;
  // Whether the originals' camera metadata describes a scanning device
  // (slides, prints) rather than the camera that took the photograph.
  cameraRole?: 'scanner' | null;
  entries: SuppliedDisplayManifestEntry[];
}

export interface SuppliedDisplayImportRequest {
  // Absolute path of the manifest file on the API server.
  manifestPath: string;
  albumId?: string;
  dryRun: boolean;
  // Required to swap in a changed display image for an asset that already has one,
  // or to attach a supplied display to an asset imported without one.
  replaceDisplays?: boolean;
  // Process only manifest entries [offset, offset + limit). Large manifests are
  // imported as a series of short requests; each is safe to retry, because
  // entries already imported come back as AlreadyImported.
  offset?: number;
  limit?: number;
}

export const SUPPLIED_DISPLAY_MAX_BATCH_SIZE = 200;

export type SuppliedDisplayImportStatus =
  | 'Imported'
  | 'WouldImport'
  | 'AlreadyImported'
  | 'DisplayChanged'
  | 'DisplayReplaced'
  | 'WouldReplaceDisplay'
  | 'Error';

export interface SuppliedDisplayImportEntryResult {
  index: number;
  originalRelativePath: string;
  status: SuppliedDisplayImportStatus;
  assetId?: string;
  message?: string;
}

export interface SuppliedDisplayImportResponse {
  dryRun: boolean;
  storageRootId: string;
  counts: Record<SuppliedDisplayImportStatus, number>;
  results: SuppliedDisplayImportEntryResult[];
  // Entries in the whole manifest, and where the next batch starts (null when done).
  totalEntries: number;
  nextOffset: number | null;
}

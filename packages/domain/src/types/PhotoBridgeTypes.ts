/** The digital photos PhotoBridge can edit, by file name. */
export const isPhotoBridgeFile = (filename: string): boolean => /\.(heic|heif|nef|jpe?g|tiff?)$/i.test(filename);

/** The photos that get each PhotoBridge badge, by asset id. */
export interface PhotoBridgeBadges {
  // What the photo shows was finished with PhotoBridge, or it has an edited copy that was.
  edited: string[];
  // Exported from the Edit Queue, or a prepared slide, and not edited yet.
  ready: string[];
}

/** What the automatic import of approved PhotoBridge edits has done since Tedography started. */
export interface PhotoBridgeAutoImportStatus {
  // The server's time, to tell new imports from those already known.
  now: string;
  imported: Array<{ at: string; filename: string; assetId: string | null; message: string | null }>;
  // Files it left waiting, and why.
  attention: Array<{ filename: string; message: string }>;
}

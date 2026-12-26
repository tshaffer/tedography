/** The digital photos PhotoBridge can edit, by file name. */
export const isPhotoBridgeFile = (filename: string): boolean => /\.(heic|heif|nef|jpe?g|tiff?)$/i.test(filename);

/** The photos that get each PhotoBridge badge, by asset id. */
export interface PhotoBridgeBadges {
  // What the photo shows was finished with PhotoBridge, or it has an edited copy that was.
  edited: string[];
  // Exported from the Edit Queue, or a prepared slide, and not edited yet.
  ready: string[];
}

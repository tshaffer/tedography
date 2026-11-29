import path from 'node:path';
import type { EditHistoryEntry, EditHistoryEntryDetails, EditQueueEntry, MediaAsset } from '@tedography/domain';

type AssetPaths = Partial<Pick<MediaAsset, 'originalArchivePath' | 'archivePath'>>;
type HistoryAsset = AssetPaths & Pick<MediaAsset, 'id' | 'albumIds'>;

/** Folder of the original file inside its storage root; '' at the root itself. */
export function originalFolderOf(asset: AssetPaths): string {
  const archivePath = asset.originalArchivePath ?? asset.archivePath ?? '';
  const folder = path.posix.dirname(archivePath.replace(/\\/g, '/'));
  return folder === '.' ? '' : folder;
}

export interface HistoryDetailsInput {
  entries: EditHistoryEntry[];
  // Source and edited photos that still exist.
  assets: HistoryAsset[];
  queueEntries: EditQueueEntry[];
  // Recorded Edit Queue working filenames, keyed by source asset id.
  workingNamesByAssetId: Map<string, string>;
  albumPathOf: (albumId: string) => string | null;
}

export function addHistoryDetails(input: HistoryDetailsInput): Array<EditHistoryEntry & EditHistoryEntryDetails> {
  const assetsById = new Map(input.assets.map((a) => [a.id, a]));
  const queueByAssetId = new Map(input.queueEntries.map((e) => [e.assetId, e]));

  return input.entries.map((entry) => {
    const navigateAssetId =
      entry.status === 'succeeded' && entry.editedAssetId ? entry.editedAssetId : entry.sourceAssetId;
    const source = assetsById.get(entry.sourceAssetId) ?? null;
    const albumId = assetsById.get(navigateAssetId)?.albumIds?.[0] ?? source?.albumIds?.[0] ?? null;
    const queued = queueByAssetId.get(entry.sourceAssetId) ?? null;
    return {
      ...entry,
      navigateAssetId,
      albumId,
      albumPath: albumId ? input.albumPathOf(albumId) : null,
      folder: source ? originalFolderOf(source) : null,
      workingFilename: input.workingNamesByAssetId.get(entry.sourceAssetId) ?? null,
      sourceAssetExists: source != null,
      queue: queued ? { editType: queued.editType, note: queued.note, createdAt: queued.createdAt } : null,
    };
  });
}

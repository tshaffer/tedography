import { config } from '../config.js';
import { listExportNames } from '../repositories/editExportNameRepository.js';
import { getQueueEntries } from '../repositories/editQueueRepository.js';
import { resolveEditFolders, type EditFolders } from './editFolders.js';
import { entriesMissingFromManifest } from './exportNames.js';
import { MANIFEST_FILENAME, readManifestState, type ManifestEntry, type ManifestState } from './manifest.js';

/**
 * Resolves and validates the Edit folders from config. Refuses (rather than
 * guessing) when they overlap each other or the library's own storage, so a bad
 * configuration can never lead to a destructive operation.
 */
export async function loadEditFolders(): Promise<{ ok: true; folders: EditFolders } | { ok: false; status: number; error: string }> {
  if (!config.editPath) {
    return {
      ok: false,
      status: 400,
      error: 'TEDOGRAPHY_EDIT_PATH (or TEDOGRAPHY_AI_QUEUE_EXPORT_PATH) is not configured in .env',
    };
  }
  const result = await resolveEditFolders({
    editPath: config.editPath,
    exportPath: config.editExportPath,
    returnPath: config.editReturnPath,
    protectedPaths: [
      ...config.storageRoots.map((r) => r.absolutePath),
      config.derivedRoot,
      ...(config.unrotatedRoot ? [config.unrotatedRoot] : []),
    ],
  });
  if (!result.ok) {
    return { ok: false, status: 500, error: `Edit folder configuration error: ${result.error}` };
  }
  return { ok: true, folders: result.folders };
}

export interface SourceEntries {
  manifestStatus: ManifestState['status'];
  // Every known source-to-working-copy link: the manifest's, plus any recorded in
  // the database that it lacks.
  entries: ManifestEntry[];
  // The latter alone, to be written back to the manifest when it is next saved.
  restored: ManifestEntry[];
}

/**
 * Reads the links between working filenames and their source photos. A damaged
 * manifest yields nothing, so that it gets looked at rather than worked around.
 */
export async function loadSourceEntries(editPath: string): Promise<SourceEntries> {
  const manifest = await readManifestState(editPath);
  if (manifest.status === 'unreadable') {
    return { manifestStatus: manifest.status, entries: [], restored: [] };
  }
  const [records, queue] = await Promise.all([listExportNames(), getQueueEntries()]);
  const notes = new Map(queue.map((e) => [e.assetId, e.note]));
  const restored = entriesMissingFromManifest(records, manifest.entries, (assetId) => notes.get(assetId) ?? '');
  return { manifestStatus: manifest.status, entries: [...manifest.entries, ...restored], restored };
}

export function importBlocker(source: SourceEntries): string | null {
  if (source.manifestStatus === 'unreadable') {
    return `${MANIFEST_FILENAME} in the edit folder could not be read. It has been left as it is.`;
  }
  if (source.manifestStatus === 'missing' && source.entries.length === 0) {
    return `${MANIFEST_FILENAME} not found in the edit folder. Run Export first.`;
  }
  return null;
}

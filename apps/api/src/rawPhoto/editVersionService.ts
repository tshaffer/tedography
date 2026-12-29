import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { RawPhotoBridgeRequest, RawPhotoEditStart } from '@tedography/domain';
import { ensureWorkingName, exportOneAsset } from '../editQueue/exportService.js';
import type { ExportNameStore } from '../editQueue/exportNames.js';
import { basenameWithoutExt, type ManifestEntry } from '../editQueue/manifest.js';
import { resolveSafeAbsolutePath } from '../import/storagePathUtils.js';
import { promoteTemporaryFile, removeFileQuietly } from '../import/suppliedDisplay/displayFiles.js';
import { getRawPhotoInfo, openRawPhotoMaster, RawPhotoError, rawPhotoVersionFile, rawSourceOf, type RawPhotoDeps } from './displayService.js';

/**
 * Starting an edit from any version in a photo's Display History. Photoshop is
 * never given a library file: it opens the version's own Photoshop master, or a
 * working copy in the export folder ("Active Edits"). The finished JPEG comes
 * back through Import Edited Files, as a new version.
 */

export interface EditVersionDeps {
  raw: RawPhotoDeps;
  exportPath: string | null;
  names: ExportNameStore;
  /** Throws if manifest.json can't be read. */
  loadManifestEntries(): Promise<ManifestEntry[]>;
  saveManifestEntry(entry: ManifestEntry): Promise<void>;
}

const exists = (file: string): Promise<boolean> => fs.access(file).then(() => true, () => false);

/** A copy of the version to work on. An unchanged earlier copy is used again; one with work saved in it is left alone. */
async function workingCopyOf(source: string, hash: string, folder: string, base: string, hashFile: RawPhotoDeps['hashFile']): Promise<string> {
  await fs.mkdir(folder, { recursive: true });
  for (let n = 1; n < 100; n++) {
    const target = path.join(folder, `${base}-version-${hash.slice(0, 8)}${n > 1 ? `-${n}` : ''}.jpg`);
    if (await exists(target)) {
      if ((await hashFile(target)) === hash) return target;
      continue;
    }
    const temporary = path.join(folder, `.partial-${randomUUID()}.jpg`);
    try {
      await fs.copyFile(source, temporary, fs.constants.COPYFILE_EXCL);
      if ((await hashFile(temporary)) !== hash) throw new RawPhotoError('CONFLICT', 'The working copy is not identical to that version');
      await promoteTemporaryFile(temporary, target);
    } catch (error) {
      await removeFileQuietly(temporary);
      throw error;
    }
    return target;
  }
  throw new RawPhotoError('CONFLICT', 'There are too many working copies of this version in the export folder');
}

/** The photo's RAW file, as the Edit Queue knows it. */
async function rawFileOf(assetId: string, rawDeps: RawPhotoDeps) {
  const asset = await rawDeps.findAsset(assetId);
  const raw = asset && rawSourceOf(asset);
  const root = raw && rawDeps.getStorageRoot(raw.storageRootId);
  if (!raw || !root) throw new RawPhotoError('NOT_FOUND', "The photo's RAW file could not be located");
  return { filename: path.posix.basename(raw.archivePath), sourcePath: resolveSafeAbsolutePath(root, raw.archivePath), contentHash: raw.contentHash };
}

/** The RAW file's working copy in the export folder, exactly as Export would hand it out. Returns its filename. */
async function exportRawFile(assetId: string, exportPath: string, deps: EditVersionDeps): Promise<string> {
  const manifestEntries = await deps.loadManifestEntries();
  const note = manifestEntries.find((e) => e.sourceAssetId === assetId)?.note ?? '';
  const { result, manifestEntry } = await exportOneAsset(
    { assetId, ...(await rawFileOf(assetId, deps.raw)), note },
    // Asked for by name, so a missing earlier working copy is simply made again.
    { exportPath, manifestEntries, names: deps.names, force: true, hashFile: deps.raw.hashFile }
  );
  if (!manifestEntry || !result.exportedFilename) throw new RawPhotoError('CONFLICT', result.message);
  await deps.saveManifestEntry(manifestEntry);
  return result.exportedFilename;
}

/**
 * Hands a version to PhotoBridge: the RAW file goes into the export folder, as
 * for any PhotoBridge edit, and the name in the request says where to start.
 * PhotoBridge reads the version itself from the library (its version.ts parses
 * "<working name>-original" and "<working name>-version-<8 hex of its SHA-256>").
 */
export async function prepareRawPhotoVersionForPhotoBridge(
  assetId: string,
  versionId: string,
  deps: EditVersionDeps
): Promise<RawPhotoBridgeRequest> {
  const version = (await getRawPhotoInfo(assetId, deps.raw)).versions.find((v) => v.id === versionId);
  if (!version) throw new RawPhotoError('INVALID_INPUT', "Not one of this photo's displays");
  if (!deps.exportPath) throw new RawPhotoError('CONFLICT', 'The edit folders are not set up (TEDOGRAPHY_EDIT_PATH)');
  if (version.kind !== 'original' && version.status !== 'available') {
    throw new RawPhotoError('CONFLICT', 'That display file is missing or has changed. Nothing was prepared.');
  }
  const workingName = basenameWithoutExt(await exportRawFile(assetId, deps.exportPath, deps));
  return { request: `Edit ${workingName}-${version.kind === 'original' ? 'original' : `version-${version.id.slice(0, 8)}`}` };
}

export async function editRawPhotoVersion(assetId: string, versionId: string, deps: EditVersionDeps): Promise<RawPhotoEditStart> {
  const { raw: rawDeps, exportPath } = deps;
  const info = await getRawPhotoInfo(assetId, rawDeps);
  const version = info.versions.find((v) => v.id === versionId);
  if (!version) throw new RawPhotoError('INVALID_INPUT', "Not one of this photo's displays");
  if (!rawDeps.photoshopApp || !info.photoshop.available) throw new RawPhotoError('CONFLICT', info.photoshop.problem ?? 'Photoshop is not available');
  if (!exportPath || !rawDeps.returnPath) throw new RawPhotoError('CONFLICT', 'The edit folders are not set up (TEDOGRAPHY_EDIT_PATH)');
  const returnPath = rawDeps.returnPath;
  const started = (kind: RawPhotoEditStart['kind'], opened: string, workingName: string, hasSettings = false): RawPhotoEditStart => ({
    kind,
    opened,
    hasSettings,
    returnPath,
    returnFilename: `${basenameWithoutExt(workingName)}_edited.jpg`
  });

  if (version.masterPath && info.returnFilename) {
    const { opened } = await openRawPhotoMaster(assetId, version.masterPath, rawDeps);
    return { kind: 'master', opened, hasSettings: false, returnPath, returnFilename: info.returnFilename };
  }

  if (version.kind === 'original') {
    const exported = await exportRawFile(assetId, exportPath, deps);
    const file = path.join(exportPath, exported);
    await rawDeps.openInApp(rawDeps.photoshopApp, file);
    return started('raw', file, exported, await exists(path.join(exportPath, `${basenameWithoutExt(exported)}.xmp`)));
  }

  if (version.status !== 'available') throw new RawPhotoError('CONFLICT', 'That display file is missing or has changed. Nothing was opened.');
  const { filename: rawFilename } = await rawFileOf(assetId, rawDeps);
  const manifestEntries = await deps.loadManifestEntries();
  const previous = manifestEntries.find((e) => e.sourceAssetId === assetId);
  const source = await rawPhotoVersionFile(assetId, versionId, rawDeps);
  const workingName = await ensureWorkingName({ assetId, filename: rawFilename }, { manifestEntries, names: deps.names });
  const file = await workingCopyOf(source, version.id, exportPath, basenameWithoutExt(workingName), rawDeps.hashFile);
  // Recorded before Photoshop opens, so the finished edit always finds its photo.
  await deps.names.markExported(assetId);
  if (!previous) {
    await deps.saveManifestEntry({
      sourceAssetId: assetId,
      originalFilename: rawFilename,
      originalBasename: basenameWithoutExt(rawFilename),
      note: '',
      exportedFilename: workingName,
      exportedAt: new Date().toISOString()
    });
  }
  await rawDeps.openInApp(rawDeps.photoshopApp, file);
  return started('copy', file, workingName);
}

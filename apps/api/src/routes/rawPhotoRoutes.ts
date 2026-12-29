import { Router, type Request, type Response } from 'express';
import sharp from 'sharp';
import type { NefAttachResult } from '@tedography/domain';
import { requireFeature } from '../middleware/requireFeature.js';
import { log } from '../logger.js';
import { attachNef, detachNef, scanNefFolder, wasScanned } from '../rawPhoto/attachService.js';
import {
  getRawPhotoInfo,
  openRawPhotoMaster,
  RawPhotoError,
  rawPhotoVersionFile,
  restoreRawPhotoDisplay
} from '../rawPhoto/displayService.js';
import { editRawPhotoVersion, prepareRawPhotoVersionForPhotoBridge } from '../rawPhoto/editVersionService.js';
import { nefPreviewJpeg } from '../rawPhoto/nefFile.js';
import { editVersionDeps, nefAttachDeps, rawPhotoDeps } from '../rawPhoto/productionDeps.js';

/** Photos with a Nikon RAW file: attaching the files, display history, Restore, and Photoshop masters. */
export const rawPhotoRoutes: Router = Router();

const STATUS: Record<RawPhotoError['code'], number> = { NOT_FOUND: 404, NOT_RAW: 400, INVALID_INPUT: 400, BUSY: 409, CONFLICT: 409 };

function fail(res: Response, error: unknown, what: string): void {
  if (error instanceof RawPhotoError) {
    res.status(STATUS[error.code]).json({ error: error.message, code: error.code });
    return;
  }
  log.error(`RAW photos: ${what} failed`, error);
  res.status(500).json({ error: `${what} failed` });
}

const assetIdOf = (req: Request): string => String(req.params.assetId);

rawPhotoRoutes.post('/scan', requireFeature('import'), async (req, res) => {
  const folder = (req.body as { folder?: unknown } | undefined)?.folder;
  if (typeof folder !== 'string' || !folder.trim()) {
    res.status(400).json({ error: 'folder is required' });
    return;
  }
  try {
    res.json(await scanNefFolder(folder.trim(), nefAttachDeps));
  } catch (error) {
    fail(res, error, 'Looking for RAW files');
  }
});

rawPhotoRoutes.get('/nef-preview', requireFeature('import'), async (req, res) => {
  const file = req.query.path;
  if (typeof file !== 'string' || !wasScanned(file)) {
    res.status(404).json({ error: 'Not a file from the last search' });
    return;
  }
  try {
    res.type('jpeg').set('Cache-Control', 'private, max-age=3600').send(await nefPreviewJpeg(file, 500));
  } catch (error) {
    fail(res, error, 'Previewing the RAW file');
  }
});

rawPhotoRoutes.post('/attach', requireFeature('import'), async (req, res) => {
  const pairs = (req.body as { pairs?: unknown } | undefined)?.pairs;
  if (
    !Array.isArray(pairs) ||
    pairs.length === 0 ||
    !pairs.every((p) => p && typeof p.nefPath === 'string' && typeof p.assetId === 'string' && wasScanned(p.nefPath))
  ) {
    res.status(400).json({ error: 'pairs must name RAW files from the last search and photos' });
    return;
  }
  const results: NefAttachResult[] = [];
  for (const { nefPath, assetId } of pairs as Array<{ nefPath: string; assetId: string }>) {
    try {
      const asset = await attachNef({ nefPath, assetId }, nefAttachDeps);
      results.push({ nefPath, assetId, status: 'attached', message: `Attached to ${asset.filename}` });
    } catch (error) {
      if (!(error instanceof RawPhotoError)) log.error(`Attaching ${nefPath} failed`, error);
      results.push({ nefPath, assetId, status: 'error', message: error instanceof Error ? error.message : String(error) });
    }
  }
  res.json({ results });
});

rawPhotoRoutes.get('/assets/:assetId', requireFeature('import'), async (req, res) => {
  try {
    res.json(await getRawPhotoInfo(assetIdOf(req), rawPhotoDeps));
  } catch (error) {
    fail(res, error, 'Reading the display history');
  }
});

rawPhotoRoutes.get('/assets/:assetId/versions/:versionId/preview', requireFeature('import'), async (req, res) => {
  try {
    const file = await rawPhotoVersionFile(assetIdOf(req), String(req.params.versionId), rawPhotoDeps);
    const jpeg = await sharp(file).rotate().resize(1600, 1600, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 85 }).toBuffer();
    res.type('jpeg').set('Cache-Control', 'no-store').send(jpeg);
  } catch (error) {
    fail(res, error, 'Previewing the display');
  }
});

rawPhotoRoutes.post('/assets/:assetId/restore', requireFeature('import'), async (req, res) => {
  const versionId = (req.body as { versionId?: unknown } | undefined)?.versionId;
  if (typeof versionId !== 'string') {
    res.status(400).json({ error: 'versionId is required' });
    return;
  }
  try {
    await restoreRawPhotoDisplay(assetIdOf(req), versionId, rawPhotoDeps);
    res.json(await getRawPhotoInfo(assetIdOf(req), rawPhotoDeps));
  } catch (error) {
    fail(res, error, 'Restoring the display');
  }
});

rawPhotoRoutes.post('/assets/:assetId/open-master', requireFeature('import'), async (req, res) => {
  const psd = (req.body as { path?: unknown } | undefined)?.path;
  try {
    res.json(await openRawPhotoMaster(assetIdOf(req), typeof psd === 'string' ? psd : undefined, rawPhotoDeps));
  } catch (error) {
    fail(res, error, 'Opening the Photoshop file');
  }
});

rawPhotoRoutes.post('/assets/:assetId/versions/:versionId/edit', requireFeature('import'), async (req, res) => {
  try {
    res.json(await editRawPhotoVersion(assetIdOf(req), String(req.params.versionId), editVersionDeps));
  } catch (error) {
    fail(res, error, 'Opening that version for editing');
  }
});

rawPhotoRoutes.post('/assets/:assetId/versions/:versionId/photobridge', requireFeature('import'), async (req, res) => {
  try {
    res.json(await prepareRawPhotoVersionForPhotoBridge(assetIdOf(req), String(req.params.versionId), editVersionDeps));
  } catch (error) {
    fail(res, error, 'Preparing that version for PhotoBridge');
  }
});

rawPhotoRoutes.post('/assets/:assetId/detach', requireFeature('import'), async (req, res) => {
  try {
    await detachNef(assetIdOf(req), nefAttachDeps);
    res.json({ ok: true });
  } catch (error) {
    fail(res, error, 'Detaching the RAW file');
  }
});

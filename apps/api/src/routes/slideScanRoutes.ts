import { Router, type Request, type Response } from 'express';
import type {
  SlideScanCheckRequest,
  SlideScanOpenRequest,
  SlideScanRestoreRequest,
  SlideScanReplaceRequest
} from '@tedography/domain';
import { requireFeature } from '../middleware/requireFeature.js';
import { log } from '../logger.js';
import sharp from 'sharp';
import {
  dismissPendingEdit,
  getDisplayHistory,
  getSlideEditInfo,
  previewableFile,
  openPsd,
  openRawEdit,
  openRender,
  replaceDisplay,
  restoreDisplay,
  retryImport,
  slideScanStatus,
  SlideScanEditError
} from '../slideScan/editService.js';
import { slideScanEditDeps } from '../slideScan/productionDeps.js';

/**
 * Editing a slide's display through SlideScan (see slideScan/editService.ts).
 * Every route takes the photo's asset ID; nothing else identifies the slide.
 */
export const slideScanRoutes: Router = Router();

const STATUS_BY_CODE: Record<SlideScanEditError['code'], number> = {
  DISABLED: 409,
  NOT_FOUND: 404,
  NOT_A_SLIDE: 400,
  INVALID_INPUT: 400,
  SLIDESCAN_FAILED: 502,
  BUSY: 409
};

function fail(res: Response, error: unknown, what: string): void {
  if (error instanceof SlideScanEditError) {
    res.status(STATUS_BY_CODE[error.code]).json({ error: error.message, code: error.code });
    return;
  }
  log.error(`SlideScan: ${what} failed`, error);
  res.status(500).json({ error: `${what} failed` });
}

const assetIdOf = (req: Request): string => String(req.params.assetId);

const strings = (value: unknown): string[] | undefined =>
  Array.isArray(value) && value.every((v) => typeof v === 'string') ? value : undefined;

slideScanRoutes.get('/status', async (_req, res) => {
  res.json(await slideScanStatus(slideScanEditDeps));
});

slideScanRoutes.get('/assets/:assetId', requireFeature('import'), async (req, res) => {
  try {
    res.json(await getSlideEditInfo(slideScanEditDeps, assetIdOf(req)));
  } catch (error) {
    fail(res, error, 'Reading the slide');
  }
});

slideScanRoutes.post('/assets/:assetId/check', requireFeature('import'), async (req, res) => {
  const body = (req.body ?? {}) as Partial<SlideScanCheckRequest>;
  try {
    res.json(
      await getSlideEditInfo(slideScanEditDeps, assetIdOf(req), {
        ...(typeof body.file === 'string' ? { file: body.file } : {}),
        ...(typeof body.note === 'string' ? { note: body.note } : {}),
        allowMismatch: body.allowMismatch === true
      })
    );
  } catch (error) {
    fail(res, error, 'Checking the JPEG');
  }
});

/** A reduced copy of one of the slide's JPEGs, for comparing before replacing. */
slideScanRoutes.get('/assets/:assetId/preview', requireFeature('import'), async (req, res) => {
  const file = typeof req.query.path === 'string' ? req.query.path : '';
  try {
    const allowed = await previewableFile(slideScanEditDeps, assetIdOf(req), file);
    const jpeg = await sharp(allowed).rotate().resize(1600, 1600, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 85 }).toBuffer();
    res.type('jpeg').set('Cache-Control', 'no-store').send(jpeg);
  } catch (error) {
    fail(res, error, 'Previewing the JPEG');
  }
});

slideScanRoutes.post('/assets/:assetId/raw-edit', requireFeature('import'), async (req, res) => {
  const body = (req.body ?? {}) as Partial<SlideScanOpenRequest>;
  try {
    res.json(await openRawEdit(slideScanEditDeps, assetIdOf(req), body.open === 'finder' || body.open === 'none' ? body.open : 'photoshop'));
  } catch (error) {
    fail(res, error, 'Preparing the RAW');
  }
});

slideScanRoutes.post('/assets/:assetId/open-psd', requireFeature('import'), async (req, res) => {
  const body = (req.body ?? {}) as Partial<SlideScanOpenRequest>;
  try {
    res.json(await openPsd(slideScanEditDeps, assetIdOf(req), typeof body.path === 'string' ? body.path : undefined));
  } catch (error) {
    fail(res, error, 'Opening the PSD');
  }
});

slideScanRoutes.post('/assets/:assetId/open-render', requireFeature('import'), async (req, res) => {
  try {
    res.json(await openRender(slideScanEditDeps, assetIdOf(req)));
  } catch (error) {
    fail(res, error, 'Opening the render');
  }
});

slideScanRoutes.post('/assets/:assetId/replace', requireFeature('import'), async (req, res) => {
  const body = (req.body ?? {}) as Partial<SlideScanReplaceRequest>;
  if (typeof body.file !== 'string' || typeof body.expectSha256 !== 'string') {
    res.status(400).json({ error: 'file and expectSha256 are required' });
    return;
  }
  try {
    res.json(
      await replaceDisplay(slideScanEditDeps, assetIdOf(req), {
        file: body.file,
        expectSha256: body.expectSha256,
        ...(typeof body.note === 'string' ? { note: body.note } : {}),
        allowMismatch: body.allowMismatch === true,
        skipWork: strings(body.skipWork) ?? [],
        removeWork: strings(body.removeWork) ?? []
      })
    );
  } catch (error) {
    fail(res, error, 'Replacing the display');
  }
});

slideScanRoutes.post('/assets/:assetId/retry-import', requireFeature('import'), async (req, res) => {
  try {
    res.json(await retryImport(slideScanEditDeps, assetIdOf(req)));
  } catch (error) {
    fail(res, error, 'Retrying the import');
  }
});

slideScanRoutes.get('/assets/:assetId/history', requireFeature('import'), async (req, res) => {
  try {
    res.json(await getDisplayHistory(slideScanEditDeps, assetIdOf(req)));
  } catch (error) {
    fail(res, error, 'Reading the display history');
  }
});

slideScanRoutes.post('/assets/:assetId/restore', requireFeature('import'), async (req, res) => {
  const body = (req.body ?? {}) as Partial<SlideScanRestoreRequest>;
  try {
    res.json(
      await restoreDisplay(slideScanEditDeps, assetIdOf(req), {
        to: body.to as string,
        expectSha256: body.expectSha256 as string,
        ...(typeof body.note === 'string' ? { note: body.note } : {})
      })
    );
  } catch (error) {
    fail(res, error, 'Restoring the display');
  }
});

slideScanRoutes.post('/assets/:assetId/dismiss-pending', requireFeature('import'), async (req, res) => {
  const body = (req.body ?? {}) as { through?: unknown };
  try {
    res.json(await dismissPendingEdit(slideScanEditDeps, assetIdOf(req), body.through as string));
  } catch (error) {
    fail(res, error, 'Dismissing the edit in progress');
  }
});

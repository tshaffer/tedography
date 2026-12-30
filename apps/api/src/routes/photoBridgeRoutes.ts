import { Router } from 'express';
import { log } from '../logger.js';
import { getPhotoBridgeBadges } from '../photoBridge/badges.js';
import { photoBridgeAutoImporter, photoBridgeBadgeDeps } from '../photoBridge/productionDeps.js';

export const photoBridgeRoutes: Router = Router();

/** Which photos get the two PhotoBridge badges. Read-only, so (like the Edit Queue's list) it isn't gated. */
photoBridgeRoutes.get('/badges', async (_req, res) => {
  try {
    res.json(await getPhotoBridgeBadges(photoBridgeBadgeDeps()));
  } catch (error) {
    log.error('Failed to work out the PhotoBridge badges', error);
    res.status(500).json({ error: 'Failed to work out the PhotoBridge badges' });
  }
});

/** What the automatic import has done, for the page to show and refresh itself. Read-only. */
photoBridgeRoutes.get('/auto-import', (_req, res) => {
  res.json(photoBridgeAutoImporter.status());
});

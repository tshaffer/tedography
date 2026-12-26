import { Router, type Request, type Response } from 'express';
import type { MoveFilesRequest, MoveFilesResponse } from '@tedography/domain';
import { log } from '../logger.js';
import { requireFeature } from '../middleware/requireFeature.js';
import { MoveFilesError, movePhotos, planMove, type MoveFilesDeps } from '../moveFiles/moveService.js';
import { moveFilesDeps } from '../moveFiles/productionDeps.js';

/** Moving photos' files to another storage folder: `/plan` says what would happen, `/` does it. */
export const moveFilesRoutes: Router = Router();

function requestOf(req: Request): MoveFilesRequest | null {
  const body = (req.body ?? {}) as Partial<MoveFilesRequest>;
  if (typeof body.rootId !== 'string' || typeof body.folder !== 'string') return null;
  if (!Array.isArray(body.assetIds) || !body.assetIds.every((id) => typeof id === 'string')) return null;
  return { rootId: body.rootId, folder: body.folder, assetIds: body.assetIds, includeEditedCopies: body.includeEditedCopies !== false };
}

const handle =
  (run: (request: MoveFilesRequest, deps: MoveFilesDeps) => Promise<MoveFilesResponse>, what: string) =>
  async (req: Request, res: Response): Promise<void> => {
    const request = requestOf(req);
    if (!request) {
      res.status(400).json({ error: 'rootId, folder and assetIds are required' });
      return;
    }
    try {
      res.json(await run(request, moveFilesDeps));
    } catch (error) {
      if (error instanceof MoveFilesError) {
        res.status(error.code === 'BUSY' ? 409 : 400).json({ error: error.message });
        return;
      }
      log.error(`${what} failed`, error);
      res.status(500).json({ error: `${what} failed` });
    }
  };

moveFilesRoutes.post('/plan', requireFeature('maintenance'), handle(planMove, 'Checking the move'));
moveFilesRoutes.post('/', requireFeature('maintenance'), handle(movePhotos, 'Moving the photos'));

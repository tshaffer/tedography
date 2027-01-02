import { Router, type Request, type Response } from 'express';
import type { FrameSendJob, FrameStatusResponse } from '@tedography/domain';
import {
  getFrameShow,
  getFrameShowAssets,
  getFrameThumbnail,
  parseFrameAdd,
  parseFrameShowEdit,
  startFrameAdd,
  startFrameEdit
} from '../frame/frameEdit.js';
import { deleteFrameShow, listFrameShows, playFrameShow, renameFrameShow } from '../frame/frameLibrary.js';
import { FrameError, getFrameJob, parseFrameSendRequest, startFrameSend } from '../frame/frameShow.js';
import { frameDeps } from '../frame/productionDeps.js';
import { log } from '../logger.js';
import { requireFeature } from '../middleware/requireFeature.js';

/** The shows the Tedography Frame app plays (see Docs/FRAME_APP_DESIGN.md). */
export const frameRoutes: Router = Router();

const STATUS_CODES = { INVALID_INPUT: 400, NOT_FOUND: 404, DISABLED: 409, BUSY: 409, NAME_TAKEN: 409, OUT_OF_DATE: 409 } as const;

function sendError(res: Response, error: unknown, message: string): void {
  if (error instanceof FrameError) {
    res.status(STATUS_CODES[error.code]).json({ error: error.message, code: error.code });
    return;
  }
  log.error(`Frame: ${message}`, error);
  res.status(500).json({ error: message });
}

frameRoutes.get('/status', (_req, res) => {
  const status: FrameStatusResponse = { enabled: frameDeps.library !== null };
  res.json(status);
});

// Gated like the other actions that write files and open apps on the API's Mac.
frameRoutes.use(requireFeature('import'));

/** Starts a job and answers with it; the page then asks how it's going. */
const job =
  (start: (req: Request, id: string) => Promise<{ job: FrameSendJob; finished: Promise<void> }>, message: string) =>
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { job, finished } = await start(req, String(req.params.showId));
      void finished.then(() => {
        if (job.problem) log.error(`Frame: "${job.name}": ${job.problem}`);
      });
      res.status(202).json(job);
    } catch (error) {
      sendError(res, error, message);
    }
  };

frameRoutes.post('/send', job(async (req) => startFrameSend(frameDeps, parseFrameSendRequest(req.body)), 'Sending the show failed'));
frameRoutes.put(
  '/shows/:showId/photos',
  job((req, id) => startFrameEdit(frameDeps, id, parseFrameShowEdit(req.body)), "The show couldn't be changed")
);
frameRoutes.post(
  '/shows/:showId/photos',
  job((req, id) => startFrameAdd(frameDeps, id, parseFrameAdd(req.body)), "The photos couldn't be added")
);

frameRoutes.get('/jobs/:jobId', (req, res) => {
  const job = getFrameJob(String(req.params.jobId));
  if (!job) {
    res.status(404).json({ error: 'That send is no longer known. Tedography may have restarted; look in Frame Shows before sending again.' });
    return;
  }
  res.json(job);
});

frameRoutes.get('/shows', async (_req, res) => {
  try {
    res.json(await listFrameShows(frameDeps));
  } catch (error) {
    sendError(res, error, "The frame's shows couldn't be read");
  }
});

frameRoutes.get('/shows/:showId', async (req, res) => {
  try {
    res.json(await getFrameShow(frameDeps, String(req.params.showId)));
  } catch (error) {
    sendError(res, error, "The show couldn't be read");
  }
});

frameRoutes.get('/shows/:showId/assets', async (req, res) => {
  try {
    res.json(await getFrameShowAssets(frameDeps, String(req.params.showId)));
  } catch (error) {
    sendError(res, error, "The show's photos couldn't be looked up");
  }
});

frameRoutes.get('/shows/:showId/thumbnails/:version/:index', async (req, res) => {
  try {
    const { showId, version, index } = req.params;
    res.type('jpeg').send(await getFrameThumbnail(frameDeps, showId, version, Number(index)));
  } catch (error) {
    sendError(res, error, "The thumbnail couldn't be made");
  }
});

/** Does something to one show, then answers with no content. */
const change =
  (work: (req: Request, id: string) => Promise<void>, message: string) =>
  async (req: Request, res: Response): Promise<void> => {
    try {
      await work(req, String(req.params.showId));
      res.status(204).end();
    } catch (error) {
      sendError(res, error, message);
    }
  };

frameRoutes.post('/shows/:showId/play', change((_req, id) => playFrameShow(frameDeps, id), "Tedography Frame didn't open"));
frameRoutes.patch(
  '/shows/:showId',
  change((req, id) => renameFrameShow(frameDeps, id, (req.body as { name?: unknown } | undefined)?.name), "The show couldn't be renamed")
);
frameRoutes.delete('/shows/:showId', change((_req, id) => deleteFrameShow(frameDeps, id), "The show couldn't be moved to the Trash"));

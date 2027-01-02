import { Router, type Request, type Response } from 'express';
import type { FrameStatusResponse } from '@tedography/domain';
import { deleteFrameShow, listFrameShows, playFrameShow, renameFrameShow } from '../frame/frameLibrary.js';
import { FrameError, getFrameJob, parseFrameSendRequest, startFrameSend } from '../frame/frameShow.js';
import { frameDeps } from '../frame/productionDeps.js';
import { log } from '../logger.js';
import { requireFeature } from '../middleware/requireFeature.js';

/** The shows the Tedography Frame app plays (see Docs/FRAME_APP_DESIGN.md). */
export const frameRoutes: Router = Router();

const STATUS_CODES = { INVALID_INPUT: 400, NOT_FOUND: 404, DISABLED: 409, BUSY: 409, NAME_TAKEN: 409 } as const;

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

frameRoutes.post('/send', (req, res) => {
  try {
    const { job, finished } = startFrameSend(frameDeps, parseFrameSendRequest(req.body));
    void finished.then(() => {
      if (job.problem) log.error(`Frame: sending "${job.name}": ${job.problem}`);
    });
    res.status(202).json(job);
  } catch (error) {
    sendError(res, error, 'Sending the show failed');
  }
});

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

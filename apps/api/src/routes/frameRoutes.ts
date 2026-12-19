import { Router } from 'express';
import type { FrameStatusResponse } from '@tedography/domain';
import { FrameError, getFrameJob, parseFrameSendRequest, startFrameSend } from '../frame/frameShow.js';
import { frameDeps } from '../frame/productionDeps.js';
import { log } from '../logger.js';
import { requireFeature } from '../middleware/requireFeature.js';

/** Sending shows to the Tedography Frame app (see Docs/FRAME_APP_DESIGN.md). */
export const frameRoutes: Router = Router();

frameRoutes.get('/status', (_req, res) => {
  const status: FrameStatusResponse = { enabled: frameDeps.outbox !== null };
  res.json(status);
});

// Gated like the other actions that write files and open apps on the API's Mac.
frameRoutes.post('/send', requireFeature('import'), (req, res) => {
  try {
    const { job, finished } = startFrameSend(frameDeps, parseFrameSendRequest(req.body));
    void finished.then(() => {
      if (job.problem) log.error(`Frame: sending "${job.name}": ${job.problem}`);
    });
    res.status(202).json(job);
  } catch (error) {
    if (error instanceof FrameError) {
      res.status(error.code === 'INVALID_INPUT' ? 400 : 409).json({ error: error.message, code: error.code });
      return;
    }
    log.error('Frame: send failed', error);
    res.status(500).json({ error: 'Sending the show failed' });
  }
});

frameRoutes.get('/jobs/:jobId', requireFeature('import'), (req, res) => {
  const job = getFrameJob(String(req.params.jobId));
  if (!job) {
    res.status(404).json({ error: 'That send is no longer known. Tedography may have restarted; send the show again.' });
    return;
  }
  res.json(job);
});

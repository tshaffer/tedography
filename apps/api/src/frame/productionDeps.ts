import { execFile } from 'node:child_process';
import { config } from '../config.js';
import { resolveDisplayAbsolutePathForAsset } from '../media/resolveAssetMediaPath.js';
import { findByIds } from '../repositories/assetRepository.js';
import type { FrameDeps } from './frameShow.js';

const FRAME_APP_BUNDLE_ID = 'com.tedography.frame';

export const frameDeps: FrameDeps = {
  outbox: config.frameOutbox,
  findAssets: findByIds,
  displayPath: resolveDisplayAbsolutePathForAsset,
  // macOS `open`: on the Mac the API runs on, not the browser's device.
  openShow: (packagePath) =>
    new Promise((resolve, reject) => {
      execFile('open', ['-b', FRAME_APP_BUNDLE_ID, packagePath], (error, _stdout, stderr) => {
        if (error) reject(new Error(stderr.trim() || error.message));
        else resolve();
      });
    })
};

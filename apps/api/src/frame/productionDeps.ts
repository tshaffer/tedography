import { execFile } from 'node:child_process';
import { config } from '../config.js';
import { resolveDisplayAbsolutePathForAsset } from '../media/resolveAssetMediaPath.js';
import { findByIds } from '../repositories/assetRepository.js';
import type { FrameDeps } from './frameShow.js';

const FRAME_APP_BUNDLE_ID = 'com.tedography.frame';

function run(command: string, args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    execFile(command, args, (error, _stdout, stderr) => {
      if (error) reject(new Error(stderr.trim() || error.message));
      else resolve();
    });
  });
}

export const frameDeps: FrameDeps = {
  library: config.frameLibrary,
  findAssets: findByIds,
  displayPath: resolveDisplayAbsolutePathForAsset,
  // macOS `open`: on the Mac the API runs on, not the browser's device.
  // -g leaves the browser in front.
  openShow: (packagePath) => run('/usr/bin/open', ['-g', '-b', FRAME_APP_BUNDLE_ID, packagePath]),
  moveToTrash: (packagePath) => run('/usr/bin/trash', [packagePath])
};

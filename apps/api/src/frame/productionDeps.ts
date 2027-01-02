import { execFile } from 'node:child_process';
import path from 'node:path';
import { config } from '../config.js';
import { resolveDisplayAbsolutePathForAsset } from '../media/resolveAssetMediaPath.js';
import { findByDisplayPaths, findByIds } from '../repositories/assetRepository.js';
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
  findAssetsByDisplayPath: (files) => {
    // Each file's path under every folder it's in, whichever kind of path the asset keeps.
    const roots = [config.derivedRoot, ...config.storageRoots.map((root) => root.absolutePath)];
    return findByDisplayPaths(
      files.flatMap((file) =>
        roots.map((root) => path.relative(root, file)).filter((inside) => !inside.startsWith('..') && !path.isAbsolute(inside))
      )
    );
  },
  displayPath: resolveDisplayAbsolutePathForAsset,
  // macOS `open`: on the Mac the API runs on, not the browser's device.
  // -g leaves the browser in front.
  openShow: (packagePath) => run('/usr/bin/open', ['-g', '-b', FRAME_APP_BUNDLE_ID, packagePath]),
  moveToTrash: (packagePath) => run('/usr/bin/trash', [packagePath])
};

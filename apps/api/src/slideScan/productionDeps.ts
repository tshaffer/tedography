import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import { config } from '../config.js';
import { findById } from '../repositories/assetRepository.js';
import { getStorageRootById } from '../import/storageRoots.js';
import { importSuppliedDisplayManifest } from '../import/suppliedDisplay/importService.js';
import { withSuppliedDisplayImportLock } from '../import/suppliedDisplay/importLock.js';
import { suppliedDisplayImportDeps } from '../import/suppliedDisplay/productionDeps.js';
import type { SlideScanEditDeps, SlideScanRun } from './editService.js';

/** SlideScan steps hash and copy files on the external drive; allow them time. */
const SLIDESCAN_TIMEOUT_MS = 15 * 60 * 1000;

/**
 * Runs SlideScan's CLI the way `pnpm inventory` does, with this same Node, in
 * the SlideScan checkout (whose node_modules provide tsx). Resolves with the
 * exit code instead of rejecting: SlideScan reports refusals as JSON with a
 * non-zero code.
 */
function runSlideScan(args: string[]): Promise<SlideScanRun> {
  const dir = config.slideScanDir;
  if (!dir) return Promise.reject(new Error('TEDOGRAPHY_SLIDESCAN_DIR is not set'));
  return new Promise((resolve, reject) => {
    execFile(
      process.execPath,
      ['--no-warnings=ExperimentalWarning', '--import', 'tsx', 'src/cli.ts', ...args],
      { cwd: dir, maxBuffer: 64 * 1024 * 1024, timeout: SLIDESCAN_TIMEOUT_MS },
      (error, stdout, stderr) => {
        if (error && typeof error.code !== 'number') {
          reject(error);
          return;
        }
        resolve({ code: typeof error?.code === 'number' ? error.code : 0, stdout, stderr });
      }
    );
  });
}

function run(command: string, args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    execFile(command, args, (error, _stdout, stderr) => {
      if (error) {
        reject(new Error(stderr?.trim() || error.message));
        return;
      }
      resolve();
    });
  });
}

export const slideScanEditDeps: SlideScanEditDeps = {
  slideScanDir: config.slideScanDir,
  photoshopApp: config.photoshopApp,
  pathExists: async (absolutePath) => {
    try {
      await fs.access(absolutePath);
      return true;
    } catch {
      return false;
    }
  },
  runSlideScan,
  findAsset: findById,
  storageRootPath: (rootId) => getStorageRootById(rootId)?.absolutePath ?? null,
  importManifest: (manifestPath) =>
    withSuppliedDisplayImportLock(() =>
      importSuppliedDisplayManifest({ manifestPath, dryRun: false, replaceDisplays: true }, suppliedDisplayImportDeps)
    ),
  // macOS `open`: on the Mac the API runs on, not the browser's device.
  openInApp: (appPath, file) => run('open', ['-a', appPath, file]),
  revealInFinder: (file) => run('open', ['-R', file])
};

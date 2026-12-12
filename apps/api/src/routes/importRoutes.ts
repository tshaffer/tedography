import fs from 'node:fs/promises';
import { Router } from 'express';
import type {
  BrowseDirectoryResponse,
  RefreshFolderRequest,
  RefreshOperationResponse,
  GetStorageRootsResponse,
  ImportApiErrorResponse,
  RegisterImportRequest,
  RegisterImportResponse,
  ScanImportRequest,
  ScanImportResponse,
  SuppliedDisplayImportRequest,
  SuppliedDisplayImportResponse
} from '@tedography/domain';
import { SUPPLIED_DISPLAY_MAX_BATCH_SIZE } from '@tedography/domain';
import { browseDirectory, BrowseServiceError } from '../import/browseService.js';
import {
  rebuildDerivedFilesInFolder,
  RefreshServiceError,
  reimportKnownAssetsInFolder
} from '../import/refreshService.js';
import {
  verifyKnownAssetsInFolder,
  VerifyServiceError
} from '../import/verifyService.js';
import { registerImportedFiles, RegisterImportServiceError } from '../import/registerImportService.js';
import { scanImportTarget, ScanServiceError } from '../import/scanService.js';
import { importSuppliedDisplayManifest, SuppliedDisplayImportError } from '../import/suppliedDisplay/importService.js';
import { suppliedDisplayImportDeps } from '../import/suppliedDisplay/productionDeps.js';
import { SuppliedDisplayImportBusyError, withSuppliedDisplayImportLock } from '../import/suppliedDisplay/importLock.js';
import { resolveSafeAbsolutePath } from '../import/storagePathUtils.js';
import { getStorageRootById, getStorageRoots } from '../import/storageRoots.js';
import { log } from '../logger.js';
import { requireFeature } from '../middleware/requireFeature.js';

export const importRoutes: Router = Router();

importRoutes.get('/storage-roots', (_req, res) => {
  const response: GetStorageRootsResponse = {
    storageRoots: getStorageRoots().map((root) => ({
      id: root.id,
      label: root.label,
      isAvailable: root.isAvailable
    }))
  };

  res.json(response);
});

importRoutes.get('/browse', async (req, res) => {
  const rootId = req.query.rootId;
  const relativePath = req.query.relativePath;

  if (typeof rootId !== 'string' || rootId.trim().length === 0) {
    const errorResponse: ImportApiErrorResponse = { error: 'rootId query parameter is required' };
    res.status(400).json(errorResponse);
    return;
  }

  if (relativePath !== undefined && typeof relativePath !== 'string') {
    const errorResponse: ImportApiErrorResponse = { error: 'relativePath query parameter must be a string' };
    res.status(400).json(errorResponse);
    return;
  }

  try {
    const browseInput =
      typeof relativePath === 'string' ? { rootId, relativePath } : { rootId };
    const response: BrowseDirectoryResponse = await browseDirectory(browseInput);

    res.json(response);
  } catch (error) {
    if (error instanceof BrowseServiceError) {
      const errorResponse: ImportApiErrorResponse = { error: error.message };

      if (error.code === 'INVALID_INPUT') {
        res.status(400).json(errorResponse);
        return;
      }

      if (error.code === 'NOT_FOUND') {
        res.status(404).json(errorResponse);
        return;
      }

      if (error.code === 'UNAVAILABLE') {
        res.status(409).json(errorResponse);
        return;
      }
    }

    log.error('Failed to browse import directory', error);
    const errorResponse: ImportApiErrorResponse = { error: 'Failed to browse directory' };
    res.status(500).json(errorResponse);
  }
});

importRoutes.post('/scan', requireFeature('import'), async (req, res) => {
  const body = req.body as Partial<ScanImportRequest> | undefined;
  const rootId = body?.rootId;
  const relativePath = body?.relativePath;

  if (typeof rootId !== 'string' || rootId.trim().length === 0) {
    const errorResponse: ImportApiErrorResponse = { error: 'rootId is required' };
    res.status(400).json(errorResponse);
    return;
  }

  if (typeof relativePath !== 'string') {
    const errorResponse: ImportApiErrorResponse = { error: 'relativePath is required' };
    res.status(400).json(errorResponse);
    return;
  }

  try {
    const response: ScanImportResponse = await scanImportTarget({
      rootId,
      relativePath
    });
    res.json(response);
  } catch (error) {
    if (error instanceof ScanServiceError) {
      const errorResponse: ImportApiErrorResponse = { error: error.message };

      if (error.code === 'INVALID_INPUT') {
        res.status(400).json(errorResponse);
        return;
      }

      if (error.code === 'NOT_FOUND') {
        res.status(404).json(errorResponse);
        return;
      }

      if (error.code === 'UNAVAILABLE') {
        res.status(409).json(errorResponse);
        return;
      }
    }

    log.error('Failed to scan import target', error);
    const errorResponse: ImportApiErrorResponse = { error: 'Failed to scan import target' };
    res.status(500).json(errorResponse);
  }
});

importRoutes.post('/register', requireFeature('import'), async (req, res) => {
  const body = req.body as Partial<RegisterImportRequest> | undefined;
  const rootId = body?.rootId;
  const files = body?.files;

  if (typeof rootId !== 'string' || rootId.trim().length === 0) {
    const errorResponse: ImportApiErrorResponse = { error: 'rootId is required' };
    res.status(400).json(errorResponse);
    return;
  }

  if (!Array.isArray(files)) {
    const errorResponse: ImportApiErrorResponse = { error: 'files must be an array' };
    res.status(400).json(errorResponse);
    return;
  }

  for (const file of files) {
    if (
      !file ||
      typeof file !== 'object' ||
      typeof (file as { relativePath?: unknown }).relativePath !== 'string' ||
      (file as { relativePath: string }).relativePath.trim().length === 0
    ) {
      const errorResponse: ImportApiErrorResponse = {
        error: 'each file must include a non-empty relativePath'
      };
      res.status(400).json(errorResponse);
      return;
    }
  }

  const albumId = typeof body?.albumId === 'string' && body.albumId.trim().length > 0 ? body.albumId : undefined;

  try {
    const response: RegisterImportResponse = await registerImportedFiles({
      rootId,
      relativePaths: files.map((file) => (file as { relativePath: string }).relativePath),
      ...(albumId ? { albumId } : {})
    });
    res.json(response);
  } catch (error) {
    if (error instanceof RegisterImportServiceError) {
      const errorResponse: ImportApiErrorResponse = { error: error.message };

      if (error.code === 'INVALID_INPUT') {
        res.status(400).json(errorResponse);
        return;
      }

      if (error.code === 'NOT_FOUND') {
        res.status(404).json(errorResponse);
        return;
      }

      if (error.code === 'UNAVAILABLE') {
        res.status(409).json(errorResponse);
        return;
      }
    }

    log.error('Failed to register import files', error);
    const errorResponse: ImportApiErrorResponse = { error: 'Failed to register files' };
    res.status(500).json(errorResponse);
  }
});

importRoutes.post('/supplied-display-manifest', requireFeature('import'), async (req, res) => {
  const body = req.body as Partial<SuppliedDisplayImportRequest> | undefined;
  if (typeof body?.manifestPath !== 'string' || body.manifestPath.trim().length === 0) {
    const errorResponse: ImportApiErrorResponse = { error: 'manifestPath is required' };
    res.status(400).json(errorResponse);
    return;
  }
  if (typeof body.dryRun !== 'boolean') {
    const errorResponse: ImportApiErrorResponse = { error: 'dryRun must be true or false' };
    res.status(400).json(errorResponse);
    return;
  }

  const albumId = typeof body.albumId === 'string' && body.albumId.trim().length > 0 ? body.albumId.trim() : undefined;
  const offset = body.offset ?? 0;
  const limit = body.limit ?? SUPPLIED_DISPLAY_MAX_BATCH_SIZE;
  if (!Number.isInteger(offset) || offset < 0 || !Number.isInteger(limit) || limit < 1 || limit > SUPPLIED_DISPLAY_MAX_BATCH_SIZE) {
    const errorResponse: ImportApiErrorResponse = {
      error: `offset must be a whole number ≥ 0 and limit between 1 and ${SUPPLIED_DISPLAY_MAX_BATCH_SIZE}`
    };
    res.status(400).json(errorResponse);
    return;
  }

  const manifestPath = body.manifestPath.trim();
  const dryRun = body.dryRun;
  // One manifest batch at a time (shared with SlideScan display replacements).
  try {
    const response: SuppliedDisplayImportResponse = await withSuppliedDisplayImportLock(() =>
      importSuppliedDisplayManifest(
        {
          manifestPath,
          dryRun,
          replaceDisplays: body.replaceDisplays === true,
          offset,
          limit,
          ...(albumId ? { albumId } : {})
        },
        suppliedDisplayImportDeps
      )
    );
    res.json(response);
  } catch (error) {
    if (error instanceof SuppliedDisplayImportBusyError) {
      const errorResponse: ImportApiErrorResponse = { error: error.message };
      res.status(409).json(errorResponse);
      return;
    }
    if (error instanceof SuppliedDisplayImportError) {
      const errorResponse: ImportApiErrorResponse = { error: error.message };
      res.status(error.code === 'NOT_FOUND' ? 404 : 400).json(errorResponse);
      return;
    }

    log.error('Failed to import supplied-display manifest', error);
    const errorResponse: ImportApiErrorResponse = { error: 'Failed to import manifest' };
    res.status(500).json(errorResponse);
  }
});

function readRefreshFolderRequest(body: Partial<RefreshFolderRequest> | undefined): {
  rootId: string;
  relativePath: string;
} | null {
  if (typeof body?.rootId !== 'string' || typeof body?.relativePath !== 'string') {
    return null;
  }

  return {
    rootId: body.rootId,
    relativePath: body.relativePath
  };
}

importRoutes.post('/reimport-known', requireFeature('maintenance'), async (req, res) => {
  const request = readRefreshFolderRequest(req.body as Partial<RefreshFolderRequest> | undefined);
  if (!request) {
    const errorResponse: ImportApiErrorResponse = { error: 'rootId and relativePath are required' };
    res.status(400).json(errorResponse);
    return;
  }

  try {
    const response: RefreshOperationResponse = await reimportKnownAssetsInFolder(request);
    res.json(response);
  } catch (error) {
    if (error instanceof RefreshServiceError) {
      const errorResponse: ImportApiErrorResponse = { error: error.message };
      res.status(error.code === 'INVALID_INPUT' ? 400 : error.code === 'NOT_FOUND' ? 404 : 409).json(errorResponse);
      return;
    }

    log.error('Failed to reimport known assets in folder', error);
    res.status(500).json({ error: 'Failed to reimport known assets in folder' });
  }
});

importRoutes.post('/verify-known', async (req, res) => {
  const request = readRefreshFolderRequest(req.body as Partial<RefreshFolderRequest> | undefined);
  if (!request) {
    const errorResponse: ImportApiErrorResponse = { error: 'rootId and relativePath are required' };
    res.status(400).json(errorResponse);
    return;
  }

  try {
    const response = await verifyKnownAssetsInFolder(request);
    res.json(response);
  } catch (error) {
    if (error instanceof VerifyServiceError) {
      const errorResponse: ImportApiErrorResponse = { error: error.message };
      res.status(error.code === 'INVALID_INPUT' ? 400 : error.code === 'NOT_FOUND' ? 404 : 409).json(errorResponse);
      return;
    }

    log.error('Failed to verify known assets in folder', error);
    res.status(500).json({ error: 'Failed to verify known assets in folder' });
  }
});

importRoutes.post('/rebuild-derived', requireFeature('maintenance'), async (req, res) => {
  const request = readRefreshFolderRequest(req.body as Partial<RefreshFolderRequest> | undefined);
  if (!request) {
    const errorResponse: ImportApiErrorResponse = { error: 'rootId and relativePath are required' };
    res.status(400).json(errorResponse);
    return;
  }

  try {
    const response: RefreshOperationResponse = await rebuildDerivedFilesInFolder(request);
    res.json(response);
  } catch (error) {
    if (error instanceof RefreshServiceError) {
      const errorResponse: ImportApiErrorResponse = { error: error.message };
      res.status(error.code === 'INVALID_INPUT' ? 400 : error.code === 'NOT_FOUND' ? 404 : 409).json(errorResponse);
      return;
    }

    log.error('Failed to rebuild derived files in folder', error);
    res.status(500).json({ error: 'Failed to rebuild derived files in folder' });
  }
});

importRoutes.get('/media', async (req, res) => {
  const rootId = req.query.rootId;
  const relativePath = req.query.relativePath;

  if (typeof rootId !== 'string' || rootId.trim().length === 0) {
    const errorResponse: ImportApiErrorResponse = { error: 'rootId query parameter is required' };
    res.status(400).json(errorResponse);
    return;
  }

  if (typeof relativePath !== 'string' || relativePath.trim().length === 0) {
    const errorResponse: ImportApiErrorResponse = { error: 'relativePath query parameter is required' };
    res.status(400).json(errorResponse);
    return;
  }

  const root = getStorageRootById(rootId);
  if (!root) {
    const errorResponse: ImportApiErrorResponse = { error: `Storage root not found: ${rootId}` };
    res.status(404).json(errorResponse);
    return;
  }

  try {
    const absolutePath = resolveSafeAbsolutePath(root, relativePath);
    const targetStat = await fs.stat(absolutePath);
    if (!targetStat.isFile()) {
      const errorResponse: ImportApiErrorResponse = { error: 'File not found' };
      res.status(404).json(errorResponse);
      return;
    }

    res.sendFile(absolutePath);
  } catch (error) {
    if (error instanceof Error && error.message.includes('outside the storage root')) {
      const errorResponse: ImportApiErrorResponse = { error: error.message };
      res.status(400).json(errorResponse);
      return;
    }

    const errorResponse: ImportApiErrorResponse = { error: 'File not found' };
    res.status(404).json(errorResponse);
  }
});

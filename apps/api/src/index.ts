import { createServer } from './server.js';
import { connectToMongo } from './db.js';
import { config } from './config.js';
import { log } from './logger.js';
import { syncMediaAssetIndexes } from './repositories/assetRepository.js';
import { syncAlbumTreeNodeIndexes } from './repositories/albumTreeRepository.js';
import { syncFaceDetectionIndexes } from './repositories/faceDetectionRepository.js';
import { syncFaceMatchReviewIndexes } from './repositories/faceMatchReviewRepository.js';
import { syncKeywordIndexes } from './repositories/keywordRepository.js';
import { syncKeywordChangeEventIndexes } from './repositories/keywordChangeEventRepository.js';
import { syncPersonIndexes } from './repositories/personRepository.js';
import { syncSmartAlbumIndexes } from './repositories/smartAlbumRepository.js';
import { syncUserIndexes } from './repositories/userRepository.js';
import { syncRoleIndexes } from './repositories/roleRepository.js';
import { recoverInterruptedMoves } from './moveFiles/moveService.js';
import { moveFilesDeps } from './moveFiles/productionDeps.js';
import { startPhotoBridgeAutoImport } from './photoBridge/productionDeps.js';

await connectToMongo();

await syncMediaAssetIndexes();
await syncAlbumTreeNodeIndexes();
await syncPersonIndexes();
await syncKeywordIndexes();
await syncKeywordChangeEventIndexes();
await syncSmartAlbumIndexes();
await syncFaceDetectionIndexes();
await syncFaceMatchReviewIndexes();
await syncUserIndexes();
await syncRoleIndexes();

// Finish or undo any move of photos that was cut short. A drive that isn't connected must not stop Tedography.
try {
  const { finished, undone, problems } = await recoverInterruptedMoves(moveFilesDeps);
  if (finished.length + undone.length > 0) log.info(`Interrupted moves repaired: ${finished.length} finished, ${undone.length} undone`);
  for (const problem of problems.values()) log.error(problem);
} catch (error) {
  log.error('Could not check for interrupted moves', error);
}

const app = createServer();

const server = app.listen(config.port, () => {
  log.info(`Tedography API running on http://localhost:${config.port}`);
});

startPhotoBridgeAutoImport();

void server;

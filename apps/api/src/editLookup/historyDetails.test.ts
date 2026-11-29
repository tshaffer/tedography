import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { EditType, type EditHistoryEntry } from '@tedography/domain';
import { addHistoryDetails, originalFolderOf, type HistoryDetailsInput } from './historyDetails.js';

const entry: EditHistoryEntry = {
  id: 'h1',
  sourceAssetId: 'source',
  sourceFilename: 'IMG_1.HEIC',
  note: '',
  editedFilename: 'IMG_1_edited.tif',
  editedAssetId: 'edited',
  editMethod: 'manual',
  status: 'succeeded',
  errorMessage: null,
  processedAt: '2026-01-02T00:00:00.000Z',
};

function detailsFor(overrides: Partial<HistoryDetailsInput>) {
  const [result] = addHistoryDetails({
    entries: [entry],
    assets: [
      { id: 'source', archivePath: '2026/Trip/IMG_1.HEIC', albumIds: ['a1'] },
      { id: 'edited', archivePath: '2026/Trip/IMG_1_edited.tif', albumIds: ['a2'] },
    ],
    queueEntries: [],
    workingNamesByAssetId: new Map([['source', 'IMG_1__tdg0000abcd.HEIC']]),
    albumPathOf: (id) => `path of ${id}`,
    ...overrides,
  });
  return result!;
}

describe('Edit History entry details', () => {
  it('adds the folder, album and working filename', () => {
    const result = detailsFor({});
    assert.equal(result.folder, '2026/Trip');
    assert.equal(result.workingFilename, 'IMG_1__tdg0000abcd.HEIC');
    assert.equal(result.navigateAssetId, 'edited');
    assert.equal(result.albumPath, 'path of a2');
    assert.equal(result.sourceAssetExists, true);
    assert.equal(result.queue, null);
  });

  it('reports the source photo being in the queue again', () => {
    const result = detailsFor({
      queueEntries: [
        { id: 'q1', assetId: 'source', note: 'redo sky', editType: EditType.Unspecified, createdAt: '2026-02-01T00:00:00.000Z' },
      ],
    });
    assert.deepEqual(result.queue, {
      editType: EditType.Unspecified,
      note: 'redo sky',
      createdAt: '2026-02-01T00:00:00.000Z',
    });
  });

  it('falls back to the source album when the imported edit is gone', () => {
    const result = detailsFor({ assets: [{ id: 'source', archivePath: 'IMG_1.HEIC', albumIds: ['a1'] }] });
    assert.equal(result.albumId, 'a1');
    assert.equal(result.folder, '');
  });

  it('says when the source photo no longer exists', () => {
    const result = detailsFor({ assets: [] });
    assert.equal(result.sourceAssetExists, false);
    assert.equal(result.folder, null);
    assert.equal(result.albumPath, null);
  });

  it('prefers the original path over the current one', () => {
    assert.equal(originalFolderOf({ originalArchivePath: 'a\\b\\x.jpg', archivePath: 'c/x.jpg' }), 'a/b');
  });
});

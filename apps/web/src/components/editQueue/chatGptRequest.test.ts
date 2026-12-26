import assert from 'node:assert/strict';
import test from 'node:test';
import type { ExportItemResult } from '../../api/editQueueApi.js';
import { cannotEditMessage, chatGptRequest } from './chatGptRequest';

const item = (filename: string, status: ExportItemResult['status'] = 'exported', exportedFilename = filename) =>
  ({ assetId: exportedFilename, filename, exportedFilename, status, message: '' }) as ExportItemResult;

test('one photo, and several as a batch', () => {
  assert.equal(chatGptRequest([item('_DSC1299.NEF')]).request, 'Edit _DSC1299');
  assert.equal(chatGptRequest([item('_DSC1302.NEF'), item('IMG_1.HEIC', 'alreadyExported')]).request, 'Edit these photos as a batch: _DSC1302, IMG_1');
});

test('leaves out photos that are not in the folder, and formats PhotoBridge cannot edit', () => {
  const r = chatGptRequest([item('A.HEIC'), item('B.HEIC', 'conflict'), item('C.jpg')]);
  assert.deepEqual(r, { request: 'Edit A', count: 1, unsupported: ['C.jpg'] });
  assert.equal(chatGptRequest([item('C.jpg')]).request, null);
});

test('photos sharing a name are given by their working name', () => {
  const r = chatGptRequest([item('IMG_1.HEIC', 'exported', 'IMG_1__tdgaa.HEIC'), item('IMG_1.HEIC', 'exported', 'IMG_1__tdgbb.HEIC')]);
  assert.equal(r.request, 'Edit these photos as a batch: IMG_1__tdgaa, IMG_1__tdgbb');
});

test('says so when PhotoBridge can edit none of the photos', () => {
  const say = (...names: string[]) => cannotEditMessage(chatGptRequest(names.map((n) => item(n))));
  assert.match(say('A.jpg')!, /^PhotoBridge can’t edit this JPEG photo\. /);
  assert.match(say('A.tif', 'B.TIFF')!, /^PhotoBridge can’t edit these TIFF photos\. /);
  assert.match(say('A.jpg', 'B.png')!, /^PhotoBridge can’t edit these photos\. /);
  assert.equal(say('A.jpg', 'B.HEIC'), null); // the request itself lists what is left out
  assert.equal(cannotEditMessage(chatGptRequest([item('A.jpg', 'conflict')])), null);
});

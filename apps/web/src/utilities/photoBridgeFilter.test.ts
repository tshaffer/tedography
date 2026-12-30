import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MediaType } from '@tedography/domain';
import { matchesPhotoBridgeFilter, parsePhotoBridgeFilter, photoBridgeFilterOptions } from './photoBridgeFilter.js';

const badges = { edited: new Set(['done', 'again']), ready: new Set(['sent', 'again']), status: 'loaded' as const };
const matching = (id: string, mediaType = MediaType.Photo, known: Parameters<typeof matchesPhotoBridgeFilter>[2] = badges): string =>
  photoBridgeFilterOptions.filter((o) => matchesPhotoBridgeFilter({ id, mediaType }, o.value, known)).map((o) => o.value).join(' ');

test('edited, waiting and not edited follow the badges', () => {
  assert.equal(matching('done'), 'any edited');
  assert.equal(matching('sent'), 'any waiting');
  assert.equal(matching('new'), 'any none');
  // Edited before and sent again: both badges, so found by both.
  assert.equal(matching('again'), 'any edited waiting');
});

test('a video is never listed as not edited', () => {
  assert.equal(matching('film', MediaType.Video), 'any');
});

test('nothing is called unedited until the edits are known', () => {
  for (const status of ['loading', 'failed'] as const) {
    assert.equal(matching('done', MediaType.Photo, { edited: new Set(), ready: new Set(), status }), 'any');
  }
});

test('an unknown stored choice means Any', () => {
  assert.equal(parsePhotoBridgeFilter('none'), 'none');
  assert.equal(parsePhotoBridgeFilter('bogus'), 'any');
  assert.equal(parsePhotoBridgeFilter(null), 'any');
});

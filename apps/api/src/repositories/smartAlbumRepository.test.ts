import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { SmartAlbumFilterSpec } from '@tedography/domain';
import { KeywordModel } from '../models/keywordModel.js';
import { SmartAlbumModel } from '../models/smartAlbumModel.js';
import { createSmartAlbum, listSmartAlbums } from './smartAlbumRepository.js';

/** Saves and lists a Smart Album through the real schema, without a database. */
async function saveAndReload(t: { mock: typeof import('node:test').mock }, filterSpec: SmartAlbumFilterSpec) {
  const stored: unknown[] = [];
  const keyword = { id: 'travel', label: 'Travel', normalizedLabel: 'travel', parentKeywordId: null };
  t.mock.method(KeywordModel, 'findOne', () => ({ lean: async () => keyword }));
  t.mock.method(SmartAlbumModel, 'create', async (item: object) => {
    stored.push(new SmartAlbumModel(item).toObject());
  });
  t.mock.method(SmartAlbumModel, 'find', () => ({ sort: () => ({ lean: async () => stored }) }));
  await createSmartAlbum('Test', filterSpec);
  return (await listSmartAlbums())[0]?.filterSpec;
}

test('a Smart Album remembers that its keyword includes sub-keywords', async (t) => {
  const spec = await saveAndReload(t, { keywordId: 'travel', keywordIncludeDescendants: true });
  assert.equal(spec?.keywordId, 'travel');
  assert.equal(spec?.keywordIncludeDescendants, true);
});

test('without the setting, as on older Smart Albums, only the keyword itself matches', async (t) => {
  const spec = await saveAndReload(t, { keywordId: 'travel' });
  assert.equal(spec?.keywordIncludeDescendants, null);
});

test('the setting means nothing without a keyword', async (t) => {
  const spec = await saveAndReload(t, { ratingMin: 4, keywordIncludeDescendants: true });
  assert.equal(spec?.keywordIncludeDescendants, null);
  assert.equal(spec?.ratingMin, 4);
});

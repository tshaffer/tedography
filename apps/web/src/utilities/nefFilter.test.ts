import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MediaType, type MediaAsset } from '@tedography/domain';
import { matchesNefFilter, nefFilterOptions, parseNefFilter } from './nefFilter.js';

const photo = (fields: Partial<MediaAsset>): MediaAsset =>
  ({ mediaType: MediaType.Photo, originalFileFormat: 'jpg', ...fields }) as MediaAsset;
const matching = (asset: MediaAsset): string =>
  nefFilterOptions.filter((option) => matchesNefFilter(asset, option.value)).map((option) => option.value).join(' ');
const rawOriginal = { fileFormat: 'nef' } as NonNullable<MediaAsset['rawOriginal']>;

test('finds imported and attached NEFs, and photos that could take one', () => {
  assert.equal(matching(photo({ originalFileFormat: 'NEF' })), 'any has imported');
  assert.equal(matching(photo({ rawOriginal })), 'any has attached');
  // A finished edit has replaced the display image; the NEF still counts.
  assert.equal(matching(photo({ rawOriginal, displaySource: 'supplied' })), 'any has attached');
  assert.equal(matching(photo({})), 'any none');
});

test('leaves photos that cannot take a NEF out of No NEF', () => {
  assert.equal(matching(photo({ originalFileFormat: 'arw', cameraRole: 'scanner', displaySource: 'supplied' })), 'any');
  assert.equal(matching(photo({ originalFileFormat: 'heic' })), 'any');
  assert.equal(matching(photo({ mediaType: MediaType.Video, originalFileFormat: 'mov' })), 'any');
});

test('reads a stored choice, and ignores an unknown one', () => {
  assert.equal(parseNefFilter('attached'), 'attached');
  assert.equal(parseNefFilter('bogus'), 'any');
  assert.equal(parseNefFilter(null), 'any');
});

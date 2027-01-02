import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { FrameShowDetail } from '@tedography/domain';
import { draftOf, editFrom, isChanged, movePhotos, nudgePhotos, selectPhotos, type DraftPhoto } from './frameShowDraft';

const photos = [0, 1, 2, 3, 4].map((index): DraftPhoto => ({ index, refresh: null }));
const order = (result: DraftPhoto[]) => result.map((photo) => photo.index);

describe('editing a show', () => {
  it('moves the selected photos together', () => {
    assert.deepEqual(order(movePhotos(photos, new Set([1, 3]), 0)), [1, 3, 0, 2, 4]);
    assert.deepEqual(order(movePhotos(photos, new Set([1, 3]), 5)), [0, 2, 4, 1, 3]);
    assert.deepEqual(order(movePhotos(photos, new Set([1, 3]), 3)), [0, 2, 1, 3, 4]);
    assert.deepEqual(order(movePhotos(photos, new Set([2]), 2)), [0, 1, 2, 3, 4]);
  });

  it('moves them one place earlier or later, stopping at the ends', () => {
    assert.deepEqual(order(nudgePhotos(photos, new Set([1, 2]), true)), [0, 3, 1, 2, 4]);
    assert.deepEqual(order(nudgePhotos(photos, new Set([1, 2]), false)), [1, 2, 0, 3, 4]);
    assert.deepEqual(order(nudgePhotos(photos, new Set([0]), false)), [0, 1, 2, 3, 4]);
    assert.deepEqual(order(nudgePhotos(photos, new Set([4]), true)), [0, 1, 2, 3, 4]);
    assert.deepEqual(order(nudgePhotos(photos, new Set(), true)), [0, 1, 2, 3, 4]);
  });

  it('selects one, adds or takes away one, or selects a range in the order shown', () => {
    const shown = [3, 0, 1, 2].map((index): DraftPhoto => ({ index, refresh: null }));
    const pick = (selected: number[], anchor: number | null, clicked: number, toggle: boolean, range: boolean) =>
      [...selectPhotos(shown, new Set(selected), anchor, clicked, { toggle, range })];
    assert.deepEqual(pick([0, 1], 0, 2, false, false), [2]);
    assert.deepEqual(pick([0, 1], 0, 2, true, false), [0, 1, 2]);
    assert.deepEqual(pick([0, 1], 0, 1, true, false), [0]);
    assert.deepEqual(pick([1], 1, 3, false, true), [3, 0, 1]);
    assert.deepEqual(pick([], null, 1, false, true), [1]);
  });

  it('notices changes, and sends places to keep and photos to refresh', () => {
    const show = { version: 'v', links: false, photos: [{}, {}] } as FrameShowDetail;
    const draft = draftOf(show);
    assert.equal(isChanged(show, draft), false);
    assert.equal(isChanged(show, { ...draft, links: true }), true);
    assert.equal(isChanged(show, { ...draft, photos: draft.photos.slice(0, 1) }), true);
    assert.equal(isChanged(show, { ...draft, photos: [...draft.photos].reverse() }), true);
    const refreshed = { ...draft, photos: [draft.photos[1]!, { index: 0, refresh: { assetId: 'a' } }] };
    assert.deepEqual(editFrom(show, refreshed), { version: 'v', links: false, photos: [1, { assetId: 'a' }] });
  });
});

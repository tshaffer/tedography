import assert from 'node:assert/strict';
import { it } from 'node:test';
import { displaysKey } from './displaysKey';

const slide = { id: 's', displaySource: 'supplied' as const, displayContentHash: 'h1' };
const plain = { id: 'p' };

it('changes when a display is replaced or an edited copy appears, and not for ordinary photos or order', () => {
  const key = displaysKey([slide, plain]);
  assert.equal(displaysKey([{ id: 'q' }, plain, slide]), key);
  assert.notEqual(displaysKey([{ ...slide, displayContentHash: 'h2' }, plain]), key);
  assert.notEqual(displaysKey([slide, plain, { id: 'e', sourceAssetId: 'p' }]), key);
});

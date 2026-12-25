import assert from 'node:assert/strict';
import test from 'node:test';
import type { NefProposal } from '@tedography/domain';
import { doublyChosen, initialChoices, selectedPairs } from './nefChoices';

const proposal = (n: string, confidence: NefProposal['confidence'], ids: string[]) =>
  ({ nefPath: `/x/${n}.NEF`, confidence, candidates: ids.map((assetId) => ({ assetId })) }) as NefProposal;

test('only sure matches start ticked, with their best photo', () => {
  const proposals = [proposal('1', 'sure', ['a']), proposal('2', 'check', ['b', 'c'])];
  const choices = initialChoices(proposals);
  assert.deepEqual(selectedPairs(proposals, choices), [{ nefPath: '/x/1.NEF', assetId: 'a' }]);
  choices['/x/2.NEF'] = { selected: true, assetId: 'c' };
  assert.deepEqual(selectedPairs(proposals, choices).map((p) => p.assetId), ['a', 'c']);
});

test('finds a photo chosen twice', () => {
  assert.deepEqual([...doublyChosen([{ assetId: 'a' }, { assetId: 'b' }, { assetId: 'a' }])], ['a']);
});

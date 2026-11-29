import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { findQueueMatches, type FindableQueueEntry } from './editQueueFind';

function entry(assetId: string, overrides: Partial<FindableQueueEntry> = {}): FindableQueueEntry {
  return { assetId, filename: `${assetId}.HEIC`, workingFilename: null, albumPath: null, note: '', ...overrides };
}

const entries = [
  entry('IMG_5457'),
  entry('IMG_5455', { workingFilename: 'IMG_5455__tdg0000abcd.HEIC', note: 'remove the sign' }),
  entry('IMG_4001', { albumPath: '2026 → Scottsdale 2026' }),
];

describe('find in the Edit Queue', () => {
  it('matches part of a filename, in queue order', () => {
    assert.deepEqual(findQueueMatches(entries, 'img_545'), ['IMG_5457', 'IMG_5455']);
  });

  it('accepts wildcards and a different extension', () => {
    assert.deepEqual(findQueueMatches(entries, 'IMG_54?7.dng'), ['IMG_5457']);
  });

  it('matches working filenames, notes and albums', () => {
    assert.deepEqual(findQueueMatches(entries, 'tdg0000abcd'), ['IMG_5455']);
    assert.deepEqual(findQueueMatches(entries, 'the sign'), ['IMG_5455']);
    assert.deepEqual(findQueueMatches(entries, 'scottsdale'), ['IMG_4001']);
  });

  it('finds nothing for empty text', () => {
    assert.deepEqual(findQueueMatches(entries, '  '), []);
  });
});

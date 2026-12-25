import assert from 'node:assert/strict';
import { test } from 'node:test';
import { preparedOnly } from './preparedOnly';

const dir = '/Slides/Hand Edits/T001';
const arwPath = `${dir}/work/DSC02594.ARW`;
const xmpPath = `${dir}/work/DSC02594.xmp`;
const work = (path: string) => ({ path, kind: 'work' as const, modified: '2026-12-24T23:53:56.000Z' });
const prepared = { pending: [work(xmpPath), work(arwPath)], psds: [], rawEdit: { arwPath, xmpPath, edited: false } };

test('a slide just prepared, with nothing edited', () => {
  assert.equal(preparedOnly(prepared), true);
  assert.equal(preparedOnly({ ...prepared, pending: [work(xmpPath)] }), true);
});

test('saved Camera Raw or Lightroom settings are an edit', () => {
  assert.equal(preparedOnly({ ...prepared, rawEdit: { arwPath, xmpPath, edited: true } }), false);
});

test('a PSD, another working file or a finished JPEG is an edit', () => {
  assert.equal(preparedOnly({ ...prepared, psds: [`${dir}/DSC02594.psd`] }), false);
  assert.equal(preparedOnly({ ...prepared, pending: [...prepared.pending, work(`${dir}/cleaned/DSC02594.tif`)] }), false);
  assert.equal(preparedOnly({ ...prepared, pending: [...prepared.pending, { ...work(`${dir}/DSC02594-v1.jpg`), kind: 'jpeg' }] }), false);
});

test('nothing waiting, or no working RAW', () => {
  assert.equal(preparedOnly({ ...prepared, pending: [] }), false);
  assert.equal(preparedOnly({ ...prepared, rawEdit: null }), false);
});

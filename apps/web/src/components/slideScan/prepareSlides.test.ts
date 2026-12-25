import assert from 'node:assert/strict';
import test from 'node:test';
import type { SlideScanOpenResponse } from '@tedography/domain';
import { batchRequest, prepareSlides, slideName, slidesToPrepare } from './prepareSlides';

const slides = ['DSC1', 'DSC2', 'DSC3'].map((n) => ({ id: n, filename: `${n}.jpg` }));
const response = (id: string, sidecar: SlideScanOpenResponse['sidecar']) =>
  ({ path: `/x/Hand Edits/T001/work/${id}.ARW`, openedIn: 'none', photoshopProblem: null, sidecar }) as SlideScanOpenResponse;

test('names a slide with its batch folder', () => {
  assert.equal(slideName('/x/Hand Edits/T001/work/DSC02595.ARW'), 'T001/DSC02595');
  assert.equal(slideName('/x/DSC02595.ARW'), 'DSC02595');
});

test('prepares one at a time, in order, and asks for a batch', async () => {
  let running = 0;
  const progress: number[] = [];
  const done = await prepareSlides(slides, async (id) => {
    assert.equal(++running, 1);
    await new Promise((r) => setTimeout(r, 1));
    running--;
    return response(id, id === 'DSC2' ? 'current' : 'created');
  }, (d) => progress.push(d.length));
  assert.deepEqual(progress, [1, 2, 3]);
  assert.equal(batchRequest(done), 'Edit these slides as a batch: T001/DSC1, T001/DSC2, T001/DSC3');
});

test('a slide with saved settings and one that fails are left out, and the rest go on', async () => {
  const done = await prepareSlides(slides, async (id) => {
    if (id === 'DSC1') throw new Error('drive not connected');
    return response(id, id === 'DSC2' ? 'kept' : 'created');
  });
  assert.deepEqual(done.map((d) => d.outcome), ['failed', 'edited', 'ready']);
  assert.equal(done[0]!.name, 'DSC1');
  assert.equal(batchRequest(done), 'Edit T001/DSC3');
  assert.equal(batchRequest(done.slice(0, 2)), null);
});

test('stops when asked, keeping what is done', async () => {
  let n = 0;
  const done = await prepareSlides(slides, async (id) => { n++; return response(id, 'created'); }, undefined, () => n === 1);
  assert.equal(done.length, 1);
});

test('the Inspector prepares every selected slide, or only its own when that is not selected', () => {
  assert.deepEqual(slidesToPrepare(slides[2]!, slides).map((s) => s.id), ['DSC1', 'DSC2', 'DSC3']);
  assert.deepEqual(slidesToPrepare(slides[2]!, slides.slice(0, 2)).map((s) => s.id), ['DSC3']);
  assert.deepEqual(slidesToPrepare(slides[0]!, []).map((s) => s.id), ['DSC1']);
});

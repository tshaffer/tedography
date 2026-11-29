import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { fitWindowToViewport, moveWindow, parseWindowRect, resizeWindow } from './floatingWindow';

const viewport = { width: 1200, height: 800 };
const rect = { x: 100, y: 100, width: 600, height: 500 };

describe('floating window', () => {
  it('leaves a window that fits alone', () => {
    assert.deepEqual(fitWindowToViewport(rect, viewport), rect);
  });

  it('keeps a moved window on screen', () => {
    assert.deepEqual(moveWindow(rect, 5000, -5000, viewport), { ...rect, x: 600, y: 0 });
  });

  it('stops resizing at the screen edge without moving the window', () => {
    assert.deepEqual(resizeWindow(rect, 5000, 5000, viewport), { x: 100, y: 100, width: 1100, height: 700 });
  });

  it('does not shrink below a usable size', () => {
    assert.deepEqual(resizeWindow(rect, -5000, -5000, viewport), { x: 100, y: 100, width: 360, height: 260 });
  });

  it('fits a saved window onto a smaller screen', () => {
    assert.deepEqual(fitWindowToViewport(rect, { width: 320, height: 480 }), { x: 0, y: 0, width: 320, height: 480 });
  });

  it('ignores a missing or damaged saved value', () => {
    assert.equal(parseWindowRect(null), null);
    assert.equal(parseWindowRect('not json'), null);
    assert.equal(parseWindowRect('null'), null);
    assert.equal(parseWindowRect('{"x":1,"y":2,"width":"3","height":4}'), null);
    assert.deepEqual(parseWindowRect(JSON.stringify(rect)), rect);
  });
});

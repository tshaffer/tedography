import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { clampDialogOffset } from './dialogDrag';

const viewport = { width: 1200, height: 800 };
const handle = { left: 320, top: 100, width: 560, height: 50 };

describe('dialog dragging', () => {
  it('moves freely while the title bar is on screen', () => {
    assert.deepEqual(clampDialogOffset({ x: -300, y: 200 }, handle, viewport), { x: -300, y: 200 });
  });

  it('lets a dialog go partly off screen but keeps some title bar visible', () => {
    // 100px of the title bar stays showing at each side.
    assert.equal(clampDialogOffset({ x: -5000, y: 0 }, handle, viewport).x, 100 - 320 - 560);
    assert.equal(clampDialogOffset({ x: 5000, y: 0 }, handle, viewport).x, 1100 - 320);
  });

  it('never moves the title bar above or below the screen', () => {
    assert.equal(clampDialogOffset({ x: 0, y: -5000 }, handle, viewport).y, -100);
    assert.equal(clampDialogOffset({ x: 0, y: 5000 }, handle, viewport).y, 800 - 50 - 100);
  });
});

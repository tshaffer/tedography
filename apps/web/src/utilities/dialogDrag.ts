// Lets modal dialogs be dragged by their title bar, so they can be moved out of
// the way of the Help window or of what is behind them. A dialog opts in by
// marking its box `data-dialog-box` and its title bar `data-dialog-handle`.
// A dialog opens centered again after it is closed.

export interface DragOffset {
  x: number;
  y: number;
}

export interface HandleRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

// How much of the title bar must stay on screen sideways, to drag it back by.
const KEEP_VISIBLE = 100;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Limits how far a dialog may move. `handle` is where its title bar sits when the
 * dialog has not been moved. The dialog may go partly off screen sideways, but
 * its title bar must stay reachable.
 */
export function clampDialogOffset(
  offset: DragOffset,
  handle: HandleRect,
  viewport: { width: number; height: number }
): DragOffset {
  const visible = Math.min(KEEP_VISIBLE, handle.width);
  return {
    x: clamp(offset.x, visible - handle.left - handle.width, viewport.width - visible - handle.left),
    y: clamp(offset.y, -handle.top, viewport.height - handle.height - handle.top),
  };
}

const handleCss =
  '[data-dialog-handle]{cursor:move;user-select:none;-webkit-user-select:none;touch-action:none}';

/** Call once; covers every marked dialog, whenever it is opened. */
export function installDialogDragging(): void {
  const style = document.createElement('style');
  style.textContent = handleCss;
  document.head.appendChild(style);

  document.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || !(event.target instanceof Element)) return;
    // Controls in a title bar are used, not dragged.
    if (event.target.closest('a, button, input, label, select, textarea')) return;
    const handle = event.target.closest<HTMLElement>('[data-dialog-handle]');
    const box = handle?.closest<HTMLElement>('[data-dialog-box]');
    if (!handle || !box) return;

    event.preventDefault();
    // Keeps the drag, and the click that ends it, on the title bar, so releasing
    // over the backdrop doesn't close the dialog.
    handle.setPointerCapture(event.pointerId);

    // Relative offsets, not a transform, which would displace fixed-position
    // elements inside the dialog.
    const start = { x: parseFloat(box.style.left) || 0, y: parseFloat(box.style.top) || 0 };
    const rect = handle.getBoundingClientRect();
    const unmoved = { left: rect.left - start.x, top: rect.top - start.y, width: rect.width, height: rect.height };

    const move = (moveEvent: PointerEvent): void => {
      const offset = clampDialogOffset(
        { x: start.x + moveEvent.clientX - event.clientX, y: start.y + moveEvent.clientY - event.clientY },
        unmoved,
        { width: window.innerWidth, height: window.innerHeight }
      );
      if (getComputedStyle(box).position === 'static') box.style.position = 'relative';
      box.style.left = `${offset.x}px`;
      box.style.top = `${offset.y}px`;
    };
    const end = (): void => {
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', end);
      handle.removeEventListener('pointercancel', end);
    };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', end);
    handle.addEventListener('pointercancel', end);
  });
}

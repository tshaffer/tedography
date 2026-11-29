// Geometry for a window that floats over the app and can be moved and resized.

export interface WindowRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ViewportSize {
  width: number;
  height: number;
}

export const MIN_WINDOW_WIDTH = 360;
export const MIN_WINDOW_HEIGHT = 260;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/** The window as it can be shown: no smaller than usable, and wholly on screen. */
export function fitWindowToViewport(rect: WindowRect, viewport: ViewportSize): WindowRect {
  const width = clamp(rect.width, Math.min(MIN_WINDOW_WIDTH, viewport.width), viewport.width);
  const height = clamp(rect.height, Math.min(MIN_WINDOW_HEIGHT, viewport.height), viewport.height);
  return {
    width,
    height,
    x: clamp(rect.x, 0, viewport.width - width),
    y: clamp(rect.y, 0, viewport.height - height),
  };
}

export function moveWindow(start: WindowRect, dx: number, dy: number, viewport: ViewportSize): WindowRect {
  return fitWindowToViewport({ ...start, x: start.x + dx, y: start.y + dy }, viewport);
}

/** Resizes from the bottom-right corner; the top-left corner stays where it is. */
export function resizeWindow(start: WindowRect, dx: number, dy: number, viewport: ViewportSize): WindowRect {
  return fitWindowToViewport(
    {
      ...start,
      width: Math.min(start.width + dx, viewport.width - start.x),
      height: Math.min(start.height + dy, viewport.height - start.y),
    },
    viewport
  );
}

/** Reads a saved position and size; null if there is none or it is unreadable. */
export function parseWindowRect(stored: string | null): WindowRect | null {
  if (!stored) return null;
  try {
    const value = JSON.parse(stored) as Partial<WindowRect> | null;
    const { x, y, width, height } = value ?? {};
    return Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(width) && Number.isFinite(height)
      ? { x: x!, y: y!, width: width!, height: height! }
      : null;
  } catch {
    return null;
  }
}

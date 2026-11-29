import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  fitWindowToViewport,
  moveWindow,
  parseWindowRect,
  resizeWindow,
  type ViewportSize,
  type WindowRect,
} from '../../utilities/floatingWindow';

type DragMode = 'move' | 'resize';

// Above the app's dialogs, so a floating window can be used alongside them, and
// below its menus (2100). The window used last is on top.
const BASE_Z_INDEX = 2050;
let stack: string[] = [];
const stackListeners = new Set<() => void>();

function raiseWindow(key: string): void {
  if (stack[stack.length - 1] === key) return;
  stack = [...stack.filter((other) => other !== key), key];
  for (const listener of stackListeners) listener();
}

function subscribeToStack(listener: () => void): () => void {
  stackListeners.add(listener);
  return () => stackListeners.delete(listener);
}

export const resizeHandleStyle: CSSProperties = {
  position: 'absolute',
  right: 0,
  bottom: 0,
  width: '20px',
  height: '20px',
  cursor: 'nwse-resize',
  touchAction: 'none',
  background:
    'linear-gradient(135deg, transparent 50%, #b5b5b5 50%, #b5b5b5 56%, transparent 56%, transparent 68%, #b5b5b5 68%, #b5b5b5 74%, transparent 74%)',
};

function viewportSize(): ViewportSize {
  return { width: window.innerWidth, height: window.innerHeight };
}

/** Below the toolbar, against the right edge. */
function rightEdgeRect(): WindowRect {
  const width = 680;
  return { width, height: Math.min(640, window.innerHeight - 96), x: window.innerWidth - width - 24, y: 72 };
}

function initialRect(storageKey: string, defaultRect: () => WindowRect): WindowRect {
  try {
    const stored = parseWindowRect(window.localStorage.getItem(storageKey));
    if (stored) return stored;
  } catch {
    // Storage may be unavailable; start in the default place.
  }
  return defaultRect();
}

/**
 * Position, size and stacking of a floating window. It is moved and resized by
 * pointer, and its place is remembered in this browser under `storageKey`.
 */
export function useFloatingWindow(storageKey: string, defaultRect: () => WindowRect = rightEdgeRect) {
  const [preferredRect, setPreferredRect] = useState<WindowRect>(() => initialRect(storageKey, defaultRect));
  const stackRank = useSyncExternalStore(subscribeToStack, () => stack.indexOf(storageKey));
  const raise = useCallback(() => raiseWindow(storageKey), [storageKey]);
  const [viewport, setViewport] = useState<ViewportSize>(viewportSize);
  const dragRef = useRef<{ mode: DragMode; startX: number; startY: number; start: WindowRect } | null>(null);
  const rect = fitWindowToViewport(preferredRect, viewport);

  useEffect(() => {
    const handleResize = (): void => setViewport(viewportSize());
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(preferredRect));
    } catch {
      // Best-effort only.
    }
  }, [storageKey, preferredRect]);

  /** Event handlers for the element that moves or resizes the window. */
  function dragHandlers(mode: DragMode) {
    const end = (): void => {
      dragRef.current = null;
    };
    return {
      onPointerDown: (event: ReactPointerEvent<HTMLElement>): void => {
        // Buttons inside the title bar are clicked, not dragged.
        if (event.button !== 0 || (event.target as HTMLElement).closest('button')) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        dragRef.current = { mode, startX: event.clientX, startY: event.clientY, start: rect };
      },
      onPointerMove: (event: ReactPointerEvent<HTMLElement>): void => {
        const drag = dragRef.current;
        if (!drag) return;
        const change = drag.mode === 'move' ? moveWindow : resizeWindow;
        setPreferredRect(change(drag.start, event.clientX - drag.startX, event.clientY - drag.startY, viewport));
      },
      onPointerUp: end,
      onPointerCancel: end,
    };
  }

  return { rect, dragHandlers, zIndex: BASE_Z_INDEX + Math.max(stackRank, 0), raise };
}

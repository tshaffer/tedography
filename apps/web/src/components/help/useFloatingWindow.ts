import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import {
  fitWindowToViewport,
  moveWindow,
  parseWindowRect,
  resizeWindow,
  type ViewportSize,
  type WindowRect,
} from '../../utilities/floatingWindow';

type DragMode = 'move' | 'resize';

function viewportSize(): ViewportSize {
  return { width: window.innerWidth, height: window.innerHeight };
}

function initialRect(storageKey: string): WindowRect {
  try {
    const stored = parseWindowRect(window.localStorage.getItem(storageKey));
    if (stored) return stored;
  } catch {
    // Storage may be unavailable; start in the default place.
  }
  // Below the toolbar, against the right edge.
  const width = 680;
  return { width, height: Math.min(640, window.innerHeight - 96), x: window.innerWidth - width - 24, y: 72 };
}

/** Position and size of a floating window, dragged by pointer and remembered in this browser. */
export function useFloatingWindow(storageKey: string) {
  const [preferredRect, setPreferredRect] = useState<WindowRect>(() => initialRect(storageKey));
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

  return { rect, dragHandlers };
}

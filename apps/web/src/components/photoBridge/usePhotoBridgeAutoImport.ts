import { useEffect, useRef, useState } from 'react';
import type { PhotoBridgeAutoImportStatus } from '@tedography/domain';
import { getPhotoBridgeAutoImport } from '../../api/photoBridgeApi';

const LOOK_EVERY_MS = 4000;
export type AutoImported = PhotoBridgeAutoImportStatus['imported'][number];
export type AutoImportAttention = PhotoBridgeAutoImportStatus['attention'][number];

/**
 * Notices edits that the server imported by itself, so the page can show them. Asks only
 * while the page can be seen, and at once when Ted comes back to it. Imports from before
 * the page was opened are already in what it loaded.
 */
export function usePhotoBridgeAutoImport(enabled: boolean, onImported: (imported: AutoImported[]) => void): AutoImportAttention[] {
  const [attention, setAttention] = useState<AutoImportAttention[]>([]);
  const callback = useRef(onImported);
  callback.current = onImported;

  useEffect(() => {
    if (!enabled) return;
    let current = true;
    let asking = false;
    let knownUntil: string | null = null;
    const look = async (): Promise<void> => {
      if (asking || (document.visibilityState !== 'visible' && knownUntil !== null)) return;
      asking = true;
      try {
        const status = await getPhotoBridgeAutoImport();
        if (!current) return;
        const since = knownUntil;
        const fresh = since === null ? [] : status.imported.filter((i) => i.at > since);
        knownUntil = status.imported.reduce((latest, i) => (i.at > latest ? i.at : latest), since ?? status.now);
        setAttention((before) => (JSON.stringify(before) === JSON.stringify(status.attention) ? before : status.attention));
        if (fresh.length > 0) callback.current(fresh);
      } catch {
        // Tedography's server is restarting; ask again next time.
      } finally {
        asking = false;
      }
    };
    void look();
    const again = (): void => void look();
    const timer = window.setInterval(again, LOOK_EVERY_MS);
    window.addEventListener('focus', again);
    document.addEventListener('visibilitychange', again);
    return () => {
      current = false;
      window.clearInterval(timer);
      window.removeEventListener('focus', again);
      document.removeEventListener('visibilitychange', again);
    };
  }, [enabled]);

  return attention;
}

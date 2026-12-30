import { useEffect, useMemo, useState } from 'react';
import type { MediaAsset } from '@tedography/domain';
import { getPhotoBridgeBadges } from '../../api/photoBridgeApi';
import { displaysKey } from './displaysKey';

const CHANGED = 'tedography:photobridge-changed';
const DELAY_MS = 400;

export interface PhotoBridgeBadgeSets {
  edited: ReadonlySet<string>;
  ready: ReadonlySet<string>;
  // Until 'loaded', an empty set doesn't mean that nothing was edited.
  status: 'loading' | 'loaded' | 'failed';
}

/** Slides were prepared, so the badges should be looked up again. */
export const notifyPhotoBridgeChanged = (): void => {
  window.dispatchEvent(new Event(CHANGED));
};

/**
 * The photos edited with PhotoBridge and those ready for it. Looked up again when the
 * Edit Queue or a display changes, when slides are prepared, and on returning to the
 * window, since the editing itself happens in other apps.
 */
export function usePhotoBridgeBadges(enabled: boolean, assets: MediaAsset[], queue: unknown): PhotoBridgeBadgeSets {
  const [badges, setBadges] = useState<PhotoBridgeBadgeSets>({ edited: new Set(), ready: new Set(), status: 'loading' });
  const displays = useMemo(() => displaysKey(assets), [assets]);

  useEffect(() => {
    if (!enabled) return;
    let current = true;
    let latest = 0;
    let timer: number | undefined;
    const load = (): void => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const request = ++latest;
        getPhotoBridgeBadges().then(
          (b) => {
            if (current && request === latest) setBadges({ edited: new Set(b.edited), ready: new Set(b.ready), status: 'loaded' });
          },
          () => {
            // Keep the badges already shown.
            if (current && request === latest) setBadges((b) => (b.status === 'loaded' ? b : { ...b, status: 'failed' }));
          }
        );
      }, DELAY_MS);
    };
    load();
    window.addEventListener('focus', load);
    window.addEventListener(CHANGED, load);
    return () => {
      current = false;
      window.clearTimeout(timer);
      window.removeEventListener('focus', load);
      window.removeEventListener(CHANGED, load);
    };
  }, [enabled, displays, queue]);

  return badges;
}

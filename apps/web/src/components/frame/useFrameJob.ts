import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import type { FrameSendJob } from '@tedography/domain';
import { getFrameSendJob } from '../../api/frameApi';

/** A send or a change to a show, followed until it ends. */
export function useFrameJob(
  onError: (message: string) => void
): [FrameSendJob | null, Dispatch<SetStateAction<FrameSendJob | null>>] {
  const [job, setJob] = useState<FrameSendJob | null>(null);
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  // Each answer is a new object, which asks again.
  useEffect(() => {
    if (job?.status !== 'working') return;
    let current = true;
    const timer = window.setTimeout(() => {
      getFrameSendJob(job.id)
        .then((next) => {
          if (current) setJob(next);
        })
        .catch((caught: unknown) => {
          if (!current) return;
          setJob(null);
          onErrorRef.current(caught instanceof Error ? caught.message : String(caught));
        });
    }, 500);
    return () => {
      current = false;
      window.clearTimeout(timer);
    };
  }, [job]);

  return [job, setJob];
}

/** How long “Sent” or “Playing” stays up before the dialog closes itself. */
const DONE_MESSAGE_MS = 3000;

/** Closes a dialog by itself once all went well. A message about a problem stays until it's closed. */
export function useCloseAfter(wentWell: boolean, onClose: () => void): void {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => {
    if (!wentWell) return;
    const timer = window.setTimeout(() => onCloseRef.current(), DONE_MESSAGE_MS);
    return () => window.clearTimeout(timer);
  }, [wentWell]);
}

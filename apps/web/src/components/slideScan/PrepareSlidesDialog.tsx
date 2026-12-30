import { useEffect, useRef, useState, type ReactElement } from 'react';
import { openSlideRawEdit } from '../../api/slideScanApi';
import { notifyPhotoBridgeChanged } from '../photoBridge/usePhotoBridgeBadges';
import { batchRequest, prepareSlides, type PreparedSlide, type SlideToPrepare } from './prepareSlides';
import { bodyStyle, buttonStyle, dialogStyle, footerStyle, headerStyle, mutedStyle, okBoxStyle, overlayStyle, plainProblem, primaryButtonStyle, warningBoxStyle } from './slideScanStyles';

interface PrepareSlidesDialogProps {
  slides: SlideToPrepare[];
  /** Selected photos that aren't scanned slides, and so are left out. */
  otherCount: number;
  onClose: () => void;
}

/** Prepare for PhotoBridge, for several selected slides: starts at once, then says what to tell ChatGPT. */
export function PrepareSlidesDialog({ slides, otherCount, onClose }: PrepareSlidesDialogProps): ReactElement {
  const [done, setDone] = useState<PreparedSlide[]>([]);
  const [finished, setFinished] = useState(false);
  const [copied, setCopied] = useState(false);
  const stop = useRef(false);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return; // React runs effects twice in development
    started.current = true;
    void prepareSlides(slides, (id) => openSlideRawEdit(id, 'none'), setDone, () => stop.current).then(() => {
      setFinished(true);
      notifyPhotoBridgeChanged();
    });
  }, [slides]);

  const ready = done.filter((d) => d.outcome === 'ready');
  const edited = done.filter((d) => d.outcome === 'edited');
  const failed = done.flatMap((d) => (d.outcome === 'failed' ? [d] : []));
  const request = finished ? batchRequest(done) : null;
  const count = (n: number) => `${n} slide${n === 1 ? '' : 's'}`;
  const title = !finished ? `Preparing ${count(slides.length)} for PhotoBridge…` : ready.length === slides.length ? `${count(ready.length)} ready for PhotoBridge` : `${ready.length} of ${count(slides.length)} ready for PhotoBridge`;

  async function copy(): Promise<void> {
    if (!request) return;
    try {
      await navigator.clipboard.writeText(request);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  // Copied at once when the slides are ready; the button is there in case the browser refuses.
  useEffect(() => {
    if (request) void copy();
  }, [request]);

  return (
    <div style={overlayStyle} onClick={finished ? onClose : undefined}>
      <section data-dialog-box style={dialogStyle(560)} onClick={(event) => event.stopPropagation()} role="dialog" aria-label={title}>
        <div data-dialog-handle style={headerStyle}>
          <h2 style={{ margin: 0, fontSize: '17px' }}>{title}</h2>
        </div>
        <div style={bodyStyle}>
          {!finished ? <div role="status">{done.length} of {slides.length} done.</div> : null}
          {request ? (
            <div>
              <div style={{ marginBottom: '6px' }}>
                {copied ? <><strong>Copied.</strong> Open the PhotoBridge app and paste this into ChatGPT:</> : 'Open the PhotoBridge app, then tell ChatGPT:'}
              </div>
              <div style={okBoxStyle}>{request}</div>
              {ready.length > 20 ? <div style={{ ...mutedStyle, marginTop: '6px' }}>A PhotoBridge batch holds up to 20 pictures, so ask for these in parts.</div> : null}
            </div>
          ) : null}
          {edited.length > 0 ? (
            <div style={warningBoxStyle}>
              <strong>Already have saved RAW settings:</strong> {edited.map((d) => d.name).join(', ')}. PhotoBridge only starts from an untouched working copy, so it can't
              start these. Slides it has already delivered can't be edited again yet. To
              start one over from SlideScan's framing, move its <code>.xmp</code> (and <code>.acr</code>, if there is one) out of <code>Hand Edits/&lt;batch&gt;/work</code>, then
              prepare it again.
            </div>
          ) : null}
          {failed.length > 0 ? (
            <div style={warningBoxStyle}>
              <strong>Couldn't be prepared:</strong>
              <ul style={{ margin: '4px 0 0', paddingLeft: '18px' }}>
                {failed.map((d) => (
                  <li key={d.id}>
                    {d.name}: {plainProblem(d.problem)}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {otherCount > 0 ? (
            <div style={mutedStyle}>
              {otherCount} selected photo{otherCount === 1 ? " isn't a scanned slide" : "s aren't scanned slides"}. For digital photos, use the Edit Queue.
            </div>
          ) : null}
          {finished && ready.length > 0 ? (
            <div style={mutedStyle}>
              Don't change the working {ready.length === 1 ? 'copy' : 'copies'} in Camera Raw or Lightroom before PhotoBridge starts. After {ready.length === 1 ? "it's" : "they're"}{' '}
              delivered, choose <strong>Use Finished Edit as Display…</strong> for {ready.length === 1 ? 'the slide' : 'each slide'}, then tell ChatGPT <strong>Replaced</strong>.
            </div>
          ) : null}
        </div>
        <div style={footerStyle}>
          {request ? (
            <button type="button" style={buttonStyle} onClick={() => void copy()}>
              {copied ? 'Copy Again' : 'Copy for ChatGPT'}
            </button>
          ) : null}
          {finished ? (
            <button type="button" style={primaryButtonStyle} onClick={onClose}>
              Close
            </button>
          ) : (
            <button type="button" style={buttonStyle} onClick={() => { stop.current = true; }}>
              Stop
            </button>
          )}
        </div>
      </section>
    </div>
  );
}

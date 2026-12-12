import { useEffect, useState, type CSSProperties, type ReactElement } from 'react';
import type { MediaAsset, SlideScanDisplayHistoryResponse, SlideScanDisplayVersion, SlideScanReplaceResponse } from '@tedography/domain';
import { getSlideDisplayHistory, getSlidePreviewUrl, restoreSlideDisplay, retrySlideImport } from '../../api/slideScanApi';
import { ResultPanel } from './UseFinishedEditDialog';
import {
  bodyStyle,
  buttonStyle,
  dialogStyle,
  disabledStyle,
  errorBoxStyle,
  footerStyle,
  headerStyle,
  mutedStyle,
  overlayStyle,
  pathStyle,
  primaryButtonStyle,
  warningBoxStyle
} from './slideScanStyles';

interface DisplayHistoryDialogProps {
  asset: MediaAsset;
  onClose: () => void;
  /** The display changed: reload the photo. */
  onReplaced: () => Promise<void>;
}

const rowStyle = (current: boolean): CSSProperties => ({
  display: 'grid',
  gridTemplateColumns: '150px 1fr',
  gap: '12px',
  border: `1px solid ${current ? '#1f5fbf' : '#e2e2e2'}`,
  borderRadius: '8px',
  padding: '8px',
  backgroundColor: current ? '#f3f7fd' : '#fff'
});
const thumbStyle: CSSProperties = { width: '150px', height: '110px', objectFit: 'contain', backgroundColor: '#222', borderRadius: '4px' };
const badgeStyle = (color: string): CSSProperties => ({ fontSize: '11px', fontWeight: 600, color, border: `1px solid ${color}`, borderRadius: '10px', padding: '0 7px', marginLeft: '6px' });
const fileName = (p: string) => p.split('/').pop() ?? p;
const day = (iso: string | null) => (iso ? new Date(iso).toLocaleString() : null);

function title(v: SlideScanDisplayVersion): string {
  if (v.kind === 'render') return "SlideScan's render";
  return `${fileName(v.path)}${v.kind === 'cleaned' ? ' (cleaned)' : ''}`;
}

/**
 * Display History: every display the slide has had, newest first, with the
 * render last. Restore goes back to one through SlideScan (checked, backed up,
 * logged), and Tedography imports it and reads the photo back.
 */
export function DisplayHistoryDialog({ asset, onClose, onReplaced }: DisplayHistoryDialogProps): ReactElement {
  const [history, setHistory] = useState<SlideScanDisplayHistoryResponse | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [choosing, setChoosing] = useState<SlideScanDisplayVersion | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<SlideScanReplaceResponse | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getSlideDisplayHistory(asset.id)
      .then((h) => !cancelled && setHistory(h))
      .catch((e: unknown) => !cancelled && setLoadError(e instanceof Error ? e.message : 'The history could not be read'));
    return () => {
      cancelled = true;
    };
  }, [asset.id]);

  async function after(response: SlideScanReplaceResponse): Promise<void> {
    setResult(response);
    if (response.status === 'replaced') await onReplaced();
  }

  async function restore(): Promise<void> {
    if (!choosing) return;
    setBusy(true);
    setRequestError(null);
    try {
      await after(
        await restoreSlideDisplay(asset.id, {
          to: choosing.kind === 'render' ? 'render' : choosing.path,
          expectSha256: choosing.sha256,
          ...(note.trim() ? { note: note.trim() } : {})
        })
      );
    } catch (e: unknown) {
      setRequestError(e instanceof Error ? e.message : 'The restore failed');
    } finally {
      setBusy(false);
    }
  }

  async function retry(): Promise<void> {
    setBusy(true);
    setRequestError(null);
    try {
      await after(await retrySlideImport(asset.id));
    } catch (e: unknown) {
      setRequestError(e instanceof Error ? e.message : 'Retry failed');
    } finally {
      setBusy(false);
    }
  }

  const shownSha = asset.displayContentHash ?? null;

  return (
    <div style={overlayStyle} onClick={busy ? undefined : onClose}>
      <section data-dialog-box style={dialogStyle(760)} onClick={(event) => event.stopPropagation()} role="dialog" aria-label="Display History">
        <div data-dialog-handle style={headerStyle}>
          <h2 style={{ margin: 0, fontSize: '17px' }}>Display History</h2>
          <p style={{ margin: '6px 0 0', ...mutedStyle }}>
            {history?.slideName ?? asset.filename} — every display this slide has had, newest first. Restoring one is checked, backed up and logged in
            SlideScan like any replacement; no file is deleted.
          </p>
        </div>

        <div style={bodyStyle}>
          {result ? (
            <ResultPanel result={result} busy={busy} onRetry={() => void retry()} />
          ) : choosing ? (
            <>
              <div>
                Restore <strong>{title(choosing)}</strong> as this photo's display? The current display stays in the history and can be restored later.
              </div>
              <img alt="" style={{ ...thumbStyle, width: '100%', height: '320px' }} src={getSlidePreviewUrl(asset.id, choosing.path, choosing.sha256)} />
              <label style={{ display: 'grid', gap: '4px' }}>
                <span style={{ fontWeight: 600 }}>Note (optional)</span>
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={2}
                  disabled={busy}
                  placeholder={`Why go back. Left empty, SlideScan notes "Restored ${choosing.kind === 'render' ? "SlideScan's render" : fileName(choosing.path)}".`}
                  style={{ border: '1px solid #c8c8c8', borderRadius: '8px', padding: '8px', fontSize: '13px', fontFamily: 'inherit' }}
                />
              </label>
              {requestError ? <div style={errorBoxStyle}>{requestError}</div> : null}
            </>
          ) : (
            <>
              {loadError ? <div style={errorBoxStyle}>{loadError}</div> : null}
              {!history && !loadError ? <span style={mutedStyle}>Reading the history…</span> : null}
              {history && shownSha && !history.versions.some((v) => v.current && v.sha256 === shownSha) ? (
                <div style={warningBoxStyle}>
                  The display Tedography shows isn't SlideScan's current one: a replacement didn't finish importing, or the photo was rotated here.
                </div>
              ) : null}
              {history?.versions.map((v) => {
                const restorable = !v.current && v.status === 'available';
                return (
                  <div key={`${v.kind}:${v.path}:${v.sha256}`} style={rowStyle(v.current)}>
                    {v.status === 'missing' ? (
                      <div style={{ ...thumbStyle, display: 'grid', placeItems: 'center', color: '#bbb', fontSize: '12px' }}>missing</div>
                    ) : (
                      <img alt="" loading="lazy" style={thumbStyle} src={getSlidePreviewUrl(asset.id, v.path, v.sha256)} />
                    )}
                    <div style={{ display: 'grid', gap: '4px', alignContent: 'start' }}>
                      <div>
                        <strong>{title(v)}</strong>
                        {v.current ? <span style={badgeStyle('#1f5fbf')}>Current</span> : null}
                        {v.sha256 === shownSha ? <span style={badgeStyle('#1b7a32')}>Shown in Tedography</span> : null}
                        {v.status === 'missing' ? <span style={badgeStyle('#b00020')}>File missing</span> : null}
                        {v.status === 'changed' ? <span style={badgeStyle('#b00020')}>File changed since registered</span> : null}
                      </div>
                      <span style={mutedStyle}>
                        {v.kind === 'render'
                          ? 'Rendered from the RAW by SlideScan; the display when nothing is registered.'
                          : v.firstRegistered === v.lastRegistered
                            ? `Registered ${day(v.firstRegistered)}`
                            : `Registered ${day(v.firstRegistered)}; again ${day(v.lastRegistered)}`}
                      </span>
                      {v.note ? <span style={{ fontSize: '12px' }}>{v.note}</span> : null}
                      <span style={pathStyle}>{v.path}</span>
                      {restorable ? (
                        <div>
                          <button type="button" style={buttonStyle} onClick={() => { setChoosing(v); setNote(''); }}>
                            Restore…
                          </button>
                        </div>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </>
          )}
        </div>

        <div style={footerStyle}>
          {result ? (
            <button type="button" style={primaryButtonStyle} onClick={onClose} disabled={busy}>
              Close
            </button>
          ) : choosing ? (
            <>
              <button type="button" style={buttonStyle} onClick={() => setChoosing(null)} disabled={busy}>
                Back
              </button>
              <button type="button" style={busy ? disabledStyle(primaryButtonStyle) : primaryButtonStyle} onClick={() => void restore()} disabled={busy}>
                {busy ? 'Restoring…' : 'Restore'}
              </button>
            </>
          ) : (
            <button type="button" style={buttonStyle} onClick={onClose}>
              Close
            </button>
          )}
        </div>
      </section>
    </div>
  );
}

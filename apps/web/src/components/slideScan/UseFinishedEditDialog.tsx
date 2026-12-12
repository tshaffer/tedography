import { useEffect, useState, type CSSProperties, type ReactElement } from 'react';
import type { MediaAsset, SlideScanEditInfo, SlideScanReplaceResponse } from '@tedography/domain';
import { checkSlideEdit, getSlidePreviewUrl, replaceSlideDisplay, retrySlideImport } from '../../api/slideScanApi';
import { getDisplayMediaUrl } from '../../utilities/mediaUrls';
import {
  bodyStyle,
  buttonStyle,
  dialogStyle,
  disabledStyle,
  errorBoxStyle,
  footerStyle,
  headerStyle,
  mutedStyle,
  okBoxStyle,
  overlayStyle,
  pathStyle,
  plainProblem,
  primaryButtonStyle,
  sectionTitleStyle,
  warningBoxStyle
} from './slideScanStyles';

interface UseFinishedEditDialogProps {
  asset: MediaAsset;
  /** From the Inspector's last read, to show at once; refreshed on open. */
  initialInfo: SlideScanEditInfo | null;
  onClose: () => void;
  /** The display was replaced: reload the photo. */
  onReplaced: () => Promise<void>;
}

const CHECK_LABELS: Record<string, string> = {
  decode: 'Decodes',
  size: 'Size',
  orientation: 'Upright',
  color: 'sRGB',
  render: 'Matches the render'
};

const imageBoxStyle: CSSProperties = {
  border: '1px solid #e2e2e2',
  borderRadius: '8px',
  backgroundColor: '#f6f6f6',
  display: 'grid',
  gap: '4px',
  padding: '6px',
  alignContent: 'start'
};
const imageStyle: CSSProperties = { width: '100%', maxHeight: '300px', objectFit: 'contain', backgroundColor: '#222', borderRadius: '4px' };
const fileName = (p: string) => p.split('/').pop() ?? p;
const when = (iso: string) => new Date(iso).toLocaleString();

/**
 * Use Finished Edit as Display: choose the JPEG (the newest is only a
 * suggestion), see every check and the working files, compare with the
 * current display, then Replace. SlideScan registers and stages it, and
 * Tedography imports it and reads the photo back.
 */
export function UseFinishedEditDialog({ asset, initialInfo, onClose, onReplaced }: UseFinishedEditDialogProps): ReactElement {
  const [info, setInfo] = useState<SlideScanEditInfo | null>(initialInfo);
  const [file, setFile] = useState<string | null>(initialInfo?.suggested ?? null);
  const [allowMismatch, setAllowMismatch] = useState(false);
  const [note, setNote] = useState('');
  const [skip, setSkip] = useState<Set<string>>(new Set());
  const [remove, setRemove] = useState<Set<string>>(new Set());
  const [checking, setChecking] = useState(false);
  const [checkError, setCheckError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<SlideScanReplaceResponse | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);

  // Check the chosen JPEG (and re-check when Allow mismatch changes).
  useEffect(() => {
    let cancelled = false;
    setChecking(true);
    setCheckError(null);
    checkSlideEdit(asset.id, { ...(file ? { file } : {}), allowMismatch })
      .then((next) => {
        if (cancelled) return;
        setInfo(next);
        if (!file && next.suggested) setFile(next.suggested);
      })
      .catch((error: unknown) => {
        if (!cancelled) setCheckError(error instanceof Error ? error.message : 'The check failed');
      })
      .finally(() => {
        if (!cancelled) setChecking(false);
      });
    return () => {
      cancelled = true;
    };
  }, [asset.id, file, allowMismatch]);

  const checked = info && file && info.file?.path === file ? info : null;
  const sameAsCurrent = Boolean(checked?.file && checked.previous?.sha256 === checked.file.sha256);
  const noteRequired = Boolean(checked?.file && checked.previous && !sameAsCurrent);
  const renderCheck = checked?.checks.find((c) => c.name === 'render');
  const renderFailed = Boolean(renderCheck && !renderCheck.ok);
  const needsNote = (noteRequired || allowMismatch) && note.trim().length === 0;
  // SlideScan's own note requirements are handled here, with the note field.
  const blocking = (checked?.problems ?? []).filter((p) => !/--note/.test(p));
  const checksPass = Boolean(checked && checked.checks.length > 0 && checked.checks.every((c) => c.ok || c.overridden));
  // Already the display everywhere: replacing would only re-import the same image.
  const nothingToDo = sameAsCurrent && !checked?.displaysDiffer;
  const canReplace = Boolean(checked?.file && checksPass && blocking.length === 0 && !needsNote && !nothingToDo && !busy && !checking && !result);

  async function handleReplace(): Promise<void> {
    if (!checked?.file) return;
    setBusy(true);
    setRequestError(null);
    try {
      const response = await replaceSlideDisplay(asset.id, {
        file: checked.file.path,
        expectSha256: checked.file.sha256,
        ...(note.trim() ? { note: note.trim() } : {}),
        allowMismatch,
        skipWork: [...skip],
        removeWork: [...remove]
      });
      setResult(response);
      if (response.info) setInfo(response.info);
      if (response.status === 'replaced') await onReplaced();
    } catch (error: unknown) {
      setRequestError(error instanceof Error ? error.message : 'The replacement failed');
    } finally {
      setBusy(false);
    }
  }

  async function handleRetry(): Promise<void> {
    setBusy(true);
    setRequestError(null);
    try {
      const response = await retrySlideImport(asset.id);
      setResult(response);
      if (response.info) setInfo(response.info);
      if (response.status === 'replaced') await onReplaced();
    } catch (error: unknown) {
      setRequestError(error instanceof Error ? error.message : 'Retry failed');
    } finally {
      setBusy(false);
    }
  }

  const toggle = (set: Set<string>, value: string, update: (next: Set<string>) => void) => {
    const next = new Set(set);
    if (next.has(value)) next.delete(value);
    else next.add(value);
    update(next);
  };

  return (
    <div style={overlayStyle} onClick={busy ? undefined : onClose}>
      <section data-dialog-box style={dialogStyle(860)} onClick={(event) => event.stopPropagation()} role="dialog" aria-label="Use Finished Edit as Display">
        <div data-dialog-handle style={headerStyle}>
          <h2 style={{ margin: 0, fontSize: '17px' }}>Use Finished Edit as Display</h2>
          <p style={{ margin: '6px 0 0', ...mutedStyle }}>
            {info?.slideName ?? asset.filename} — SlideScan checks and registers the JPEG, then Tedography replaces this photo's display. Nothing changes until you click Replace.
          </p>
        </div>

        <div style={bodyStyle}>
          {result ? (
            <ResultPanel result={result} busy={busy} onRetry={() => void handleRetry()} />
          ) : (
            <>
              {/* The JPEG */}
              <div>
                <h3 style={sectionTitleStyle}>Finished JPEG</h3>
                {info && info.candidates.length === 0 ? (
                  <div style={warningBoxStyle}>
                    No JPEG starting with this slide's name in its hand-edits folder or <code>work/</code>. Export one there, then reopen this dialog.
                  </div>
                ) : (
                  <div style={{ display: 'grid', gap: '4px' }}>
                    {(info?.candidates ?? []).map((candidate, index) => (
                      <label key={candidate.path} style={{ display: 'flex', gap: '8px', alignItems: 'baseline', cursor: 'pointer' }}>
                        <input type="radio" name="finished-jpeg" checked={file === candidate.path} onChange={() => setFile(candidate.path)} disabled={busy} />
                        <span>
                          <strong>{fileName(candidate.path)}</strong> <span style={mutedStyle}>— {when(candidate.modified)}{index === 0 ? ' (newest)' : ''}</span>
                        </span>
                      </label>
                    ))}
                    <span style={mutedStyle}>The newest is selected as a suggestion: make sure it's the version you mean.</span>
                  </div>
                )}
              </div>

              {nothingToDo ? (
                <div style={okBoxStyle}>
                  <strong>{fileName(checked!.file!.path)} is already this photo's display.</strong> To change it, export a new version under a new name, or
                  choose another JPEG above.
                </div>
              ) : null}

              {/* Before and after */}
              {file ? (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div style={imageBoxStyle}>
                    <span style={mutedStyle}>Current display</span>
                    <img alt="Current display" style={imageStyle} src={getDisplayMediaUrl(asset.id, asset.displayContentHash ?? asset.originalContentHash)} />
                  </div>
                  <div style={imageBoxStyle}>
                    <span style={mutedStyle}>
                      New: {fileName(file)}
                      {checked?.file ? ` — ${checked.file.width}×${checked.file.height}, ${when(checked.file.modified)}` : ''}
                    </span>
                    <img alt="New display" style={imageStyle} src={getSlidePreviewUrl(asset.id, file, checked?.file?.sha256)} />
                  </div>
                </div>
              ) : null}

              {/* Checks */}
              <div>
                <h3 style={sectionTitleStyle}>Checks {checking ? <span style={mutedStyle}>— checking…</span> : null}</h3>
                {checkError ? <div style={errorBoxStyle}>{checkError}</div> : null}
                {checked ? (
                  <div style={{ display: 'grid', gap: '3px' }}>
                    {checked.checks.map((c) => (
                      <div key={c.name} style={{ display: 'flex', gap: '8px' }}>
                        <span style={{ width: '18px', color: c.ok ? '#1b7a32' : c.overridden ? '#a06800' : '#b00020' }}>{c.ok ? '✓' : c.overridden ? '!' : '✗'}</span>
                        <span style={{ width: '130px', fontWeight: 600 }}>{CHECK_LABELS[c.name] ?? c.name}</span>
                        <span style={{ flex: 1 }}>{plainProblem(c.detail)}</span>
                      </div>
                    ))}
                  </div>
                ) : null}
                {renderFailed || allowMismatch ? (
                  <label style={{ ...warningBoxStyle, display: 'flex', gap: '8px', marginTop: '8px' }}>
                    <input type="checkbox" checked={allowMismatch} onChange={(e) => setAllowMismatch(e.target.checked)} disabled={busy} />
                    <span>
                      <strong>Allow mismatch</strong> — only for a deliberate difference, such as a much heavier crop. Explain why in the note; it's recorded with
                      the registration. It can't override the other checks.
                    </span>
                  </label>
                ) : null}
                {blocking.length ? (
                  <div style={{ ...errorBoxStyle, marginTop: '8px' }}>
                    {blocking.map((p) => (
                      <div key={p}>{plainProblem(p)}</div>
                    ))}
                  </div>
                ) : null}
                {checked?.warnings.filter((w) => !/--note/.test(w)).map((w) => (
                  <div key={w} style={{ ...warningBoxStyle, marginTop: '8px' }}>
                    {plainProblem(w)}
                  </div>
                ))}
              </div>

              {/* Working files */}
              {checked ? (
                <div>
                  <h3 style={sectionTitleStyle}>Working files</h3>
                  {checked.work.recorded.length === 0 && checked.work.found.length === 0 ? <span style={mutedStyle}>None found.</span> : null}
                  {checked.work.recorded.length ? (
                    <div style={{ display: 'grid', gap: '3px', marginBottom: '6px' }}>
                      <span style={mutedStyle}>Already recorded (kept):</span>
                      {checked.work.recorded.map((w) => (
                        <div key={w.path} style={{ display: 'flex', gap: '8px', alignItems: 'center', textDecoration: remove.has(w.path) ? 'line-through' : 'none' }}>
                          <span style={{ ...pathStyle, flex: 1 }}>
                            {w.path}
                            {w.exists ? '' : ' (missing)'}
                          </span>
                          <button type="button" style={buttonStyle} onClick={() => toggle(remove, w.path, setRemove)} disabled={busy}>
                            {remove.has(w.path) ? 'Keep' : 'Remove'}
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : null}
                  {checked.work.found.length ? (
                    <div style={{ display: 'grid', gap: '3px' }}>
                      <span style={mutedStyle}>Newly found (added unless unticked):</span>
                      {checked.work.found.map((w) => (
                        <label key={w} style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                          <input type="checkbox" checked={!skip.has(w)} onChange={() => toggle(skip, w, setSkip)} disabled={busy} />
                          <span style={pathStyle}>{w}</span>
                        </label>
                      ))}
                    </div>
                  ) : null}
                </div>
              ) : null}

              {/* Note */}
              <label style={{ display: 'grid', gap: '4px' }}>
                <span style={sectionTitleStyle}>
                  Note {noteRequired || allowMismatch ? <span style={{ color: '#b00020', fontWeight: 400 }}>(required)</span> : null}
                </span>
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={3}
                  disabled={busy}
                  placeholder={sameAsCurrent ? 'Optional: this JPEG is already the display; leave empty to keep its note.' : 'What this version changed'}
                  style={{ border: '1px solid #c8c8c8', borderRadius: '8px', padding: '8px', fontSize: '13px', fontFamily: 'inherit' }}
                />
                {checked?.previous?.note ? (
                  <span style={mutedStyle}>
                    {sameAsCurrent ? 'Current display' : 'Previous version'} ({fileName(checked.previous.path)}): {checked.previous.note}
                  </span>
                ) : null}
              </label>
              {requestError ? <div style={errorBoxStyle}>{requestError}</div> : null}
            </>
          )}
        </div>

        <div style={footerStyle}>
          {result ? (
            <button type="button" style={primaryButtonStyle} onClick={onClose} disabled={busy}>
              Close
            </button>
          ) : (
            <>
              <button type="button" style={buttonStyle} onClick={onClose} disabled={busy}>
                Cancel
              </button>
              <button type="button" style={canReplace ? primaryButtonStyle : disabledStyle(primaryButtonStyle)} onClick={() => void handleReplace()} disabled={!canReplace}>
                {busy ? 'Replacing…' : 'Replace'}
              </button>
            </>
          )}
        </div>
      </section>
    </div>
  );
}

export function ResultPanel({ result, busy, onRetry }: { result: SlideScanReplaceResponse; busy: boolean; onRetry: () => void }): ReactElement {
  if (result.status === 'replaced') {
    return (
      <>
        <div style={okBoxStyle}>
          <strong>The display is replaced.</strong> Checked: the photo's display matches the chosen JPEG, and its identity, albums, capture date and ARW are
          unchanged. The previous display is in the library's Trash; SlideScan keeps it in the slide's history.
        </div>
        <ul style={{ margin: 0, paddingLeft: '20px', display: 'grid', gap: '4px' }}>
          <li>Look at the photo now to check it.</li>
          <li>
            <strong>To revise later:</strong> Continue Photoshop Edit (your PSD) or Reopen RAW in Camera Raw (your RAW settings), then export a new version
            under a new name.
          </li>
        </ul>
        {result.manifestPath ? <div style={pathStyle}>Manifest: {result.manifestPath}</div> : null}
      </>
    );
  }
  if (result.status === 'incomplete') {
    return (
      <>
        <div style={warningBoxStyle}>
          <strong>Replacement incomplete.</strong> SlideScan has registered the new display, but Tedography doesn't show it yet. Nothing needs undoing:
          Retry import finishes it.
          <ul style={{ margin: '6px 0 0', paddingLeft: '20px' }}>
            {result.problems.map((p) => (
              <li key={p}>{plainProblem(p)}</li>
            ))}
          </ul>
        </div>
        <div>
          <button type="button" style={busy ? disabledStyle(primaryButtonStyle) : primaryButtonStyle} onClick={onRetry} disabled={busy}>
            {busy ? 'Retrying…' : 'Retry Import'}
          </button>
        </div>
      </>
    );
  }
  return (
    <div style={errorBoxStyle}>
      <strong>Not replaced; nothing was changed.</strong>
      <ul style={{ margin: '6px 0 0', paddingLeft: '20px' }}>
        {result.problems.map((p) => (
          <li key={p}>{plainProblem(p)}</li>
        ))}
      </ul>
    </div>
  );
}

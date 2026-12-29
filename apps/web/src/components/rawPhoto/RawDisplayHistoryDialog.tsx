import { useState, type CSSProperties, type ReactElement } from 'react';
import type { MediaAsset, RawPhotoBridgeRequest, RawPhotoEditStart, RawPhotoInfo, RawPhotoVersion } from '@tedography/domain';
import { editRawPhotoVersion, getRawVersionPreviewUrl, prepareRawPhotoVersionForPhotoBridge, restoreRawPhoto } from '../../api/rawPhotoApi';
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
  primaryButtonStyle
} from '../slideScan/slideScanStyles';

interface RawDisplayHistoryDialogProps {
  asset: MediaAsset;
  info: RawPhotoInfo;
  onClose: () => void;
  onRestored: (info: RawPhotoInfo) => Promise<void>;
  /** A version is open in Photoshop. */
  onEditStarted: (started: RawPhotoEditStart) => void;
  /** A version is ready for ChatGPT to edit. */
  onPrepared: (version: RawPhotoVersion, prepared: RawPhotoBridgeRequest) => void;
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

const titleOf = (v: RawPhotoVersion): string =>
  v.kind === 'original' ? `Original: ${v.filename}` : v.kind === 'rotation' ? 'Rotated in Tedography' : v.filename;

function details(v: RawPhotoVersion): string {
  const when = v.addedAt ? new Date(v.addedAt).toLocaleString() : null;
  const size = v.width && v.height ? `${v.width} × ${v.height}` : null;
  return [when ? `${v.kind === 'original' ? 'Imported' : 'Added'} ${when}` : null, size].filter(Boolean).join(' · ');
}

/** Every display the photo has had, newest first, its original last. Any can be edited; Restore goes back to one. */
export function RawDisplayHistoryDialog({ asset, info, onClose, onRestored, onEditStarted, onPrepared }: RawDisplayHistoryDialogProps): ReactElement {
  const [choosing, setChoosing] = useState<RawPhotoVersion | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [restored, setRestored] = useState<string | null>(null);

  async function restore(): Promise<void> {
    if (!choosing) return;
    setBusy(true);
    setError(null);
    try {
      const next = await restoreRawPhoto(asset.id, { versionId: choosing.id });
      setRestored(titleOf(choosing));
      setChoosing(null);
      await onRestored(next);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'The restore failed');
    } finally {
      setBusy(false);
    }
  }

  async function start(action: () => Promise<void>, problem: string): Promise<void> {
    setBusy(true);
    setError(null);
    setRestored(null);
    try {
      await action();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : problem);
    } finally {
      setBusy(false);
    }
  }

  const edit = (v: RawPhotoVersion) =>
    start(async () => onEditStarted(await editRawPhotoVersion(asset.id, v.id)), 'That version could not be opened');
  const prepare = (v: RawPhotoVersion) =>
    start(async () => onPrepared(v, await prepareRawPhotoVersionForPhotoBridge(asset.id, v.id)), 'That version could not be prepared');

  const editHint = (v: RawPhotoVersion): string =>
    info.photoshop.problem ??
    (v.kind === 'original'
      ? 'Opens a copy of the untouched RAW file in Camera Raw'
      : v.masterPath
        ? 'Opens this version’s Photoshop file, with its layers'
        : 'Opens a copy of this version in Photoshop');

  return (
    <div style={overlayStyle} onClick={busy ? undefined : onClose}>
      <section data-dialog-box style={dialogStyle(760)} onClick={(event) => event.stopPropagation()} role="dialog" aria-label="Display History">
        <div data-dialog-handle style={headerStyle}>
          <h2 style={{ margin: 0, fontSize: '17px' }}>Display History</h2>
          <p style={{ margin: '6px 0 0', ...mutedStyle }}>
            {asset.filename}: every display this photo has had, newest first. You can edit any of them; the finished edit is added as a new version. Restoring one deletes nothing, and the photo keeps its date, albums, people and caption.
          </p>
        </div>
        <div style={bodyStyle}>
          {error ? <div style={errorBoxStyle}>{error}</div> : null}
          {choosing ? (
            <>
              <div>
                Restore <strong>{titleOf(choosing)}</strong> as this photo’s display? The present display stays in the history.
              </div>
              <img alt="" style={{ ...thumbStyle, width: '100%', height: '360px' }} src={getRawVersionPreviewUrl(asset.id, choosing.id)} />
            </>
          ) : (
            <>
              {restored ? <div style={okBoxStyle}>Restored: {restored}</div> : null}
              {info.versions.map((v) => (
                <div key={v.id} style={rowStyle(v.current)}>
                  {v.status === 'missing' ? (
                    <div style={{ ...thumbStyle, display: 'grid', placeItems: 'center', color: '#bbb', fontSize: '12px' }}>missing</div>
                  ) : (
                    <img alt="" loading="lazy" style={thumbStyle} src={getRawVersionPreviewUrl(asset.id, v.id)} />
                  )}
                  <div style={{ display: 'grid', gap: '4px', alignContent: 'start' }}>
                    <div>
                      <strong>{titleOf(v)}</strong>
                      {v.current ? <span style={badgeStyle('#1f5fbf')}>Current</span> : null}
                      {v.status === 'missing' ? <span style={badgeStyle('#b00020')}>File missing</span> : null}
                      {v.status === 'changed' ? <span style={badgeStyle('#b00020')}>File changed</span> : null}
                    </div>
                    <span style={mutedStyle}>{details(v)}</span>
                    {v.masterPath ? <span style={pathStyle}>Photoshop file: {v.masterPath.split('/').pop()}</span> : null}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {/* The original is edited from the RAW file, and a master needs no JPEG. */}
                      {v.kind === 'original' || v.masterPath || v.status === 'available' ? (
                        <button
                          type="button"
                          style={info.photoshop.available && !busy ? buttonStyle : disabledStyle(buttonStyle)}
                          disabled={!info.photoshop.available || busy}
                          title={editHint(v)}
                          onClick={() => void edit(v)}
                        >
                          {v.kind === 'original' ? 'Edit RAW File' : 'Edit This Version'}
                        </button>
                      ) : null}
                      {v.kind === 'original' || v.status === 'available' ? (
                        <button
                          type="button"
                          style={busy ? disabledStyle(buttonStyle) : buttonStyle}
                          disabled={busy}
                          title={v.kind === 'original' ? 'ChatGPT starts again from the untouched RAW file' : 'ChatGPT starts from this version'}
                          onClick={() => void prepare(v)}
                        >
                          Prepare for PhotoBridge
                        </button>
                      ) : null}
                      {!v.current && v.status === 'available' ? (
                        <button
                          type="button"
                          style={busy ? disabledStyle(buttonStyle) : buttonStyle}
                          disabled={busy}
                          onClick={() => {
                            setChoosing(v);
                            setRestored(null);
                          }}
                        >
                          Restore…
                        </button>
                      ) : null}
                    </div>
                  </div>
                </div>
              ))}
            </>
          )}
        </div>
        <div style={footerStyle}>
          {choosing ? (
            <>
              <button type="button" style={buttonStyle} onClick={() => setChoosing(null)} disabled={busy}>
                Back
              </button>
              <button type="button" style={busy ? disabledStyle(primaryButtonStyle) : primaryButtonStyle} onClick={() => void restore()} disabled={busy}>
                {busy ? 'Restoring…' : 'Restore'}
              </button>
            </>
          ) : (
            <button type="button" style={busy ? disabledStyle(buttonStyle) : buttonStyle} onClick={onClose} disabled={busy}>
              Close
            </button>
          )}
        </div>
      </section>
    </div>
  );
}

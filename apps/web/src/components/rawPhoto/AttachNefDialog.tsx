import { useEffect, useState, type CSSProperties, type ReactElement } from 'react';
import type { NefAttachResult, NefProposal, NefScanResponse } from '@tedography/domain';
import { attachNefs, getNefPreviewUrl, scanNefFolder } from '../../api/rawPhotoApi';
import { getThumbnailMediaUrl } from '../../utilities/mediaUrls';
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
  primaryButtonStyle,
  warningBoxStyle
} from '../slideScan/slideScanStyles';
import { doublyChosen, initialChoices, selectedPairs, type NefChoices } from './nefChoices';

interface AttachNefDialogProps {
  open: boolean;
  onClose: () => void;
  onAttached: () => void;
}

const imageStyle: CSSProperties = { width: '100%', height: '150px', objectFit: 'contain', backgroundColor: '#222', borderRadius: '4px' };
const rowStyle: CSSProperties = { display: 'grid', gridTemplateColumns: '24px 1fr 1fr', gap: '12px', alignItems: 'start', border: '1px solid #e2e2e2', borderRadius: '8px', padding: '8px' };
const time = (iso: string | null) => (iso ? new Date(iso).toLocaleString() : 'no date');
// A few at a time, so that a long list shows progress and a stopped one can be resumed.
const ATTACH_BATCH = 10;

/** Finds Nikon RAW files in a folder and attaches each to the photo made from it, once confirmed. */
export function AttachNefDialog({ open, onClose, onAttached }: AttachNefDialogProps): ReactElement | null {
  const [folder, setFolder] = useState('');
  const [scan, setScan] = useState<NefScanResponse | null>(null);
  const [choices, setChoices] = useState<NefChoices>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<NefAttachResult[] | null>(null);

  useEffect(() => {
    if (!open) return;
    setScan(null);
    setResults(null);
    setError(null);
  }, [open]);

  if (!open) return null;

  const proposals = scan?.proposals ?? [];
  const pairs = selectedPairs(proposals, choices);
  const twice = doublyChosen(pairs);
  const failed = results?.filter((r) => r.status === 'error') ?? [];

  async function find(): Promise<void> {
    setBusy('Looking for RAW files…');
    setError(null);
    setResults(null);
    setScan(null);
    try {
      const found = await scanNefFolder(folder.trim());
      setScan(found);
      setChoices(initialChoices(found.proposals));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'The folder could not be searched');
    } finally {
      setBusy(null);
    }
  }

  async function attach(): Promise<void> {
    const done: NefAttachResult[] = [];
    setError(null);
    try {
      for (let index = 0; index < pairs.length; index += ATTACH_BATCH) {
        setBusy(`Attaching ${Math.min(index + ATTACH_BATCH, pairs.length)} of ${pairs.length}…`);
        done.push(...(await attachNefs(pairs.slice(index, index + ATTACH_BATCH))).results);
      }
    } catch (e: unknown) {
      setError(`${e instanceof Error ? e.message : 'Attaching stopped'}. Find again to continue with the rest.`);
    } finally {
      setResults(done);
      setBusy(null);
      if (done.some((r) => r.status === 'attached')) onAttached();
    }
  }

  const renderProposal = (p: NefProposal) => {
    const choice = choices[p.nefPath];
    const photo = p.candidates.find((c) => c.assetId === choice?.assetId) ?? p.candidates[0];
    return (
      <div key={p.nefPath} style={rowStyle}>
        <input
          type="checkbox"
          aria-label={`Attach ${p.filename}`}
          checked={choice?.selected ?? false}
          disabled={busy !== null}
          onChange={(e) => setChoices((prev) => ({ ...prev, [p.nefPath]: { assetId: photo?.assetId ?? '', selected: e.target.checked } }))}
        />
        <div>
          <img alt="" loading="lazy" style={imageStyle} src={getNefPreviewUrl(p.nefPath)} />
          <div>
            <strong>{p.filename}</strong>
          </div>
          <div style={mutedStyle}>RAW file · {time(p.captureDateTime)}</div>
        </div>
        <div>
          {photo ? <img alt="" loading="lazy" style={imageStyle} src={getThumbnailMediaUrl(photo.assetId, photo.thumbnailVersion)} /> : null}
          {p.candidates.length > 1 ? (
            <select
              aria-label={`Photo for ${p.filename}`}
              value={choice?.assetId ?? ''}
              disabled={busy !== null}
              onChange={(e) => setChoices((prev) => ({ ...prev, [p.nefPath]: { selected: prev[p.nefPath]?.selected ?? false, assetId: e.target.value } }))}
            >
              {p.candidates.map((c) => (
                <option key={c.assetId} value={c.assetId}>
                  {c.filename}
                  {c.isEditedCopy ? ' (edited copy)' : ''}
                </option>
              ))}
            </select>
          ) : (
            <strong>{photo?.filename}</strong>
          )}
          {photo ? (
            <div style={mutedStyle}>
              Library photo · {time(photo.captureDateTime)} · {photo.width} × {photo.height} · {photo.albumCount} album{photo.albumCount === 1 ? '' : 's'}
            </div>
          ) : null}
          {p.reason ? <div style={warningBoxStyle}>{p.reason}. Compare the pictures before ticking it.</div> : null}
          {photo && choice?.selected && twice.has(photo.assetId) ? <div style={errorBoxStyle}>This photo is chosen for more than one RAW file.</div> : null}
        </div>
      </div>
    );
  };

  return (
    <div style={overlayStyle} onClick={busy ? undefined : onClose}>
      <section data-dialog-box style={dialogStyle(860)} onClick={(event) => event.stopPropagation()} role="dialog" aria-label="Attach Nikon RAW Files">
        <div data-dialog-handle style={headerStyle}>
          <h2 style={{ margin: 0, fontSize: '17px' }}>Attach Nikon RAW Files</h2>
          <p style={{ margin: '6px 0 0', ...mutedStyle }}>
            Finds the NEF files in a folder and its subfolders, and the library photo each belongs to. An attached file is copied beside its photo; the photo stays one
            entry, and the files in this folder are left as they are.
          </p>
        </div>
        <div style={bodyStyle}>
          <div style={{ display: 'flex', gap: '8px' }}>
            <input
              aria-label="Folder"
              style={{ flex: 1, border: '1px solid #c8c8c8', borderRadius: '6px', padding: '6px 8px', fontSize: '13px' }}
              value={folder}
              placeholder="/Volumes/… (full path of a folder on the Mac that runs Tedography)"
              onChange={(e) => setFolder(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && folder.trim() && !busy) void find();
              }}
            />
            <button type="button" style={folder.trim() && !busy ? buttonStyle : disabledStyle(buttonStyle)} disabled={!folder.trim() || busy !== null} onClick={() => void find()}>
              Find
            </button>
          </div>
          {busy ? <span style={mutedStyle}>{busy}</span> : null}
          {error ? <div style={errorBoxStyle}>{error}</div> : null}
          {results ? (
            <>
              <div style={okBoxStyle}>{results.length - failed.length} attached.</div>
              {failed.map((r) => (
                <div key={r.nefPath} style={errorBoxStyle}>
                  {r.nefPath.split('/').pop()}: {r.message}
                </div>
              ))}
            </>
          ) : scan ? (
            <>
              <div>
                {scan.nefCount} RAW file{scan.nefCount === 1 ? '' : 's'}: {proposals.filter((p) => p.confidence === 'sure').length} matched,{' '}
                {proposals.filter((p) => p.confidence === 'check').length} to check, {scan.withoutPhoto.length} without a photo, {scan.alreadyInLibrary} already in the library
                {scan.duplicates ? `, ${scan.duplicates} duplicates` : ''}.
              </div>
              {scan.notDownloaded ? <div style={warningBoxStyle}>{scan.notDownloaded} files are only in the cloud, not on this Mac, and were left out.</div> : null}
              {proposals.map(renderProposal)}
              {scan.withoutPhoto.length ? (
                <details>
                  <summary>{scan.withoutPhoto.length} without a photo in the library</summary>
                  <div style={mutedStyle}>To add one as a photo of its own, copy it into the library and use Import.</div>
                  {scan.withoutPhoto.map((f) => (
                    <div key={f} style={pathStyle}>
                      {f}
                    </div>
                  ))}
                </details>
              ) : null}
              {scan.notNef.length ? (
                <details>
                  <summary>{scan.notNef.length} named .NEF that are not RAW files</summary>
                  {scan.notNef.map((f) => (
                    <div key={f.filename} style={pathStyle}>
                      {f.filename}: {f.reason}
                    </div>
                  ))}
                </details>
              ) : null}
            </>
          ) : null}
        </div>
        <div style={footerStyle}>
          <button type="button" style={buttonStyle} onClick={onClose} disabled={busy !== null}>
            Close
          </button>
          {scan && !results ? (
            <button
              type="button"
              style={pairs.length && !twice.size && !busy ? primaryButtonStyle : disabledStyle(primaryButtonStyle)}
              disabled={!pairs.length || twice.size > 0 || busy !== null}
              onClick={() => void attach()}
            >
              Attach {pairs.length} RAW File{pairs.length === 1 ? '' : 's'}
            </button>
          ) : null}
        </div>
      </section>
    </div>
  );
}

import { useCallback, useEffect, useState, type CSSProperties, type ReactElement } from 'react';
import type { FrameShowSummary } from '@tedography/domain';
import { deleteFrameShow, listFrameShows, playFrameShow, renameFrameShow } from '../../api/frameApi';
import { TedographyPageShell } from '../shared/TedographyPageShell';
import { describeFrameShow } from './frameShowSummary';

const panelStyle: CSSProperties = {
  maxWidth: '820px',
  margin: '0 auto',
  padding: '20px 24px',
  backgroundColor: '#fff',
  border: '1px solid #d7dce2',
  borderRadius: '10px',
  color: '#1f2937',
  fontSize: '13px'
};
const rowStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '12px',
  padding: '12px 0',
  borderTop: '1px solid #ececec'
};
const hintStyle: CSSProperties = { color: '#6b7280', fontSize: '12px', marginTop: '3px' };
const actionsStyle: CSSProperties = { display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 };
const buttonStyle: CSSProperties = {
  padding: '5px 12px',
  fontSize: '13px',
  borderRadius: '6px',
  border: '1px solid #d1d5db',
  backgroundColor: '#f9fafb',
  color: '#374151',
  cursor: 'pointer'
};
const primaryButtonStyle: CSSProperties = { ...buttonStyle, borderColor: '#2563eb', backgroundColor: '#2563eb', color: '#fff' };
const dangerButtonStyle: CSSProperties = { ...buttonStyle, borderColor: '#dc2626', backgroundColor: '#dc2626', color: '#fff' };
const inputStyle: CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '6px 8px',
  fontSize: '13px',
  borderRadius: '6px',
  border: '1px solid #d1d5db'
};
const messageStyle: CSSProperties = { borderRadius: '8px', padding: '10px 12px', marginBottom: '12px', overflowWrap: 'anywhere' };
const errorStyle: CSSProperties = { ...messageStyle, backgroundColor: '#fef2f2', border: '1px solid #fecaca', color: '#7f1d1d' };
const noticeStyle: CSSProperties = { ...messageStyle, backgroundColor: '#f0f9ff', border: '1px solid #bae6fd', color: '#0c4a6e' };

/** Every show in the Tedography Frame app, to play, rename or delete. */
export function FrameShowsPage(): ReactElement {
  const [shows, setShows] = useState<FrameShowSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // The show being renamed, or waiting for a yes to delete it.
  const [open, setOpen] = useState<{ id: string; action: 'rename' | 'delete' } | null>(null);
  const [newName, setNewName] = useState('');

  const load = useCallback(async () => {
    setShows(await listFrameShows());
  }, []);

  useEffect(() => {
    load().catch((caught: unknown) => setError(caught instanceof Error ? caught.message : String(caught)));
  }, [load]);

  /** Makes a change, then reads the list again, even after a failure. */
  async function run(change: () => Promise<void>, done: string): Promise<void> {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await change();
      setNotice(done);
      setOpen(null);
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught));
      await load().catch(() => undefined);
    } finally {
      setBusy(false);
    }
  }

  function renderShow(show: FrameShowSummary): ReactElement {
    const action = open?.id === show.id ? open.action : null;
    if (action === 'rename') {
      const canRename = !busy && newName.trim().length > 0;
      return (
        <form
          key={show.id}
          style={rowStyle}
          onSubmit={(event) => {
            event.preventDefault();
            if (canRename) void run(() => renameFrameShow(show.id, newName.trim()), `Renamed “${show.name}” to “${newName.trim()}”.`);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') setOpen(null);
          }}
        >
          <div style={{ flex: 1 }}>
            <input
              type="text"
              aria-label="Show name"
              style={inputStyle}
              value={newName}
              maxLength={200}
              autoFocus
              disabled={busy}
              onChange={(event) => setNewName(event.target.value)}
            />
          </div>
          <div style={actionsStyle}>
            <button type="submit" style={primaryButtonStyle} disabled={!canRename}>Save</button>
            <button type="button" style={buttonStyle} disabled={busy} onClick={() => setOpen(null)}>Cancel</button>
          </div>
        </form>
      );
    }
    return (
      <div key={show.id} style={rowStyle}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 600, fontSize: '14px', overflowWrap: 'anywhere' }}>{show.name}</div>
          <div style={hintStyle}>{describeFrameShow(show)}</div>
        </div>
        {action === 'delete' ? (
          <div style={actionsStyle}>
            <span>Move this show to the Trash?</span>
            <button
              type="button"
              style={dangerButtonStyle}
              disabled={busy}
              onClick={() => void run(() => deleteFrameShow(show.id), `Moved “${show.name}” to the Trash. Your photos aren’t affected.`)}
            >
              Delete
            </button>
            <button type="button" style={buttonStyle} autoFocus disabled={busy} onClick={() => setOpen(null)}>Cancel</button>
          </div>
        ) : (
          <div style={actionsStyle}>
            <button
              type="button"
              style={primaryButtonStyle}
              disabled={busy}
              onClick={() => void run(() => playFrameShow(show.id), `Playing “${show.name}” in Tedography Frame.`)}
            >
              Play
            </button>
            <button
              type="button"
              style={buttonStyle}
              disabled={busy}
              onClick={() => {
                setNewName(show.name);
                setOpen({ id: show.id, action: 'rename' });
              }}
            >
              Rename
            </button>
            <button type="button" style={buttonStyle} disabled={busy} onClick={() => setOpen({ id: show.id, action: 'delete' })}>
              Delete
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <TedographyPageShell activeArea="Frame Shows">
      <section style={panelStyle}>
        <h1 style={{ margin: '0 0 6px', fontSize: '18px' }}>Frame Shows</h1>
        <p style={{ ...hintStyle, margin: '0 0 16px' }}>
          The shows Tedography Frame can play. To make one, open an album or select photos, then choose ⋯ → Send to Frame…
        </p>
        {error ? <div style={errorStyle} role="alert">{error}</div> : null}
        {notice ? <div style={noticeStyle} role="status">{notice}</div> : null}
        {shows === null ? (error ? null : <p>Loading…</p>) : shows.length === 0 ? <p>No shows yet.</p> : shows.map(renderShow)}
      </section>
    </TedographyPageShell>
  );
}

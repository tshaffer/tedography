import { useEffect, useState, type CSSProperties, type ReactElement } from 'react';
import type { MoveFilesResponse } from '@tedography/domain';
import { browseDirectory, getStorageRoots } from '../../api/importApi';
import { moveFiles, planMoveFiles } from '../../api/moveFilesApi';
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
  primaryButtonStyle,
  warningBoxStyle
} from '../slideScan/slideScanStyles';
import { joinFolder, movingLine, stayingGroups } from './moveSummary';

interface MoveFilesDialogProps {
  assetIds: string[];
  onClose: () => void;
  onMoved: () => Promise<void> | void;
}

// Slides have their own storage, which SlideScan looks after.
const SLIDES_ROOT = 'slides';
const listStyle: CSSProperties = { border: '1px solid #ddd', borderRadius: '8px', height: '260px', overflow: 'auto', padding: '4px' };
const folderStyle: CSSProperties = { display: 'block', width: '100%', textAlign: 'left', border: 'none', background: 'none', padding: '5px 8px', cursor: 'pointer', fontSize: '13px' };
const linkStyle: CSSProperties = { border: 'none', background: 'none', padding: 0, color: '#1f5fbf', cursor: 'pointer', fontSize: '13px' };
const problem = (e: unknown, fallback: string): string => (e instanceof Error ? e.message : fallback);

/** Moves the selected photos' files to another storage folder: choose it, review what will happen, move. */
export function MoveFilesDialog({ assetIds, onClose, onMoved }: MoveFilesDialogProps): ReactElement {
  const [root, setRoot] = useState<{ id: string; label: string } | null>(null);
  const [folder, setFolder] = useState('');
  const [folders, setFolders] = useState<string[] | null>(null);
  const [newName, setNewName] = useState('');
  const [together, setTogether] = useState(true);
  const [plan, setPlan] = useState<MoveFilesResponse | null>(null);
  const [result, setResult] = useState<MoveFilesResponse | null>(null);
  const [busy, setBusy] = useState<'review' | 'move' | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getStorageRoots().then(
      (r) => {
        const found = r.storageRoots.find((s) => s.id !== SLIDES_ROOT && s.isAvailable);
        if (found) setRoot({ id: found.id, label: found.label });
        else setError("The photo storage isn't available. Is its drive connected?");
      },
      (e: unknown) => setError(problem(e, 'The photo storage could not be read'))
    );
  }, []);

  useEffect(() => {
    if (!root) return;
    let current = true;
    setFolders(null);
    browseDirectory({ rootId: root.id, relativePath: folder }).then(
      (b) => {
        // The top-level Trash is where trashed photos' files are kept.
        if (current) setFolders(b.directories.map((d) => d.name).filter((n) => !n.startsWith('.') && (folder !== '' || n.toLowerCase() !== 'trash')));
      },
      (e: unknown) => {
        if (current) setError(problem(e, 'The folder could not be read'));
      }
    );
    return () => {
      current = false;
    };
  }, [root, folder]);

  const target = joinFolder(folder, newName);
  const request = (to: string) => ({ rootId: root?.id ?? '', folder: to, assetIds, includeEditedCopies: together });
  const count = `${assetIds.length} photo${assetIds.length === 1 ? '' : 's'}`;
  const ready = plan?.items.filter((i) => i.status === 'ready').length ?? 0;
  const moved = result?.items.filter((i) => i.status === 'moved').length ?? 0;
  const shown = result ?? plan;

  function open(next: string): void {
    setError(null);
    setNewName('');
    setFolder(next);
  }

  async function review(): Promise<void> {
    setBusy('review');
    setError(null);
    try {
      setPlan(await planMoveFiles(request(target)));
    } catch (e: unknown) {
      setError(problem(e, 'The move could not be checked'));
    } finally {
      setBusy(null);
    }
  }

  async function move(): Promise<void> {
    if (!plan) return;
    setBusy('move');
    setError(null);
    try {
      setResult(await moveFiles(request(plan.folder)));
    } catch (e: unknown) {
      setPlan(null); // Some may have moved, so it has to be reviewed again.
      setError(`${problem(e, 'The move stopped')}. Review again to see which photos are left.`);
    } finally {
      setBusy(null);
      await onMoved();
    }
  }

  const button = (label: string, onClick: () => void, off = false, primary = false) => {
    const style = primary ? primaryButtonStyle : buttonStyle;
    return (
      <button type="button" style={off ? disabledStyle(style) : style} disabled={off} onClick={onClick}>
        {label}
      </button>
    );
  };

  const crumbs = folder ? folder.split('/') : [];

  return (
    <div style={overlayStyle} onClick={busy ? undefined : onClose}>
      <section data-dialog-box style={dialogStyle(620)} onClick={(event) => event.stopPropagation()} role="dialog" aria-label="Move to Folder">
        <div data-dialog-handle style={headerStyle}>
          <h2 style={{ margin: 0, fontSize: '17px' }}>Move {count} to a folder</h2>
          <div style={mutedStyle}>Changes where the files are stored. Albums, dates, people and edits stay as they are.</div>
        </div>
        <div style={bodyStyle}>
          {error ? <div style={errorBoxStyle}>{error}</div> : null}
          {!shown ? (
            <>
              <div>
                <button type="button" style={linkStyle} onClick={() => open('')}>
                  {root?.label ?? 'Photo storage'}
                </button>
                {crumbs.map((name, i) => (
                  <span key={crumbs.slice(0, i + 1).join('/')}>
                    {' / '}
                    <button type="button" style={linkStyle} onClick={() => open(crumbs.slice(0, i + 1).join('/'))}>
                      {name}
                    </button>
                  </span>
                ))}
              </div>
              <div style={listStyle}>
                {folders === null ? (
                  <div style={{ ...mutedStyle, padding: '6px 8px' }}>{error ? '' : 'Loading…'}</div>
                ) : folders.length === 0 ? (
                  <div style={{ ...mutedStyle, padding: '6px 8px' }}>No folders in here.</div>
                ) : (
                  folders.map((name) => (
                    <button key={name} type="button" style={folderStyle} onClick={() => open(joinFolder(folder, name))}>
                      📁 {name}
                    </button>
                  ))
                )}
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                New folder in here (optional):
                <input type="text" value={newName} onChange={(event) => setNewName(event.target.value)} style={{ flex: 1, padding: '5px 8px', fontSize: '13px' }} />
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <input type="checkbox" checked={together} onChange={(event) => setTogether(event.target.checked)} />
                Keep originals and their edited copies together
              </label>
              <div>
                Move to: <strong>{target || 'choose a folder'}</strong>
              </div>
            </>
          ) : (
            <>
              <div>
                {result ? 'Moved to' : 'Move to'}: <strong>{shown.folder}</strong>
                {!shown.folderExists && !result ? ' (a new folder)' : ''}
              </div>
              {(result ? moved : ready) > 0 ? <div style={okBoxStyle}>{movingLine(shown.items, result ? 'moved' : 'ready')}</div> : null}
              {(result ? moved : ready) === 0 ? <div style={warningBoxStyle}>{result ? 'No photos were moved.' : 'None of these photos can be moved there.'}</div> : null}
              {stayingGroups(shown.items).map((g) => (
                <details key={g.status} open={g.items.length <= 10} style={g.status === 'error' ? errorBoxStyle : warningBoxStyle}>
                  <summary style={{ cursor: 'pointer', fontWeight: 600 }}>{g.heading}</summary>
                  {g.items.map((i) => (
                    <div key={i.assetId} style={{ marginTop: '4px' }}>
                      <strong>{i.filename}</strong> — {i.message}
                    </div>
                  ))}
                </details>
              ))}
              {!result && ready > 0 ? <div style={mutedStyle}>Nothing is overwritten. Photos that can't move stay where they are.</div> : null}
            </>
          )}
        </div>
        <div style={footerStyle}>
          {result ? (
            button('Done', onClose, false, true)
          ) : plan ? (
            <>
              {button('Back', () => setPlan(null), busy !== null)}
              {button('Cancel', onClose, busy !== null)}
              {button(busy === 'move' ? 'Moving…' : `Move ${ready} Photo${ready === 1 ? '' : 's'}`, () => void move(), busy !== null || ready === 0, true)}
            </>
          ) : (
            <>
              {button('Cancel', onClose, busy !== null)}
              {button(busy === 'review' ? 'Checking…' : 'Review', () => void review(), busy !== null || !root || !target, true)}
            </>
          )}
        </div>
      </section>
    </div>
  );
}

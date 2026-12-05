import { useEffect, useMemo, useState, type CSSProperties, type ReactElement } from 'react';
import type {
  AlbumTreeNode,
  SuppliedDisplayImportEntryResult,
  SuppliedDisplayImportResponse,
  SuppliedDisplayImportStatus
} from '@tedography/domain';
import { listAlbumTreeNodes } from '../../api/albumTreeApi';
import { importSuppliedDisplayManifest } from '../../api/importApi';

interface SuppliedDisplayImportDialogProps {
  open: boolean;
  onClose: () => void;
  onImportCompleted?: () => void;
}

// Entries per request: each request stays short, and a failed one is simply retried
// (entries it already imported come back as "Already imported").
const BATCH_SIZE = 25;
const MAX_ATTEMPTS = 3;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

interface RunResult {
  dryRun: boolean;
  totalEntries: number;
  counts: Record<SuppliedDisplayImportStatus, number>;
  results: SuppliedDisplayImportEntryResult[];
}

const statusLabels: Record<SuppliedDisplayImportStatus, string> = {
  Imported: 'Imported',
  WouldImport: 'Ready to import',
  AlreadyImported: 'Already imported',
  DisplayChanged: 'Display changed',
  DisplayReplaced: 'Display replaced',
  WouldReplaceDisplay: 'Display will be replaced',
  Error: 'Error'
};

const statusColors: Partial<Record<SuppliedDisplayImportStatus, string>> = {
  Imported: '#1a7f37',
  WouldImport: '#1f6feb',
  DisplayReplaced: '#1a7f37',
  WouldReplaceDisplay: '#1f6feb',
  DisplayChanged: '#9a6700',
  Error: '#b00020'
};

const overlayStyle: CSSProperties = {
  position: 'fixed',
  inset: 0,
  backgroundColor: 'rgba(0, 0, 0, 0.55)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '20px',
  zIndex: 1250
};

const dialogStyle: CSSProperties = {
  backgroundColor: '#fff',
  borderRadius: '12px',
  width: 'min(900px, 96vw)',
  maxHeight: 'min(90vh, 860px)',
  display: 'flex',
  flexDirection: 'column',
  gap: '12px',
  overflow: 'hidden',
  padding: '16px'
};

const labelStyle: CSSProperties = { fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' };
const inputStyle: CSSProperties = { width: '100%', boxSizing: 'border-box', fontSize: '13px', padding: '6px 8px' };
const mutedTextStyle: CSSProperties = { fontSize: '12px', color: '#666', margin: 0 };

const buttonStyle: CSSProperties = {
  backgroundColor: '#f4f4f4',
  border: '1px solid #c8c8c8',
  borderRadius: '6px',
  cursor: 'pointer',
  fontSize: '12px',
  padding: '6px 10px'
};
const primaryButtonStyle: CSSProperties = { ...buttonStyle, backgroundColor: '#1f6feb', borderColor: '#1f6feb', color: '#fff' };
const disabledButtonStyle: CSSProperties = { ...buttonStyle, opacity: 0.55, cursor: 'not-allowed' };

function albumPathLabel(node: AlbumTreeNode, byId: Map<string, AlbumTreeNode>): string {
  const labels: string[] = [];
  let current: AlbumTreeNode | undefined = node;
  const seen = new Set<string>();
  while (current && !seen.has(current.id)) {
    seen.add(current.id);
    labels.unshift(current.label);
    current = current.parentId ? byId.get(current.parentId) : undefined;
  }
  return labels.join(' / ');
}

export function SuppliedDisplayImportDialog({
  open,
  onClose,
  onImportCompleted
}: SuppliedDisplayImportDialogProps): ReactElement | null {
  const [manifestPath, setManifestPath] = useState('');
  const [albumId, setAlbumId] = useState('');
  const [replaceDisplays, setReplaceDisplays] = useState(false);
  const [albums, setAlbums] = useState<AlbumTreeNode[]>([]);
  const [busy, setBusy] = useState<'check' | 'import' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RunResult | null>(null);
  const [progress, setProgress] = useState<{ done: number; total: number | null; retrying: boolean } | null>(null);
  // The settings the current check result was produced with; Import uses exactly these.
  const [checkedRequest, setCheckedRequest] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setResult(null);
    setCheckedRequest(null);
    listAlbumTreeNodes()
      .then(setAlbums)
      .catch(() => setAlbums([]));
  }, [open]);

  const albumOptions = useMemo(() => {
    const byId = new Map(albums.map((node) => [node.id, node]));
    return albums
      .filter((node) => node.nodeType === 'Album')
      .map((node) => ({ id: node.id, label: albumPathLabel(node, byId) }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [albums]);

  if (!open) return null;

  const requestKey = JSON.stringify({ manifestPath: manifestPath.trim(), albumId, replaceDisplays });
  const checkIsCurrent = result?.dryRun === true && checkedRequest === requestKey;
  const importableCount = checkIsCurrent ? result.counts.WouldImport + result.counts.WouldReplaceDisplay : 0;

  async function requestBatch(dryRun: boolean, offset: number): Promise<SuppliedDisplayImportResponse> {
    for (let attempt = 1; ; attempt += 1) {
      try {
        return await importSuppliedDisplayManifest({
          manifestPath: manifestPath.trim(),
          dryRun,
          replaceDisplays,
          offset,
          limit: BATCH_SIZE,
          ...(albumId ? { albumId } : {})
        });
      } catch (caught) {
        if (attempt >= MAX_ATTEMPTS) throw caught;
        setProgress((current) => (current ? { ...current, retrying: true } : current));
        await delay(1000 * attempt);
      }
    }
  }

  async function run(dryRun: boolean): Promise<void> {
    setBusy(dryRun ? 'check' : 'import');
    setError(null);
    setResult(null);
    setProgress({ done: 0, total: null, retrying: false });
    const accumulated: RunResult = {
      dryRun,
      totalEntries: 0,
      counts: {
        Imported: 0,
        WouldImport: 0,
        AlreadyImported: 0,
        DisplayChanged: 0,
        DisplayReplaced: 0,
        WouldReplaceDisplay: 0,
        Error: 0
      },
      results: []
    };
    let offset: number | null = 0;
    try {
      while (offset !== null) {
        const response = await requestBatch(dryRun, offset);
        accumulated.totalEntries = response.totalEntries;
        accumulated.results.push(...response.results);
        for (const [status, count] of Object.entries(response.counts) as Array<[SuppliedDisplayImportStatus, number]>) {
          accumulated.counts[status] += count;
        }
        offset = response.nextOffset;
        setProgress({ done: accumulated.results.length, total: response.totalEntries, retrying: false });
        setResult({ ...accumulated, results: [...accumulated.results] });
      }
      setCheckedRequest(dryRun ? requestKey : null);
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : 'Request failed';
      // Keep what finished; an import stopped partway can be run again safely.
      setError(
        accumulated.results.length > 0
          ? `Stopped after ${accumulated.results.length} of ${accumulated.totalEntries} entries: ${message}. ` +
              (dryRun ? 'Check again.' : 'Check and import again to continue; finished entries are skipped.')
          : message
      );
      setCheckedRequest(null);
    } finally {
      setBusy(null);
      setProgress(null);
      if (!dryRun && (accumulated.counts.Imported > 0 || accumulated.counts.DisplayReplaced > 0)) {
        onImportCompleted?.();
      }
    }
  }

  const visibleResults = result?.results ?? [];
  const summary = result
    ? (Object.entries(result.counts) as Array<[SuppliedDisplayImportStatus, number]>)
        .filter(([, count]) => count > 0)
        .map(([status, count]) => `${statusLabels[status]}: ${count}`)
        .join(' · ')
    : '';

  return (
    <div style={overlayStyle} onClick={busy ? undefined : onClose}>
      <section data-dialog-box style={dialogStyle} onClick={(event) => event.stopPropagation()}>
        <div>
          <h2 data-dialog-handle style={{ margin: 0 }}>Import from SlideScan Manifest</h2>
          <p style={{ ...mutedTextStyle, marginTop: '6px' }}>
            Imports RAW originals with their processed display images. Each original must already be in the storage
            root the manifest names; its display image is copied beside it into a hidden <code>.tedography-display</code>{' '}
            folder. Check first; nothing changes until you click Import.
          </p>
        </div>

        <div>
          <label style={labelStyle} htmlFor="tdg-manifest-path">Manifest file (full path on the server)</label>
          <input
            id="tdg-manifest-path"
            style={inputStyle}
            value={manifestPath}
            placeholder="/Users/…/slidescan-export/tedography-manifest.json"
            onChange={(event) => setManifestPath(event.target.value)}
          />
        </div>

        <div style={{ display: 'flex', gap: '16px', alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <div style={{ flex: '1 1 320px' }}>
            <label style={labelStyle} htmlFor="tdg-manifest-album">Add new photos to album (optional)</label>
            <select
              id="tdg-manifest-album"
              style={inputStyle}
              value={albumId}
              onChange={(event) => setAlbumId(event.target.value)}
            >
              <option value="">No album</option>
              {albumOptions.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <label style={{ fontSize: '12px', display: 'flex', gap: '6px', alignItems: 'center' }}>
            <input
              type="checkbox"
              checked={replaceDisplays}
              onChange={(event) => setReplaceDisplays(event.target.checked)}
            />
            Replace changed displays
          </label>
        </div>

        {error ? <p style={{ color: '#b00020', margin: 0, fontSize: '13px' }}>{error}</p> : null}

        {progress ? (
          <p style={{ ...mutedTextStyle, fontSize: '13px' }}>
            {busy === 'check' ? 'Checking' : 'Importing'} {progress.done}
            {progress.total !== null ? ` of ${progress.total}` : ''} entries…
            {progress.retrying ? ' (retrying after an error)' : ''}
          </p>
        ) : null}

        {result ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', minHeight: 0, flex: 1 }}>
            <p style={{ margin: 0, fontSize: '13px' }}>
              <strong>{result.dryRun ? 'Check result' : 'Import result'}:</strong> {summary || 'no entries'}
            </p>
            <div style={{ overflow: 'auto', border: '1px solid #ddd', borderRadius: '6px', flex: 1 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                <thead>
                  <tr style={{ textAlign: 'left', background: '#f6f8fa', position: 'sticky', top: 0 }}>
                    <th style={{ padding: '4px 8px' }}>#</th>
                    <th style={{ padding: '4px 8px' }}>Original</th>
                    <th style={{ padding: '4px 8px' }}>Status</th>
                    <th style={{ padding: '4px 8px' }}>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleResults.map((entry) => (
                    <tr key={entry.index} style={{ borderTop: '1px solid #eee' }}>
                      <td style={{ padding: '4px 8px', color: '#666' }}>{entry.index + 1}</td>
                      <td style={{ padding: '4px 8px', wordBreak: 'break-all' }}>{entry.originalRelativePath || '—'}</td>
                      <td style={{ padding: '4px 8px', color: statusColors[entry.status] ?? '#333', whiteSpace: 'nowrap' }}>
                        {statusLabels[entry.status]}
                      </td>
                      <td style={{ padding: '4px 8px' }}>{entry.message ?? ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}

        <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
          <button
            type="button"
            style={manifestPath.trim() && !busy ? buttonStyle : disabledButtonStyle}
            disabled={!manifestPath.trim() || busy !== null}
            onClick={() => void run(true)}
          >
            {busy === 'check' ? 'Checking…' : 'Check'}
          </button>
          <button
            type="button"
            style={importableCount > 0 && !busy ? primaryButtonStyle : disabledButtonStyle}
            disabled={importableCount === 0 || busy !== null}
            onClick={() => void run(false)}
            title={checkIsCurrent ? undefined : 'Check the manifest first'}
          >
            {busy === 'import' ? 'Importing…' : `Import (${importableCount})`}
          </button>
          <button type="button" style={busy ? disabledButtonStyle : buttonStyle} disabled={busy !== null} onClick={onClose}>
            Close
          </button>
        </div>
      </section>
    </div>
  );
}

import { useEffect, useState, type CSSProperties, type ReactElement } from 'react';
import CircularProgress from '@mui/material/CircularProgress';
import type { ExportItemResult } from '../../api/editQueueApi.js';
import { cannotEditMessage, chatGptRequest } from './chatGptRequest';

interface ExportQueueResultDialogProps {
  open: boolean;
  exporting: boolean;
  notice: string | null;
  error: string | null;
  results: ExportItemResult[] | null;
  exportPath: string | null;
  // Edit with ChatGPT: the request is copied at once, and Lightroom isn't mentioned.
  forChatGpt: boolean;
  // Re-export photos whose earlier working copy couldn't be found, after confirmation.
  onExportAnyway: (assetIds: string[]) => void;
  onClose: () => void;
}

const overlayStyle: CSSProperties = {
  position: 'fixed',
  inset: 0,
  backgroundColor: 'rgba(0, 0, 0, 0.55)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '20px',
  zIndex: 1400,
};

const dialogStyle: CSSProperties = {
  width: 'min(520px, 92vw)',
  maxHeight: '80vh',
  borderRadius: '12px',
  border: '1px solid #d8d8d8',
  backgroundColor: '#fff',
  display: 'flex',
  flexDirection: 'column',
  overflow: 'hidden',
};

const headerStyle: CSSProperties = {
  padding: '16px 18px 12px',
  borderBottom: '1px solid #ececec',
};

const titleStyle: CSSProperties = {
  margin: 0,
  fontSize: '16px',
  fontWeight: 600,
  color: '#1f2937',
};

const bodyStyle: CSSProperties = {
  padding: '16px 18px',
  overflowY: 'auto',
};

const progressBodyStyle: CSSProperties = {
  ...bodyStyle,
  display: 'flex',
  alignItems: 'center',
  gap: '14px',
};

const messageStyle: CSSProperties = {
  margin: 0,
  fontSize: '13px',
  lineHeight: 1.5,
};

const footerStyle: CSSProperties = {
  padding: '12px 18px',
  borderTop: '1px solid #ececec',
  display: 'flex',
  justifyContent: 'flex-end',
};

const okButtonStyle: CSSProperties = {
  padding: '6px 14px',
  fontSize: '13px',
  borderRadius: '6px',
  border: '1px solid #2563eb',
  backgroundColor: '#2563eb',
  color: '#fff',
  cursor: 'pointer',
  fontWeight: 500,
};

const plainButtonStyle: CSSProperties = { backgroundColor: '#fff', color: '#1f2937', borderColor: '#c8c8c8' };

const requestStyle: CSSProperties = {
  margin: '6px 0 0',
  padding: '8px 10px',
  borderRadius: '6px',
  border: '1px solid #a7d7b0',
  backgroundColor: '#f0faf2',
  maxHeight: '20vh',
  overflowY: 'auto',
  overflowWrap: 'anywhere',
};

const smallStyle: CSSProperties = { marginTop: '6px', fontSize: '12px', color: '#6b7280', overflowWrap: 'anywhere' };

const STATUS_LABELS: Record<ExportItemResult['status'], string> = {
  exported: 'Exported',
  alreadyExported: 'Already exported',
  previouslyExported: 'Exported before — working copy not found',
  conflict: 'Filename conflict — action required',
  failed: 'Export failed',
};

export function ExportQueueResultDialog({
  open,
  exporting,
  notice,
  error,
  results,
  exportPath,
  forChatGpt,
  onExportAnyway,
  onClose,
}: ExportQueueResultDialogProps): ReactElement | null {
  // The request copied last, by its place in the list.
  const [copied, setCopied] = useState<number | null>(null);
  const request = chatGptRequest(results ?? []);
  const { requests, unsupported } = request;
  const first = requests[0] ?? null;

  async function copy(index: number): Promise<void> {
    const text = requests[index];
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(index);
    } catch {
      setCopied(null); // The browser refused: the Copy button is still there.
    }
  }

  useEffect(() => {
    setCopied(null);
    if (open && forChatGpt && !exporting && first) void copy(0);
    // Once for each finished export.
  }, [open, forChatGpt, exporting, first]);

  if (!open) return null;

  const attention = (results ?? []).filter((r) => r.status !== 'exported' && r.status !== 'alreadyExported');
  const previously = attention.filter((r) => r.status === 'previouslyExported');
  const hasProblems = attention.length > 0;
  const renamed = (results ?? []).filter(
    (r) => (r.status === 'exported' || r.status === 'alreadyExported') && r.exportedFilename && r.exportedFilename !== r.filename
  );

  // Lightroom only needs synchronizing when this export added files.
  const hasNewFiles = (results ?? []).some((r) => r.status === 'exported');
  const exportFolderName = exportPath?.split('/').filter(Boolean).pop() ?? null;

  const cannotEdit = cannotEditMessage(request);

  function handleOverlayClick(): void {
    if (!exporting) onClose();
  }

  return (
    <div style={overlayStyle} onClick={handleOverlayClick}>
      <div data-dialog-box style={dialogStyle} onClick={(e) => e.stopPropagation()}>
        <div data-dialog-handle style={headerStyle}>
          <h2 style={titleStyle}>
            {exporting ? (forChatGpt ? 'Preparing for ChatGPT' : 'Exporting') : error ? 'Export Failed' : hasProblems ? 'Export Finished — Needs Attention' : forChatGpt ? 'Ready for ChatGPT' : 'Export Complete'}
          </h2>
        </div>
        {exporting ? (
          <div style={progressBodyStyle}>
            <CircularProgress size={22} thickness={4.5} />
            <p style={messageStyle}>Copying files to the export folder…</p>
          </div>
        ) : (
          <div style={bodyStyle}>
            <p style={{ ...messageStyle, color: error ? '#b00020' : hasProblems ? '#92400e' : '#2f6f3e' }}>
              {error ?? notice}
            </p>
            {renamed.length > 0 && !forChatGpt ? (
              <div style={{ marginTop: '10px', overflowY: 'auto', maxHeight: '24vh' }}>
                <p style={{ ...messageStyle, fontSize: '12px', color: '#374151' }}>Working filenames:</p>
                {renamed.map((r) => (
                  <div key={r.assetId} style={{ fontSize: '12px', lineHeight: 1.5, color: '#374151', overflowWrap: 'anywhere' }}>
                    {r.filename} → <strong>{r.exportedFilename}</strong>
                  </div>
                ))}
              </div>
            ) : null}
            {hasProblems ? (
              <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '6px', overflowY: 'auto', maxHeight: '40vh' }}>
                {attention.map((r) => (
                  <div key={r.assetId} style={{ fontSize: '12px', lineHeight: 1.4, color: r.status === 'previouslyExported' ? '#92400e' : '#b00020' }}>
                    <strong>{r.filename}</strong> — {STATUS_LABELS[r.status]}
                    <div style={{ color: '#6b7280' }}>{r.message}</div>
                  </div>
                ))}
              </div>
            ) : null}
            {forChatGpt ? null : (
              <p style={{ ...messageStyle, marginTop: '10px', fontSize: '11px', color: '#6b7280' }}>
                Existing files in the export folder are never overwritten or deleted by Tedography.
              </p>
            )}
            {requests.length > 0 ? (
              <div style={{ ...messageStyle, marginTop: '12px', color: '#1f2937' }}>
                {copied !== null ? (
                  <><strong>{requests.length > 1 ? `Request ${copied + 1} copied.` : 'Copied.'}</strong> Open the PhotoBridge app and paste this into ChatGPT:</>
                ) : (
                  <><strong>To edit with ChatGPT:</strong> open the PhotoBridge app, then tell ChatGPT:</>
                )}
                {requests.length > 1 ? (
                  <div style={smallStyle}>A PhotoBridge batch holds up to 20 pictures, so there are {requests.length} requests. Finish one batch before you start the next.</div>
                ) : null}
                {requests.map((text, i) => (
                  <div key={text} style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                    <div style={{ ...requestStyle, flex: 1 }}>{text}</div>
                    {requests.length > 1 ? (
                      <button type="button" style={{ ...okButtonStyle, ...plainButtonStyle, marginTop: '6px' }} onClick={() => void copy(i)}>
                        {copied === i ? `Copy ${i + 1} Again` : `Copy ${i + 1}`}
                      </button>
                    ) : null}
                  </div>
                ))}
                {unsupported.length > 0 ? (
                  <div style={smallStyle}>PhotoBridge can’t edit this format, so these are left out: {unsupported.join(', ')}</div>
                ) : null}
              </div>
            ) : cannotEdit ? (
              <p style={{ ...messageStyle, marginTop: '12px', color: '#1f2937' }}>
                <strong>To edit with ChatGPT:</strong> {cannotEdit}
              </p>
            ) : null}
            {hasNewFiles && !forChatGpt ? (
              <p style={{ ...messageStyle, marginTop: '12px', color: '#1f2937' }}>
                <strong>To edit in Lightroom Classic:</strong> in the Library module’s Folders panel, right-click{' '}
                <strong>{exportFolderName ?? 'the export folder'}</strong> and choose <strong>Synchronize Folder…</strong>.
                Leave <strong>Remove missing photos from catalog</strong> unchecked.
              </p>
            ) : null}
          </div>
        )}
        {!exporting ? (
          <div style={{ ...footerStyle, gap: '8px' }}>
            {previously.length > 0 ? (
              <button
                type="button"
                style={{ ...okButtonStyle, backgroundColor: '#fff', color: '#92400e', borderColor: '#d97706' }}
                onClick={() => {
                  if (window.confirm(`Create a new working copy in the export folder for ${previously.length} photo${previously.length !== 1 ? 's' : ''} that appear to have been exported before?`)) {
                    onExportAnyway(previously.map((r) => r.assetId));
                  }
                }}
              >
                Export anyway ({previously.length})
              </button>
            ) : null}
            {requests.length === 1 ? (
              <button type="button" style={{ ...okButtonStyle, ...plainButtonStyle }} onClick={() => void copy(0)}>
                {copied === 0 ? 'Copy Again' : 'Copy for ChatGPT'}
              </button>
            ) : null}
            <button type="button" style={okButtonStyle} onClick={onClose} autoFocus>OK</button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactElement } from 'react';
import type { EditDiagnosticCheck, EditDiagnosticStatus, EditDiagnosticsReport } from '@tedography/domain';
import { checkEditQueue } from '../../api/editQueueApi';
import {
  describeDiagnosticTotals,
  diagnosticHeadline,
  formatDiagnosticsReport,
  groupDiagnosticChecks,
} from '../../utilities/editDiagnosticsText';

interface EditDiagnosticsDialogProps {
  open: boolean;
  onClose: () => void;
}

const overlayStyle: CSSProperties = {
  position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.55)',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  padding: '20px', zIndex: 1300,
};

const dialogStyle: CSSProperties = {
  width: 'min(760px, 94vw)', height: 'min(84vh, 760px)',
  borderRadius: '12px', border: '1px solid #d8d8d8',
  backgroundColor: '#fff', display: 'flex', flexDirection: 'column', overflow: 'hidden',
  outline: 'none',
};

const headerStyle: CSSProperties = {
  padding: '16px 18px 12px', borderBottom: '1px solid #ececec',
  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
};

const titleStyle: CSSProperties = { margin: 0, fontSize: '16px', fontWeight: 600, color: '#1f2937' };

const closeButtonStyle: CSSProperties = {
  background: 'none', border: 'none', cursor: 'pointer',
  color: '#9ca3af', fontSize: '20px', padding: '0 2px', lineHeight: 1,
};

const bodyStyle: CSSProperties = {
  padding: '12px 18px 14px', overflowY: 'auto', flex: '1 1 auto',
  display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '12px',
};

const footerStyle: CSSProperties = {
  padding: '10px 18px', borderTop: '1px solid #ececec',
  display: 'flex', alignItems: 'center', gap: '8px',
};

const buttonStyle: CSSProperties = {
  padding: '5px 12px', fontSize: '12px', borderRadius: '6px',
  border: '1px solid #d1d5db', backgroundColor: '#fff', cursor: 'pointer', color: '#1a56db',
};

const footnoteStyle: CSSProperties = { flex: '1 1 auto', fontSize: '11px', color: '#6b7280' };

const headlineStyle: CSSProperties = { fontSize: '14px', fontWeight: 600, color: '#111827' };

const mutedStyle: CSSProperties = { color: '#6b7280' };

const groupTitleStyle: CSSProperties = {
  margin: '8px 0 0', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em',
};

const STATUS_COLORS: Record<EditDiagnosticStatus, { text: string; border: string; background: string }> = {
  attention: { text: '#b91c1c', border: '#fecaca', background: '#fef2f2' },
  info: { text: '#92400e', border: '#fde68a', background: '#fffbeb' },
  skipped: { text: '#4b5563', border: '#e5e7eb', background: '#f9fafb' },
  passed: { text: '#166534', border: '#e5e7eb', background: '#fafafa' },
};

const itemListStyle: CSSProperties = {
  margin: '6px 0 0', padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '4px',
};

const itemStyle: CSSProperties = { overflowWrap: 'anywhere', color: '#374151' };

// navigator.clipboard only exists on localhost and https, so a page opened over
// the local network (the iPad) needs the older way.
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.readOnly = true;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    area.setSelectionRange(0, text.length);
    const copied = document.execCommand('copy');
    area.remove();
    return copied;
  }
}

function CheckCard({ check }: { check: EditDiagnosticCheck }): ReactElement {
  const colors = STATUS_COLORS[check.status];
  return (
    <div
      style={{
        padding: '8px 10px', borderRadius: '6px', flex: '0 0 auto',
        border: `1px solid ${colors.border}`, backgroundColor: colors.background,
      }}
    >
      <div style={{ fontWeight: 600, fontSize: '13px', color: '#111827' }}>
        {check.status === 'passed' ? <span style={{ color: colors.text }}>✓ </span> : null}
        {check.title}
      </div>
      <div style={{ color: '#374151', overflowWrap: 'anywhere' }}>{check.summary}</div>
      {check.items.length > 0 ? (
        <ul style={itemListStyle}>
          {check.items.map((item, index) => (
            <li key={`${index}-${item.name}`} style={itemStyle}>
              <strong>{item.name}</strong> — {item.detail}
            </li>
          ))}
        </ul>
      ) : null}
      {check.advice ? (
        <div style={{ marginTop: '6px', color: '#1f2937' }}>
          <strong>What to do:</strong> {check.advice}
        </div>
      ) : null}
    </div>
  );
}

export function EditDiagnosticsDialog({ open, onClose }: EditDiagnosticsDialogProps): ReactElement | null {
  const [report, setReport] = useState<EditDiagnosticsReport | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copyMessage, setCopyMessage] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  // Only the latest run may report, so closing or rerunning discards earlier ones.
  const runRef = useRef(0);

  const runCheck = useCallback(() => {
    const run = ++runRef.current;
    setRunning(true);
    setError(null);
    setCopyMessage(null);
    // The buttons are disabled while a check runs; keep focus (and Escape) here.
    dialogRef.current?.focus();
    checkEditQueue()
      .then((result) => {
        if (run !== runRef.current) return;
        setReport(result);
        setRunning(false);
      })
      .catch((err: unknown) => {
        if (run !== runRef.current) return;
        // An old report would look like the answer to this run.
        setReport(null);
        setError(err instanceof Error ? err.message : 'The check failed');
        setRunning(false);
      });
  }, []);

  useEffect(() => {
    if (!open) {
      return;
    }
    setReport(null);
    runCheck();
    return () => {
      runRef.current++;
    };
  }, [open, runCheck]);

  if (!open) {
    return null;
  }

  async function copyReport(current: EditDiagnosticsReport): Promise<void> {
    const copied = await copyText(formatDiagnosticsReport(current));
    // The fallback moves focus to a temporary field.
    dialogRef.current?.focus();
    setCopyMessage(copied ? 'Copied.' : 'The browser didn’t allow copying.');
  }

  return (
    <div style={overlayStyle} onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div
        ref={dialogRef}
        data-dialog-box
        style={dialogStyle}
        role="dialog"
        aria-label="Check Edit Queue"
        tabIndex={-1}
        // Keeps the app's keyboard shortcuts from acting on photos behind the dialog.
        onKeyDown={(event) => {
          event.stopPropagation();
          if (event.key === 'Escape') {
            onClose();
          }
        }}
      >
        <div data-dialog-handle style={headerStyle}>
          <h2 style={titleStyle}>Check Edit Queue</h2>
          <button type="button" style={closeButtonStyle} onClick={onClose} aria-label="Close">×</button>
        </div>
        <div style={bodyStyle} aria-busy={running}>
          {running ? <span style={mutedStyle}>Checking… verifying originals can take a little while.</span> : null}
          {error ? <span style={{ color: '#b91c1c', overflowWrap: 'anywhere' }}>{error}</span> : null}
          {report ? (
            <>
              <span style={headlineStyle}>{diagnosticHeadline(report)}</span>
              <span style={mutedStyle}>
                {describeDiagnosticTotals(report)} · checked {new Date(report.generatedAt).toLocaleTimeString()}
              </span>
              {groupDiagnosticChecks(report).map((group) => (
                <section key={group.status} style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <h3 style={{ ...groupTitleStyle, color: STATUS_COLORS[group.status].text }}>{group.label}</h3>
                  {group.checks.map((check) => (
                    <CheckCard key={check.id} check={check} />
                  ))}
                </section>
              ))}
            </>
          ) : null}
        </div>
        <div style={footerStyle}>
          <span style={footnoteStyle} role="status">
            {copyMessage ?? 'Read-only: nothing is changed. The Lightroom catalog isn’t checked.'}
          </span>
          <button
            type="button"
            style={{ ...buttonStyle, opacity: report && !running ? 1 : 0.5 }}
            disabled={!report || running}
            onClick={() => { if (report) void copyReport(report); }}
          >
            Copy Report
          </button>
          <button
            type="button"
            style={{ ...buttonStyle, opacity: running ? 0.5 : 1 }}
            disabled={running}
            onClick={runCheck}
          >
            Refresh
          </button>
        </div>
      </div>
    </div>
  );
}

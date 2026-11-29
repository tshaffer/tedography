import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactElement } from 'react';
import type { EditDiagnosticCheck, EditDiagnosticStatus, EditDiagnosticsReport } from '@tedography/domain';
import { checkEditQueue, setEditCheckDismissals } from '../../api/editQueueApi';
import {
  describeDiagnosticTotals,
  diagnosticHeadline,
  dismissedFindings,
  formatDiagnosticsReport,
  groupDiagnosticChecks,
  withDismissals,
} from '../../utilities/editDiagnosticsText';
import type { WindowRect } from '../../utilities/floatingWindow';
import { resizeHandleStyle, useFloatingWindow } from '../shared/useFloatingWindow';

interface EditDiagnosticsDialogProps {
  open: boolean;
  onClose: () => void;
}

const windowStorageKey = 'tedography.editCheckWindow';

/** Below the toolbar, against the left edge, clear of where Help first opens. */
function leftEdgeRect(): WindowRect {
  return { x: 24, y: 72, width: 620, height: Math.min(720, window.innerHeight - 96) };
}

// A floating window with no backdrop, so problems can be fixed while it is open.
const windowStyle: CSSProperties = {
  position: 'fixed', boxSizing: 'border-box',
  borderRadius: '12px', border: '1px solid #c8c8c8', boxShadow: '0 16px 40px rgba(15, 23, 42, 0.28)',
  backgroundColor: '#fff', display: 'flex', flexDirection: 'column', overflow: 'hidden',
  outline: 'none',
};

const headerStyle: CSSProperties = {
  padding: '16px 18px 12px', borderBottom: '1px solid #ececec',
  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
  cursor: 'move', userSelect: 'none',
  // Lets a finger drag the window instead of scrolling the page.
  touchAction: 'none',
};

const titleStyle: CSSProperties = { margin: 0, fontSize: '16px', fontWeight: 600, color: '#1f2937' };

const closeButtonStyle: CSSProperties = {
  background: 'none', border: 'none', cursor: 'pointer',
  color: '#9ca3af', fontSize: '20px', padding: '0 2px', lineHeight: 1,
};

const bodyStyle: CSSProperties = {
  padding: '12px 18px 14px', overflowY: 'auto', flex: '1 1 auto', minHeight: 0,
  display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '12px',
};

const footerStyle: CSSProperties = {
  // The right padding leaves room for the resize handle.
  padding: '10px 26px 10px 18px', borderTop: '1px solid #ececec',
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

const itemStyle: CSSProperties = {
  display: 'flex', alignItems: 'flex-start', gap: '8px', color: '#374151',
};

const itemTextStyle: CSSProperties = { flex: '1 1 auto', minWidth: 0, overflowWrap: 'anywhere' };

const linkButtonStyle: CSSProperties = {
  flex: '0 0 auto', background: 'none', border: 'none', padding: 0, cursor: 'pointer',
  color: '#1a56db', fontSize: '11px', textDecoration: 'underline',
};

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

interface CheckCardProps {
  check: EditDiagnosticCheck;
  disabled: boolean;
  onDismiss: (keys: string[]) => void;
}

function CheckCard({ check, disabled, onDismiss }: CheckCardProps): ReactElement {
  const colors = STATUS_COLORS[check.status];
  const dismissable = check.items.flatMap((item) => item.dismissKey ?? []);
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
              <span style={itemTextStyle}>
                <strong>{item.name}</strong> — {item.detail}
              </span>
              {item.dismissKey ? (
                <button
                  type="button"
                  style={linkButtonStyle}
                  disabled={disabled}
                  onClick={() => onDismiss([item.dismissKey!])}
                  aria-label={`Dismiss ${item.name}`}
                  title="Don’t show this finding again"
                >
                  Dismiss
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
      {dismissable.length > 1 ? (
        <button
          type="button"
          style={{ ...linkButtonStyle, marginTop: '6px' }}
          disabled={disabled}
          onClick={() => onDismiss(dismissable)}
        >
          Dismiss all {dismissable.length}
        </button>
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
  // Feedback from Copy Report, Dismiss and Restore, shown in the footer.
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [showDismissed, setShowDismissed] = useState(false);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const { rect, dragHandlers, zIndex, raise } = useFloatingWindow(windowStorageKey, leftEdgeRect);
  // Only the latest run may report, so closing or rerunning discards earlier ones.
  const runRef = useRef(0);

  const runCheck = useCallback(() => {
    const run = ++runRef.current;
    setRunning(true);
    setError(null);
    setMessage(null);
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
    raise();
    setReport(null);
    setShowDismissed(false);
    runCheck();
    return () => {
      runRef.current++;
    };
  }, [open, runCheck, raise]);

  if (!open) {
    return null;
  }

  async function copyReport(current: EditDiagnosticsReport): Promise<void> {
    const copied = await copyText(formatDiagnosticsReport(current));
    // The fallback moves focus to a temporary field.
    dialogRef.current?.focus();
    setMessage(copied ? 'Copied.' : 'The browser didn’t allow copying.');
  }

  async function changeDismissals(keys: string[], dismissed: boolean): Promise<void> {
    setSaving(true);
    setMessage(null);
    // The clicked button is about to disappear; keep focus (and Escape) here.
    dialogRef.current?.focus();
    try {
      await setEditCheckDismissals(keys, dismissed);
      setReport((current) => (current ? withDismissals(current, keys, dismissed) : current));
    } catch (err) {
      setMessage(`Couldn’t save that: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setSaving(false);
    }
  }

  const busy = running || saving;
  const hidden = report ? dismissedFindings(report) : [];

  return (
    <div
      ref={dialogRef}
      style={{ ...windowStyle, zIndex, left: rect.x, top: rect.y, width: rect.width, height: rect.height }}
      role="dialog"
      aria-label="Check Edit Queue"
      tabIndex={-1}
      onPointerDownCapture={raise}
      onFocusCapture={raise}
      // Keys pressed here stay here: the app's shortcuts must not act on photos.
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === 'Escape') {
          onClose();
        }
      }}
    >
      <div style={headerStyle} {...dragHandlers('move')}>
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
                  <CheckCard
                    key={check.id}
                    check={check}
                    disabled={busy}
                    onDismiss={(keys) => void changeDismissals(keys, true)}
                  />
                ))}
              </section>
            ))}
            {hidden.length > 0 ? (
              <section style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '8px' }}>
                <button
                  type="button"
                  style={{ ...linkButtonStyle, alignSelf: 'flex-start' }}
                  aria-expanded={showDismissed}
                  onClick={() => setShowDismissed((value) => !value)}
                >
                  {showDismissed ? 'Hide' : 'Show'} dismissed ({hidden.length})
                </button>
                {showDismissed ? (
                  <ul style={itemListStyle}>
                    {hidden.map((finding, index) => (
                      <li key={`${index}-${finding.key}`} style={itemStyle}>
                        <span style={{ ...itemTextStyle, color: '#6b7280' }}>
                          <strong>{finding.name}</strong> — {finding.detail} <em>({finding.checkTitle})</em>
                        </span>
                        <button
                          type="button"
                          style={linkButtonStyle}
                          disabled={busy}
                          onClick={() => void changeDismissals([finding.key], false)}
                          aria-label={`Restore ${finding.name}`}
                        >
                          Restore
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </section>
            ) : null}
          </>
        ) : null}
      </div>
      <div style={footerStyle}>
        <span style={footnoteStyle} role="status">
          {message ?? 'Checking changes no photos or files. The Lightroom catalog isn’t checked.'}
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
          style={{ ...buttonStyle, opacity: busy ? 0.5 : 1 }}
          disabled={busy}
          onClick={runCheck}
        >
          Refresh
        </button>
      </div>
      <div style={resizeHandleStyle} {...dragHandlers('resize')} title="Drag to resize" />
    </div>
  );
}

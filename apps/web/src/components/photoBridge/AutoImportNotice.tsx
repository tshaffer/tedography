import { useEffect, type ReactElement } from 'react';

const SHOWN_MS = 8000;

/** Says which finished edits have just been imported by themselves. */
export function AutoImportNotice({ text, onClose }: { text: string | null; onClose: () => void }): ReactElement | null {
  useEffect(() => {
    if (!text) return;
    const timer = window.setTimeout(onClose, SHOWN_MS);
    return () => window.clearTimeout(timer);
  }, [text]);

  if (!text) return null;
  return (
    <div
      role="status"
      style={{ position: 'fixed', right: '20px', bottom: '20px', zIndex: 1500, display: 'flex', gap: '12px', alignItems: 'center', maxWidth: '420px', padding: '10px 14px', borderRadius: '8px', backgroundColor: '#1f2937', color: '#fff', fontSize: '13px', overflowWrap: 'anywhere' }}
    >
      <span>{text}</span>
      <button type="button" onClick={onClose} aria-label="Close" style={{ background: 'none', border: 'none', color: '#d1d5db', cursor: 'pointer', fontSize: '16px' }}>×</button>
    </div>
  );
}

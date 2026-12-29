import { useState, type ReactElement, type ReactNode } from 'react';
import { bodyStyle, buttonStyle, dialogStyle, footerStyle, headerStyle, overlayStyle, pathStyle, primaryButtonStyle } from './slideScanStyles';

export interface NextStepsContent {
  title: string;
  /** What just happened. */
  summary: ReactNode;
  steps: ReactNode[];
  /** A folder or file to offer for copying. */
  copyPath?: string | null;
  /** The copy button's label, when what it copies isn't a path. */
  copyLabel?: string;
  note?: ReactNode;
}

/** The "Next steps" message every SlideScan action ends with; stays until closed. */
export function SlideScanNextSteps({ content, onClose }: { content: NextStepsContent | null; onClose: () => void }): ReactElement | null {
  const [copied, setCopied] = useState(false);
  if (!content) return null;
  const copyPath = content.copyPath ?? null;

  async function copy(): Promise<void> {
    if (!copyPath) return;
    try {
      await navigator.clipboard.writeText(copyPath);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div style={overlayStyle} onClick={onClose}>
      <section data-dialog-box style={dialogStyle(560)} onClick={(event) => event.stopPropagation()} role="dialog" aria-label={content.title}>
        <div data-dialog-handle style={headerStyle}>
          <h2 style={{ margin: 0, fontSize: '17px' }}>{content.title}</h2>
        </div>
        <div style={bodyStyle}>
          <div>{content.summary}</div>
          <div>
            <div style={{ fontWeight: 600, marginBottom: '4px' }}>Next steps</div>
            <ol style={{ margin: 0, paddingLeft: '20px', display: 'grid', gap: '6px' }}>
              {content.steps.map((step, index) => (
                <li key={index}>{step}</li>
              ))}
            </ol>
          </div>
          {content.note ? <div style={{ fontSize: '12px', color: '#555' }}>{content.note}</div> : null}
          {copyPath ? <div style={pathStyle}>{copyPath}</div> : null}
        </div>
        <div style={footerStyle}>
          {copyPath ? (
            <button type="button" style={buttonStyle} onClick={() => void copy()}>
              {copied ? 'Copied' : (content.copyLabel ?? 'Copy Path')}
            </button>
          ) : null}
          <button type="button" style={primaryButtonStyle} onClick={onClose}>
            Close
          </button>
        </div>
      </section>
    </div>
  );
}

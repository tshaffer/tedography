import type { CSSProperties } from 'react';

export const overlayStyle: CSSProperties = {
  position: 'fixed',
  inset: 0,
  backgroundColor: 'rgba(0, 0, 0, 0.55)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '20px',
  zIndex: 1300
};

export const dialogStyle = (width: number): CSSProperties => ({
  width: `min(${width}px, 94vw)`,
  maxHeight: '92vh',
  borderRadius: '12px',
  border: '1px solid #d8d8d8',
  backgroundColor: '#fff',
  display: 'flex',
  flexDirection: 'column',
  overflow: 'hidden'
});

export const headerStyle: CSSProperties = { padding: '16px 18px 12px', borderBottom: '1px solid #ececec' };
export const bodyStyle: CSSProperties = { padding: '14px 18px', overflow: 'auto', display: 'grid', gap: '12px', fontSize: '13px' };
export const footerStyle: CSSProperties = {
  display: 'flex',
  justifyContent: 'flex-end',
  alignItems: 'center',
  gap: '10px',
  padding: '12px 18px',
  borderTop: '1px solid #ececec'
};

export const buttonStyle: CSSProperties = {
  border: '1px solid #c8c8c8',
  borderRadius: '6px',
  backgroundColor: '#f4f4f4',
  cursor: 'pointer',
  fontSize: '12px',
  padding: '6px 10px'
};
export const primaryButtonStyle: CSSProperties = { ...buttonStyle, backgroundColor: '#1f5fbf', border: '1px solid #1f5fbf', color: '#fff' };
export const disabledStyle = (style: CSSProperties): CSSProperties => ({ ...style, opacity: 0.5, cursor: 'not-allowed' });

export const sectionTitleStyle: CSSProperties = { margin: '0 0 6px', fontSize: '13px', fontWeight: 600 };
export const mutedStyle: CSSProperties = { color: '#666', fontSize: '12px' };
export const pathStyle: CSSProperties = { fontFamily: 'ui-monospace, Menlo, monospace', fontSize: '11px', wordBreak: 'break-all' };
export const warningBoxStyle: CSSProperties = {
  border: '1px solid #e7c873',
  backgroundColor: '#fff8e1',
  borderRadius: '8px',
  padding: '8px 10px',
  fontSize: '12px'
};
export const errorBoxStyle: CSSProperties = { ...warningBoxStyle, border: '1px solid #e0a0a0', backgroundColor: '#fdeeee', color: '#8a1c1c' };
export const okBoxStyle: CSSProperties = { ...warningBoxStyle, border: '1px solid #9fd3a8', backgroundColor: '#eef9f0', color: '#185c26' };

/** SlideScan's command-line wording, for people using the dialog instead. */
export function plainProblem(text: string): string {
  return text
    .replace(/--allow-mismatch/g, 'Allow mismatch')
    .replace(/a --note/g, 'a note')
    .replace(/--note/g, 'a note')
    .replace(/--check/g, 'a check');
}

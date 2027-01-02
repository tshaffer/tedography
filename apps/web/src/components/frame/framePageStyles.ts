import type { CSSProperties } from 'react';

// Shared by the frame's pages.

export const panelStyle: CSSProperties = {
  maxWidth: '820px',
  margin: '0 auto',
  padding: '20px 24px',
  backgroundColor: '#fff',
  border: '1px solid #d7dce2',
  borderRadius: '10px',
  color: '#1f2937',
  fontSize: '13px'
};
export const hintStyle: CSSProperties = { color: '#6b7280', fontSize: '12px', marginTop: '3px' };
export const buttonStyle: CSSProperties = {
  padding: '5px 12px',
  fontSize: '13px',
  borderRadius: '6px',
  border: '1px solid #d1d5db',
  backgroundColor: '#f9fafb',
  color: '#374151',
  cursor: 'pointer'
};
export const primaryButtonStyle: CSSProperties = { ...buttonStyle, borderColor: '#2563eb', backgroundColor: '#2563eb', color: '#fff' };
const messageStyle: CSSProperties = { borderRadius: '8px', padding: '10px 12px', marginBottom: '12px', overflowWrap: 'anywhere' };
export const errorStyle: CSSProperties = { ...messageStyle, backgroundColor: '#fef2f2', border: '1px solid #fecaca', color: '#7f1d1d' };
export const noticeStyle: CSSProperties = { ...messageStyle, backgroundColor: '#f0f9ff', border: '1px solid #bae6fd', color: '#0c4a6e' };

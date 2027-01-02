import type { CSSProperties } from 'react';

// Shared by the frame's dialogs. Mirrors ExportPhotosDialog.tsx.

export const overlayStyle: CSSProperties = {
  position: 'fixed',
  inset: 0,
  backgroundColor: 'rgba(0,0,0,0.55)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '20px',
  zIndex: 1300
};

export const dialogStyle: CSSProperties = {
  width: 'min(460px, 94vw)',
  borderRadius: '12px',
  border: '1px solid #d8d8d8',
  backgroundColor: '#fff',
  display: 'flex',
  flexDirection: 'column',
  overflow: 'hidden',
  maxHeight: '90vh'
};

export const headerStyle: CSSProperties = { padding: '16px 18px 12px', borderBottom: '1px solid #ececec' };
export const titleStyle: CSSProperties = { margin: 0, fontSize: '16px', fontWeight: 600, color: '#1f2937' };
export const bodyStyle: CSSProperties = {
  padding: '16px 18px',
  display: 'flex',
  flexDirection: 'column',
  gap: '14px',
  overflowY: 'auto',
  fontSize: '13px',
  color: '#374151'
};
export const fieldStyle: CSSProperties = { display: 'flex', flexDirection: 'column', gap: '4px', fontWeight: 500 };
export const controlStyle: CSSProperties = {
  padding: '6px 8px',
  fontSize: '13px',
  borderRadius: '6px',
  border: '1px solid #d1d5db',
  backgroundColor: '#fff',
  color: '#1f2937'
};
export const checkboxStyle: CSSProperties = { display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' };
export const radioGroupStyle: CSSProperties = {
  margin: 0,
  padding: 0,
  border: 'none',
  display: 'flex',
  flexDirection: 'column',
  gap: '6px'
};
export const showListStyle: CSSProperties = {
  maxHeight: '320px',
  overflowY: 'auto',
  border: '1px solid #e5e7eb',
  borderRadius: '8px'
};
export const showRowStyle: CSSProperties = { display: 'flex', alignItems: 'center', gap: '10px', padding: '8px 12px', cursor: 'pointer' };
export const hintStyle: CSSProperties = { fontSize: '12px', fontWeight: 400, color: '#6b7280' };
export const footerStyle: CSSProperties = {
  padding: '12px 18px',
  borderTop: '1px solid #ececec',
  display: 'flex',
  justifyContent: 'flex-end',
  gap: '8px'
};
export const buttonStyle: CSSProperties = {
  padding: '6px 14px',
  fontSize: '13px',
  borderRadius: '6px',
  border: '1px solid #d1d5db',
  backgroundColor: '#f9fafb',
  cursor: 'pointer',
  color: '#374151'
};
export const primaryButtonStyle: CSSProperties = {
  ...buttonStyle,
  border: '1px solid #2563eb',
  backgroundColor: '#2563eb',
  color: '#fff',
  fontWeight: 500
};
export const errorStyle: CSSProperties = {
  backgroundColor: '#fef2f2',
  border: '1px solid #fecaca',
  borderRadius: '8px',
  padding: '10px 12px',
  color: '#7f1d1d',
  overflowWrap: 'anywhere'
};

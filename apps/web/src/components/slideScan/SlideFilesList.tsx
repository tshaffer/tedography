import type { CSSProperties, ReactElement, ReactNode } from 'react';
import type { SlideScanEditInfo } from '@tedography/domain';
import { mutedStyle, pathStyle } from './slideScanStyles';

/**
 * Every file a slide's editing involves, with full paths and what each is
 * for: the ones the photo needs (master scan, Tedography's original, the
 * render, the finished edit and Tedography's copy of it), then the working
 * files, which are only needed to revise the edit. Shown in Advanced Details.
 */
interface SlideFilesListProps {
  info: SlideScanEditInfo;
}

const headingStyle: CSSProperties = { fontSize: '12px', fontWeight: 600, color: '#333', margin: '10px 0 2px' };
const rowStyle: CSSProperties = { display: 'grid', gap: '1px', fontSize: '12px', padding: '4px 0', borderBottom: '1px solid #efefef' };
const labelStyle: CSSProperties = { color: '#555', fontWeight: 600 };
const noteStyle: CSSProperties = { ...mutedStyle, fontSize: '11px' };

const fileName = (p: string) => p.split('/').pop() ?? p;

/** What a working file is, from its name and place. */
function workingFileNote(file: string, info: SlideScanEditInfo): string {
  if (info.rawEdit && file === info.rawEdit.xmpPath) return 'Your Camera Raw settings.';
  if (info.rawEdit && file === info.rawEdit.arwPath) return 'A copy of the master scan; Edit RAW makes it again if it’s missing.';
  if (/\.(psd|psb)$/i.test(file)) return 'Your layered edit, with its retouching.';
  if (/\.xmp$/i.test(file)) return 'Camera Raw or Lightroom settings.';
  if (/\.acr$/i.test(file)) return 'Camera Raw’s AI mask data, used with its settings.';
  if (/\.tiff?$/i.test(file)) return 'An intermediate image.';
  return 'A working file.';
}

function fileRow(label: string, path: string | null, note: ReactNode): ReactElement {
  return (
    <div style={rowStyle} key={label}>
      <span style={labelStyle}>{label}</span>
      {path ? <span style={pathStyle}>{path}</span> : <span style={noteStyle}>Unknown</span>}
      <span style={noteStyle}>{note}</span>
    </div>
  );
}

export function SlideFilesList({ info }: SlideFilesListProps): ReactElement {
  const display = info.slideScanDisplay;
  const working = [
    ...info.work.recorded.map((w) => ({ path: w.path, missing: !w.exists, recorded: true })),
    ...info.work.found.map((path) => ({ path, missing: false, recorded: false }))
  ];

  return (
    <div>
      <div style={headingStyle}>Slide Files — needed for this photo</div>
      {fileRow('Master Scan', info.masterPath, 'SlideScan’s source scan. Read-only; never changed.')}
      {fileRow('Original', info.tedographyOriginalPath, 'Tedography’s copy of the master scan.')}
      {fileRow('SlideScan Render', info.renderPath, 'Every finished edit is checked against it, and Display History can go back to it.')}
      {display.kind === 'render'
        ? fileRow('Finished Edit', null, 'None yet: the display is SlideScan’s render.')
        : fileRow(
            'Finished Edit',
            display.path,
            'The JPEG you exported. Retry Import and Display History rebuild the display from it, so keep it.'
          )}
      {fileRow('Display Shown', info.tedographyDisplayPath, 'Tedography’s copy of the finished edit: the image you see here. Tedography manages it.')}

      <details style={{ marginTop: '6px' }}>
        <summary style={{ ...headingStyle, cursor: 'pointer', display: 'list-item' }}>
          Working Files ({working.length}) — only needed to revise the edit
        </summary>
        {working.length === 0 ? <div style={noteStyle}>None.</div> : null}
        {working.map((w) => (
          <div style={rowStyle} key={w.path}>
            <span style={labelStyle}>{fileName(w.path)}</span>
            <span style={pathStyle}>{w.path}</span>
            <span style={noteStyle}>
              {workingFileNote(w.path, info)}
              {w.missing ? ' Missing.' : ''}
              {w.recorded ? '' : ' Not yet recorded with the display.'}
            </span>
          </div>
        ))}
      </details>
    </div>
  );
}

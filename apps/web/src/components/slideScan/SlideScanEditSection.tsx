import { useCallback, useEffect, useState, type CSSProperties, type ReactElement } from 'react';
import type { MediaAsset, SlideScanEditInfo, SlideScanOpenResponse, SlideScanStatusResponse } from '@tedography/domain';
import { dismissSlidePendingEdit, getSlideEditInfo, getSlideScanStatus, openSlidePsd, openSlideRawEdit, openSlideRender, retrySlideImport } from '../../api/slideScanApi';
import { SlideScanNextSteps, type NextStepsContent } from './SlideScanNextSteps';
import { UseFinishedEditDialog } from './UseFinishedEditDialog';
import { DisplayHistoryDialog } from './DisplayHistoryDialog';
import { preparedOnly } from './preparedOnly';
import { buttonStyle, disabledStyle, errorBoxStyle, mutedStyle, pathStyle, primaryButtonStyle, warningBoxStyle } from './slideScanStyles';

interface SlideScanEditSectionProps {
  asset: MediaAsset;
  /** The display changed: reload the photo. */
  onDisplayReplaced: () => Promise<void>;
  /** The slide's info whenever it loads or changes (for the Slide Files list). */
  onInfo?: (info: SlideScanEditInfo | null) => void;
}

const sectionStyle: CSSProperties = { borderTop: '1px solid #efefef', marginTop: '10px', paddingTop: '10px' };
const rowStyle: CSSProperties = { display: 'flex', flexWrap: 'wrap', gap: '6px' };

const dirOf = (p: string) => p.slice(0, p.lastIndexOf('/'));
const fileName = (p: string) => p.split('/').pop() ?? p;

/** The slide's hand-edits folder, `…/Hand Edits/<batch>`, from any of its files there. */
function handFolder(info: SlideScanEditInfo | null, workingArw?: string): string | null {
  if (workingArw) return dirOf(dirOf(workingArw));
  const known = info?.candidates[0]?.path ?? info?.psds[0] ?? info?.work.recorded[0]?.path;
  if (!known) return null;
  const dir = dirOf(known);
  return /\/(work|cleaned)$/.test(dir) ? dirOf(dir) : dir;
}

/**
 * Editing a slide through SlideScan, in the Inspector: open it for editing in
 * Camera Raw / Photoshop / Lightroom, then use the finished JPEG as its
 * display. Each action ends with a Next steps message.
 */
export function SlideScanEditSection({ asset, onDisplayReplaced, onInfo }: SlideScanEditSectionProps): ReactElement | null {
  const [status, setStatus] = useState<SlideScanStatusResponse | null>(null);
  const [info, setInfo] = useState<SlideScanEditInfo | null>(null);
  const [infoError, setInfoError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [nextSteps, setNextSteps] = useState<NextStepsContent | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [psdChoice, setPsdChoice] = useState<string | null>(null);

  useEffect(() => {
    onInfo?.(info);
  }, [info, onInfo]);

  useEffect(() => {
    let cancelled = false;
    getSlideScanStatus()
      .then((s) => !cancelled && setStatus(s))
      .catch(() => !cancelled && setStatus(null));
    return () => {
      cancelled = true;
    };
  }, []);

  const loadInfo = useCallback(async () => {
    try {
      setInfoError(null);
      setInfo(await getSlideEditInfo(asset.id));
    } catch (e: unknown) {
      setInfo(null);
      setInfoError(e instanceof Error ? e.message : 'SlideScan could not read this slide');
    }
  }, [asset.id]);

  useEffect(() => {
    if (!status?.enabled) return;
    setInfo(null);
    setError(null);
    setPsdChoice(null);
    void loadInfo();
  }, [status?.enabled, loadInfo, asset.displayContentHash]);

  if (!status?.enabled) return null;

  const slide = info?.slideName ?? asset.filename;
  const stem = slide.split('/').pop() ?? slide;
  const psName = status.photoshop.appPath ? fileName(status.photoshop.appPath).replace(/\.app$/, '') : 'Photoshop';
  const hasPsd = (info?.psds.length ?? 0) > 0;
  // The working RAW's sidecar holds your saved Camera Raw / Lightroom settings.
  const rawEdited = info?.rawEdit?.edited === true;

  async function run(label: string, action: () => Promise<SlideScanOpenResponse>, describe: (r: SlideScanOpenResponse) => NextStepsContent): Promise<void> {
    setBusy(label);
    setError(null);
    try {
      const response = await action();
      setNextSteps(describe(response));
      void loadInfo();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : `${label} failed`);
    } finally {
      setBusy(null);
    }
  }

  const finderNote = (r: SlideScanOpenResponse) =>
    r.openedIn === 'finder' && r.photoshopProblem ? (
      <>
        <strong>Photoshop isn't set up</strong> ({r.photoshopProblem}), so the file is selected in Finder instead: open it in Photoshop yourself, then follow
        the same steps.
      </>
    ) : null;

  const exportSteps = (folder: string) => [
    <>
      Export the finished JPEG into <code>{folder}</code>: full size, sRGB, upright, and <strong>a new name</strong> starting with <code>{stem}</code> (for
      example <code>{stem}-…-v3.jpg</code>). Never save over an earlier one.
    </>,
    <>
      Come back to this photo and choose <strong>Use Finished Edit as Display…</strong>
    </>
  ];

  const rawLabel = rawEdited || hasPsd ? 'Reopen RAW in Camera Raw' : 'Edit RAW in Camera Raw';
  const editRaw = () =>
    run(rawLabel, () => openSlideRawEdit(asset.id, 'photoshop'), (r) => {
      const folder = handFolder(info, r.path) ?? 'its Hand Edits folder';
      return {
        title: r.openedIn === 'photoshop' ? `Opened ${fileName(r.path)} in ${psName} (Camera Raw)` : `${fileName(r.path)} is ready`,
        summary: (
          <>
            It's your working copy in <code>{dirOf(r.path)}</code>, upright and cropped as SlideScan rendered it.{' '}
            {r.firstTime ? 'SlideScan made the working copy and its sidecar just now.' : 'Your earlier Camera Raw settings are kept.'}
            {r.sidecar === 'kept' ? (
              <div style={{ ...mutedStyle, marginTop: '4px' }}>
                Its sidecar, <code>{fileName(r.path).replace(/\.[^.]+$/, '.xmp')}</code>, was left exactly as you saved it. To start over from SlideScan's framing
                instead, move that file (and its <code>.acr</code>, if there is one) aside and click this again.
              </div>
            ) : null}
          </>
        ),
        steps: [
          <>Edit in Camera Raw (<strong>Done</strong> saves your settings into the sidecar), then click <strong>Open</strong> to continue in Photoshop.</>,
          <>
            Save your PSD (and any TIFFs) in <code>{folder}</code>, names starting with <code>{stem}</code>.
          </>,
          ...exportSteps(folder)
        ],
        note: finderNote(r),
        copyPath: folder
      };
    });

  const editLightroom = () =>
    run('Prepare RAW for Lightroom', () => openSlideRawEdit(asset.id, 'finder'), (r) => {
      const folder = handFolder(info, r.path) ?? 'its Hand Edits folder';
      return {
        title: 'The working ARW is ready for Lightroom',
        summary: (
          <>
            <code>{r.path}</code>, with its sidecar, is selected in Finder. Lightroom can't be told by another program to add a photo to its catalog.
          </>
        ),
        steps: [
          <>
            In Lightroom, right-click <strong>Hand Edits</strong> in the Folders panel → <strong>Synchronize Folder</strong> (or <strong>Import → Add</strong>{' '}
            the ARW).
          </>,
          <>Edit in Develop (⌘E for Photoshop retouching).</>,
          <>
            <strong>Metadata → Save Metadata to File</strong> (⌘S).
          </>,
          <>Export with your "SlideScan Display" preset (full size, sRGB, a new name starting with <code>{stem}</code>).</>,
          <>
            Come back to this photo and choose <strong>Use Finished Edit as Display…</strong> ({folder} and its <code>work/</code> are both searched).
          </>
        ],
        copyPath: dirOf(r.path)
      };
    });

  // Makes the same working ARW and sidecar, but opens nothing: PhotoBridge finds them itself.
  const preparePhotoBridge = () =>
    run('Prepare for PhotoBridge', () => openSlideRawEdit(asset.id, 'none'), (r) => {
      const edited = r.sidecar === 'kept';
      return {
        title: edited ? 'This slide already has saved RAW settings' : 'The slide is ready for PhotoBridge',
        summary: edited ? (
          <>
            PhotoBridge only starts from an untouched working copy, so it can't start this slide as it is. If PhotoBridge already delivered this slide, it can't edit it
            again yet.
          </>
        ) : (
          <>
            The working copy is <code>{r.path}</code>. Don't change it in Camera Raw or Lightroom before PhotoBridge starts.
          </>
        ),
        steps: edited
          ? [
              <>
                To start over from SlideScan's framing, move <code>{fileName(r.path).replace(/\.[^.]+$/, '.xmp')}</code> (and its <code>.acr</code>, if there is one)
                out of <code>{dirOf(r.path)}</code>.
              </>,
              <>
                Click <strong>Prepare for PhotoBridge</strong> again.
              </>
            ]
          : [
              <>
                In ChatGPT, say <strong>Edit {stem}</strong>.
              </>,
              <>
                After it's delivered, come back to this photo and choose <strong>Use Finished Edit as Display…</strong>, then tell ChatGPT <strong>Replaced</strong>.
              </>
            ],
        copyPath: dirOf(r.path)
      };
    });

  const continuePsd = (psd: string) =>
    run('Continue Photoshop Edit', () => openSlidePsd(asset.id, psd), (r) => {
      const folder = handFolder(info) ?? dirOf(r.path);
      return {
        title: r.openedIn === 'photoshop' ? `Opened ${fileName(r.path)} in ${psName}` : `${fileName(r.path)} is selected in Finder`,
        summary: <>Your layered working file, with its retouching layers.</>,
        steps: [<>Continue retouching, and save the PSD.</>, ...exportSteps(folder)],
        note: finderNote(r),
        copyPath: folder
      };
    });

  const editRender = () =>
    run('Edit Render', () => openSlideRender(asset.id), (r) => {
      const folder = handFolder(info) ?? `…/Hand Edits/${slide.split('/')[0] ?? ''}`;
      return {
        title: r.openedIn === 'photoshop' ? `Opened SlideScan's render of ${slide} in ${psName}` : `SlideScan's render of ${slide} is selected in Finder`,
        summary: <>The render is upright, straightened and cropped, with SlideScan's corrections. Never save over it.</>,
        steps: [
          <>
            <strong>Before changing anything, File → Save As</strong> a PSD in <code>{folder}</code>, for example <code>{stem}.psd</code>.
          </>,
          <>Edit, and save the PSD.</>,
          ...exportSteps(folder)
        ],
        note: finderNote(r),
        copyPath: folder
      };
    });

  async function dismissPending(through: string): Promise<void> {
    setBusy('Dismiss');
    setError(null);
    try {
      setInfo(await dismissSlidePendingEdit(asset.id, through));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Dismiss failed');
    } finally {
      setBusy(null);
    }
  }

  async function retry(): Promise<void> {
    setBusy('Retry import');
    setError(null);
    try {
      const r = await retrySlideImport(asset.id);
      if (r.status === 'replaced') await onDisplayReplaced();
      else setError(r.problems.join(' ') || 'Retry did not finish');
      if (r.info) setInfo(r.info);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Retry failed');
    } finally {
      setBusy(null);
    }
  }

  const button = (label: string, onClick: () => void, primary = false, title?: string, off = false) => {
    const style = primary ? primaryButtonStyle : buttonStyle;
    return (
      <button type="button" style={busy || off ? disabledStyle(style) : style} onClick={onClick} disabled={busy !== null || off} title={title}>
        {busy === label ? 'Working…' : label}
      </button>
    );
  };

  // Which button, if any, is the next step: a finished JPEG waiting → use it;
  // working files changed → keep editing; otherwise (only prepared, or up to
  // date) nothing is highlighted.
  const jpegWaiting = info ? info.pending.some((f) => f.kind === 'jpeg') : false;
  const editing = info ? !jpegWaiting && info.pending.length > 0 && !preparedOnly(info) : false;
  const upToDate = info !== null && !info.displaysDiffer && info.pending.length === 0;

  return (
    <div style={sectionStyle}>
      <h4 style={{ margin: '0 0 8px', fontSize: '13px' }}>Edit Slide (SlideScan)</h4>
      {info?.displaysDiffer ? (
        <div style={{ ...warningBoxStyle, marginBottom: '8px' }}>
          <strong>SlideScan's display isn't the one shown here.</strong> Either a replacement didn't finish importing, or this photo was rotated in Tedography.{' '}
          Retry Import shows SlideScan's display,{' '}
          {info.slideScanDisplay.kind === 'render' ? "SlideScan's render" : <code>{fileName(info.slideScanDisplay.path)}</code>} — if you rotated the photo
          here, that undoes the rotation.
          <div style={{ marginTop: '6px' }}>{button('Retry import', () => void retry())}</div>
        </div>
      ) : null}
      {info && !info.displaysDiffer && info.pending.length ? (
        <EditInProgress info={info} stem={stem} busy={busy !== null} onDismiss={() => void dismissPending(info.pending[0]!.modified)} />
      ) : null}
      {upToDate ? (
        <p style={{ ...mutedStyle, margin: '0 0 6px' }}>
          ✓ Up to date — showing{' '}
          {info.slideScanDisplay.kind === 'render' ? "SlideScan's render" : <code>{fileName(info.slideScanDisplay.path)}</code>}. Nothing is waiting.
        </p>
      ) : null}
      <div style={rowStyle}>
        {hasPsd
          ? button('Continue Photoshop Edit', () => (info!.psds.length === 1 ? void continuePsd(info!.psds[0]!) : setPsdChoice(psdChoice ? null : info!.psds[0]!)), editing, 'Open your layered PSD')
          : null}
        {rawEdited || hasPsd
          ? button('Reopen RAW in Camera Raw', () => void editRaw(), editing && !hasPsd, 'Open the working ARW with your saved Camera Raw settings')
          : button('Edit RAW in Camera Raw', () => void editRaw(), editing, 'Open the working ARW, framed as SlideScan rendered it')}
        {button('Edit Render in Photoshop', () => void editRender(), false, "Quicker: start from SlideScan's render")}
        {button('Prepare RAW for Lightroom', () => void editLightroom())}
        {button('Prepare for PhotoBridge', () => void preparePhotoBridge(), false, 'Make the working ARW for ChatGPT to edit; opens nothing')}
        {button(
          'Use Finished Edit as Display…',
          () => setDialogOpen(true),
          jpegWaiting,
          upToDate ? 'Your latest finished JPEG is already the display. To go back to an earlier one, use Display History.' : undefined,
          upToDate,
        )}
        {button('Display History…', () => setHistoryOpen(true), false, 'Every display this slide has had; restore an earlier one')}
      </div>
      {psdChoice && info && info.psds.length > 1 ? (
        <div style={{ display: 'grid', gap: '4px', marginTop: '6px' }}>
          <span style={mutedStyle}>Which PSD?</span>
          {info.psds.map((p) => (
            <button key={p} type="button" style={{ ...buttonStyle, textAlign: 'left' }} onClick={() => { setPsdChoice(null); void continuePsd(p); }}>
              <span style={pathStyle}>{fileName(p)}</span>
            </button>
          ))}
        </div>
      ) : null}
      {!status.photoshop.available ? (
        <p style={{ ...mutedStyle, margin: '6px 0 0' }}>Photoshop isn't set up ({status.photoshop.problem}); files are shown in Finder instead.</p>
      ) : null}
      {infoError ? <div style={{ ...errorBoxStyle, marginTop: '6px' }}>{infoError}</div> : null}
      {error ? <div style={{ ...errorBoxStyle, marginTop: '6px' }}>{error}</div> : null}

      <SlideScanNextSteps content={nextSteps} onClose={() => setNextSteps(null)} />
      {historyOpen ? (
        <DisplayHistoryDialog
          asset={asset}
          onClose={() => {
            setHistoryOpen(false);
            void loadInfo();
          }}
          onReplaced={onDisplayReplaced}
        />
      ) : null}
      {dialogOpen ? (
        <UseFinishedEditDialog
          asset={asset}
          initialInfo={info}
          onClose={() => {
            setDialogOpen(false);
            void loadInfo();
          }}
          onReplaced={onDisplayReplaced}
        />
      ) : null}
    </div>
  );
}

/**
 * Edit in progress: files of the slide changed after its display was
 * registered, so an edit set aside isn't forgotten.
 */
function EditInProgress({ info, stem, busy, onDismiss }: { info: SlideScanEditInfo; stem: string; busy: boolean; onDismiss: () => void }): ReactElement {
  const newestJpeg = info.pending.find((f) => f.kind === 'jpeg');
  const newestWork = info.pending.find((f) => f.kind === 'work');
  const when = (iso: string) => new Date(iso).toLocaleString();
  const prepared = preparedOnly(info);
  return (
    <div style={{ ...warningBoxStyle, marginBottom: '8px' }}>
      <strong>{prepared ? 'Prepared, not edited yet.' : 'Edit in progress.'}</strong>{' '}
      {prepared ? (
        <>
          For PhotoBridge, tell ChatGPT <strong>Edit {stem}</strong>. Or edit the working copy yourself, in Camera Raw or Lightroom.
        </>
      ) : newestJpeg ? (
        <>
          <code>{fileName(newestJpeg.path)}</code> ({when(newestJpeg.modified)}) isn't the display yet → <strong>Use Finished Edit as Display…</strong>
        </>
      ) : newestWork ? (
        <>
          <code>{fileName(newestWork.path)}</code> changed {when(newestWork.modified)}, after the current display; no JPEG exported since.
        </>
      ) : null}{' '}
      <button
        type="button"
        onClick={onDismiss}
        disabled={busy}
        title="Nothing was edited (for example, Photoshop asked to save an unchanged file). The reminder comes back if a file changes again."
        style={{ border: 'none', background: 'none', padding: 0, color: '#1f5fbf', textDecoration: 'underline', cursor: busy ? 'default' : 'pointer', fontSize: '12px' }}
      >
        Dismiss
      </button>
      {info.pending.length > 1 ? (
        <details style={{ marginTop: '4px' }}>
          <summary style={{ cursor: 'pointer', fontSize: '12px' }}>All {info.pending.length} {prepared ? 'prepared' : 'changed'} files</summary>
          {info.pending.map((f) => (
            <div key={f.path} style={pathStyle}>
              {f.path} — {when(f.modified)}
            </div>
          ))}
        </details>
      ) : null}
    </div>
  );
}

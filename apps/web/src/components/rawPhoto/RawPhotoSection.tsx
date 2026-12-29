import { useCallback, useEffect, useState, type CSSProperties, type ReactElement } from 'react';
import type { MediaAsset, RawPhotoBridgeRequest, RawPhotoEditStart, RawPhotoInfo, RawPhotoVersion } from '@tedography/domain';
import { detachRawFile, getRawPhotoInfo, openRawPhotoMaster } from '../../api/rawPhotoApi';
import { SlideScanNextSteps, type NextStepsContent } from '../slideScan/SlideScanNextSteps';
import { buttonStyle, disabledStyle, errorBoxStyle, mutedStyle, pathStyle } from '../slideScan/slideScanStyles';
import { RawDisplayHistoryDialog } from './RawDisplayHistoryDialog';

interface RawPhotoSectionProps {
  asset: MediaAsset;
  /** The photo changed: reload it. */
  onChanged: () => Promise<void>;
}

const sectionStyle: CSSProperties = { borderTop: '1px solid #efefef', marginTop: '10px', paddingTop: '10px', display: 'grid', gap: '6px' };
const rowStyle: CSSProperties = { display: 'flex', flexWrap: 'wrap', gap: '6px' };

const MASTER_NOTE = 'PhotoBridge’s check of its own delivery will report that this Photoshop file has changed. That is expected after an edit by hand.';

/** How a finished edit gets back into Tedography. */
const finishingSteps = (filename: string | null, folder: string | null) => [
  <>
    Export a full-size sRGB JPEG as <code>{filename}</code> into <code>{folder}</code>.
  </>,
  'In the Edit Queue, click Import Edited Files. It replaces this photo’s display; the present one stays in Display History.'
];

function editStartedContent(started: RawPhotoEditStart, app: string): NextStepsContent {
  const finish = finishingSteps(started.returnFilename, started.returnPath);
  if (started.kind === 'raw') {
    return {
      title: 'Edit RAW File',
      summary: `A copy of the photo's RAW file is opening in ${app}'s Camera Raw.`,
      steps: ['Adjust it in Camera Raw, then click Open to continue in Photoshop.', 'To keep your layers, save a Photoshop file (PSD) beside the copy.', ...finish],
      copyPath: started.opened,
      note: started.hasSettings
        ? 'This copy has Camera Raw settings saved from earlier, so it opens with them. To start from the untouched picture, reset the settings in Camera Raw.'
        : undefined
    };
  }
  if (started.kind === 'master') {
    return {
      title: 'Edit This Version',
      summary: `This version's Photoshop file is opening in ${app}, with its layers.`,
      steps: ['Make your changes and save the file.', ...finish],
      copyPath: started.opened,
      note: MASTER_NOTE
    };
  }
  return {
    title: 'Edit This Version',
    summary: `A copy of this version is opening in ${app}. The version itself doesn't change.`,
    steps: ['Make your changes. To keep your layers, save a Photoshop file (PSD) beside the copy.', ...finish],
    copyPath: started.opened,
    note: 'This version is a finished picture, so its earlier adjustments can’t be undone one by one. To start over, use Edit RAW File on the original.'
  };
}

const preparedContent = (version: RawPhotoVersion, { request }: RawPhotoBridgeRequest): NextStepsContent => ({
  title: 'Prepare for PhotoBridge',
  summary: 'This version is ready. Give ChatGPT the request below.',
  steps: [
    'Open the PhotoBridge app, then paste the request into ChatGPT. Add what you want changed.',
    'Approve the finished picture in ChatGPT.',
    'In the Edit Queue, click Import Edited Files, then tell ChatGPT “Imported”. The result is added as a new version of this photo.'
  ],
  copyPath: request,
  copyLabel: 'Copy for ChatGPT',
  note:
    version.kind === 'original'
      ? 'ChatGPT starts from the untouched RAW file, without any earlier edit.'
      : version.masterPath
        ? 'ChatGPT continues with this version’s layers.'
        : 'If PhotoBridge made this version, ChatGPT continues from its settings. Otherwise it starts from the finished picture, so detail already lost in very bright or dark areas can’t come back.'
});

/** A photo with a Nikon RAW file, in the Inspector: its Photoshop file and its display history. */
export function RawPhotoSection({ asset, onChanged }: RawPhotoSectionProps): ReactElement {
  const [info, setInfo] = useState<RawPhotoInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [confirmDetach, setConfirmDetach] = useState(false);
  const [nextSteps, setNextSteps] = useState<NextStepsContent | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      setInfo(await getRawPhotoInfo(asset.id));
    } catch (e: unknown) {
      setInfo(null);
      setError(e instanceof Error ? e.message : 'The RAW file could not be read');
    }
  }, [asset.id]);

  useEffect(() => {
    void load();
  }, [load, asset.displayContentHash]);

  async function run(action: () => Promise<void>): Promise<void> {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'That did not work');
    } finally {
      setBusy(false);
    }
  }

  // The version now shown, when it has a master; otherwise the newest master.
  const master = info ? (info.versions.find((v) => v.current)?.masterPath ?? info.masters[0] ?? null) : null;
  const canOpen = Boolean(master && info?.photoshop.available);

  const openMaster = () =>
    run(async () => {
      if (!info || !master) return;
      const { opened } = await openRawPhotoMaster(asset.id, master);
      setNextSteps({
        title: 'Continue Photoshop Edit',
        summary: `The photo's Photoshop file is opening in ${info.photoshop.name}.`,
        steps: [
          'Make your changes and save the file.',
          ...finishingSteps(info.returnFilename, info.returnPath)
        ],
        copyPath: opened,
        note: MASTER_NOTE
      });
    });

  return (
    <section style={sectionStyle} aria-label="Nikon RAW">
      <div style={{ fontWeight: 600, fontSize: '13px' }}>Nikon RAW</div>
      {info ? (
        <div style={mutedStyle} title={info.rawPath}>
          <span style={pathStyle}>{info.rawFilename}</span> {info.attached ? 'is attached to this photo.' : 'is this photo’s original.'} The Edit Queue exports it,
          and importing the finished edit replaces this photo’s display.
        </div>
      ) : null}
      <div style={rowStyle}>
        <button type="button" style={info ? buttonStyle : disabledStyle(buttonStyle)} disabled={!info} onClick={() => setHistoryOpen(true)}>
          Display History…
        </button>
        <button
          type="button"
          style={canOpen && !busy ? buttonStyle : disabledStyle(buttonStyle)}
          disabled={!canOpen || busy}
          title={!info ? undefined : !master ? 'This photo has no Photoshop file yet' : (info.photoshop.problem ?? master)}
          onClick={() => void openMaster()}
        >
          Continue Photoshop Edit
        </button>
        {info?.canDetach && !confirmDetach ? (
          <button type="button" style={buttonStyle} disabled={busy} onClick={() => setConfirmDetach(true)}>
            Detach RAW File…
          </button>
        ) : null}
      </div>
      {confirmDetach && info ? (
        <div style={{ ...mutedStyle, display: 'grid', gap: '6px' }}>
          Detach {info.rawFilename}? The photo stays as it is, and the library’s copy of the RAW file goes to Trash.
          <div style={rowStyle}>
            <button
              type="button"
              style={buttonStyle}
              disabled={busy}
              onClick={() =>
                void run(async () => {
                  await detachRawFile(asset.id);
                  setConfirmDetach(false);
                  await onChanged();
                })
              }
            >
              Detach
            </button>
            <button type="button" style={buttonStyle} disabled={busy} onClick={() => setConfirmDetach(false)}>
              Cancel
            </button>
          </div>
        </div>
      ) : null}
      {error ? <div style={errorBoxStyle}>{error}</div> : null}
      {historyOpen && info ? (
        <RawDisplayHistoryDialog
          asset={asset}
          info={info}
          onClose={() => setHistoryOpen(false)}
          onRestored={async (next) => {
            setInfo(next);
            await onChanged();
          }}
          onEditStarted={(started) => {
            setHistoryOpen(false);
            setNextSteps(editStartedContent(started, info.photoshop.name));
            void load();
          }}
          onPrepared={(version, prepared) => {
            setHistoryOpen(false);
            setNextSteps(preparedContent(version, prepared));
            void load();
          }}
        />
      ) : null}
      <SlideScanNextSteps content={nextSteps} onClose={() => setNextSteps(null)} />
    </section>
  );
}

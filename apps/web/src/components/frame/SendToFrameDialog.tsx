import { useEffect, useRef, useState, type CSSProperties, type ReactElement } from 'react';
import {
  FRAME_SECONDS_PER_PHOTO,
  MediaType,
  type FrameSendJob,
  type FrameShowPhotoInput,
  type FrameShowSummary,
  type MediaAsset
} from '@tedography/domain';
import { getFrameSendJob, listFrameShows, playFrameShow, sendToFrame } from '../../api/frameApi';
import { frameCaptionDate } from '../../utilities/frameCaption';
import { describeFrameShow } from './frameShowSummary';

export interface SendToFrameDialogProps {
  // The photos to send, in playing order.
  assets: MediaAsset[];
  isSelection: boolean;
  suggestedName: string;
  placeFor: (asset: MediaAsset) => string | null;
  onClose: () => void;
}

interface FrameSettings {
  secondsPerPhoto: number;
  shuffle: boolean;
  captions: boolean;
  links: boolean;
}

/** How long “Sent” or “Playing” stays up before the dialog closes itself. */
const SENT_MESSAGE_MS = 3000;

const settingsStorageKey = 'tedography.frame.settings';
const defaultSettings: FrameSettings = { secondsPerPhoto: 30, shuffle: true, captions: false, links: false };

function loadSettings(): FrameSettings {
  try {
    const stored = JSON.parse(window.localStorage.getItem(settingsStorageKey) ?? '{}') as Partial<FrameSettings>;
    return {
      secondsPerPhoto:
        FRAME_SECONDS_PER_PHOTO.find((choice) => choice === stored.secondsPerPhoto) ?? defaultSettings.secondsPerPhoto,
      shuffle: stored.shuffle ?? defaultSettings.shuffle,
      captions: stored.captions ?? defaultSettings.captions,
      links: stored.links ?? defaultSettings.links
    };
  } catch {
    return defaultSettings;
  }
}

function saveSettings(settings: FrameSettings): void {
  try {
    window.localStorage.setItem(settingsStorageKey, JSON.stringify(settings));
  } catch {
    // The choices just aren't remembered.
  }
}

const photoCount = (count: number): string => `${count} photo${count === 1 ? '' : 's'}`;
const videoCount = (count: number): string => `${count} video${count === 1 ? '' : 's'}`;

// ─── Styles (mirrors ExportPhotosDialog.tsx) ─────────────────────────────────

const overlayStyle: CSSProperties = {
  position: 'fixed',
  inset: 0,
  backgroundColor: 'rgba(0,0,0,0.55)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '20px',
  zIndex: 1300
};

const dialogStyle: CSSProperties = {
  width: 'min(460px, 94vw)',
  borderRadius: '12px',
  border: '1px solid #d8d8d8',
  backgroundColor: '#fff',
  display: 'flex',
  flexDirection: 'column',
  overflow: 'hidden',
  maxHeight: '90vh'
};

const headerStyle: CSSProperties = { padding: '16px 18px 12px', borderBottom: '1px solid #ececec' };
const titleStyle: CSSProperties = { margin: 0, fontSize: '16px', fontWeight: 600, color: '#1f2937' };
const bodyStyle: CSSProperties = {
  padding: '16px 18px',
  display: 'flex',
  flexDirection: 'column',
  gap: '14px',
  overflowY: 'auto',
  fontSize: '13px',
  color: '#374151'
};
const fieldStyle: CSSProperties = { display: 'flex', flexDirection: 'column', gap: '4px', fontWeight: 500 };
const controlStyle: CSSProperties = {
  padding: '6px 8px',
  fontSize: '13px',
  borderRadius: '6px',
  border: '1px solid #d1d5db',
  backgroundColor: '#fff',
  color: '#1f2937'
};
const checkboxStyle: CSSProperties = { display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' };
const radioGroupStyle: CSSProperties = {
  margin: 0,
  padding: 0,
  border: 'none',
  display: 'flex',
  flexDirection: 'column',
  gap: '6px'
};
const showListStyle: CSSProperties = {
  maxHeight: '320px',
  overflowY: 'auto',
  border: '1px solid #e5e7eb',
  borderRadius: '8px'
};
const showRowStyle: CSSProperties = { display: 'flex', alignItems: 'center', gap: '10px', padding: '8px 12px', cursor: 'pointer' };
const hintStyle: CSSProperties = { fontSize: '12px', fontWeight: 400, color: '#6b7280' };
const footerStyle: CSSProperties = {
  padding: '12px 18px',
  borderTop: '1px solid #ececec',
  display: 'flex',
  justifyContent: 'flex-end',
  gap: '8px'
};
const buttonStyle: CSSProperties = {
  padding: '6px 14px',
  fontSize: '13px',
  borderRadius: '6px',
  border: '1px solid #d1d5db',
  backgroundColor: '#f9fafb',
  cursor: 'pointer',
  color: '#374151'
};
const primaryButtonStyle: CSSProperties = {
  ...buttonStyle,
  border: '1px solid #2563eb',
  backgroundColor: '#2563eb',
  color: '#fff',
  fontWeight: 500
};
const errorStyle: CSSProperties = {
  backgroundColor: '#fef2f2',
  border: '1px solid #fecaca',
  borderRadius: '8px',
  padding: '10px 12px',
  color: '#7f1d1d',
  overflowWrap: 'anywhere'
};

// ─── Component ───────────────────────────────────────────────────────────────

/** Sends a show to the Tedography Frame app, or plays one sent earlier. Mounted only while open. */
export function SendToFrameDialog({
  assets,
  isSelection,
  suggestedName,
  placeFor,
  onClose
}: SendToFrameDialogProps): ReactElement {
  const [name, setName] = useState(suggestedName);
  const [settings, setSettings] = useState(loadSettings);
  const [starting, setStarting] = useState(false);
  const [job, setJob] = useState<FrameSendJob | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [earlier, setEarlier] = useState(() => assets.every((asset) => asset.mediaType === MediaType.Video));
  // The shows already in the app; null until they're read.
  const [shows, setShows] = useState<FrameShowSummary[] | null>(null);
  const [chosenId, setChosenId] = useState<string | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);

  useEffect(() => {
    let current = true;
    listFrameShows()
      .then((found) => {
        if (current) setShows(found);
      })
      .catch((caught: unknown) => {
        if (current) setError(caught instanceof Error ? caught.message : String(caught));
      });
    return () => {
      current = false;
    };
  }, []);

  const photos = assets.filter((asset) => asset.mediaType !== MediaType.Video);
  const videos = assets.length - photos.length;
  const working = starting || job?.status === 'working';
  const nameIsTaken = shows?.some((show) => show.name.toLowerCase() === name.trim().toLowerCase()) ?? false;
  const chosen = shows?.find((show) => show.id === chosenId) ?? null;
  const canSend = !working && (earlier ? chosen !== null : name.trim().length > 0 && !nameIsTaken && photos.length > 0);

  // Follow the send until it ends. Each answer is a new object, which asks again.
  useEffect(() => {
    if (job?.status !== 'working') return;
    let current = true;
    const timer = window.setTimeout(() => {
      getFrameSendJob(job.id)
        .then((next) => {
          if (current) setJob(next);
        })
        .catch((caught: unknown) => {
          if (!current) return;
          setJob(null);
          setError(caught instanceof Error ? caught.message : String(caught));
        });
    }, 500);
    return () => {
      current = false;
      window.clearTimeout(timer);
    };
  }, [job]);

  // Once sent, close by itself. A message about a problem stays until it's closed.
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const sentCleanly = playing !== null || (job?.status === 'sent' && !job.problem);
  useEffect(() => {
    if (!sentCleanly) return;
    const timer = window.setTimeout(() => onCloseRef.current(), SENT_MESSAGE_MS);
    return () => window.clearTimeout(timer);
  }, [sentCleanly]);

  async function handlePlay(show: FrameShowSummary): Promise<void> {
    setStarting(true);
    setError(null);
    try {
      await playFrameShow(show.id);
      setPlaying(show.name);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught));
    } finally {
      setStarting(false);
    }
  }

  async function handleSend(): Promise<void> {
    setStarting(true);
    setError(null);
    setJob(null);
    saveSettings(settings);
    try {
      setJob(
        await sendToFrame({
          name: name.trim(),
          ...settings,
          photos: assets.map((asset): FrameShowPhotoInput => {
            const date = frameCaptionDate(asset);
            const place = placeFor(asset);
            return { assetId: asset.id, ...(date ? { date } : {}), ...(place ? { place } : {}) };
          })
        })
      );
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught));
    } finally {
      setStarting(false);
    }
  }

  function renderSent(sent: FrameSendJob): ReactElement {
    const skipped =
      sent.skippedVideos > 0
        ? ` Skipped ${videoCount(sent.skippedVideos)}; the frame shows only photos.`
        : '';
    return (
      <>
        <div role="status">
          {sent.problem ? 'Saved' : 'Sent'} “{sent.name}” with {photoCount(sent.total)}.{skipped}
        </div>
        {sent.problem ? <div style={errorStyle}>{sent.problem}</div> : null}
      </>
    );
  }

  function renderChoice(): ReactElement {
    return (
      <fieldset style={radioGroupStyle} disabled={working}>
        <label style={checkboxStyle}>
          <input type="radio" name="frame-show" checked={!earlier} onChange={() => setEarlier(false)} />
          New show
        </label>
        <label style={checkboxStyle}>
          <input type="radio" name="frame-show" checked={earlier} onChange={() => setEarlier(true)} />
          Play an earlier show
        </label>
      </fieldset>
    );
  }

  function renderEarlier(): ReactElement {
    if (shows === null) return <div>{error ? null : 'Loading…'}</div>;
    if (shows.length === 0) return <div>There are no earlier shows.</div>;
    return (
      <div role="radiogroup" aria-label="Earlier shows" style={showListStyle}>
        {shows.map((show) => (
          <label
            key={show.id}
            style={{ ...showRowStyle, backgroundColor: show.id === chosenId ? '#eff6ff' : undefined }}
            onDoubleClick={() => {
              if (!working) void handlePlay(show);
            }}
          >
            <input
              type="radio"
              name="frame-earlier"
              checked={show.id === chosenId}
              disabled={working}
              onChange={() => setChosenId(show.id)}
            />
            <span style={{ minWidth: 0 }}>
              <span style={{ display: 'block', fontWeight: 500, overflowWrap: 'anywhere' }}>{show.name}</span>
              <span style={hintStyle}>{describeFrameShow(show)}</span>
            </span>
          </label>
        ))}
      </div>
    );
  }

  function renderNew(): ReactElement {
    return (
      <>
        <div>
          {photoCount(photos.length)} from {isSelection ? 'your selection' : 'the current view'}
          {videos > 0 ? `. Skipping ${videoCount(videos)}; the frame shows only photos.` : '.'}
        </div>
        <label style={fieldStyle}>
          Show name
          <input
            type="text"
            style={controlStyle}
            value={name}
            maxLength={200}
            autoFocus
            disabled={working}
            onChange={(event) => setName(event.target.value)}
          />
          {nameIsTaken && !working ? <span style={{ ...hintStyle, color: '#b91c1c' }}>There’s already a show with this name.</span> : null}
        </label>
        <label style={fieldStyle}>
          Time per photo
          <select
            style={controlStyle}
            value={settings.secondsPerPhoto}
            disabled={working}
            onChange={(event) => setSettings({ ...settings, secondsPerPhoto: Number(event.target.value) })}
          >
            {FRAME_SECONDS_PER_PHOTO.map((seconds) => (
              <option key={seconds} value={seconds}>
                {seconds} second{seconds === 1 ? '' : 's'}
              </option>
            ))}
          </select>
        </label>
        <label style={checkboxStyle}>
          <input
            type="checkbox"
            checked={settings.shuffle}
            disabled={working}
            onChange={(event) => setSettings({ ...settings, shuffle: event.target.checked })}
          />
          Shuffle
        </label>
        <div>
          <label style={checkboxStyle}>
            <input
              type="checkbox"
              checked={settings.captions}
              disabled={working}
              onChange={(event) => setSettings({ ...settings, captions: event.target.checked })}
            />
            Show captions (date and place)
          </label>
          <span style={hintStyle}>You can turn them on or off in Tedography Frame while the show plays.</span>
        </div>
        <fieldset style={radioGroupStyle} disabled={working}>
          <legend style={{ padding: 0, marginBottom: '6px', fontWeight: 500 }}>Photos</legend>
          <label style={checkboxStyle}>
            <input
              type="radio"
              name="frame-photos"
              checked={!settings.links}
              onChange={() => setSettings({ ...settings, links: false })}
            />
            Send copies
          </label>
          <label style={checkboxStyle}>
            <input
              type="radio"
              name="frame-photos"
              checked={settings.links}
              onChange={() => setSettings({ ...settings, links: true })}
            />
            Send links
          </label>
          <span style={hintStyle}>
            {settings.links
              ? 'Uses almost no space, but the photo drive has to stay connected. If you edit, move or trash a photo, delete the show and send it again: until then it may look out of date or be missing.'
              : 'The show plays without the photo drive, and later changes to your photos don’t affect it. Uses about 2 MB per photo.'}
          </span>
        </fieldset>
        {working ? (
          <div role="status">
            <progress
              style={{ width: '100%' }}
              aria-label={settings.links ? 'Photos linked' : 'Photos copied'}
              value={job?.done ?? 0}
              max={Math.max(1, job?.total ?? photos.length)}
            />
            {settings.links ? 'Linking' : 'Copying'} photos: {job?.done ?? 0} of {job?.total ?? photos.length}. You can close this window; the show
            is still sent.
          </div>
        ) : null}
      </>
    );
  }

  function renderForm(): ReactElement {
    const problem = error ?? (job?.status === 'failed' ? job.problem : null);
    return (
      <>
        {renderChoice()}
        {problem ? <div style={errorStyle} role="alert">{problem}</div> : null}
        {earlier ? renderEarlier() : renderNew()}
      </>
    );
  }

  const sent = job?.status === 'sent' ? job : null;
  const finished = sent !== null || playing !== null;

  return (
    <div style={overlayStyle}>
      <form
        data-dialog-box
        role="dialog"
        aria-label="Send to Frame"
        style={dialogStyle}
        onSubmit={(event) => {
          event.preventDefault();
          if (!canSend) return;
          if (!earlier) void handleSend();
          else if (chosen) void handlePlay(chosen);
        }}
      >
        <div data-dialog-handle style={headerStyle}>
          <h2 style={titleStyle}>Send to Frame</h2>
        </div>
        <div style={bodyStyle}>
          {sent ? renderSent(sent) : playing ? <div role="status">Playing “{playing}” in Tedography Frame.</div> : renderForm()}
        </div>
        <div style={footerStyle}>
          <button type="button" style={buttonStyle} onClick={onClose}>
            {finished || working ? 'Close' : 'Cancel'}
          </button>
          {finished ? null : (
            <button
              type="submit"
              style={canSend ? primaryButtonStyle : { ...primaryButtonStyle, opacity: 0.5, cursor: 'default' }}
              disabled={!canSend}
            >
              {earlier ? 'Play' : 'Send'}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}

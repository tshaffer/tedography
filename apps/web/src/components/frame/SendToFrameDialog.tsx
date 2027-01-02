import { useEffect, useState, type ReactElement } from 'react';
import {
  FRAME_SECONDS_PER_PHOTO,
  MediaType,
  type FrameSendJob,
  type FrameShowSummary,
  type MediaAsset
} from '@tedography/domain';
import { listFrameShows, playFrameShow, sendToFrame } from '../../api/frameApi';
import { framePhotoInput } from '../../utilities/frameCaption';
import {
  bodyStyle,
  buttonStyle,
  checkboxStyle,
  controlStyle,
  dialogStyle,
  errorStyle,
  fieldStyle,
  footerStyle,
  headerStyle,
  hintStyle,
  overlayStyle,
  primaryButtonStyle,
  radioGroupStyle,
  titleStyle
} from './frameDialogStyles';
import { FrameShowList } from './FrameShowList';
import { photoCount, videoCount } from './frameShowSummary';
import { useCloseAfter, useFrameJob } from './useFrameJob';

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
  const [error, setError] = useState<string | null>(null);
  const [job, setJob] = useFrameJob(setError);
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

  // Once sent, close by itself. A message about a problem stays until it's closed.
  useCloseAfter(playing !== null || (job?.status === 'sent' && !job.problem), onClose);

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
          photos: assets.map((asset) => framePhotoInput(asset, placeFor(asset)))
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
      <FrameShowList
        shows={shows}
        label="Earlier shows"
        chosenId={chosenId}
        disabled={working}
        onChoose={setChosenId}
        onOpen={(show) => void handlePlay(show)}
      />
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
              ? 'Uses almost no space, but the photo drive has to stay connected. After you edit or move photos, refresh the show in Frame Shows: until then they may look out of date or be missing.'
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

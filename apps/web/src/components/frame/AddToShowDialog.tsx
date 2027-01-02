import { useEffect, useState, type ReactElement } from 'react';
import { MediaType, type FrameSendJob, type FrameShowSummary, type MediaAsset } from '@tedography/domain';
import { addToFrameShow, listFrameShows } from '../../api/frameApi';
import { framePhotoInput } from '../../utilities/frameCaption';
import {
  bodyStyle,
  buttonStyle,
  dialogStyle,
  errorStyle,
  footerStyle,
  headerStyle,
  overlayStyle,
  primaryButtonStyle,
  titleStyle
} from './frameDialogStyles';
import { FrameShowList } from './FrameShowList';
import { photoCount, videoCount } from './frameShowSummary';
import { useCloseAfter, useFrameJob } from './useFrameJob';

/** Adds the selected photos to the end of a show. Mounted only while open. */
export function AddToShowDialog({
  assets,
  placeFor,
  onClose
}: {
  assets: MediaAsset[];
  placeFor: (asset: MediaAsset) => string | null;
  onClose: () => void;
}): ReactElement {
  const [shows, setShows] = useState<FrameShowSummary[] | null>(null);
  const [chosenId, setChosenId] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [job, setJob] = useFrameJob(setError);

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

  const videos = assets.filter((asset) => asset.mediaType === MediaType.Video).length;
  const photos = assets.length - videos;
  const working = starting || job?.status === 'working';
  const added = job?.status === 'sent' ? job : null;
  const canAdd = !working && chosenId !== null && photos > 0;
  const problem = error ?? (job?.status === 'failed' ? job.problem : null);

  useCloseAfter(added !== null, onClose);

  async function handleAdd(showId: string): Promise<void> {
    setStarting(true);
    setError(null);
    setJob(null);
    try {
      setJob(await addToFrameShow(showId, assets.map((asset) => framePhotoInput(asset, placeFor(asset)))));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught));
    } finally {
      setStarting(false);
    }
  }

  return (
    <div style={overlayStyle}>
      <form
        data-dialog-box
        role="dialog"
        aria-label="Add to Show"
        style={dialogStyle}
        onSubmit={(event) => {
          event.preventDefault();
          if (canAdd) void handleAdd(chosenId);
        }}
      >
        <div data-dialog-handle style={headerStyle}>
          <h2 style={titleStyle}>Add to Show</h2>
        </div>
        <div style={bodyStyle}>
          {added ? (
            <div role="status">{describeAdded(added, photos)}</div>
          ) : (
            <>
              <div>
                {photoCount(photos)} selected
                {videos > 0 ? `. Skipping ${videoCount(videos)}; the frame shows only photos.` : '.'}
              </div>
              {problem ? <div style={errorStyle} role="alert">{problem}</div> : null}
              {shows === null ? (
                error ? null : <div>Loading…</div>
              ) : shows.length === 0 ? (
                <div>There are no shows yet. Use Send to Frame to make one.</div>
              ) : (
                <FrameShowList
                  shows={shows}
                  label="Shows"
                  chosenId={chosenId}
                  disabled={working}
                  onChoose={setChosenId}
                  onOpen={(show) => {
                    if (photos > 0) void handleAdd(show.id);
                  }}
                />
              )}
              {working ? <div role="status">Adding photos… You can close this window; they’re still added.</div> : null}
            </>
          )}
        </div>
        <div style={footerStyle}>
          <button type="button" style={buttonStyle} onClick={onClose}>
            {added || working ? 'Close' : 'Cancel'}
          </button>
          {added ? null : (
            <button
              type="submit"
              style={canAdd ? primaryButtonStyle : { ...primaryButtonStyle, opacity: 0.5, cursor: 'default' }}
              disabled={!canAdd}
            >
              Add
            </button>
          )}
        </div>
      </form>
    </div>
  );
}

function describeAdded(job: FrameSendJob, photos: number): string {
  const already = job.skippedDuplicates;
  if (already === 0) return `Added ${photoCount(photos)} to “${job.name}”.`;
  if (already === photos) return `Nothing to add: ${photos === 1 ? 'the photo is' : 'the photos are'} already in “${job.name}”.`;
  return `Added ${photoCount(photos - already)} to “${job.name}”. Skipped ${already} already in it.`;
}

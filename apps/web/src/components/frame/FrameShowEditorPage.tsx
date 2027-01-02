import { useCallback, useEffect, useRef, useState, type CSSProperties, type DragEvent, type KeyboardEvent, type ReactElement } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { FrameShowDetail } from '@tedography/domain';
import { listAlbumTreeNodes } from '../../api/albumTreeApi';
import { editFrameShow, getFrameShow, getFrameShowAssets, getFrameThumbnailUrl } from '../../api/frameApi';
import { framePhotoInput } from '../../utilities/frameCaption';
import { loadGlobalLocationDisplayMode, resolveAssetLocation } from '../../utilities/locationDisplay';
import { TedographyPageShell } from '../shared/TedographyPageShell';
import {
  draftOf,
  editFrom,
  isChanged,
  movePhotos,
  nudgePhotos,
  selectPhotos,
  type DraftPhoto,
  type FrameShowDraft
} from '../../utilities/frameShowDraft';
import { photoCount } from './frameShowSummary';
import { buttonStyle, errorStyle, hintStyle, noticeStyle, panelStyle, primaryButtonStyle } from './framePageStyles';
import { useFrameJob } from './useFrameJob';

const barStyle: CSSProperties = {
  position: 'sticky',
  top: 0,
  zIndex: 1,
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: '8px',
  padding: '10px 0',
  backgroundColor: '#fff',
  borderBottom: '1px solid #ececec'
};
const gridStyle: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
  gap: '12px',
  padding: '14px 0',
  userSelect: 'none'
};
const tileStyle: CSSProperties = {
  position: 'relative',
  padding: '6px',
  border: '2px solid transparent',
  borderRadius: '8px',
  backgroundColor: '#f3f4f6',
  font: 'inherit',
  color: 'inherit',
  textAlign: 'left',
  cursor: 'pointer'
};
const pictureStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: '100%',
  height: '120px',
  objectFit: 'contain',
  color: '#991b1b',
  pointerEvents: 'none'
};
const captionStyle: CSSProperties = {
  ...hintStyle,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap'
};
const badgeStyle: CSSProperties = {
  position: 'absolute',
  top: '8px',
  right: '8px',
  padding: '2px 7px',
  borderRadius: '9px',
  fontSize: '11px',
  fontWeight: 600,
  backgroundColor: '#1d4ed8',
  color: '#fff'
};
const optionStyle: CSSProperties = { display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' };

const messageOf = (caught: unknown): string => (caught instanceof Error ? caught.message : String(caught));

/** Reorders, removes and refreshes a show's photos. Nothing changes until Save. */
export function FrameShowEditorPage(): ReactElement {
  const showId = useParams().showId ?? '';
  const [show, setShow] = useState<FrameShowDetail | null>(null);
  const [draft, setDraft] = useState<FrameShowDraft | null>(null);
  const [selected, setSelected] = useState<ReadonlySet<number>>(new Set());
  const [anchor, setAnchor] = useState<number | null>(null);
  // Where dragged photos would go; null when none are being dragged. The ref is never behind,
  // however fast the drag; the state draws the marker.
  const dropPlaceRef = useRef<number | null>(null);
  const [dropPlace, drawDropPlace] = useState<number | null>(null);
  const setDropPlace = (place: number | null): void => {
    dropPlaceRef.current = place;
    drawDropPlace(place);
  };
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [job, setJob] = useFrameJob(setError);

  const load = useCallback(async () => {
    const found = await getFrameShow(showId);
    setShow(found);
    setDraft(draftOf(found));
    setSelected(new Set());
    setAnchor(null);
  }, [showId]);

  useEffect(() => {
    load().catch((caught: unknown) => setError(messageOf(caught)));
  }, [load]);

  const working = busy || job?.status === 'working';
  const changed = show !== null && draft !== null && isChanged(show, draft);

  // When a save ends, show what was saved. After a failure, the changes stay to try again.
  const handledJob = useRef<string | null>(null);
  useEffect(() => {
    if (!job || job.status === 'working' || handledJob.current === job.id) return;
    handledJob.current = job.id;
    if (job.status === 'failed') {
      setError(job.problem);
      return;
    }
    setNotice('Saved. If the show is playing, it changes at the next screen.');
    load().catch((caught: unknown) => setError(messageOf(caught)));
  }, [job, load]);

  // Ask before leaving with unsaved changes, by a link or by closing the page.
  useEffect(() => {
    if (!changed) return;
    const beforeUnload = (event: BeforeUnloadEvent): void => event.preventDefault();
    const click = (event: MouseEvent): void => {
      if (!(event.target instanceof Element) || !event.target.closest('a[href]')) return;
      if (window.confirm('Leave without saving your changes to this show?')) return;
      event.preventDefault();
      event.stopPropagation();
    };
    window.addEventListener('beforeunload', beforeUnload);
    document.addEventListener('click', click, true);
    return () => {
      window.removeEventListener('beforeunload', beforeUnload);
      document.removeEventListener('click', click, true);
    };
  }, [changed]);

  function change(photos: DraftPhoto[]): void {
    setNotice(null);
    setDraft((current) => (current ? { ...current, photos } : current));
  }

  function remove(): void {
    if (!draft || working || selected.size === 0) return;
    change(draft.photos.filter((photo) => !selected.has(photo.index)));
    setSelected(new Set());
  }

  /** Marks the selected photos, or all of them, to be brought up to date on Save. */
  async function refresh(): Promise<void> {
    if (!show || !draft) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const [assets, albums] = await Promise.all([getFrameShowAssets(showId), listAlbumTreeNodes()]);
      const assetsById = new Map(assets.map((asset) => [asset.id, asset]));
      const albumsById = new Map(albums.map((album) => [album.id, album]));
      const mode = loadGlobalLocationDisplayMode();
      let old = 0;
      let gone = 0;
      let refreshed = 0;
      const photos = draft.photos.map((photo): DraftPhoto => {
        if (selected.size > 0 && !selected.has(photo.index)) return photo;
        const assetId = show.photos[photo.index]!.assetId;
        const asset = assetId ? assetsById.get(assetId) : undefined;
        if (!asset) {
          if (assetId) gone += 1;
          else old += 1;
          return photo;
        }
        refreshed += 1;
        return { ...photo, refresh: framePhotoInput(asset, resolveAssetLocation(asset, albumsById, null, mode).text) };
      });
      change(photos);
      setNotice(
        [
          refreshed > 0 ? `${photoCount(refreshed)} will be refreshed when you save.` : 'Nothing to refresh.',
          ...(old > 0 ? [`${photoCount(old)} can’t be matched to Tedography. To update, remove and add again.`] : []),
          ...(gone > 0 ? [`${photoCount(gone)} ${gone === 1 ? 'is' : 'are'} no longer in Tedography.`] : [])
        ].join(' ')
      );
    } catch (caught) {
      setError(messageOf(caught));
    } finally {
      setBusy(false);
    }
  }

  async function save(): Promise<void> {
    if (!show || !draft) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      setJob(await editFrameShow(showId, editFrom(show, draft)));
    } catch (caught) {
      setError(messageOf(caught));
    } finally {
      setBusy(false);
    }
  }

  function keyDown(event: KeyboardEvent): void {
    if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      remove();
    } else if (event.key === 'a' && (event.metaKey || event.ctrlKey) && draft) {
      event.preventDefault();
      setSelected(new Set(draft.photos.map((photo) => photo.index)));
    } else if (event.key === 'Escape') {
      setSelected(new Set());
    }
  }

  function dragOver(event: DragEvent, place: number): void {
    if (dropPlaceRef.current === null) return; // Something dragged from elsewhere.
    event.preventDefault();
    const box = event.currentTarget.getBoundingClientRect();
    setDropPlace(event.clientX < box.left + box.width / 2 ? place : place + 1);
  }

  function renderTile({ index, refresh: refreshing }: DraftPhoto, place: number, { version, photos }: FrameShowDetail): ReactElement {
    const photo = photos[index]!;
    const { date, place: where } = refreshing ?? photo;
    const caption = [date, where].filter(Boolean).join(' · ');
    return (
      <button
        key={index}
        type="button"
        draggable={!working}
        aria-pressed={selected.has(index)}
        aria-label={`Photo ${place + 1}${caption ? `, ${caption}` : ''}${photo.missing ? ', missing' : ''}`}
        title={caption || undefined}
        style={{
          ...tileStyle,
          borderColor: selected.has(index) ? '#2563eb' : 'transparent',
          boxShadow:
            dropPlace === place
              ? '-9px 0 0 -5px #2563eb'
              : dropPlace === place + 1 && place === (draft?.photos.length ?? 0) - 1
                ? '9px 0 0 -5px #2563eb'
                : undefined
        }}
        onClick={(event) => {
          const keys = { toggle: event.metaKey || event.ctrlKey, range: event.shiftKey };
          if (draft) setSelected(selectPhotos(draft.photos, selected, anchor, index, keys));
          if (!event.shiftKey) setAnchor(index);
        }}
        onDragStart={(event) => {
          event.dataTransfer.effectAllowed = 'move';
          event.dataTransfer.setData('text/plain', '');
          if (!selected.has(index)) setSelected(new Set([index]));
          setDropPlace(place);
        }}
        onDragEnter={(event) => dragOver(event, place)}
        onDragOver={(event) => dragOver(event, place)}
        onDragEnd={() => setDropPlace(null)}
      >
        {photo.missing ? (
          <span style={pictureStyle}>Missing</span>
        ) : (
          <img src={getFrameThumbnailUrl(showId, version, index)} alt="" loading="lazy" draggable={false} style={pictureStyle} />
        )}
        <span style={{ display: 'block', marginTop: '4px', fontWeight: 600 }}>{place + 1}</span>
        <span style={{ ...captionStyle, display: 'block' }}>{caption || '\u00a0'}</span>
        {refreshing ? <span style={badgeStyle}>Refresh</span> : null}
      </button>
    );
  }

  function renderEditor(current: FrameShowDetail, { photos, links }: FrameShowDraft): ReactElement {
    const missing = photos.filter((photo) => current.photos[photo.index]!.missing && !photo.refresh).length;
    const stayCopies = links ? photos.filter(({ index }) => !current.photos[index]!.link && !current.photos[index]!.assetId).length : 0;
    const canLink = current.links || current.photos.some((photo) => photo.assetId);
    const canSave = changed && !working && photos.length > 0;
    const button = (label: string, action: () => void, enabled: boolean): ReactElement => (
      <button type="button" style={enabled ? buttonStyle : { ...buttonStyle, opacity: 0.5, cursor: 'default' }} disabled={!enabled} onClick={action}>
        {label}
      </button>
    );
    const some = selected.size > 0 && !working;
    return (
      <>
        <p style={{ ...hintStyle, margin: '0 0 10px' }}>
          Drag photos to reorder them. Hold Shift or ⌘ to select several. To add photos, select them in the Library, then choose ⋯ → Add to Show…
          {current.shuffle ? ' This show is shuffled, so the order here doesn’t affect it.' : ''}
        </p>
        <div role="radiogroup" aria-label="Photos" style={{ display: 'flex', gap: '16px', marginBottom: '4px' }}>
          {[false, true].map((choice) => (
            <label key={String(choice)} style={optionStyle}>
              <input
                type="radio"
                name="frame-links"
                checked={links === choice}
                disabled={working || (choice && !canLink)}
                onChange={() => {
                  setNotice(null);
                  setDraft({ photos, links: choice });
                }}
              />
              {choice ? 'Links to your photos' : 'Copies of your photos'}
            </label>
          ))}
        </div>
        {!canLink || stayCopies > 0 ? (
          <p style={{ ...hintStyle, margin: '0 0 4px' }}>
            {!canLink
              ? 'These copies were made before January 2027 and can’t be matched to Tedography, so they can’t become links.'
              : `${photoCount(stayCopies)} can’t be matched to Tedography and will stay ${stayCopies === 1 ? 'a copy' : 'copies'}.`}
          </p>
        ) : null}
        <div style={barStyle}>
          {button('Remove', remove, some)}
          {button('Earlier', () => change(nudgePhotos(photos, selected, false)), some)}
          {button('Later', () => change(nudgePhotos(photos, selected, true)), some)}
          {button('To Start', () => change(movePhotos(photos, selected, 0)), some)}
          {button('To End', () => change(movePhotos(photos, selected, photos.length)), some)}
          {button(selected.size > 0 ? `Refresh ${selected.size}` : 'Refresh All', () => void refresh(), !working && photos.length > 0)}
          <span style={{ flex: 1, color: '#6b7280' }}>
            {selected.size > 0 ? `${selected.size} of ${photoCount(photos.length)} selected` : photoCount(photos.length)}
          </span>
          {button('Undo Changes', () => {
            setDraft(draftOf(current));
            setSelected(new Set());
            setNotice(null);
            setError(null);
          }, changed && !working)}
          <button
            type="button"
            style={canSave ? primaryButtonStyle : { ...primaryButtonStyle, opacity: 0.5, cursor: 'default' }}
            disabled={!canSave}
            onClick={() => void save()}
          >
            Save
          </button>
        </div>
        {job?.status === 'working' ? (
          <p role="status">Saving{job.total > 0 ? `: ${job.done} of ${photoCount(job.total)} copied` : ''}…</p>
        ) : null}
        {missing > 0 ? (
          <p style={{ color: '#991b1b' }}>
            {photoCount(missing)} {missing === 1 ? 'is' : 'are'} missing. If the photo drive is connected, refresh to find {missing === 1 ? 'it' : 'them'}.
          </p>
        ) : null}
        {photos.length === 0 ? (
          <p>A show needs at least one photo. To remove the show, delete it in Frame Shows.</p>
        ) : (
          <div
            style={gridStyle}
            onKeyDown={keyDown}
            onDragOver={(event) => {
              if (dropPlaceRef.current !== null) event.preventDefault();
            }}
            onDrop={(event) => {
              event.preventDefault();
              if (dropPlaceRef.current !== null) change(movePhotos(photos, selected, dropPlaceRef.current));
              setDropPlace(null);
            }}
          >
            {photos.map((photo, place) => renderTile(photo, place, current))}
          </div>
        )}
      </>
    );
  }

  return (
    <TedographyPageShell activeArea="Frame Shows">
      <section style={{ ...panelStyle, maxWidth: '1300px' }}>
        <Link to="/frame-shows" style={{ color: '#2563eb', textDecoration: 'none' }}>← Frame Shows</Link>
        <h1 style={{ margin: '8px 0 6px', fontSize: '18px', overflowWrap: 'anywhere' }}>{show?.name ?? 'Show'}</h1>
        {error ? <div style={errorStyle} role="alert">{error}</div> : null}
        {notice ? <div style={noticeStyle} role="status">{notice}</div> : null}
        {show && draft ? renderEditor(show, draft) : error ? null : <p>Loading…</p>}
      </section>
    </TedographyPageShell>
  );
}

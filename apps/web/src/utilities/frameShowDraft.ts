import type { FrameShowDetail, FrameShowEdit, FrameShowPhotoInput } from '@tedography/domain';

/** A photo in the show editor: its place in the saved show, and what to get from Tedography if it's being refreshed. */
export interface DraftPhoto {
  index: number;
  refresh: FrameShowPhotoInput | null;
}

export interface FrameShowDraft {
  links: boolean;
  photos: DraftPhoto[];
}

export function draftOf(show: FrameShowDetail): FrameShowDraft {
  return { links: show.links, photos: show.photos.map((_, index) => ({ index, refresh: null })) };
}

export function isChanged(show: FrameShowDetail, draft: FrameShowDraft): boolean {
  return (
    draft.links !== show.links ||
    draft.photos.length !== show.photos.length ||
    draft.photos.some((photo, place) => photo.index !== place || photo.refresh !== null)
  );
}

export function editFrom(show: FrameShowDetail, draft: FrameShowDraft): FrameShowEdit {
  return { version: show.version, links: draft.links, photos: draft.photos.map((photo) => photo.refresh ?? photo.index) };
}

/** Puts the selected photos together, in their order, before the one now at `place` (or at the end). */
export function movePhotos(photos: DraftPhoto[], selected: ReadonlySet<number>, place: number): DraftPhoto[] {
  const rest = (part: DraftPhoto[]): DraftPhoto[] => part.filter((photo) => !selected.has(photo.index));
  return [
    ...rest(photos.slice(0, place)),
    ...photos.filter((photo) => selected.has(photo.index)),
    ...rest(photos.slice(place))
  ];
}

/** Moves the selected photos together past one that isn't selected. */
export function nudgePhotos(photos: DraftPhoto[], selected: ReadonlySet<number>, later: boolean): DraftPhoto[] {
  const places = photos.flatMap((photo, place) => (selected.has(photo.index) ? [place] : []));
  const first = places[0];
  const last = places.at(-1);
  if (first === undefined || last === undefined) return photos;
  return movePhotos(photos, selected, later ? Math.min(photos.length, last + 2) : Math.max(0, first - 1));
}

/** The selection after a click: that photo alone, with Cmd added or taken away, or with Shift everything from `anchor`. */
export function selectPhotos(
  photos: DraftPhoto[],
  selected: ReadonlySet<number>,
  anchor: number | null,
  clicked: number,
  keys: { toggle: boolean; range: boolean }
): Set<number> {
  if (keys.range) {
    const ends = [anchor, clicked].map((index) => photos.findIndex((photo) => photo.index === index));
    if (!ends.includes(-1)) {
      const range = photos.slice(Math.min(...ends), Math.max(...ends) + 1).map((photo) => photo.index);
      return new Set(keys.toggle ? [...selected, ...range] : range);
    }
  }
  if (!keys.toggle) return new Set([clicked]);
  const next = new Set(selected);
  if (!next.delete(clicked)) next.add(clicked);
  return next;
}

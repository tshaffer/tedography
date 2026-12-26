import type { MoveFilesItem, MoveFilesStatus } from '@tedography/domain';

const HEADINGS: Array<[MoveFilesStatus, (n: number) => string]> = [
  ['error', (n) => `${n} couldn't be moved`],
  ['nameTaken', (n) => `${n} ${n === 1 ? 'has a name that is' : 'have names that are'} already taken there`],
  ['identical', (n) => `${n} already ${n === 1 ? 'has' : 'have'} an identical copy there`],
  ['heldBack', (n) => `${n} kept with ${n === 1 ? 'its' : 'their'} original or edited copy`],
  ['editing', (n) => `${n} ${n === 1 ? 'is' : 'are'} being edited`],
  ['slide', (n) => `${n} scanned ${n === 1 ? 'slide' : 'slides'}, which can't be moved`],
  ['missing', (n) => `${n} with a missing file`],
  ['alreadyThere', (n) => `${n} already in this folder`]
];

/** The photos that stay where they are, grouped by reason. */
export function stayingGroups(items: MoveFilesItem[]): Array<{ status: MoveFilesStatus; heading: string; items: MoveFilesItem[] }> {
  return HEADINGS.flatMap(([status, heading]) => {
    const group = items.filter((i) => i.status === status);
    return group.length > 0 ? [{ status, heading: heading(group.length), items: group }] : [];
  });
}

const photos = (n: number): string => `${n} photo${n === 1 ? '' : 's'}`;

/** "12 photos will move, with 3 other files." */
export function movingLine(items: MoveFilesItem[], status: 'ready' | 'moved'): string {
  const moving = items.filter((i) => i.status === status);
  const others = moving.reduce((sum, i) => sum + i.files.length - 1, 0);
  const added = moving.filter((i) => i.added).length;
  const verb = status === 'ready' ? 'will move' : 'moved';
  const extra = [
    ...(added > 0 ? [`including ${added} edited ${added === 1 ? 'copy or original' : 'copies or originals'} you didn't select`] : []),
    ...(others > 0 ? [`with ${others} other file${others === 1 ? '' : 's'} belonging to ${moving.length === 1 ? 'it' : 'them'}`] : [])
  ];
  return `${photos(moving.length)} ${verb}${extra.length > 0 ? `, ${extra.join(', ')}` : ''}.`;
}

/** Joins a new folder's name to the one being looked at. */
export const joinFolder = (parent: string, name: string): string => [parent, name.trim()].filter(Boolean).join('/');

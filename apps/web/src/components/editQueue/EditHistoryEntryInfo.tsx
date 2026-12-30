import type { CSSProperties, ReactElement } from 'react';
import { SHOW_EDIT_TYPE } from '../../utilities/editTypeVisibility';
import { EDIT_TYPE_LABELS } from '@tedography/domain';
import type { EditHistoryEntryWithNavigation } from '../../api/editHistoryApi.js';

// Details shared by the Edit History and archive views, matching what
// Find in Queue & History shows for the same photo.

const lineStyle: CSSProperties = { color: '#6b7280', fontSize: '11px', overflowWrap: 'anywhere', userSelect: 'text' };

const queueChipStyle: CSSProperties = {
  alignSelf: 'flex-start', fontSize: '11px', fontWeight: 600, color: '#7e22ce',
  backgroundColor: '#f3e8ff', borderRadius: '10px', padding: '1px 8px', overflowWrap: 'anywhere',
};

function formatDay(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

/** "manual edit" / "AI edit"; null for entries recorded before the method was kept. */
export function editMethodLabel(entry: EditHistoryEntryWithNavigation): string | null {
  return entry.editMethod === 'ai' ? 'AI edit' : entry.editMethod === 'manual' ? 'manual edit' : null;
}

export function EditHistoryEntryInfo({ entry }: { entry: EditHistoryEntryWithNavigation }): ReactElement {
  return (
    <>
      {entry.workingFilename && entry.workingFilename !== entry.sourceFilename ? (
        <span style={lineStyle}>Working file: {entry.workingFilename}</span>
      ) : null}
      {entry.folder || entry.albumPath ? (
        <span style={lineStyle}>
          {entry.folder ? `Folder: ${entry.folder}` : ''}
          {entry.folder && entry.albumPath ? ' · ' : ''}
          {entry.albumPath ? `Album: ${entry.albumPath}` : ''}
        </span>
      ) : null}
      {!entry.sourceAssetExists ? <span style={lineStyle}>Source photo no longer in library</span> : null}
      {entry.queue ? (
        <span style={queueChipStyle}>
          In Edit Queue{SHOW_EDIT_TYPE ? ` · ${EDIT_TYPE_LABELS[entry.queue.editType]}` : ''} · added {formatDay(entry.queue.createdAt)}
          {entry.queue.note ? ` · “${entry.queue.note}”` : ''}
        </span>
      ) : null}
    </>
  );
}

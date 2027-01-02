import type { ReactElement } from 'react';
import type { FrameShowSummary } from '@tedography/domain';
import { hintStyle, showListStyle, showRowStyle } from './frameDialogStyles';
import { describeFrameShow } from './frameShowSummary';

/** The frame's shows, to choose one in a dialog. */
export function FrameShowList({
  shows,
  label,
  chosenId,
  disabled,
  onChoose,
  onOpen
}: {
  shows: FrameShowSummary[];
  label: string;
  chosenId: string | null;
  disabled: boolean;
  onChoose: (showId: string) => void;
  // A double-click, which chooses a show and goes ahead.
  onOpen: (show: FrameShowSummary) => void;
}): ReactElement {
  return (
    <div role="radiogroup" aria-label={label} style={showListStyle}>
      {shows.map((show) => (
        <label
          key={show.id}
          style={{ ...showRowStyle, backgroundColor: show.id === chosenId ? '#eff6ff' : undefined }}
          onDoubleClick={() => {
            if (!disabled) onOpen(show);
          }}
        >
          <input
            type="radio"
            name="frame-shows"
            checked={show.id === chosenId}
            disabled={disabled}
            onChange={() => onChoose(show.id)}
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

import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';

import { type MediaAsset, type MediaAssetPerson, type Person, type SlideScanEditInfo } from '@tedography/domain';
import type { EditQueueEntryWithFilename, EditMethod } from '../../api/editQueueApi';
import Chip from '@mui/material/Chip';
import Autocomplete from '@mui/material/Autocomplete';
import CircularProgress from '@mui/material/CircularProgress';
import TextField from '@mui/material/TextField';
import EmojiEmotionsIcon from '@mui/icons-material/EmojiEmotions';
import FaceIcon from '@mui/icons-material/Face';
import { listPeople } from '../../api/peoplePipelineApi';
import { getLinkedAudioMediaUrl } from '../../utilities/mediaUrls';
import { isRawPhoto } from '../../api/rawPhotoApi';
import { RawPhotoSection } from '../rawPhoto/RawPhotoSection';
import { isSlideScanSlide } from '../../api/slideScanApi';
import { SlideScanEditSection } from '../slideScan/SlideScanEditSection';
import type { SlideToPrepare } from '../slideScan/prepareSlides';
import { SlideFilesList } from '../slideScan/SlideFilesList';
import { StarRatingControl } from './StarRatingControl';

interface AssetDetailsPanelProps {
  asset: MediaAsset | null;
  albumLabels?: string[];
  albumOrderingModeLabel?: string | null;
  /**
   * What the Location field shows for this photo, already resolved against its
   * own / album / global display choice. text is null when the photo has no
   * location of its own. Falls back to formatLocation when omitted.
   */
  resolvedLocation?: { text: string | null; isCustom: boolean } | null;
  /** Set when the asset has no location of its own but a containing album does. */
  inheritedAlbumLocation?: { label: string; albumLabel: string } | null;
  /** Set when the asset has no location (own or inherited) and a nearby sibling suggests one. */
  locationSuggestion?: {
    label: string;
    sourceFilename: string;
    minutesApart: number | null;
  } | null;
  onApplyLocationSuggestion?: (() => void) | undefined;
  onDismissLocationSuggestion?: (() => void) | undefined;
  /** Opens Set Location for this photo; offered when it has no location of its own. */
  onSetLocation?: (() => void) | undefined;
  onEditCaptureDate?: (() => void) | undefined;
  onReimportAsset?: (() => void) | undefined;
  onRebuildDerivedFiles?: (() => void) | undefined;
  /** undefined = hide button; null = show disabled (not in any album); fn = show enabled */
  onShowInAlbum?: (() => void) | null | undefined;
  assetOperationBusy?: boolean;
  assetOperationMessage?: string | null;
  assetOperationError?: boolean;
  peopleStatus?: {
    detectionsCount: number;
    reviewableCount: number;
    people: MediaAssetPerson[];
    recognitionRanAt?: string | null;
    recognitionBusy?: boolean;
    onRunRecognition?: () => void;
    loading?: boolean;
    errorMessage?: string | null;

    onOpenReview?: () => void;
  } | null;
  onAddManualPerson?: ((personId: string) => Promise<void>) | undefined;
  onRemoveManualPerson?: ((personId: string) => Promise<void>) | undefined;
  bulkPersonTag?: { count: number; commonPeople: MediaAssetPerson[]; onTag: (personId: string) => Promise<void> } | undefined;
  keywordsSlot?: ReactNode;
  /** Set when the user may edit slides through SlideScan: reloads the photo after its display is replaced. */
  onSlideDisplayReplaced?: (() => Promise<void>) | undefined;
  /** The scanned slides among the selected photos, and how many photos are selected. */
  selectedSlides?: SlideToPrepare[] | undefined;
  selectedCount?: number | undefined;
  editQueueEntry?: EditQueueEntryWithFilename | null;
  onSaveEditNote?: ((note: string) => Promise<void>) | undefined;
  onChangeEditMethod?: ((method: EditMethod) => Promise<void>) | undefined;
  onChangeRating?: ((rating: number) => Promise<void>) | undefined;
}

const panelStyle: CSSProperties = {
  border: '1px solid #d6d6d6',
  borderRadius: '10px',
  padding: '10px',
  marginBottom: '8px',
  backgroundColor: '#fff'
};

const titleStyle: CSSProperties = {
  marginTop: 0,
  marginBottom: '8px',
  fontSize: '14px'
};

const rowStyle: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: '118px 1fr',
  gap: '8px',
  fontSize: '12px',
  padding: '3px 0',
  borderBottom: '1px solid #efefef'
};

const labelStyle: CSSProperties = {
  color: '#555',
  fontWeight: 600
};

const valueStyle: CSSProperties = {
  color: '#111',
  wordBreak: 'break-word'
};

const locationBadgeStyle: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  fontSize: '10px',
  fontWeight: 600,
  color: '#059669',
  backgroundColor: '#ecfdf5',
  border: '1px solid #059669',
  borderRadius: '999px',
  padding: '1px 7px',
  whiteSpace: 'nowrap'
};

const inheritedLocationBadgeStyle: CSSProperties = {
  ...locationBadgeStyle,
  color: '#7c3aed',
  backgroundColor: '#f5f3ff',
  borderColor: '#7c3aed'
};

const suggestionBannerStyle: CSSProperties = {
  marginTop: '8px',
  padding: '10px 12px',
  borderRadius: '8px',
  backgroundColor: '#eff6ff',
  border: '1px solid #bfdbfe',
  display: 'grid',
  gap: '4px'
};

const suggestionToggleStyle: CSSProperties = {
  background: '#eff6ff',
  border: '1px solid #bfdbfe',
  borderRadius: '10px',
  color: '#1d4ed8',
  cursor: 'pointer',
  fontSize: '11px',
  fontWeight: 600,
  lineHeight: 1.2,
  padding: '2px 8px'
};

const suggestionApplyButtonStyle: CSSProperties = {
  backgroundColor: '#1f6feb',
  border: '1px solid #1f6feb',
  color: '#fff',
  borderRadius: '6px',
  cursor: 'pointer',
  fontSize: '12px',
  fontWeight: 500,
  padding: '4px 10px'
};

const suggestionDismissButtonStyle: CSSProperties = {
  backgroundColor: '#fff',
  border: '1px solid #bfdbfe',
  color: '#1d4ed8',
  borderRadius: '6px',
  cursor: 'pointer',
  fontSize: '12px',
  padding: '4px 10px'
};

const actionsStyle: CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: '6px',
  marginTop: '10px'
};

const subSectionStyle: CSSProperties = {
  borderTop: '1px solid #efefef',
  marginTop: '10px',
  paddingTop: '10px'
};

const subSectionTitleStyle: CSSProperties = {
  margin: '0 0 8px',
  fontSize: '13px'
};

const buttonStyle: CSSProperties = {
  border: '1px solid #c8c8c8',
  borderRadius: '6px',
  backgroundColor: '#f4f4f4',
  cursor: 'pointer',
  fontSize: '12px',
  padding: '6px 10px'
};

const disabledButtonStyle: CSSProperties = {
  ...buttonStyle,
  opacity: 0.55,
  cursor: 'not-allowed'
};

const advancedToggleStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '5px',
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  padding: '8px 0 2px',
  fontSize: '12px',
  color: '#6b7280',
  width: '100%',
  textAlign: 'left',
};

function formatValue(value: string | null | undefined): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    return '—';
  }
  return value;
}

function formatDateTime(value: string | null | undefined): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    return '—';
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }
  return parsed.toLocaleString();
}

function formatCaptureDateTimeSourceLabel(source: string): string {
  switch (source) {
    case 'exif-original':
      return 'Camera EXIF (trusted)';
    case 'exif-weak':
      return 'File EXIF (weak pedigree)';
    case 'changed-after-import':
      return 'Changed after import';
    case 'manual':
      return 'Set manually in Tedography';
    case 'none':
      return 'No capture date';
    default:
      return source;
  }
}

function formatDimensions(width?: number | null, height?: number | null): string {
  if (typeof width === 'number' && typeof height === 'number') {
    return `${width} × ${height}`;
  }
  return '—';
}

function renderRow(label: string, value: string, labelFontSize?: string) {
  return (
    <div style={rowStyle} key={label}>
      <span style={labelFontSize ? { ...labelStyle, fontSize: labelFontSize } : labelStyle}>{label}</span>
      <span style={valueStyle}>{value}</span>
    </div>
  );
}

function formatAlbumLabels(albumLabels: string[]): string {
  if (albumLabels.length === 0) {
    return '—';
  }
  return albumLabels.join(', ');
}

// Users only ever want a place name here, never raw coordinates — if reverse
// geocoding hasn't produced city/state/country (or an EXIF/IPTC locationLabel),
// this reads as "no location," even when lat/lon exist on the record. GPS
// coordinates still get stored and used internally (map view, reverse
// geocoding, sibling-proximity matching) — they're just never rendered as
// digits in this field.
export function formatLocation(
  city?: string | null,
  state?: string | null,
  country?: string | null,
  locationLabel?: string | null
): string {
  const humanLocation = [city, state, country]
    .filter((value): value is string => typeof value === 'string' && value.trim().length > 0)
    .filter((value, index, all) => all.indexOf(value) === index)
    .join(', ');

  if (humanLocation.length > 0) {
    return humanLocation;
  }
  if (typeof locationLabel === 'string' && locationLabel.trim().length > 0) {
    return locationLabel;
  }
  return '—';
}

function PersonPicker({
  assignedPersonIds,
  busy,
  onPick
}: {
  assignedPersonIds: Set<string>;
  busy: boolean;
  onPick: (personId: string) => void;
}) {
  const [allPeople, setAllPeople] = useState<Person[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    void listPeople()
      .then((response) => { if (!cancelled) { setAllPeople(response.items); } })
      .catch(() => {})
      .finally(() => { if (!cancelled) { setLoading(false); } });
    return () => { cancelled = true; };
  }, []);

  const options = useMemo(
    () => allPeople.filter((p) => !assignedPersonIds.has(p.id)),
    [allPeople, assignedPersonIds]
  );

  return (
    <div style={{ marginBottom: '8px' }}>
      <Autocomplete<Person>
        options={options}
        loading={loading}
        getOptionLabel={(p) => p.displayName}
        disabled={busy}
        size="small"
        onChange={(_e, value) => { if (value) { onPick(value.id); } }}
        renderInput={(params) => (
          <TextField
            {...params}
            placeholder="Search people…"
            inputProps={{ ...params.inputProps, style: { fontSize: '12px' } }}
            InputProps={{
              ...params.InputProps,
              endAdornment: (
                <>
                  {loading ? <CircularProgress size={14} /> : null}
                  {params.InputProps.endAdornment}
                </>
              )
            }}
            sx={{
              '& .MuiInputBase-root': { paddingTop: '2px', paddingBottom: '2px' },
              '& .MuiInputBase-input': { fontSize: '12px' }
            }}
          />
        )}
      />
    </div>
  );
}

export function AssetDetailsPanel({
  asset,
  albumLabels = [],
  albumOrderingModeLabel = null,
  resolvedLocation = null,
  inheritedAlbumLocation = null,
  locationSuggestion = null,
  onApplyLocationSuggestion,
  onDismissLocationSuggestion,
  onSetLocation,
  onEditCaptureDate,
  onReimportAsset,
  onRebuildDerivedFiles,
  onShowInAlbum,
  assetOperationBusy = false,
  assetOperationMessage = null,
  assetOperationError = false,
  peopleStatus = null,
  onAddManualPerson,
  onRemoveManualPerson,
  bulkPersonTag,
  keywordsSlot,
  onSlideDisplayReplaced,
  selectedSlides,
  selectedCount,
  editQueueEntry = null,
  onSaveEditNote,
  onChangeEditMethod,
  onChangeRating,
}: AssetDetailsPanelProps) {
  const [advancedOpen, setAdvancedOpen] = useState(false);
  // Loaded by the Edit Slide section; shown in Advanced Details as Slide Files.
  const [slideInfo, setSlideInfo] = useState<SlideScanEditInfo | null>(null);
  const [personPickerOpen, setPersonPickerOpen] = useState(false);
  const [personPickerBusy, setPersonPickerBusy] = useState(false);
  const [bulkPickerOpen, setBulkPickerOpen] = useState(false);
  const [bulkPickerBusy, setBulkPickerBusy] = useState(false);
  const [noteEditing, setNoteEditing] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');
  const [noteSaving, setNoteSaving] = useState(false);
  const [editMethodSaving, setEditMethodSaving] = useState(false);
  const [ratingSaving, setRatingSaving] = useState(false);
  const noteTextareaRef = useRef<HTMLTextAreaElement>(null);
  // The location suggestion shows only when asked for, and starts closed on every photo.
  const [suggestionOpen, setSuggestionOpen] = useState(false);
  const assetId = asset?.id;
  const [suggestionAssetId, setSuggestionAssetId] = useState(assetId);
  if (suggestionAssetId !== assetId) {
    setSuggestionAssetId(assetId);
    setSuggestionOpen(false);
  }

  if (!asset) {
    return (
      <section style={panelStyle}>
        <h3 style={titleStyle}>Asset Details</h3>
        <p style={{ margin: 0, color: '#666', fontSize: '13px' }}>Select a photo to view details.</p>
      </section>
    );
  }

  const cameraLabel = [asset.cameraMake, asset.cameraModel].filter(Boolean).join(' ');
  const advancedRows: Array<{ label: string; value: string }> = [
    { label: 'Asset ID', value: formatValue(asset.id) },
    { label: 'Photo State', value: formatValue(asset.photoState) },
    { label: 'Dimensions', value: formatDimensions(asset.width, asset.height) },
    ...(albumOrderingModeLabel ? [{ label: 'Order in this Album', value: albumOrderingModeLabel }] : []),
    ...(asset.captureDateTimeSource
      ? [{ label: 'Capture Date Source', value: formatCaptureDateTimeSourceLabel(asset.captureDateTimeSource) }]
      : []),
    ...(asset.captureDateTimeMarkedWrong === true
      ? [{ label: 'Capture Date Flag', value: 'Marked wrong by user' }]
      : []),
    // For scanned slides the camera tags describe the scanning device, not the
    // camera that took the photograph.
    ...(cameraLabel ? [{ label: asset.cameraRole === 'scanner' ? 'Scanned With' : 'Camera', value: cameraLabel }] : []),
    ...(asset.exifCaptureDateTime
      ? [
          {
            label: asset.cameraRole === 'scanner' ? 'Scanner Clock Date' : 'File EXIF Date',
            value: formatDateTime(asset.exifCaptureDateTime)
          }
        ]
      : []),
    { label: 'Original Format', value: formatValue(asset.originalFileFormat) },
    { label: 'Original Root', value: formatValue(asset.originalStorageRootId) },
    { label: 'Original Path', value: formatValue(asset.originalArchivePath) },
    { label: 'Display Storage', value: formatValue(asset.displayStorageType) },
    ...(asset.rawOriginal ? [{ label: 'RAW File', value: asset.rawOriginal.archivePath }] : []),
    ...(asset.displaySource === 'supplied'
      ? [
          {
            label: 'Display Image',
            value: isRawPhoto(asset) ? 'Finished edit (see Display History)' : 'Processed image supplied at import (kept as archival)'
          },
          { label: 'Display Path', value: formatValue(asset.displayArchivePath) }
        ]
      : []),
    ...(asset.externalSourceId ? [{ label: 'External ID', value: asset.externalSourceId }] : []),
    { label: 'Display Format', value: formatValue(asset.displayFileFormat) },
    {
      label: 'Thumbnail',
      value:
        asset.thumbnailStorageType === 'derived-root' &&
        typeof asset.thumbnailDerivedPath === 'string' &&
        asset.thumbnailDerivedPath.length > 0
          ? `Yes (${asset.thumbnailDerivedPath})`
          : 'No'
    },
    { label: 'Imported', value: formatDateTime(asset.importedAt) }
  ];

  const showNoPeople =
    peopleStatus != null &&
    !peopleStatus.loading &&
    !peopleStatus.errorMessage &&
    peopleStatus.people.length === 0;

  return (
    <section style={panelStyle}>
      <h3 style={titleStyle}>Asset Details</h3>

      {/* Albums */}
      {renderRow('Albums', formatAlbumLabels(albumLabels), '13px')}

      {/* Keywords */}
      {keywordsSlot}

      {/* People */}
      {peopleStatus ? (
        <section style={subSectionStyle}>
          {/* Header row; with no people, "None" goes beside the label instead of on a line of its own */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: showNoPeople && !personPickerOpen ? 0 : '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <h4 style={{ ...subSectionTitleStyle, margin: 0 }}>People</h4>
              {showNoPeople ? (
                <span
                  style={{ color: '#aaa', fontSize: '12px' }}
                  title={
                    peopleStatus.detectionsCount > 0
                      ? 'Faces were found, but none are confirmed yet'
                      : peopleStatus.recognitionRanAt
                        ? 'No people detected'
                        : 'People recognition hasn’t been run on this photo'
                  }
                >
                  None
                </span>
              ) : null}
              {showNoPeople &&
              peopleStatus.detectionsCount === 0 &&
              !peopleStatus.recognitionRanAt &&
              peopleStatus.onRunRecognition ? (
                <button
                  type="button"
                  onClick={peopleStatus.onRunRecognition}
                  disabled={peopleStatus.recognitionBusy}
                  title={peopleStatus.recognitionBusy ? 'Running people recognition…' : 'Run people recognition for this photo'}
                  style={{ background: 'none', border: 'none', padding: 0, cursor: peopleStatus.recognitionBusy ? 'default' : 'pointer', display: 'flex', alignItems: 'center', opacity: peopleStatus.recognitionBusy ? 0.4 : 1 }}
                >
                  <EmojiEmotionsIcon style={{ fontSize: '16px', color: '#f0a030' }} />
                </button>
              ) : null}
            </div>
            <div style={{ display: 'flex', gap: '4px' }}>
              {onAddManualPerson ? (
                <button
                  type="button"
                  onClick={() => setPersonPickerOpen((prev) => !prev)}
                  title={personPickerOpen ? 'Cancel' : 'Tag a person'}
                  style={{
                    background: 'none',
                    border: '1px solid #d1d5db',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    color: personPickerOpen ? '#6b7280' : '#374151',
                    fontSize: '14px',
                    lineHeight: 1,
                    padding: '1px 6px',
                  }}
                >
                  {personPickerOpen ? '×' : '+'}
                </button>
              ) : null}
              {peopleStatus.detectionsCount > 0 && peopleStatus.onOpenReview ? (
                <button
                  type="button"
                  onClick={peopleStatus.onOpenReview}
                  title="Review Faces"
                  style={{
                    background: 'none',
                    border: '1px solid #d1d5db',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    color: '#374151',
                    display: 'flex',
                    alignItems: 'center',
                    padding: '2px 4px',
                  }}
                >
                  <FaceIcon style={{ fontSize: '16px' }} />
                </button>
              ) : null}
            </div>
          </div>

          {/* Person picker */}
          {personPickerOpen && onAddManualPerson ? (
            <PersonPicker
              assignedPersonIds={new Set((peopleStatus.people ?? []).map((p) => p.personId))}
              busy={personPickerBusy}
              onPick={async (personId) => {
                setPersonPickerBusy(true);
                try {
                  await onAddManualPerson(personId);
                  setPersonPickerOpen(false);
                } finally {
                  setPersonPickerBusy(false);
                }
              }}
            />
          ) : null}

          {/* Primary view */}
          {peopleStatus.loading ? (
            <p style={{ margin: 0, color: '#666', fontSize: '12px' }}>Loading people status...</p>
          ) : peopleStatus.errorMessage ? (
            <p style={{ margin: 0, color: '#b00020', fontSize: '12px' }}>{peopleStatus.errorMessage}</p>
          ) : peopleStatus.people.length > 0 ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
              {peopleStatus.people.map((person) => (
                <Chip
                  key={person.personId}
                  label={person.displayName}
                  size="small"
                  variant={person.source === 'manual-asset-tag' ? 'outlined' : 'filled'}
                  title={person.source === 'manual-asset-tag' ? 'Manually tagged' : 'Face detected'}
                  onDelete={
                    person.source === 'manual-asset-tag' && onRemoveManualPerson
                      ? () => void onRemoveManualPerson(person.personId)
                      : undefined
                  }
                />
              ))}
            </div>
          ) : null}

        </section>
      ) : null}

      {/* Bulk person tagging (multi-selection) */}
      {bulkPersonTag ? (
        <section style={subSectionStyle}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <h4 style={{ ...subSectionTitleStyle, margin: 0 }}>People</h4>
            <button
              type="button"
              onClick={() => setBulkPickerOpen((prev) => !prev)}
              title={bulkPickerOpen ? 'Cancel' : `Tag all ${bulkPersonTag.count} selected photos with a person`}
              style={{
                background: 'none',
                border: '1px solid #d1d5db',
                borderRadius: '4px',
                cursor: 'pointer',
                color: bulkPickerOpen ? '#6b7280' : '#374151',
                fontSize: '14px',
                lineHeight: 1,
                padding: '1px 6px'
              }}
            >
              {bulkPickerOpen ? '×' : '+'}
            </button>
          </div>
          {bulkPickerOpen ? (
            <PersonPicker
              assignedPersonIds={new Set(bulkPersonTag.commonPeople.map((p) => p.personId))}
              busy={bulkPickerBusy}
              onPick={async (personId) => {
                setBulkPickerBusy(true);
                try {
                  await bulkPersonTag.onTag(personId);
                  setBulkPickerOpen(false);
                } finally {
                  setBulkPickerBusy(false);
                }
              }}
            />
          ) : bulkPersonTag.commonPeople.length > 0 ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
              {bulkPersonTag.commonPeople.map((person) => (
                <Chip
                  key={person.personId}
                  label={person.displayName}
                  size="small"
                  variant={person.source === 'manual-asset-tag' ? 'outlined' : 'filled'}
                  title={person.source === 'manual-asset-tag' ? 'Manually tagged' : 'Face detected'}
                />
              ))}
            </div>
          ) : (
            <p style={{ margin: 0, color: '#aaa', fontSize: '12px' }}>
              Tag all {bulkPersonTag.count} selected photos with a person.
            </p>
          )}
        </section>
      ) : null}

      {/* Edit Queue */}
      {editQueueEntry ? (
        <section style={subSectionStyle}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <h4 style={{ ...subSectionTitleStyle, margin: 0 }}>Edit Queue</h4>
            {!noteEditing && (
              <button
                type="button"
                onClick={() => { setNoteDraft(editQueueEntry.note); setNoteEditing(true); }}
                style={{ ...buttonStyle, padding: '2px 8px', fontSize: '11px' }}
              >
                Edit
              </button>
            )}
          </div>
          {noteEditing ? (
            <>
              <textarea
                ref={noteTextareaRef}
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                rows={4}
                style={{ width: '100%', fontSize: '12px', boxSizing: 'border-box', resize: 'vertical' }}
              />
              <div style={{ display: 'flex', gap: '6px', marginTop: '6px' }}>
                <button
                  type="button"
                  style={noteSaving ? disabledButtonStyle : buttonStyle}
                  disabled={noteSaving}
                  onClick={async () => {
                    setNoteSaving(true);
                    try {
                      await onSaveEditNote?.(noteDraft);
                      setNoteEditing(false);
                    } finally {
                      setNoteSaving(false);
                    }
                  }}
                >
                  {noteSaving ? 'Saving...' : 'Save'}
                </button>
                <button
                  type="button"
                  style={buttonStyle}
                  onClick={() => setNoteEditing(false)}
                >
                  Cancel
                </button>
              </div>
            </>
          ) : (
            <p style={{ fontSize: '12px', margin: 0, whiteSpace: 'pre-wrap' }}>{editQueueEntry.note}</p>
          )}
        </section>
      ) : null}

      {/* Linked Audio (LoudPhoto-style capture) */}
      {typeof asset.linkedAudioArchivePath === 'string' && asset.linkedAudioArchivePath.length > 0 ? (
        <section style={subSectionStyle}>
          <h4 style={subSectionTitleStyle}>
            Audio
            {typeof asset.linkedAudioDurationSeconds === 'number'
              ? ` (${Math.round(asset.linkedAudioDurationSeconds)}s)`
              : ''}
          </h4>
          <audio
            controls
            style={{ width: '100%', height: '32px' }}
            src={getLinkedAudioMediaUrl(asset.id, asset.originalContentHash)}
          />
        </section>
      ) : null}

      {/* Rating */}
      {onChangeRating ? (
        <section style={subSectionStyle}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h4 style={{ ...subSectionTitleStyle, margin: 0 }}>Rating</h4>
            <StarRatingControl
              value={asset.rating ?? 0}
              disabled={ratingSaving}
              onChange={async (value) => {
                setRatingSaving(true);
                try {
                  await onChangeRating(value);
                } finally {
                  setRatingSaving(false);
                }
              }}
            />
          </div>
        </section>
      ) : null}

      {/* Edit Method */}
      {asset.sourceAssetId != null && onChangeEditMethod ? (
        <section style={subSectionStyle}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h4 style={{ ...subSectionTitleStyle, margin: 0 }}>Edit Method</h4>
            <div style={{ display: 'flex', borderRadius: '4px', overflow: 'hidden', border: '1px solid #c8c8c8' }}>
              {(['manual', 'ai'] as const).map((method, idx) => {
                const active = asset.editMethod === method;
                return (
                  <button
                    key={method}
                    type="button"
                    disabled={editMethodSaving || active}
                    onClick={async () => {
                      setEditMethodSaving(true);
                      try {
                        await onChangeEditMethod(method);
                      } finally {
                        setEditMethodSaving(false);
                      }
                    }}
                    style={{
                      padding: '3px 10px',
                      fontSize: '12px',
                      fontWeight: active ? 700 : 400,
                      backgroundColor: active ? '#dbeafe' : '#f9f9f9',
                      color: active ? '#1d4ed8' : '#555',
                      border: 'none',
                      cursor: active ? 'default' : 'pointer',
                      borderRight: idx === 0 ? '1px solid #c8c8c8' : 'none',
                      opacity: editMethodSaving ? 0.6 : 1,
                    }}
                  >
                    {method === 'ai' ? 'AI' : 'Manual'}
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      ) : null}

      {/* Location */}
      <div style={subSectionStyle}>
        {(() => {
          const ownLocation = resolvedLocation
            ? (resolvedLocation.text ?? '—')
            : formatLocation(asset.city, asset.state, asset.country, asset.locationLabel);
          const hasOwnLocation = ownLocation !== '—';
          const showSuggestion = !hasOwnLocation && !inheritedAlbumLocation && locationSuggestion;

          return (
            <>
              <div
                style={
                  hasOwnLocation || inheritedAlbumLocation
                    ? rowStyle
                    : { ...rowStyle, display: 'flex', alignItems: 'center' }
                }
              >
                <span style={{ ...labelStyle, fontSize: '13px' }}>Location</span>
                <span style={{ ...valueStyle, flex: 1, display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                  {hasOwnLocation ? (
                    <>
                      {ownLocation}
                      {resolvedLocation?.isCustom ? (
                        <span style={locationBadgeStyle} title="Custom text you entered — shown instead of the place's own name or address">
                          ● Custom
                        </span>
                      ) : asset.locationSource === 'manual' ? (
                        <span style={locationBadgeStyle} title="Set manually — won't be overwritten by re-import or backfill">
                          ● Manual
                        </span>
                      ) : asset.locationSource === 'inherited' ? (
                        <span
                          style={inheritedLocationBadgeStyle}
                          title="Applied from a nearby photo's location — won't be overwritten by re-import or backfill"
                        >
                          ● Inherited
                        </span>
                      ) : null}
                    </>
                  ) : inheritedAlbumLocation ? (
                    <>
                      {inheritedAlbumLocation.label}
                      <span
                        style={inheritedLocationBadgeStyle}
                        title={`Inherited from the ${inheritedAlbumLocation.albumLabel} album default — set a location on this photo to override it`}
                      >
                        ● From album
                      </span>
                    </>
                  ) : (
                    <>
                      <span style={{ color: '#aaa', fontSize: '12px' }}>None</span>
                      {showSuggestion ? (
                        <button
                          type="button"
                          style={suggestionToggleStyle}
                          aria-expanded={suggestionOpen}
                          title={suggestionOpen ? 'Hide the suggestion' : 'A nearby photo has a location'}
                          onClick={() => setSuggestionOpen((open) => !open)}
                        >
                          ● Suggestion
                        </button>
                      ) : null}
                    </>
                  )}
                  {!hasOwnLocation && onSetLocation ? (
                    <button
                      type="button"
                      onClick={onSetLocation}
                      title="Set Location…"
                      aria-label="Set Location"
                      style={{
                        background: 'none',
                        border: '1px solid #d1d5db',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        color: '#374151',
                        fontSize: '14px',
                        lineHeight: 1,
                        padding: '1px 6px',
                        marginLeft: 'auto'
                      }}
                    >
                      +
                    </button>
                  ) : null}
                </span>
              </div>
              {showSuggestion && suggestionOpen ? (
                <div style={suggestionBannerStyle}>
                  <span style={{ fontSize: '11px', fontWeight: 700, color: '#1d4ed8' }}>
                    ● Suggested from a nearby photo
                  </span>
                  <span style={{ fontSize: '13px', fontWeight: 600, color: '#1f2937' }}>{locationSuggestion.label}</span>
                  <span style={{ fontSize: '11px', color: '#6b7280' }}>
                    From {locationSuggestion.sourceFilename}
                    {locationSuggestion.minutesApart != null
                      ? ` — ${locationSuggestion.minutesApart} min ${locationSuggestion.minutesApart === 1 ? 'apart' : 'apart'}, same album`
                      : ', same album'}
                  </span>
                  <div style={{ display: 'flex', gap: '8px', marginTop: '2px' }}>
                    <button
                      type="button"
                      style={suggestionApplyButtonStyle}
                      onClick={onApplyLocationSuggestion}
                      disabled={!onApplyLocationSuggestion}
                    >
                      Apply
                    </button>
                    <button
                      type="button"
                      style={suggestionDismissButtonStyle}
                      onClick={onDismissLocationSuggestion}
                      disabled={!onDismissLocationSuggestion}
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              ) : null}
            </>
          );
        })()}
      </div>

      {/* Action Buttons */}
      <div style={actionsStyle}>
        <button
          type="button"
          style={(assetOperationBusy || !onEditCaptureDate) ? disabledButtonStyle : buttonStyle}
          onClick={onEditCaptureDate}
          disabled={assetOperationBusy || !onEditCaptureDate}
        >
          {assetOperationBusy ? 'Working...' : 'Set Capture Date...'}
        </button>
        <button
          type="button"
          style={(assetOperationBusy || !onReimportAsset) ? disabledButtonStyle : buttonStyle}
          onClick={onReimportAsset}
          disabled={assetOperationBusy || !onReimportAsset}
        >
          {assetOperationBusy ? 'Working...' : 'Reimport Asset'}
        </button>
        <button
          type="button"
          style={(assetOperationBusy || !onRebuildDerivedFiles) ? disabledButtonStyle : buttonStyle}
          onClick={onRebuildDerivedFiles}
          disabled={assetOperationBusy || !onRebuildDerivedFiles}
        >
          {assetOperationBusy ? 'Working...' : 'Rebuild Derived Files'}
        </button>
        {onShowInAlbum !== undefined ? (
          <button
            type="button"
            style={onShowInAlbum ? buttonStyle : disabledButtonStyle}
            onClick={onShowInAlbum ?? undefined}
            disabled={!onShowInAlbum}
            title={
              onShowInAlbum
                ? 'Navigate to the album containing this photo'
                : 'This photo is not in any album'
            }
          >
            Show in Album
          </button>
        ) : null}
      </div>
      {assetOperationMessage ? (
        <p style={{ marginTop: '6px', color: assetOperationError ? '#b00020' : '#136f2d', fontSize: '12px' }}>
          {assetOperationMessage}
        </p>
      ) : null}

      {asset && onSlideDisplayReplaced && isSlideScanSlide(asset) ? (
        <SlideScanEditSection key={asset.id} asset={asset} selectedSlides={selectedSlides} selectedCount={selectedCount} onDisplayReplaced={onSlideDisplayReplaced} onInfo={setSlideInfo} />
      ) : null}

      {asset && onSlideDisplayReplaced && isRawPhoto(asset) ? (
        <RawPhotoSection key={asset.id} asset={asset} onChanged={onSlideDisplayReplaced} />
      ) : null}

      {/* Advanced Details (collapsed by default) */}
      <div style={{ borderTop: '1px solid #efefef', marginTop: '10px' }}>
        <button
          type="button"
          style={advancedToggleStyle}
          onClick={() => setAdvancedOpen((prev) => !prev)}
        >
          <span style={{ fontSize: '9px' }}>{advancedOpen ? '▼' : '▶'}</span>
          Advanced Details
        </button>
        {advancedOpen ? (
          <div style={{ marginTop: '4px' }}>
            {advancedRows.map((row) => renderRow(row.label, row.value))}
            {slideInfo && asset && slideInfo.assetId === asset.id && isSlideScanSlide(asset) ? <SlideFilesList info={slideInfo} /> : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}

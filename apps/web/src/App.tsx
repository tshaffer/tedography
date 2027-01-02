import {
  Fragment,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type DragEvent as ReactDragEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type TouchEvent as ReactTouchEvent,
  type ReactElement,
  type WheelEvent as ReactWheelEvent
} from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Autocomplete from '@mui/material/Autocomplete';
import Chip from '@mui/material/Chip';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import MoreHorizIcon from '@mui/icons-material/MoreHoriz';
import PsychologyIcon from '@mui/icons-material/Psychology';
import TuneIcon from '@mui/icons-material/Tune';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import GridViewIcon from '@mui/icons-material/GridView';
import ImageSearchIcon from '@mui/icons-material/ImageSearch';
import RotateLeftIcon from '@mui/icons-material/RotateLeft';
import RotateRightIcon from '@mui/icons-material/RotateRight';
import VerticalAlignTopIcon from '@mui/icons-material/VerticalAlignTop';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import VerticalAlignBottomIcon from '@mui/icons-material/VerticalAlignBottom';
import DashboardCustomizeIcon from '@mui/icons-material/DashboardCustomize';
import VisibilityIcon from '@mui/icons-material/Visibility';
import DeselectIcon from '@mui/icons-material/Deselect';
import UnfoldLessIcon from '@mui/icons-material/UnfoldLess';
import CreateNewFolderIcon from '@mui/icons-material/CreateNewFolder';
import FullscreenIcon from '@mui/icons-material/Fullscreen';
import CropIcon from '@mui/icons-material/Crop';
import SwapVertIcon from '@mui/icons-material/SwapVert';
import CheckIcon from '@mui/icons-material/Check';
import LabelIcon from '@mui/icons-material/Label';
import RateReviewIcon from '@mui/icons-material/RateReview';
import PeopleIcon from '@mui/icons-material/People';
import CloseIcon from '@mui/icons-material/Close';
import PauseCircleOutlineIcon from '@mui/icons-material/PauseCircleOutline';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import EmojiEmotionsIcon from '@mui/icons-material/EmojiEmotions';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import TagIcon from '@mui/icons-material/Tag';
import DownloadIcon from '@mui/icons-material/Download';
import SaveAltIcon from '@mui/icons-material/SaveAlt';
import PhotoLibraryIcon from '@mui/icons-material/PhotoLibrary';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import PrintIcon from '@mui/icons-material/Print';
import LockIcon from '@mui/icons-material/Lock';
import FaceIcon from '@mui/icons-material/Face';
import SmartToyOutlinedIcon from '@mui/icons-material/SmartToyOutlined';
import AutoFixHighIcon from '@mui/icons-material/AutoFixHigh';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import BrushIcon from '@mui/icons-material/Brush';
import PhotoFilterIcon from '@mui/icons-material/PhotoFilter';
import ScheduleIcon from '@mui/icons-material/Schedule';
import DriveFileMoveIcon from '@mui/icons-material/DriveFileMove';
import StarIcon from '@mui/icons-material/Star';
import DeleteForeverIcon from '@mui/icons-material/DeleteForever';
import VolumeUpIcon from '@mui/icons-material/VolumeUp';
import EventIcon from '@mui/icons-material/Event';
import PlaceIcon from '@mui/icons-material/Place';
import {
  type AlbumTreeChildOrderMode,
  MediaType,
  type Person,
  PhotoState,
  locationDisplayModes,
  normalizePhotoState,
  type AlbumKeywordAssignmentStatus,
  type AlbumPeopleAssignmentStatus,
  type AlbumReviewAssignmentStatus,
  type AlbumTreeNode,
  type AssetKeywordAssignmentStatus,
  type Keyword,
  type LocationDisplayMode,
  type MediaAsset,
  type SmartAlbum,
  type SmartAlbumFilterSpec,
  type SearchCaptureDateAvailabilityMode
} from '@tedography/domain';
import {
  addAlbumWriter,
  removeAlbumWriter,
  addAssetsToAlbum,
  createAlbumTreeNode,
  deleteAlbumTreeNode,
  listAlbumTreeNodes,
  moveAssetsToAlbum as moveAssetsToAlbumRequest,
  moveAlbumTreeNode,
  reorderAlbumTreeNode,
  removeAssetsFromAlbum,
  renameAlbumTreeNode,
  setAlbumKeywordAssignmentStatus as setAlbumKeywordAssignmentStatusRequest,
  setAlbumPeopleAssignmentStatus as setAlbumPeopleAssignmentStatusRequest,
  setAlbumReviewAssignmentStatus as setAlbumReviewAssignmentStatusRequest,
  updateAlbumTreeChildOrderMode,
  placeAssetsInAlbum,
  updateAlbumOrderingMode,
  updateAlbumDefaultLocation as updateAlbumDefaultLocationRequest,
  updateAlbumLocationDisplayMode as updateAlbumLocationDisplayModeRequest,
  getAlbumCaptureDateRanges as getAlbumCaptureDateRangesRequest,
  type AlbumCaptureDateRange,
  getAlbumAssetCounts as getAlbumAssetCountsRequest,
  type AlbumAssetCount
} from './api/albumTreeApi';
import {
  getAssetFileStat,
  openAssetInPreview,
  rebuildAssetDerivedFiles,
  reimportAsset,
  rotateAssetClockwise,
  rotateAssetCounterclockwise,
  rotateAsset180,
  updateAssetsCaptureDateTime,
  updateAssetsCaptureDateMarkedWrong,
  updateAssetRating,
  updateAssetsLocation,
  updateAssetsLocationDisplay,
  clearAssetsLocation,
  trashAssets
} from './api/assetApi';
import { getAssetLocationSuggestion, type LocationSuggestion } from './api/locationSuggestionApi';
import {
  addKeywordsToAssets as addKeywordsToAssetsRequest,
  createKeyword as createKeywordRequest,
  listKeywords as listKeywordsRequest,
  removeKeywordsFromAssets as removeKeywordsFromAssetsRequest,
  setAssetKeywordAssignmentStatus as setAssetKeywordAssignmentStatusRequest
} from './api/keywordApi';
import {
  createSmartAlbum as createSmartAlbumRequest,
  listSmartAlbums as listSmartAlbumsRequest
} from './api/smartAlbumApi';
import {
  addManualPersonTag,
  getPeoplePipelineAssetState,
  getPeopleScopedAssetSummary,
  listAssetIdsWithReviewableDetections,
  listPeople,
  listPeopleReviewQueue,
  processPeopleAsset,
  removeManualPersonTag,
  reviewFaceDetection,
  type PeopleScopedAssetSummaryResponse
} from './api/peoplePipelineApi';
import {
  type EditQueueEntryWithFilename,
  type ImportEditedResult,
  type EditedFileCandidate,
  type EditMethod,
  type EditFolderFile,
  type EditFolderInfo,
  type ExportItemResult,
  addToEditQueue,
  bulkAddToEditQueue,
  clearEditQueue,
  exportEditQueue,
  getEditQueue,
  scanEditedFiles,
  importEditedFiles,
  updateAssetEditMethod,
  updateEditQueueEntryEditType,
  removeFromEditQueue,
  clearEditFolder,
  listEditFolderFiles,
  deleteEditFolderFile,
} from './api/editQueueApi';
import { AddToEditQueueDialog } from './components/editQueue/AddToEditQueueDialog';
import { isSlideScanSlide } from './api/slideScanApi';
import { PrepareSlidesDialog } from './components/slideScan/PrepareSlidesDialog';
import { usePhotoBridgeBadges } from './components/photoBridge/usePhotoBridgeBadges';
import type { SlideToPrepare } from './components/slideScan/prepareSlides';
import { EditHistoryDialog } from './components/editQueue/EditHistoryDialog';
import { EditDiagnosticsDialog } from './components/editQueue/EditDiagnosticsDialog';
import { EditLookupDialog } from './components/editQueue/EditLookupDialog';
import { EditHistoryArchivesDialog } from './components/editQueue/EditHistoryArchivesDialog';
import { EditHistoryArchiveViewDialog } from './components/editQueue/EditHistoryArchiveViewDialog';
import { EditQueueDialog } from './components/editQueue/EditQueueDialog';
import { ExportQueueResultDialog } from './components/editQueue/ExportQueueResultDialog';
import { exportNotice, mergeResults } from './components/editQueue/chatGptRequest';
import { AutoImportNotice } from './components/photoBridge/AutoImportNotice';
import { usePhotoBridgeAutoImport } from './components/photoBridge/usePhotoBridgeAutoImport';
import { PublishToGooglePhotosDialog } from './components/publish/PublishToGooglePhotosDialog';
import { PrintDialog } from './components/print/PrintDialog';
import { ExportPhotosDialog } from './components/export/ExportPhotosDialog';
import { AddToShowDialog } from './components/frame/AddToShowDialog';
import { SendToFrameDialog } from './components/frame/SendToFrameDialog';
import { getFrameStatus } from './api/frameApi';
import {
  getEditHistory,
  getEditHistoryArchives,
  createEditHistoryArchive,
  appendToEditHistoryArchive,
  getEditHistoryArchiveEntries,
  renameEditHistoryArchive,
  deleteEditHistoryArchive,
  type EditHistoryEntryWithNavigation,
  updateEditHistoryNote,
} from './api/editHistoryApi';
import { translateNaturalLanguageSearch } from './api/searchApi';
import type { EditHistoryArchive } from '@tedography/domain';
import { EditType, EDIT_TYPE_LABELS, isPhotoBridgeFile } from '@tedography/domain';
import { SHOW_EDIT_TYPE } from './utilities/editTypeVisibility';
import { ManageAlbumWritersDialog } from './components/albums/ManageAlbumWritersDialog';
import { AlbumDefaultLocationDialog } from './components/albums/AlbumDefaultLocationDialog';
import { FillMissingLocationsDialog } from './components/albums/FillMissingLocationsDialog';
import { AlbumLocationDisplayDialog } from './components/albums/AlbumLocationDisplayDialog';
import { ChangePinDialog } from './components/auth/ChangePinDialog';
import { UserMenu } from './components/auth/UserMenu';
import { MoveAlbumTreeNodeDialog } from './components/albums/MoveAlbumTreeNodeDialog';
import { MoveAssetsToAlbumDialog } from './components/albums/MoveAssetsToAlbumDialog';
import { CreateTopLevelGroupDialog } from './components/albums/CreateTopLevelGroupDialog';
import { AssetDetailsPanel } from './components/assets/AssetDetailsPanel';
import { StarRatingControl } from './components/assets/StarRatingControl';
import { AssetFilmstrip } from './components/assets/AssetFilmstrip';
import { AssetKeywordsPanel } from './components/assets/AssetKeywordsPanel';
import { AssetQuickBar } from './components/assets/AssetQuickBar';
import { CropWatcher } from './components/assets/CropWatcher';
import { SetCaptureDateDialog } from './components/assets/SetCaptureDateDialog';
import {
  SetLocationDialog,
  type ResolvedLocationSelection,
  type SetLocationSaveInput
} from './components/assets/SetLocationDialog';
import {
  globalLocationDisplayModeStorageKey,
  loadGlobalLocationDisplayMode,
  formatAlbumDefaultLocation,
  formatLocationForDisplay,
  locationDisplayModeLabels,
  resolveAssetLocation,
  resolveInheritedLocationDisplayMode
} from './utilities/locationDisplay';
import {
  ImportAssetsDialog,
  type ImportAssetsDialogInitialAlbumDestination
} from './components/import/ImportAssetsDialog';
import { SuppliedDisplayImportDialog } from './components/import/SuppliedDisplayImportDialog';
import { AttachNefDialog } from './components/rawPhoto/AttachNefDialog';
import { MoveFilesDialog } from './components/moveFiles/MoveFilesDialog';
import { KeywordManagementDialog } from './components/maintenance/KeywordManagementDialog';
import { MaintenanceDialog } from './components/maintenance/MaintenanceDialog';
import { HelpDialog } from './components/help/HelpDialog';
import { AssetPeopleReviewDialog } from './components/people/AssetPeopleReviewDialog';
import { ScopedPeopleMaintenanceDialog } from './components/people/ScopedPeopleMaintenanceDialog';
import { PeopleRecognitionRunSummaryDialog } from './components/people/PeopleRecognitionRunSummaryDialog';
import { sortVisibleAssetsForTimeline } from './utilities/groupAssetsByDate';
import { matchesPhotoBridgeFilter, parsePhotoBridgeFilter, photoBridgeFilterOptions, type PhotoBridgeFilter } from './utilities/photoBridgeFilter';
import { matchesNefFilter, nefFilterOptions, parseNefFilter, type NefFilter } from './utilities/nefFilter';
import {
  collectKeywordDescendantIds,
  formatKeywordPathLabel,
  getKeywordPathLabels,
  sortKeywordsByPath
} from './utilities/keywords';
import { prefetchImage } from './utilities/imagePrefetch';
import {
  buildTimelineNavigationYears,
  groupAssetsByCaptureMonth,
  type TimelineMonthGroup,
  type TimelineNavigationYear
} from './utilities/libraryTimeline';
import {
  type AlbumTreeNodeWithDepth,
  type AlbumTreeSortMode,
  buildAlbumTreeDisplayList,
  getDescendantAlbumIdsForGroupIds,
  getEffectiveGroupChildOrderMode,
  getOrderedAlbumTreeSiblingsForCustomSort
} from './utilities/albumTree';
import { getDisplayMediaUrl, getThumbnailMediaUrl } from './utilities/mediaUrls';
import {
  PRESENTATION_CHANNEL_NAME,
  type PresentationMessage,
} from './utilities/presentationChannel';
import {
  compareFilenamesNatural,
  formatAlbumOrderingModeLabel,
  getAlbumOrderingModeInAlbum,
  sortAssetsForSmartAlbumOrder
} from '@tedography/shared';
import type { ListAssetFaceDetectionsResponse, PeopleRecognitionRunSummary, ProcessPeopleAssetResponse } from '@tedography/shared';
import { useAuth } from './context/AuthContext';

const photoStateFilterOptions: PhotoState[] = [
  PhotoState.New,
  PhotoState.Pending,
  PhotoState.Keep,
  PhotoState.Discard
];

const mediaTypeFilterOptions: MediaType[] = [MediaType.Photo, MediaType.Video];
const checkedAlbumIdsStorageKey = 'tedography.checkedAlbumIds';
const expandedAlbumTreeGroupIdsStorageKey = 'tedography.expandedAlbumTreeGroupIds';
const primaryAreaStorageKey = 'tedography.primaryArea';
const libraryBrowseModeStorageKey = 'tedography.libraryBrowseMode';
const timelineNavExpandedYearKeysStorageKey = 'tedography.timelineNavExpandedYears';
const albumResultsPresentationStorageKey = 'tedography.albumResultsPresentation';
const albumTreeSortModeStorageKey = 'tedography.albumTreeSortMode';
const searchPhotoStatesStorageKey = 'tedography.search.photoStates';
const searchAlbumIdsStorageKey = 'tedography.search.albumIds';
const searchGroupIdsStorageKey = 'tedography.search.groupIds';
const searchFilenamePatternStorageKey = 'tedography.search.filenamePattern';
const searchLocationQueryStorageKey = 'tedography.search.locationQuery';
const searchCaptureDateFromStorageKey = 'tedography.search.captureDateFrom';
const searchCaptureDateToStorageKey = 'tedography.search.captureDateTo';
const searchCaptureDateAvailabilityStorageKey = 'tedography.search.captureDateAvailability';
const searchIncludeNoCaptureDateStorageKey = 'tedography.search.includeNoCaptureDate';
const searchPeopleIdsStorageKey = 'tedography.search.peopleIds';
const searchPeopleMatchModeStorageKey = 'tedography.search.peopleMatchMode';
const searchExcludedPeopleIdsStorageKey = 'tedography.search.excludedPeopleIds';
const searchHasNoPeopleStorageKey = 'tedography.search.hasNoPeople';
const searchHasConfirmedPeopleStorageKey = 'tedography.search.hasConfirmedPeople';
const searchHasReviewableFacesStorageKey = 'tedography.search.hasReviewableFaces';
const searchHasKeywordsStorageKey = 'tedography.search.hasKeywords';
const searchIsManuallyEditedImportStorageKey = 'tedography.search.isManuallyEditedImport';
const searchIsAiEditedImportStorageKey = 'tedography.search.isAiEditedImport';
const searchHasManuallyEditedVersionStorageKey = 'tedography.search.hasManuallyEditedVersion';
const searchHasAiEditedVersionStorageKey = 'tedography.search.hasAiEditedVersion';
const searchInEditQueueStorageKey = 'tedography.search.inEditQueue';
const searchEditQueueMatchModeStorageKey = 'tedography.search.editQueueMatchMode';
const searchRatingMinStorageKey = 'tedography.search.ratingMin';
const searchNefStorageKey = 'tedography.search.nef';
const searchPhotoBridgeStorageKey = 'tedography.search.photoBridge';
const searchKeywordIncludeStorageKey = 'tedography.search.keyword.include';
const searchKeywordIncludeModeStorageKey = 'tedography.search.keyword.includeMode';
const searchKeywordExcludeStorageKey = 'tedography.search.keyword.exclude';
const recentKeywordIdsStorageKey = 'tedography.keywords.recent';
const peopleRunSummaryStorageKey = 'tedography.people.runSummary';

function normalizeKeywordLabel(label: string): string {
  return label.trim().replace(/\s+/g, ' ').toLowerCase();
}

function readRecentKeywordIds(): string[] {
  if (typeof window === 'undefined') {
    return [];
  }

  try {
    const raw = window.localStorage.getItem(recentKeywordIdsStorageKey);
    if (!raw) {
      return [];
    }

    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter((value): value is string => typeof value === 'string');
  } catch {
    return [];
  }
}

function isYearGroupNode(node: AlbumTreeNode): boolean {
  return node.nodeType === 'Group' && /^\d{4}$/.test(node.label.trim());
}

function normalizeSmartAlbumSaveLabel(label: string): string {
  return label.trim().replace(/\s+/g, ' ');
}

function normalizeSmartAlbumFilterSpecForComparison(
  filterSpec: SmartAlbumFilterSpec
): SmartAlbumFilterSpec {
  return {
    keywordId:
      typeof filterSpec.keywordId === 'string' && filterSpec.keywordId.trim().length > 0
        ? filterSpec.keywordId.trim()
        : null,
    keywordIncludeDescendants: filterSpec.keywordId && filterSpec.keywordIncludeDescendants === true ? true : null,
    photoState: filterSpec.photoState ?? null,
    yearGroupId:
      typeof filterSpec.yearGroupId === 'string' && filterSpec.yearGroupId.trim().length > 0
        ? filterSpec.yearGroupId.trim()
        : null,
    peopleIds: filterSpec.peopleIds?.length ? [...filterSpec.peopleIds] : null,
    peopleMatchMode: filterSpec.peopleMatchMode ?? null,
    excludedPeopleIds: filterSpec.excludedPeopleIds?.length ? [...filterSpec.excludedPeopleIds] : null,
    hasNoPeople: filterSpec.hasNoPeople === true ? true : null,
    captureDateFrom:
      typeof filterSpec.captureDateFrom === 'string' && filterSpec.captureDateFrom.trim().length > 0
        ? filterSpec.captureDateFrom.trim()
        : null,
    captureDateTo:
      typeof filterSpec.captureDateTo === 'string' && filterSpec.captureDateTo.trim().length > 0
        ? filterSpec.captureDateTo.trim()
        : null,
    captureDateAvailability: filterSpec.captureDateAvailability ?? null,
    ratingMin: filterSpec.ratingMin ?? null,
    locationQuery:
      typeof filterSpec.locationQuery === 'string' && filterSpec.locationQuery.trim().length > 0
        ? filterSpec.locationQuery.trim()
        : null
  };
}

function smartAlbumFilterSpecsEqual(
  left: SmartAlbumFilterSpec,
  right: SmartAlbumFilterSpec
): boolean {
  const l = normalizeSmartAlbumFilterSpecForComparison(left);
  const r = normalizeSmartAlbumFilterSpecForComparison(right);

  return (
    l.keywordId === r.keywordId &&
    l.keywordIncludeDescendants === r.keywordIncludeDescendants &&
    l.photoState === r.photoState &&
    l.yearGroupId === r.yearGroupId &&
    l.peopleMatchMode === r.peopleMatchMode &&
    l.hasNoPeople === r.hasNoPeople &&
    l.captureDateFrom === r.captureDateFrom &&
    l.captureDateTo === r.captureDateTo &&
    l.captureDateAvailability === r.captureDateAvailability &&
    l.ratingMin === r.ratingMin &&
    l.locationQuery === r.locationQuery &&
    (l.peopleIds ?? []).length === (r.peopleIds ?? []).length &&
    (l.peopleIds ?? []).every((id, i) => id === r.peopleIds?.[i]) &&
    (l.excludedPeopleIds ?? []).length === (r.excludedPeopleIds ?? []).length &&
    (l.excludedPeopleIds ?? []).every((id, i) => id === r.excludedPeopleIds?.[i])
  );
}
const timelineZoomLevelStorageKey = 'tedography.timelineZoomLevel';
const detailsPanelsVisibleStorageKey = 'tedography.detailsPanelsVisible';
const leftPanelVisibleStorageKey = 'tedography.leftPanelVisible';
const slideshowLoopStorageKey = 'tedography.slideshow.loop';
const slideshowShuffleStorageKey = 'tedography.slideshow.shuffle';
const slideshowIntervalMsStorageKey = 'tedography.slideshow.intervalMs';
const libraryVisiblePhotoStatesStorageKey = 'tedography.libraryVisiblePhotoStates';
const showFilmstripStorageKey = 'tedography.showFilmstrip';
const peopleReviewSimplifiedViewStorageKey = 'tedography.peopleReview.simplifiedView';
const showThumbnailPhotoStateBadgesStorageKey = 'tedography.showThumbnailPhotoStateBadges';
const showThumbnailKeywordBadgesStorageKey = 'tedography.showThumbnailKeywordBadges';
const showThumbnailHasKeywordsBadgesStorageKey = 'tedography.showThumbnailHasKeywordsBadges';
const showThumbnailEditQueueBadgesStorageKey = 'tedography.showThumbnailEditQueueBadges';
const showThumbnailEditedImportBadgesStorageKey = 'tedography.showThumbnailEditedImportBadges';
const showThumbnailHasEditedVersionBadgesStorageKey = 'tedography.showThumbnailHasEditedVersionBadges';
const showThumbnailEditMethodBadgesStorageKey = 'tedography.showThumbnailEditMethodBadges';
const showThumbnailPhotoBridgeReadyBadgesStorageKey = 'tedography.showThumbnailPhotoBridgeReadyBadges';
const showThumbnailPhotoBridgeEditedBadgesStorageKey = 'tedography.showThumbnailPhotoBridgeEditedBadges';
const showThumbnailPeopleBadgesStorageKey = 'tedography.showThumbnailPeopleBadges';
const showThumbnailOrderingBadgesStorageKey = 'tedography.showThumbnailOrderingBadges';
const showThumbnailRatingBadgesStorageKey = 'tedography.showThumbnailRatingBadges';
const showImmersiveFilenameStorageKey = 'tedography.showImmersiveFilename';
const showGridFilenamesStorageKey = 'tedography.showGridFilenames';
const showAlbumKeywordBadgesStorageKey = 'tedography.showAlbumKeywordBadges';
const showAlbumKeywordStatusBadgeStorageKey = 'tedography.album.showKeywordBadge';
const showAlbumReviewStatusBadgeStorageKey = 'tedography.album.showReviewBadge';
const showAlbumPeopleStatusBadgeStorageKey = 'tedography.album.showPeopleBadge';
const showAlbumDateRangeCaptionStorageKey = 'tedography.album.showDateRangeCaption';
const albumStatusBadgeModeStorageKey = 'tedography.albumStatusBadgeMode';
const showVisibilityPanelStorageKey = 'tedography.showVisibilityPanel';
const assetsBootstrapStorageKey = 'tedography.bootstrap.assets';
const albumTreeBootstrapStorageKey = 'tedography.bootstrap.albumTreeNodes';
const scopedPeopleReviewAssetIdsStorageKey = 'tedography.people.review.scopeAssetIds';

type TedographyPrimaryArea = 'Library' | 'Albums' | 'Search' | 'Maintenance';
type LibraryBrowseMode = 'Flat' | 'Timeline' | 'Albums';
type AlbumResultsPresentation = 'Merged' | 'GroupedByAlbum';
type ViewerMode = 'Grid' | 'Loupe';
type SurveyLayoutMode = 'landscape' | 'portrait';
type SearchPeopleMatchMode = 'Any' | 'All';
type TriState = 'any' | 'yes' | 'no';
type EditQueueMatchMode = 'and' | 'or';

type KeywordQueryClause = {
  keywordId: string;
  includeDescendants: boolean;
};

type KeywordQueryState = {
  include: KeywordQueryClause[];
  includeMode: 'all' | 'any';
  exclude: KeywordQueryClause[];
};

const smartAlbumUnsupportedFiltersMessage =
  "This search can't be saved as a Smart Album. Smart Albums can hold one keyword, one photo state and one year group, but not excluded keywords, Has keywords, Has confirmed people, reviewable faces, albums, filename, RAW file, PhotoBridge or Edit Queue filters.";

type SearchFilters = {
  photoStates: PhotoState[];
  albumIds: string[];
  groupIds: string[];
  filenamePattern: string;
  captureDateFrom: string;
  captureDateTo: string;
  captureDateAvailability: SearchCaptureDateAvailabilityMode;
  peopleIds: string[];
  peopleMatchMode: SearchPeopleMatchMode;
  excludedPeopleIds: string[];
  hasNoPeople: boolean;
  hasConfirmedPeople: boolean;
  hasReviewableFaces: boolean;
  hasKeywords: boolean;
  keywordQuery: KeywordQueryState;
  isManuallyEditedImport: TriState;
  isAiEditedImport: TriState;
  hasManuallyEditedVersion: TriState;
  hasAiEditedVersion: TriState;
  inEditQueue: TriState;
  editQueueMatchMode: EditQueueMatchMode;
  ratingMin: number;
  nef: NefFilter;
  photoBridge: PhotoBridgeFilter;
  locationQuery: string;
};

type AssetsBootstrapScope =
  | { kind: 'all' }
  | { kind: 'albums'; albumIds: string[] };

type AlbumAssetCountStatus = 'known-complete' | 'not-in-current-scope' | 'loading-indeterminate';

type AssetsScopeLoadStatus = 'indeterminate' | 'loading' | 'complete';

type CachedBootstrapAssets = {
  items: MediaAsset[];
  scope: AssetsBootstrapScope;
};

type AppBootstrapCache = {
  assets: CachedBootstrapAssets | null;
  albumTreeNodes: AlbumTreeNode[] | null;
};

type AssetPageResponse = {
  items: MediaAsset[];
  offset: number;
  limit: number;
  hasMore: boolean;
};

type ScopedPeopleReviewAssetIdsState = {
  assetIds: string[];
  scopeType: string;
  scopeLabel: string;
  scopeSourceLabel: string;
};

const appBootstrapCache: AppBootstrapCache = {
  assets: null,
  albumTreeNodes: null
};

const initialAssetsPageSize = 1000;
const backgroundAssetsPageSize = 4000;

function buildAssetsPageRequestPath(scope: AssetsBootstrapScope, offset: number, limit: number): string {
  const params = new URLSearchParams({
    offset: String(offset),
    limit: String(limit)
  });

  if (scope.kind === 'albums' && scope.albumIds.length > 0) {
    params.set('albumIds', scope.albumIds.join(','));
  }

  return `/api/assets?${params.toString()}`;
}

function formatScopedDateLabel(from: string, to: string): string {
  const fromLabel = from.trim();
  const toLabel = to.trim();
  if (fromLabel && toLabel) {
    return `${fromLabel} → ${toLabel}`;
  }

  if (fromLabel) {
    return `${fromLabel} onward`;
  }

  if (toLabel) {
    return `through ${toLabel}`;
  }

  return 'Current date-filtered results';
}

function summarizeScopeLabels(labels: string[], fallbackLabel: string): string {
  if (labels.length === 0) {
    return fallbackLabel;
  }

  const firstLabel = labels[0];
  if (!firstLabel) {
    return fallbackLabel;
  }

  if (labels.length === 1) {
    return firstLabel;
  }

  const secondLabel = labels[1];
  if (!secondLabel) {
    return firstLabel;
  }

  if (labels.length === 2) {
    return `${firstLabel} + ${secondLabel}`;
  }

  return `${firstLabel} + ${secondLabel} + ${labels.length - 2} more`;
}

function moveArrayItem<T>(items: T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex < 0 ||
    fromIndex >= items.length ||
    toIndex < 0 ||
    toIndex >= items.length ||
    fromIndex === toIndex
  ) {
    return items;
  }

  const nextItems = [...items];
  const [moved] = nextItems.splice(fromIndex, 1);
  if (moved === undefined) {
    return items;
  }

  nextItems.splice(toIndex, 0, moved);
  return nextItems;
}

function logBootstrapTiming(label: string, startedAt: number): void {
  if (typeof window === 'undefined') {
    return;
  }

  const elapsedMs = performance.now() - startedAt;
  console.info(`[tedography bootstrap] ${label}: ${elapsedMs.toFixed(1)}ms`);
}

function readSessionStorageJson<T>(key: string): T | null {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    const value = window.sessionStorage.getItem(key);
    if (!value) {
      return null;
    }

    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

function writeSessionStorageJson(key: string, value: unknown): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota/storage issues and fall back to in-memory cache only.
  }
}

function normalizeAssetsBootstrapScope(scope: AssetsBootstrapScope): AssetsBootstrapScope {
  if (scope.kind !== 'albums') {
    return { kind: 'all' };
  }

  return {
    kind: 'albums',
    albumIds: [...new Set(scope.albumIds.map((albumId) => albumId.trim()).filter(Boolean))].sort((left, right) =>
      left.localeCompare(right)
    )
  };
}

function getAssetsBootstrapScopeKey(scope: AssetsBootstrapScope): string {
  return scope.kind === 'albums' ? `albums:${scope.albumIds.join(',')}` : 'all';
}

function readCachedBootstrapAssets(): CachedBootstrapAssets | null {
  const cached = readSessionStorageJson<CachedBootstrapAssets | MediaAsset[]>(assetsBootstrapStorageKey);
  if (Array.isArray(cached)) {
    return {
      items: cached,
      scope: { kind: 'all' }
    };
  }

  if (
    cached &&
    Array.isArray(cached.items) &&
    cached.scope &&
    typeof cached.scope === 'object' &&
    (cached.scope.kind === 'all' ||
      (cached.scope.kind === 'albums' && Array.isArray(cached.scope.albumIds)))
  ) {
    return {
      items: cached.items,
      scope: normalizeAssetsBootstrapScope(cached.scope)
    };
  }

  return null;
}

function readCachedBootstrapAlbumTreeNodes(): AlbumTreeNode[] | null {
  return readSessionStorageJson<AlbumTreeNode[]>(albumTreeBootstrapStorageKey);
}

type AlbumTreeContextMenuState = {
  nodeId: string;
  x: number;
  y: number;
};

const albumTreeContextMenuViewportPaddingPx = 8;

type AssetContextMenuState = {
  x: number;
  y: number;
};

const timelineStickyTopPx = 10;
const timelineActiveMonthOffsetPx = timelineStickyTopPx + 16;
const timelineZoomLevels = [
  { label: 'XS', minWidth: 160 },
  { label: 'S', minWidth: 200 },
  { label: 'M', minWidth: 240 },
  { label: 'L', minWidth: 300 },
  { label: 'XL', minWidth: 360 }
] as const;

const pageStyle: CSSProperties = {
  fontFamily: 'Arial, sans-serif',
  margin: '0 auto',
  maxWidth: 'none',
  padding: '10px 12px 14px',
  boxSizing: 'border-box',
  height: '100vh',
  display: 'flex',
  flexDirection: 'column',
  overflow: 'hidden',
  backgroundColor: '#f3f4f6'
};

const topBarsStackStyle: CSSProperties = {
  display: 'grid',
  gap: '6px',
  flex: '0 0 auto'
};

const topBarStyle: CSSProperties = {
  alignItems: 'center',
  display: 'flex',
  flexWrap: 'nowrap',
  gap: '0',
  padding: '8px',
  border: '1px solid #d6d6d6',
  borderRadius: '10px',
  backgroundColor: '#fbfbfb',
  position: 'relative',
  zIndex: 20,
  minWidth: 0,
  overflow: 'hidden'
};

// Shrinkable middle section — clips when viewport is narrow rather than pushing buttons off-screen
const toolbarScrollContainerStyle: CSSProperties = {
  flex: '0 1 auto',
  minWidth: 0,
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
  flexWrap: 'nowrap',
  overflow: 'hidden'
};

// Always-visible tool buttons (AI Queue, View Options, ⋯ More) — never clip
const toolbarFixedToolsStyle: CSSProperties = {
  flex: '0 0 auto',
  display: 'flex',
  alignItems: 'center',
  gap: '4px',
  marginLeft: '4px'
};

// Grow spacer — pushes Library/Search/People to the far right
const toolbarSpacerStyle: CSSProperties = {
  flex: '1 1 auto'
};

// Far-right area: Library/Search/People + User menu
const toolbarTrailingContainerStyle: CSSProperties = {
  flex: '0 0 auto',
  display: 'flex',
  alignItems: 'center',
  gap: '4px'
};

const secondaryBarStyle: CSSProperties = {
  alignItems: 'center',
  display: 'flex',
  flexWrap: 'wrap',
  gap: '8px',
  rowGap: '6px',
  padding: '6px 8px',
  border: '1px solid #d6d6d6',
  borderRadius: '10px',
  backgroundColor: '#f7f8fa',
  position: 'relative',
  zIndex: 15,
  minWidth: 0
};

const topBarSectionStyle: CSSProperties = {
  alignItems: 'center',
  display: 'flex',
  flexWrap: 'nowrap',
  gap: '4px'
};

const contextMenuStyle: CSSProperties = {
  position: 'fixed',
  minWidth: '180px',
  padding: '6px',
  borderRadius: '10px',
  border: '1px solid #d6d6d6',
  backgroundColor: '#fff',
  boxShadow: '0 12px 28px rgba(15, 23, 42, 0.18)',
  zIndex: 2100,
  display: 'grid',
  gap: '4px'
};

const contextMenuItemStyle: CSSProperties = {
  width: '100%',
  border: '1px solid transparent',
  borderRadius: '8px',
  backgroundColor: 'transparent',
  textAlign: 'left',
  padding: '8px 10px',
  fontSize: '13px',
  cursor: 'pointer'
};

const disabledContextMenuItemStyle: CSSProperties = {
  ...contextMenuItemStyle,
  color: '#999',
  cursor: 'not-allowed'
};

const contextMenuSubmenuTriggerStyle: CSSProperties = {
  ...contextMenuItemStyle,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: '8px'
};

const disabledContextMenuSubmenuTriggerStyle: CSSProperties = {
  ...contextMenuSubmenuTriggerStyle,
  color: '#999',
  cursor: 'not-allowed'
};

const contextMenuSubmenuContainerStyle: CSSProperties = {
  position: 'relative'
};

const contextMenuSubmenuStyle: CSSProperties = {
  ...contextMenuStyle,
  position: 'absolute',
  left: '100%',
  top: '0',
  minWidth: '200px',
  zIndex: 2101
};

const contextMenuIconItemLayoutStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: '16px'
};

const contextMenuItemIconStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  lineHeight: 1
};

const contextMenuDividerStyle: CSSProperties = {
  height: '1px',
  margin: '2px 4px',
  backgroundColor: '#e5e5e5'
};

const primaryAreaControlsStyle: CSSProperties = {
  alignItems: 'center',
  display: 'flex',
  gap: '6px'
};

const toolbarGroupStyle: CSSProperties = {
  ...topBarSectionStyle,
  paddingRight: '8px',
  marginRight: '0',
  borderRight: '1px solid #e3e6ea'
};

const toolbarTrailingGroupStyle: CSSProperties = {
  ...topBarSectionStyle,
  marginLeft: 'auto'
};

const secondaryBarGroupStyle: CSSProperties = {
  ...topBarSectionStyle,
  paddingRight: '8px',
  marginRight: '0',
  borderRight: '1px solid #e3e6ea'
};

const toolbarActionSubgroupStyle: CSSProperties = {
  alignItems: 'center',
  display: 'flex',
  flexWrap: 'nowrap',
  gap: '6px'
};

const toolbarActionDividerStyle: CSSProperties = {
  width: '1px',
  alignSelf: 'stretch',
  backgroundColor: '#d9dde4',
  margin: '0 6px'
};

const shellLayoutStyle: CSSProperties = {
  display: 'grid',
  gap: '10px',
  gridTemplateColumns: '280px minmax(0, 1fr) 320px',
  alignItems: 'stretch',
  height: '100%',
  minHeight: 0
};

const shellLayoutNoLeftStyle: CSSProperties = {
  ...shellLayoutStyle,
  gridTemplateColumns: 'minmax(0, 1fr) 320px'
};

const shellLayoutNoRightStyle: CSSProperties = {
  ...shellLayoutStyle,
  gridTemplateColumns: '280px minmax(0, 1fr)'
};

const shellLayoutMainOnlyStyle: CSSProperties = {
  ...shellLayoutStyle,
  gridTemplateColumns: 'minmax(0, 1fr)'
};

const sidePanelStyle: CSSProperties = {
  border: '1px solid #d6d6d6',
  borderRadius: '10px',
  backgroundColor: '#fafafa',
  padding: '8px',
  boxSizing: 'border-box',
  minHeight: 0,
  height: '100%',
  overflow: 'auto',
  overscrollBehavior: 'contain'
};

const leftPanelStyle: CSSProperties = {
  ...sidePanelStyle,
  display: 'flex',
  flexDirection: 'column',
  overflow: 'hidden'
};

const sidePanelSectionStyle: CSSProperties = {
  borderBottom: '1px solid #e9e9e9',
  paddingBottom: '8px',
  marginBottom: '8px'
};

const albumPanelSectionStyle: CSSProperties = {
  ...sidePanelSectionStyle,
  flex: '1 1 auto',
  minHeight: 0,
  display: 'flex',
  flexDirection: 'column',
  overflow: 'hidden',
  marginBottom: 0
};

const sidePanelHeaderStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: '8px',
  marginBottom: '6px'
};

const sidePanelTitleStyle: CSSProperties = {
  fontSize: '13px',
  fontWeight: 700,
  margin: 0
};

const mainColumnStyle: CSSProperties = {
  minWidth: 0,
  minHeight: 0,
  height: '100%',
  paddingTop: '6px',
  paddingRight: '4px',
  boxSizing: 'border-box',
  overflow: 'auto',
  overscrollBehavior: 'contain'
};

const rightPanelStyle: CSSProperties = {
  ...sidePanelStyle,
  backgroundColor: '#fff'
};

const shellViewportStyle: CSSProperties = {
  flex: 1,
  minHeight: 0,
  overflow: 'hidden',
  paddingTop: '10px'
};

const selectionChipStyle: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px',
  border: '1px solid #cdd9ed',
  backgroundColor: '#eef4ff',
  borderRadius: '999px',
  padding: '4px 10px',
  fontSize: '12px',
  fontWeight: 600
};

const smartAlbumChipStyle: CSSProperties = {
  ...selectionChipStyle,
  borderColor: '#cfc6ef',
  backgroundColor: '#f3f0ff',
  color: '#352169'
};

const contextSummaryStyle: CSSProperties = {
  display: 'grid',
  gap: '4px',
  borderLeft: '3px solid #9aa7b8',
  backgroundColor: '#f8fafc',
  padding: '8px 10px',
  margin: '0 0 8px 0'
};

const smartAlbumContextSummaryStyle: CSSProperties = {
  ...contextSummaryStyle,
  borderLeftColor: '#7c5cc4',
  backgroundColor: '#f7f4ff'
};

const contextSummaryTitleRowStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
  flexWrap: 'wrap',
  minWidth: 0
};

const contextSummaryTitleStyle: CSSProperties = {
  margin: 0,
  fontSize: '14px',
  fontWeight: 700,
  color: '#1f2937'
};

const contextSummaryBadgeStyle: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  borderRadius: '999px',
  border: '1px solid #d5dbe5',
  backgroundColor: '#fff',
  color: '#4b5563',
  padding: '2px 8px',
  fontSize: '12px',
  fontWeight: 700,
  textTransform: 'uppercase',
  letterSpacing: '0.03em'
};

const smartAlbumContextSummaryBadgeStyle: CSSProperties = {
  ...contextSummaryBadgeStyle,
  borderColor: '#cfc6ef',
  color: '#4f3792'
};

const contextSummaryMetaStyle: CSSProperties = {
  margin: 0,
  color: '#5f6b78',
  fontSize: '12px'
};

const topBarSpacerStyle: CSSProperties = {
  flex: '1 1 auto'
};

const menuAnchorStyle: CSSProperties = {
  position: 'relative'
};

const optionsMenuStyle: CSSProperties = {
  minWidth: '180px',
  border: '1px solid #d6d6d6',
  borderRadius: '8px',
  backgroundColor: '#fff',
  boxShadow: '0 10px 24px rgba(0, 0, 0, 0.12)',
  padding: '8px',
  zIndex: 1200,
  display: 'grid',
  gap: '6px'
};

const albumTreeListStyle: CSSProperties = {
  display: 'grid',
  gap: '4px',
  marginTop: '6px'
};

const albumTreeScrollableListStyle: CSSProperties = {
  ...albumTreeListStyle,
  flex: '1 1 auto',
  minHeight: 0,
  marginTop: 0,
  overflow: 'auto',
  overscrollBehavior: 'contain',
  paddingRight: '2px'
};

const albumTreeRowStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  minWidth: 0
};

const albumTreeChevronButtonStyle: CSSProperties = {
  width: '20px',
  minWidth: '20px',
  height: '20px',
  padding: 0,
  borderRadius: '6px',
  fontSize: '12px',
  lineHeight: 1,
  border: '1px solid #d6d6d6',
  backgroundColor: '#fff',
  color: '#1f2937',
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center'
};

const albumTreeSpacerStyle: CSSProperties = {
  width: '20px',
  minWidth: '20px',
  height: '20px'
};

const albumTreeCheckboxCellStyle: CSSProperties = {
  width: '24px',
  minWidth: '24px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center'
};

const albumTreeCheckboxStyle: CSSProperties = {
  margin: 0
};

const albumTreeShiftedCheckboxStyle: CSSProperties = {
  ...albumTreeCheckboxStyle,
  transform: 'none'
};

const filterRowStyle: CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: '8px',
  marginTop: '6px'
};

const searchStickyHeaderStyle: CSSProperties = {
  position: 'sticky',
  top: 0,
  zIndex: 10,
  backgroundColor: '#fafafa',
  paddingBottom: '8px',
  marginBottom: '8px',
  borderBottom: '1px solid #e9e9e9'
};

const filterGroupStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  flexWrap: 'wrap',
  gap: '6px'
};

const filterLabelStyle: CSSProperties = {
  fontWeight: 600,
  fontSize: '12px'
};

const filterOptionLabelStyle: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '4px',
  fontSize: '12px'
};

const filterSubsectionStyle: CSSProperties = {
  display: 'grid',
  gap: '6px',
  marginTop: '8px'
};

const searchPeopleChipRowStyle: CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: '6px',
  marginTop: '6px'
};

const searchPeopleChipStyle: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px',
  borderRadius: '999px',
  border: '1px solid #cdd9ed',
  backgroundColor: '#eef4ff',
  padding: '4px 10px',
  fontSize: '12px',
  fontWeight: 600
};

const filterSubsectionTitleStyle: CSSProperties = {
  margin: 0,
  fontSize: '12px',
  fontWeight: 700,
  color: '#1f2937',
  textTransform: 'uppercase',
  letterSpacing: '0.03em'
};

const toggleOptionLabelStyle: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px',
  fontSize: '12px'
};

const menuBadgeChipStyle: CSSProperties = {
  width: '16px',
  height: '16px',
  borderRadius: '50%',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0
};

const menuBadgeChipIconStyle: CSSProperties = {
  fontSize: '11px',
  color: '#fff'
};

const menuBadgeChipGroupStyle: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '3px',
  flexShrink: 0
};

const compactSelectStyle: CSSProperties = {
  height: '30px',
  borderRadius: '8px',
  border: '1px solid #c8c8c8',
  backgroundColor: '#fff',
  padding: '0 8px',
  fontSize: '12px'
};

const photoStateSummaryListStyle: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
  gap: '6px',
  marginTop: '6px'
};

const photoStateSummaryRowStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: '8px',
  fontSize: '13px',
  minWidth: 0,
  border: '1px solid #e3e6ea',
  borderRadius: '10px',
  backgroundColor: '#fff',
  padding: '6px 8px'
};

const photoStateCountBadgeStyle: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  minWidth: '28px',
  borderRadius: '999px',
  padding: '2px 8px',
  fontSize: '12px',
  border: '1px solid #d7d7d7',
  backgroundColor: '#fafafa',
  color: '#555'
};

const albumPanelHeaderStyle: CSSProperties = {
  display: 'grid',
  gap: '6px',
  marginBottom: '6px'
};

const albumPanelUtilityRowStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '6px',
  flexWrap: 'nowrap'
};

const gridStyle: CSSProperties = {
  display: 'grid',
  gap: '2px',
  gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))'
};

const groupSectionStyle: CSSProperties = {
  marginBottom: '18px'
};

const groupHeaderStyle: CSSProperties = {
  margin: '0 0 8px 0',
  fontSize: '16px'
};

const timelineGroupHeaderStyle: CSSProperties = {
  ...groupHeaderStyle,
  backgroundColor: '#fafafa',
  padding: '8px 0',
  position: 'sticky',
  top: timelineStickyTopPx,
  zIndex: 2
};

const groupMetaStyle: CSSProperties = {
  color: '#666',
  fontSize: '12px',
  marginLeft: '6px'
};

const timelineLayoutStyle: CSSProperties = {
  display: 'block'
};

const timelineYearHeaderStyle: CSSProperties = {
  alignItems: 'center',
  display: 'flex',
  gap: '8px',
  marginBottom: '4px'
};

const timelineMonthButtonStyle: CSSProperties = {
  backgroundColor: '#f4f4f4',
  border: '1px solid #c8c8c8',
  borderRadius: '4px',
  cursor: 'pointer',
  display: 'block',
  fontSize: '12px',
  margin: '4px 0 4px 24px',
  padding: '4px 8px',
  textAlign: 'left',
  width: 'calc(100% - 24px)'
};

const activeTimelineMonthButtonStyle: CSSProperties = {
  ...timelineMonthButtonStyle,
  backgroundColor: '#e8f1ff',
  borderColor: '#1f6feb',
  fontWeight: 600
};

const cardStyle: CSSProperties = {
  border: '1px solid #d6d6d6',
  borderRadius: '8px',
  overflow: 'hidden',
  backgroundColor: '#fff',
  cursor: 'pointer',
  position: 'relative',
  transition: 'border-color 120ms ease, box-shadow 120ms ease, transform 120ms ease'
};

const selectedCardStyle: CSSProperties = {
  border: '2px solid #1f6feb',
  boxShadow: '0 10px 24px rgba(31, 111, 235, 0.16)'
};

const activeCardStyle: CSSProperties = {
  boxShadow: '0 0 0 1px rgba(255, 255, 255, 0.18)'
};

const cardBadgeChipStyle: CSSProperties = {
  width: '18px',
  height: '18px',
  borderRadius: '50%',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  boxShadow: '0 1px 3px rgba(0, 0, 0, 0.35)',
  flexShrink: 0
};

const cardBadgeIconStyle: CSSProperties = {
  fontSize: '12px',
  color: '#fff'
};

const cardTopBadgeRowStyle: CSSProperties = {
  position: 'absolute',
  top: '8px',
  left: '8px',
  zIndex: 2,
  display: 'flex',
  alignItems: 'center',
  gap: '4px'
};

const cardBottomBadgeRowStyle: CSSProperties = {
  position: 'absolute',
  bottom: '5px',
  right: '8px',
  zIndex: 2,
  display: 'flex',
  alignItems: 'center',
  gap: '4px'
};

const cardDropIndicatorStyle: CSSProperties = {
  position: 'absolute',
  top: 0,
  bottom: 0,
  width: '4px',
  backgroundColor: '#1f6feb',
  borderRadius: '2px',
  zIndex: 2,
  pointerEvents: 'none'
};

const thumbnailFrameStyle: CSSProperties = {
  aspectRatio: '4 / 3',
  backgroundColor: '#1f1f1f',
  display: 'flex',
  overflow: 'hidden',
  alignItems: 'center',
  justifyContent: 'center',
  width: '100%',
  position: 'relative'
};

const thumbnailImageStyle: CSSProperties = {
  display: 'block',
  width: '100%',
  height: '100%',
  objectFit: 'contain',
  objectPosition: 'center'
};

const thumbnailFallbackStyle: CSSProperties = {
  color: '#c7c7c7',
  fontSize: '12px'
};

const cardPeopleBadgeChipStyle: CSSProperties = {
  position: 'absolute',
  bottom: '5px',
  left: '6px',
  zIndex: 2
};

const cardSelectedBadgeStyle: CSSProperties = {
  position: 'absolute',
  top: '8px',
  right: '8px',
  zIndex: 2,
  width: '22px',
  height: '22px',
  borderRadius: '999px',
  backgroundColor: '#1f6feb',
  color: '#fff',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontSize: '13px',
  fontWeight: 700,
  boxShadow: '0 2px 6px rgba(0, 0, 0, 0.25)',
  pointerEvents: 'none'
};

const cardActiveRingStyle: CSSProperties = {
  position: 'absolute',
  inset: '4px',
  borderRadius: '6px',
  boxShadow: 'inset 0 0 0 2px rgba(255, 255, 255, 0.92)',
  pointerEvents: 'none',
  zIndex: 1
};

// Shown on every unselected card when touch-selection mode is active.
// Selected cards already show cardSelectedBadgeStyle (blue filled ✓).
const touchSelectEmptyRingStyle: CSSProperties = {
  position: 'absolute',
  top: '8px',
  right: '8px',
  zIndex: 2,
  width: '22px',
  height: '22px',
  borderRadius: '50%',
  border: '2px solid rgba(255,255,255,0.85)',
  backgroundColor: 'rgba(0,0,0,0.25)',
  boxShadow: '0 1px 4px rgba(0,0,0,0.35)',
  pointerEvents: 'none'
};

const cardFilenameCaptionStyle: CSSProperties = {
  padding: '4px 6px',
  fontSize: '12px',
  lineHeight: 1.3,
  color: '#444',
  whiteSpace: 'nowrap',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  textAlign: 'center'
};

const cardHoverLabelStyle: CSSProperties = {
  position: 'absolute',
  left: '6px',
  right: '6px',
  bottom: '6px',
  backgroundColor: 'rgba(0, 0, 0, 0.72)',
  color: '#fff',
  borderRadius: '6px',
  padding: '4px 6px',
  fontSize: '12px',
  lineHeight: 1.2,
  whiteSpace: 'nowrap',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  opacity: 0,
  transition: 'opacity 120ms ease',
  pointerEvents: 'none'
};

const actionsStyle: CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: '6px',
  marginTop: '8px'
};

const loupeViewerStyle: CSSProperties = {
  border: '1px solid #d6d6d6',
  borderRadius: '10px',
  backgroundColor: '#fff',
  padding: '6px',
  display: 'flex',
  flexDirection: 'column',
  minHeight: 0,
  flex: 1
};

const loupeImageWrapStyle: CSSProperties = {
  flex: 1,
  minHeight: 0,
  backgroundColor: '#1f1f1f',
  borderRadius: '8px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  overflow: 'hidden',
  marginBottom: '8px',
  padding: '4px'
};

const loupeImageScrollerStyle: CSSProperties = {
  flex: 1,
  minHeight: 0,
  width: '100%',
  height: '100%',
  overflow: 'auto',
  overscrollBehavior: 'contain'
};

const loupeImageStageStyle: CSSProperties = {
  width: '100%',
  height: '100%',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center'
};

const loupeImageStyle: CSSProperties = {
  maxWidth: '100%',
  maxHeight: '100%',
  width: 'auto',
  height: 'auto',
  objectFit: 'contain',
  display: 'block'
};

const loupeMainColumnStyle: CSSProperties = {
  ...mainColumnStyle,
  overflow: 'hidden',
  display: 'flex',
  flexDirection: 'column',
  gap: '8px'
};

const searchMainColumnStyle: CSSProperties = {
  ...mainColumnStyle,
  paddingTop: 0
};

const stickyAssetChromeStyle: CSSProperties = {
  flex: '0 0 auto',
  backgroundColor: '#f3f4f6',
  position: 'sticky',
  top: 0,
  zIndex: 4,
  paddingBottom: '2px'
};

const stickySearchAssetChromeStyle: CSSProperties = {
  ...stickyAssetChromeStyle,
  marginTop: '-10px',
  paddingTop: '10px'
};

const stickySearchSummaryBlockStyle: CSSProperties = {
  backgroundColor: '#f3f4f6',
  paddingBottom: '6px',
  marginBottom: '2px'
};

const compactPaneMetaTextStyle: CSSProperties = {
  color: '#6b7280',
  fontSize: '12px',
  margin: '0 0 4px 0'
};

const actionButtonStyle: CSSProperties = {
  backgroundColor: '#f4f4f4',
  border: '1px solid #c8c8c8',
  borderRadius: '4px',
  cursor: 'pointer',
  fontSize: '12px',
  padding: '4px 8px'
};

const controlStateStyles = `
html, body, #root {
  height: 100%;
  margin: 0;
  overflow: hidden;
}

body {
  background-color: #f3f4f6;
}

.tdg-app button {
  transition:
    background-color 120ms ease,
    border-color 120ms ease,
    color 120ms ease,
    box-shadow 120ms ease,
    transform 80ms ease;
  box-shadow: 0 1px 0 rgba(0, 0, 0, 0.03);
}

.tdg-app button:hover:not(:disabled) {
  background-color: #ffffff;
  border-color: #9cb0cf;
}

.tdg-app button:active:not(:disabled) {
  background-color: #e9eef5;
  border-color: #8395b0;
  box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.08);
  transform: translateY(1px);
}

.tdg-app button:disabled {
  background-color: #f5f5f5;
  border-color: #dddddd;
  color: #a8a8a8;
  box-shadow: none;
  cursor: not-allowed;
  opacity: 1;
}

.tdg-app button[data-selected='true'] {
  background-color: #e8f1ff;
  border-color: #1f6feb;
  color: #0b4fb3;
  box-shadow: inset 0 0 0 1px rgba(31, 111, 235, 0.14);
}

.tdg-app button[data-selected='true']:hover:not(:disabled) {
  background-color: #deebff;
  border-color: #155dcb;
}

.tdg-app button[data-selected='true']:active:not(:disabled) {
  background-color: #d4e4ff;
  border-color: #155dcb;
}

/* Overflow menu — flat list style */
.tdg-overflow-menu {
  min-width: 240px;
  background: #fff;
  border: 1px solid #d0d5dd;
  border-radius: 10px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.14);
  padding: 4px 0;
  z-index: 2100;
}

.tdg-overflow-section {
  padding: 7px 14px 2px;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.07em;
  text-transform: uppercase;
  color: #9ca3af;
  pointer-events: none;
  user-select: none;
}

.tdg-overflow-divider {
  height: 1px;
  background: #efefef;
  margin: 4px 0;
}

.tdg-overflow-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 7px 14px;
  font-size: 13px;
  text-align: left;
  background: none !important;
  border: none !important;
  border-radius: 0 !important;
  box-shadow: none !important;
  cursor: pointer;
  color: #1f2937;
  line-height: 1.3;
  text-decoration: none;
  transition: background-color 80ms ease !important;
}

.tdg-asset-context-menu button:hover:not(:disabled) {
  background-color: #f0f4f8;
}

.tdg-overflow-item:hover:not(:disabled) {
  background-color: #f0f4f8 !important;
  border-color: transparent !important;
}

.tdg-overflow-item:active:not(:disabled) {
  background-color: #e5eaf0 !important;
  transform: none !important;
}

.tdg-overflow-item:disabled {
  color: #b0b8c5 !important;
  background: none !important;
  border: none !important;
  box-shadow: none !important;
  cursor: not-allowed !important;
  opacity: 1 !important;
}

.tdg-overflow-item[data-selected='true'] {
  color: #1557cc !important;
  font-weight: 500;
  background: none !important;
  border: none !important;
  box-shadow: none !important;
}

.tdg-overflow-item[data-selected='true']:hover:not(:disabled) {
  background-color: #eef3ff !important;
  border-color: transparent !important;
}

.tdg-overflow-icon-row {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 14px 8px;
}

.tdg-overflow-icon-btn {
  width: 32px;
  height: 30px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: #f4f4f4 !important;
  border: 1px solid #c8c8c8 !important;
  border-radius: 5px !important;
  cursor: pointer;
  color: #374151;
  box-shadow: 0 1px 0 rgba(0, 0, 0, 0.04) !important;
  transition: background 120ms ease, border-color 120ms ease !important;
}

.tdg-overflow-icon-btn:hover:not(:disabled) {
  background-color: #fff !important;
  border-color: #9cb0cf !important;
}

.tdg-overflow-icon-btn:active:not(:disabled) {
  background-color: #e9eef5 !important;
  transform: translateY(1px) !important;
}

.tdg-overflow-icon-btn:disabled {
  opacity: 0.35;
  cursor: not-allowed !important;
  transform: none !important;
  box-shadow: none !important;
}

/* Hide desktop-only toolbar groups on touch devices (iPad, phone) */
@media (pointer: coarse) {
  .tdg-desktop-only { display: none !important; }
}

/* Suppress iOS Safari's native image callout on long-press */
[data-grid-card] {
  -webkit-touch-callout: none;
  -webkit-user-select: none;
  user-select: none;
}
/* pointer-events: none on img routes all touch events to the article,
   preventing the browser from treating the element as an image target
   for its native Save/Copy/Open context menu */
[data-grid-card] img {
  pointer-events: none;
  -webkit-touch-callout: none;
}
`;

const detailPanelStyle: CSSProperties = {
  border: '1px solid #d6d6d6',
  borderRadius: '10px',
  padding: '10px',
  marginBottom: '10px',
  backgroundColor: '#fafafa'
};

const detailImageStyle: CSSProperties = {
  width: '100%',
  maxWidth: '520px',
  borderRadius: '8px',
  border: '1px solid #dedede',
  display: 'block',
  marginBottom: '10px'
};

const immersiveButtonStyle: CSSProperties = {
  ...actionButtonStyle,
  marginTop: '4px'
};

const compareButtonStyle: CSSProperties = {
  ...actionButtonStyle,
  fontSize: '12px',
  padding: '5px 8px'
};

const primarySearchButtonStyle: CSSProperties = {
  ...compareButtonStyle,
  backgroundColor: '#1f5fbf',
  borderColor: '#174a95',
  color: '#fff',
  fontWeight: 600
};

const toolbarButtonStyle: CSSProperties = {
  ...compareButtonStyle,
  padding: '4px 8px',
  fontSize: '12px',
  lineHeight: 1.1
};

const toolbarLinkButtonStyle: CSSProperties = {
  ...toolbarButtonStyle,
  textDecoration: 'none',
  color: '#0f172a'
};

const toolbarIconButtonStyle: CSSProperties = {
  ...toolbarButtonStyle,
  width: '32px',
  height: '32px',
  padding: '0',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center'
};

const toolbarIconContentStyle: CSSProperties = {
  fontSize: '18px'
};

const toolbarTitleStyle: CSSProperties = {
  fontSize: '20px',
  marginRight: '2px',
  whiteSpace: 'nowrap'
};

const compactSecondaryButtonStyle: CSSProperties = {
  ...compareButtonStyle,
  padding: '4px 7px',
  whiteSpace: 'nowrap',
  flex: '0 0 auto'
};

const compactDisabledSecondaryButtonStyle: CSSProperties = {
  ...compactSecondaryButtonStyle
};

const disabledToolbarActionButtonStyle: CSSProperties = {
  ...compareButtonStyle,
  opacity: 0.35,
  cursor: 'not-allowed'
};

const stateButtonIconLabelStyle: CSSProperties = {
  ...toolbarButtonStyle,
  display: 'inline-flex',
  alignItems: 'center',
  gap: '3px',
  height: '32px',
  whiteSpace: 'nowrap'
};

const albumTreeLabelButtonStyle: CSSProperties = {
  ...compareButtonStyle,
  flex: '1 1 auto',
  minWidth: 0,
  justifyContent: 'flex-start',
  overflow: 'hidden',
  paddingLeft: '6px',
  paddingRight: '6px'
};

const albumTreeLabelContentStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
  minWidth: 0,
  width: '100%'
};

const albumTreeDateRangeCaptionStyle: CSSProperties = {
  display: 'block',
  width: '100%',
  minWidth: 0,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  fontSize: '10px',
  color: '#9ca3af',
  textAlign: 'left',
  marginTop: '1px'
};

const albumTreeLabelTextStyle: CSSProperties = {
  minWidth: 0,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap'
};

const albumTreeCountStatusBadgeBaseStyle: CSSProperties = {
  flex: '0 0 auto',
  borderRadius: '999px',
  padding: '1px 6px',
  fontSize: '12px',
  fontWeight: 600,
  lineHeight: 1.4,
  border: '1px solid transparent'
};

// The real count (from the server aggregate) is shown as soon as it's known
// — for 'not-in-current-scope' too, since that status is now only about
// whether this album's actual photos are loaded, not about count accuracy.
// Only the true "count itself hasn't loaded yet" case shows a placeholder.
function getAlbumAssetCountStatusLabel(status: AlbumAssetCountStatus, count: number): string {
  if (status === 'loading-indeterminate') {
    return '~';
  }

  return String(count);
}

function getAlbumAssetCountStatusTitle(status: AlbumAssetCountStatus, albumLabel: string): string {
  if (status === 'known-complete') {
    return `Count for "${albumLabel}" is accurate, and its photos are loaded.`;
  }

  if (status === 'not-in-current-scope') {
    return `Count for "${albumLabel}" is accurate, but its photos haven't been loaded yet — check this album to load them.`;
  }

  return `Count for "${albumLabel}" is still loading.`;
}

function getAlbumAssetCountStatusBadgeStyle(status: AlbumAssetCountStatus): CSSProperties {
  if (status === 'known-complete') {
    return {
      ...albumTreeCountStatusBadgeBaseStyle,
      backgroundColor: '#e7f6ec',
      color: '#166534',
      borderColor: '#b7dfc3'
    };
  }

  // 'not-in-current-scope' shares the amber "not yet loaded" treatment with
  // 'loading-indeterminate' below — same color for both, since both mean
  // "don't treat this as loaded/browsable yet"; the label (a real number vs.
  // "~") is what tells them apart.
  return {
    ...albumTreeCountStatusBadgeBaseStyle,
    backgroundColor: '#fff4db',
    color: '#92400e',
    borderColor: '#f5d38c'
  };
}

function getAlbumStatusIconColor(status: AlbumKeywordAssignmentStatus | AlbumReviewAssignmentStatus | AlbumPeopleAssignmentStatus): string {
  if (status === 'complete') return '#16a34a';
  if (status === 'in-progress') return '#d97706';
  return '#dc2626';
}

function getAlbumKeywordStatusTitle(status: AlbumKeywordAssignmentStatus): string {
  if (status === 'complete') return 'Keywords: complete';
  if (status === 'in-progress') return 'Keywords: in progress';
  return 'Keywords: not started';
}

function getAlbumReviewStatusTitle(status: AlbumReviewAssignmentStatus): string {
  if (status === 'complete') return 'Review: complete';
  if (status === 'in-progress') return 'Review: in progress';
  return 'Review: not started';
}

function getAlbumPeopleStatusTitle(status: AlbumPeopleAssignmentStatus): string {
  if (status === 'complete') return 'People: complete';
  if (status === 'in-progress') return 'People: in progress';
  return 'People: not started';
}

function getAssetKeywordStatusDotColor(status: AssetKeywordAssignmentStatus): string {
  if (status === 'complete') return '#16a34a';
  if (status === 'in-progress') return '#d97706';
  return '#9ca3af';
}

const emptyStateStyle: CSSProperties = {
  border: '1px solid #d6d6d6',
  borderRadius: '10px',
  padding: '24px',
  backgroundColor: '#fafafa',
  textAlign: 'center'
};

const emptyStateHeadingStyle: CSSProperties = {
  fontSize: '24px',
  margin: '0 0 8px 0'
};

const emptyStateTextStyle: CSSProperties = {
  color: '#4d4d4d',
  margin: '0 0 16px 0'
};


const immersiveOverlayStyle: CSSProperties = {
  position: 'fixed',
  inset: 0,
  backgroundColor: '#000',
  display: 'flex',
  flexDirection: 'column',
  padding: 0,
  zIndex: 1000
};

const immersiveTopBarStyle: CSSProperties = {
  width: '100%',
  color: '#f5f5f5',
  display: 'flex',
  justifyContent: 'flex-end',
  alignItems: 'center',
  gap: '10px',
  paddingBottom: '6px'
};

const immersiveInfoStyle: CSSProperties = {
  display: 'grid',
  gap: '2px'
};

const immersiveControlsStyle: CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: '8px'
};

const immersiveControlButtonStyle: CSSProperties = {
  backgroundColor: '#1f1f1f',
  border: '1px solid #515151',
  color: '#f3f3f3',
  borderRadius: '6px',
  cursor: 'pointer',
  fontSize: '13px',
  padding: '6px 10px'
};

const immersiveImageWrapStyle: CSSProperties = {
  position: 'relative',
  flex: 1,
  width: '100%',
  height: '100%',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  minHeight: 0,
  overflow: 'hidden',
  padding: 0,
  backgroundColor: '#000'
};

const immersiveImageStyle: CSSProperties = {
  width: 'auto',
  height: 'auto',
  maxWidth: '100%',
  maxHeight: '100%',
  objectFit: 'contain',
  display: 'block'
};

const immersiveBottomHintStyle: CSSProperties = {
  color: '#a9a9a9',
  fontSize: '12px',
  marginTop: '8px'
};

const immersiveFilenameLabelStyle: CSSProperties = {
  position: 'absolute',
  bottom: '14px',
  left: '14px',
  padding: '4px 10px',
  borderRadius: '5px',
  backgroundColor: 'rgba(0, 0, 0, 0.6)',
  color: '#f0f0f0',
  fontSize: '13px',
  pointerEvents: 'none'
};

const slideshowOverlayStyle: CSSProperties = {
  position: 'fixed',
  inset: 0,
  backgroundColor: '#000',
  display: 'flex',
  flexDirection: 'column',
  zIndex: 1200,
};

const slideshowImageAreaStyle: CSSProperties = {
  flex: 1,
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  overflow: 'hidden',
  cursor: 'pointer',
  minHeight: 0,
};

const slideshowImageStyle: CSSProperties = {
  width: 'auto',
  height: 'auto',
  maxWidth: '100%',
  maxHeight: '100%',
  objectFit: 'contain',
  display: 'block',
  userSelect: 'none',
};

const slideshowInfoOverlayStyle: CSSProperties = {
  position: 'absolute',
  bottom: 0,
  left: 0,
  right: 0,
  padding: '32px 20px 16px',
  background: 'linear-gradient(transparent, rgba(0,0,0,0.82))',
  color: '#f0f0f0',
  transition: 'opacity 0.3s ease',
  pointerEvents: 'none',
  display: 'flex',
  flexDirection: 'column',
  gap: '3px',
  fontSize: '13px',
};

const slideshowControlsBarStyle: CSSProperties = {
  width: '100%',
  backgroundColor: '#111',
  borderTop: '1px solid #2a2a2a',
  padding: '8px 16px 10px',
  display: 'flex',
  flexDirection: 'column',
  gap: '6px',
  flexShrink: 0,
  transition: 'opacity 0.4s ease',
};

const slideshowProgressTrackStyle: CSSProperties = {
  width: '100%',
  height: '4px',
  backgroundColor: '#2e2e2e',
  borderRadius: '2px',
  overflow: 'hidden',
};

const slideshowControlsRowStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '10px',
  flexWrap: 'wrap',
};

const slideshowBtnStyle: CSSProperties = {
  backgroundColor: '#1f1f1f',
  border: '1px solid #444',
  color: '#e8e8e8',
  borderRadius: '5px',
  cursor: 'pointer',
  fontSize: '13px',
  padding: '5px 9px',
  lineHeight: 1.3,
};

const slideshowBtnActiveStyle: CSSProperties = {
  ...slideshowBtnStyle,
  backgroundColor: '#2d4a6e',
  borderColor: '#5585b5',
  color: '#d6eaff',
};

const slideshowHintStyle: CSSProperties = {
  color: '#555',
  fontSize: '12px',
  margin: 0,
  userSelect: 'none',
};

const slideshowSpeedGroupStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '6px',
  color: '#aaa',
  fontSize: '12px',
  marginLeft: 'auto',
};

const surveyOverlayStyle: CSSProperties = {
  position: 'fixed',
  inset: 0,
  backgroundColor: '#080808',
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'stretch',
  padding: '16px',
  zIndex: 1100,
  overflow: 'hidden'
};

const surveyContainerStyle: CSSProperties = {
  width: '100%',
  maxWidth: '1200px',
  margin: '0 auto',
  height: 'calc(100vh - 32px)',
  maxHeight: 'calc(100vh - 32px)',
  display: 'flex',
  flexDirection: 'column',
  color: '#f3f3f3',
  backgroundColor: '#101010',
  border: '1px solid #232323',
  borderRadius: '14px',
  boxShadow: '0 24px 80px rgba(0, 0, 0, 0.6)',
  padding: '18px',
  boxSizing: 'border-box',
  position: 'relative',
  zIndex: 1,
  overflow: 'hidden'
};

const surveyHeaderStyle: CSSProperties = {
  flex: '0 0 auto',
  position: 'sticky',
  top: 0,
  zIndex: 2,
  display: 'grid',
  gap: '6px',
  paddingBottom: '6px',
  marginBottom: '4px',
  backgroundColor: '#101010'
};

const surveyHeaderTopRowStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: '12px',
  flexWrap: 'wrap'
};

const surveyHeaderIdentityStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
  flexWrap: 'wrap',
  minWidth: 0
};

const surveyTitleBadgeStyle: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  height: '28px',
  borderRadius: '999px',
  padding: '0 10px',
  backgroundColor: '#171717',
  border: '1px solid #2a2a2a',
  color: '#f5f5f5',
  fontSize: '12px',
  fontWeight: 700,
  letterSpacing: '0.04em',
  textTransform: 'uppercase'
};

const surveyFocusedFilenameStyle: CSSProperties = {
  minWidth: 0,
  maxWidth: '360px',
  color: '#f1f1f1',
  fontSize: '13px',
  fontWeight: 600,
  whiteSpace: 'nowrap',
  overflow: 'hidden',
  textOverflow: 'ellipsis'
};

const surveyCountBadgeStyle: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  height: '28px',
  borderRadius: '999px',
  padding: '0 10px',
  backgroundColor: '#131313',
  border: '1px solid #2d2d2d',
  color: '#d8d8d8',
  fontSize: '12px'
};

const surveyHeaderControlsStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '6px',
  flexWrap: 'wrap',
  justifyContent: 'flex-end'
};

const surveySegmentedControlStyle: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '4px',
  padding: '3px',
  borderRadius: '999px',
  backgroundColor: '#141414',
  border: '1px solid #292929'
};

const surveySegmentButtonStyle: CSSProperties = {
  border: '1px solid transparent',
  borderRadius: '999px',
  backgroundColor: 'transparent',
  color: '#b7b7b7',
  cursor: 'pointer',
  fontSize: '12px',
  fontWeight: 600,
  padding: '6px 10px'
};

const surveySegmentButtonActiveStyle: CSSProperties = {
  backgroundColor: '#262626',
  borderColor: '#3a3a3a',
  color: '#f2f2f2'
};

const surveyActionStripStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '6px',
  flexWrap: 'wrap'
};

const surveyActionButtonStyle: CSSProperties = {
  ...immersiveControlButtonStyle,
  backgroundColor: '#161616',
  border: '1px solid #303030',
  padding: '5px 8px',
  fontSize: '12px'
};

const surveyWorkspaceStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  flex: 1,
  minHeight: 0,
  minWidth: 0,
  overflow: 'hidden'
};

const surveyGridStyle: CSSProperties = {
  display: 'grid',
  width: '100%',
  gap: '10px',
  alignContent: 'stretch',
  flex: 1,
  minHeight: 0,
  minWidth: 0
};

const surveyGridLandscapeStyle: CSSProperties = {
  height: '100%'
};

const surveyGridPortraitStyle: CSSProperties = {
  height: '100%',
  gridAutoFlow: 'column',
  gridAutoColumns: 'minmax(0, 1fr)'
};

const surveyTileStyle: CSSProperties = {
  position: 'relative',
  display: 'flex',
  flexDirection: 'column',
  height: '100%',
  minWidth: 0,
  minHeight: 0,
  cursor: 'pointer'
};

const surveyLandscapeTileStyle: CSSProperties = {
  maxWidth: '100%'
};

const surveyPortraitTileStyle: CSSProperties = {
  minWidth: 0
};

const surveyFocusedTileStyle: CSSProperties = {
  boxShadow: '0 0 0 1px rgba(77, 163, 255, 0.65), 0 0 0 2px rgba(77, 163, 255, 0.12)'
};

const surveyPaneViewportStyle: CSSProperties = {
  width: '100%',
  height: '100%',
  position: 'relative',
  overflow: 'hidden',
  borderRadius: '12px',
  background:
    'radial-gradient(circle at top, rgba(255, 255, 255, 0.04), transparent 42%), #050505',
  border: '1px solid #1d1d1d',
  minHeight: 0
};

const surveyPaneViewportLandscapeStyle: CSSProperties = {};

const surveyPaneViewportPortraitStyle: CSSProperties = {};

const surveyPaneStageStyle: CSSProperties = {
  position: 'absolute',
  inset: 0,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  overflow: 'hidden'
};

const surveyImageTransformStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: '100%',
  height: '100%',
  transformOrigin: 'center center'
};

const surveyImageStyle: CSSProperties = {
  width: 'auto',
  height: 'auto',
  maxWidth: '100%',
  maxHeight: '100%',
  display: 'block',
  backgroundColor: '#050505',
  opacity: 1,
  filter: 'none'
};

const surveyPaneOverlayTopStyle: CSSProperties = {
  position: 'absolute',
  top: '8px',
  left: '8px',
  right: '8px',
  display: 'flex',
  alignItems: 'flex-start',
  justifyContent: 'space-between',
  gap: '6px',
  pointerEvents: 'none'
};

const surveyPaneBadgeGroupStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '4px',
  flexWrap: 'wrap',
  minWidth: 0
};

const surveyPaneBadgeStyle: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  maxWidth: '100%',
  padding: '3px 7px',
  borderRadius: '999px',
  fontSize: '10px',
  lineHeight: 1.2,
  color: '#f3f3f3',
  backgroundColor: 'rgba(10, 10, 10, 0.62)',
  border: '1px solid rgba(255, 255, 255, 0.08)',
  backdropFilter: 'blur(6px)',
  whiteSpace: 'nowrap',
  overflow: 'hidden',
  textOverflow: 'ellipsis'
};

const surveyPaneFocusedBadgeStyle: CSSProperties = {
  ...surveyPaneBadgeStyle,
  color: '#d7ecff',
  borderColor: 'rgba(77, 163, 255, 0.35)',
  backgroundColor: 'rgba(17, 29, 41, 0.74)'
};

const surveyPaneZoomControlsStyle: CSSProperties = {
  position: 'absolute',
  right: '8px',
  bottom: '8px',
  display: 'flex',
  alignItems: 'center',
  gap: '4px',
  padding: '3px',
  borderRadius: '999px',
  backgroundColor: 'rgba(10, 10, 10, 0.72)',
  border: '1px solid rgba(255, 255, 255, 0.08)',
  backdropFilter: 'blur(6px)'
};

const surveyPaneZoomButtonStyle: CSSProperties = {
  width: '28px',
  height: '28px',
  borderRadius: '999px',
  border: '1px solid #3a3a3a',
  backgroundColor: '#151515',
  color: '#f2f2f2',
  cursor: 'pointer',
  fontSize: '12px',
  padding: 0
};

const surveyPaneResetButtonStyle: CSSProperties = {
  ...surveyPaneZoomButtonStyle,
  width: 'auto',
  padding: '0 9px',
  fontSize: '12px',
  whiteSpace: 'nowrap'
};

function getPhotoStateIcon(state: PhotoState): ReactElement {
  switch (state) {
    case PhotoState.Keep:    return <CheckIcon fontSize="inherit" style={{ ...toolbarIconContentStyle, color: '#2da44e' }} />;
    case PhotoState.Discard: return <CloseIcon fontSize="inherit" style={{ ...toolbarIconContentStyle, color: '#cf222e' }} />;
    case PhotoState.Pending: return <PauseCircleOutlineIcon fontSize="inherit" style={{ ...toolbarIconContentStyle, color: '#0969da' }} />;
    case PhotoState.New:     return <RadioButtonUncheckedIcon fontSize="inherit" style={toolbarIconContentStyle} />;
  }
}

function getPhotoStateChipIcon(state: PhotoState): ReactElement {
  switch (state) {
    case PhotoState.Keep:    return <CheckIcon style={cardBadgeIconStyle} />;
    case PhotoState.Discard: return <CloseIcon style={cardBadgeIconStyle} />;
    case PhotoState.Pending: return <PauseCircleOutlineIcon style={cardBadgeIconStyle} />;
    case PhotoState.New:     return <RadioButtonUncheckedIcon style={cardBadgeIconStyle} />;
  }
}

const reviewActions: PhotoState[] = [
  PhotoState.Keep,
  PhotoState.Discard,
  PhotoState.Pending,
  PhotoState.New
];

function formatCaptureDate(dateString?: string | null): string {
  if (typeof dateString !== 'string' || dateString.trim().length === 0) {
    return 'Unknown';
  }

  const parsed = new Date(dateString);
  if (Number.isNaN(parsed.getTime())) {
    return dateString;
  }

  // A capture time of exactly local midnight almost always means no real time
  // was known (e.g. Set Capture Date defaults untimed assets to 12:00 AM) —
  // show just the date rather than a misleadingly precise "12:00:00 AM".
  const isMidnight = parsed.getHours() === 0 && parsed.getMinutes() === 0 && parsed.getSeconds() === 0;
  return isMidnight ? parsed.toLocaleDateString() : parsed.toLocaleString();
}

/**
 * Compact date-range caption for an album's sidebar row, e.g. "Jul 12–19,
 * 2026" (same month), "Mar 15 – Jul 2, 2026" (same year), or "Dec 28, 2025
 * – Jan 3, 2026" (spans years). Null when the album has no dated photos —
 * callers should render nothing in that case rather than a placeholder.
 */
function formatAlbumDateRangeCaption(range: { minTime: number; maxTime: number } | undefined): string | null {
  if (!range) {
    return null;
  }

  const start = new Date(range.minTime);
  const end = new Date(range.maxTime);
  const sameDay =
    start.getFullYear() === end.getFullYear() &&
    start.getMonth() === end.getMonth() &&
    start.getDate() === end.getDate();

  if (sameDay) {
    return start.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  }

  const sameYear = start.getFullYear() === end.getFullYear();
  const sameMonth = sameYear && start.getMonth() === end.getMonth();

  if (sameMonth) {
    const monthLabel = start.toLocaleDateString(undefined, { month: 'short' });
    return `${monthLabel} ${start.getDate()}–${end.getDate()}, ${start.getFullYear()}`;
  }

  if (sameYear) {
    const startLabel = start.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    const endLabel = end.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    return `${startLabel} – ${endLabel}, ${start.getFullYear()}`;
  }

  const startLabel = start.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  const endLabel = end.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  return `${startLabel} – ${endLabel}`;
}

function parseStringArrayFromStorage(value: string | null): string[] {
  if (!value) {
    return [];
  }

  try {
    const parsed = JSON.parse(value) as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter((entry): entry is string => typeof entry === 'string');
  } catch {
    return [];
  }
}

function parseBooleanFromStorage(value: string | null): boolean {
  return value === 'true';
}

function parseTriStateFromStorage(value: string | null): TriState {
  if (value === 'yes' || value === 'no') return value;
  if (value === 'true') return 'yes'; // legacy boolean value from before the tri-state redesign
  return 'any';
}

function parseEditQueueMatchModeFromStorage(value: string | null): EditQueueMatchMode {
  return value === 'or' ? 'or' : 'and';
}

function parseKeywordClausesFromStorage(value: string | null): KeywordQueryClause[] {
  if (!value) {
    return [];
  }

  try {
    const parsed = JSON.parse(value) as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed
      .filter(
        (entry): entry is Record<string, unknown> =>
          typeof (entry as Record<string, unknown>)?.keywordId === 'string' &&
          ((entry as Record<string, unknown>).keywordId as string).length > 0
      )
      .map((entry) => ({
        keywordId: entry.keywordId as string,
        includeDescendants: entry.includeDescendants === true
      }));
  } catch {
    return [];
  }
}

function parseSearchPeopleMatchModeFromStorage(value: string | null): SearchPeopleMatchMode {
  return value === 'All' ? 'All' : 'Any';
}

function parseSearchCaptureDateAvailabilityModeFromStorage(
  value: string | null,
  legacyIncludeNoCaptureDateValue: string | null
): SearchCaptureDateAvailabilityMode {
  if (
    value === 'datedOnly' ||
    value === 'datedOrUndated' ||
    value === 'undatedOnly'
  ) {
    return value;
  }

  return parseBooleanFromStorage(legacyIncludeNoCaptureDateValue)
    ? 'datedOrUndated'
    : 'datedOnly';
}

function parsePrimaryAreaFromStorage(value: string | null): TedographyPrimaryArea {
  if (value === 'Library' || value === 'Search') {
    return value;
  }

  return 'Library';
}

function parseLibraryBrowseModeFromStorage(value: string | null): LibraryBrowseMode {
  if (value === 'Flat' || value === 'Timeline' || value === 'Albums') {
    return value;
  }

  return 'Timeline';
}

function parseAlbumResultsPresentationFromStorage(value: string | null): AlbumResultsPresentation {
  if (value === 'Merged' || value === 'GroupedByAlbum') {
    return value;
  }

  return 'Merged';
}

function parseAlbumTreeSortModeFromStorage(value: string | null): AlbumTreeSortMode {
  if (value === 'Custom' || value === 'Name' || value === 'Month/Name') {
    return value;
  }

  return 'Custom';
}

function parseTimelineZoomLevelFromStorage(value: string | null): number {
  const parsed = Number(value);
  if (Number.isInteger(parsed) && parsed >= 0 && parsed < timelineZoomLevels.length) {
    return parsed;
  }

  return 2;
}

function parsePhotoStatesFromStorage(
  value: string | null,
  fallback: PhotoState[]
): PhotoState[] {
  const parsed = parseStringArrayFromStorage(value)
    .map((entry) => normalizePhotoState(entry))
    .filter((entry): entry is PhotoState => entry !== null)
    .filter((entry, index, array) => array.indexOf(entry) === index)
    .filter((entry) => photoStateFilterOptions.includes(entry));

  return parsed.length > 0 ? parsed : fallback;
}

function getTimelineContentSignature(groups: TimelineMonthGroup[]): string {
  return groups
    .map((group) => {
      const firstAssetId = group.assets[0]?.id ?? '';
      const lastAssetId = group.assets[group.assets.length - 1]?.id ?? '';
      return `${group.key}:${group.assets.length}:${firstAssetId}:${lastAssetId}`;
    })
    .join('|');
}

function getDefaultPhotoStatesForPrimaryArea(area: TedographyPrimaryArea): PhotoState[] | null {
  if (area === 'Library') {
    return [PhotoState.Keep];
  }

  if (area === 'Search') {
    return null;
  }

  return [PhotoState.Keep];
}

function parseLocalDate(value: string): Date | null {
  if (!value) {
    return null;
  }

  const parsed = new Date(`${value}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return parsed;
}

function hasUsableCaptureDateTime(asset: MediaAsset): boolean {
  if (typeof asset.captureDateTime !== 'string' || asset.captureDateTime.trim().length === 0) {
    return false;
  }

  const captureDate = new Date(asset.captureDateTime);
  return !Number.isNaN(captureDate.getTime());
}

function doesAssetMatchSearchCaptureDateRange(
  asset: MediaAsset,
  captureDateFrom: string,
  captureDateTo: string,
  captureDateAvailability: SearchCaptureDateAvailabilityMode
): boolean {
  const hasRange = Boolean(captureDateFrom || captureDateTo);
  const hasUsableCaptureDate = hasUsableCaptureDateTime(asset);

  if (captureDateAvailability === 'undatedOnly') {
    return !hasUsableCaptureDate;
  }

  if (!hasRange) {
    return true;
  }

  if (!hasUsableCaptureDate) {
    return captureDateAvailability === 'datedOrUndated';
  }

  const captureDate = new Date(asset.captureDateTime as string);

  const fromDate = parseLocalDate(captureDateFrom);
  if (fromDate && captureDate < fromDate) {
    return false;
  }

  const toDate = parseLocalDate(captureDateTo);
  if (toDate) {
    const inclusiveEnd = new Date(toDate);
    inclusiveEnd.setHours(23, 59, 59, 999);
    if (captureDate > inclusiveEnd) {
      return false;
    }
  }

  return true;
}

function doesAssetMatchSearchPeopleFilters(
  asset: MediaAsset,
  peopleIds: string[],
  peopleMatchMode: SearchPeopleMatchMode,
  excludedPeopleIds: string[],
  hasNoPeople: boolean,
  hasConfirmedPeople: boolean,
  hasReviewableFaces: boolean,
  reviewableAssetIds: Set<string> | null
): boolean {
  const confirmedPeopleIds = new Set((asset.people ?? []).map((person) => person.personId));

  if (hasNoPeople && confirmedPeopleIds.size > 0) {
    return false;
  }

  if (hasConfirmedPeople && confirmedPeopleIds.size === 0) {
    return false;
  }

  if (hasReviewableFaces && (reviewableAssetIds === null || !reviewableAssetIds.has(asset.id))) {
    return false;
  }

  if (excludedPeopleIds.some((id) => confirmedPeopleIds.has(id))) {
    return false;
  }

  if (peopleIds.length === 0) {
    return true;
  }

  if (peopleMatchMode === 'All') {
    return peopleIds.every((personId) => confirmedPeopleIds.has(personId));
  }

  return peopleIds.some((personId) => confirmedPeopleIds.has(personId));
}

function buildFilenameSearchRegex(pattern: string): RegExp | null {
  const trimmed = pattern.trim();
  if (trimmed.length === 0) {
    return null;
  }

  try {
    return new RegExp(trimmed, 'i');
  } catch {
    return /^$/;
  }
}

function doesAssetMatchSearchFilename(asset: MediaAsset, pattern: string): boolean {
  const regex = buildFilenameSearchRegex(pattern);
  if (!regex) {
    return true;
  }

  return regex.test(asset.filename);
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  const tagName = target.tagName.toLowerCase();
  if (tagName === 'input' || tagName === 'textarea' || tagName === 'select') {
    return true;
  }

  return target.isContentEditable;
}

function arraysEqual(left: string[], right: string[]): boolean {
  if (left.length !== right.length) {
    return false;
  }

  return left.every((id, index) => id === right[index]);
}

function photoStatesEqual(left: PhotoState[], right: PhotoState[]): boolean {
  if (left.length !== right.length) {
    return false;
  }

  return photoStateFilterOptions.every(
    (state) => left.includes(state) === right.includes(state)
  );
}

function getDefaultSearchFilters(): SearchFilters {
  return {
    photoStates: [],
    albumIds: [],
    groupIds: [],
    filenamePattern: '',
    captureDateFrom: '',
    captureDateTo: '',
    captureDateAvailability: 'datedOnly',
    peopleIds: [],
    peopleMatchMode: 'Any',
    excludedPeopleIds: [],
    hasNoPeople: false,
    hasConfirmedPeople: false,
    hasReviewableFaces: false,
    hasKeywords: false,
    keywordQuery: { include: [], includeMode: 'all', exclude: [] },
    isManuallyEditedImport: 'any',
    isAiEditedImport: 'any',
    hasManuallyEditedVersion: 'any',
    hasAiEditedVersion: 'any',
    inEditQueue: 'any',
    editQueueMatchMode: 'and',
    ratingMin: 0,
    nef: 'any',
    photoBridge: 'any',
    locationQuery: '',
  };
}

function searchFiltersEqual(left: SearchFilters | null, right: SearchFilters | null): boolean {
  if (left === null || right === null) {
    return left === right;
  }

  return (
    photoStatesEqual(left.photoStates, right.photoStates) &&
    arraysEqual(left.albumIds, right.albumIds) &&
    arraysEqual(left.groupIds, right.groupIds) &&
    left.filenamePattern === right.filenamePattern &&
    left.captureDateFrom === right.captureDateFrom &&
    left.captureDateTo === right.captureDateTo &&
    left.captureDateAvailability === right.captureDateAvailability &&
    arraysEqual(left.peopleIds, right.peopleIds) &&
    left.peopleMatchMode === right.peopleMatchMode &&
    arraysEqual(left.excludedPeopleIds, right.excludedPeopleIds) &&
    left.hasNoPeople === right.hasNoPeople &&
    left.hasConfirmedPeople === right.hasConfirmedPeople &&
    left.hasReviewableFaces === right.hasReviewableFaces &&
    left.hasKeywords === right.hasKeywords &&
    left.keywordQuery.includeMode === right.keywordQuery.includeMode &&
    left.keywordQuery.include.length === right.keywordQuery.include.length &&
    left.keywordQuery.exclude.length === right.keywordQuery.exclude.length &&
    left.keywordQuery.include.every(
      (c, i) =>
        c.keywordId === right.keywordQuery.include[i]?.keywordId &&
        c.includeDescendants === right.keywordQuery.include[i]?.includeDescendants
    ) &&
    left.keywordQuery.exclude.every(
      (c, i) =>
        c.keywordId === right.keywordQuery.exclude[i]?.keywordId &&
        c.includeDescendants === right.keywordQuery.exclude[i]?.includeDescendants
    ) &&
    left.isManuallyEditedImport === right.isManuallyEditedImport &&
    left.isAiEditedImport === right.isAiEditedImport &&
    left.hasManuallyEditedVersion === right.hasManuallyEditedVersion &&
    left.hasAiEditedVersion === right.hasAiEditedVersion &&
    left.inEditQueue === right.inEditQueue &&
    left.editQueueMatchMode === right.editQueueMatchMode &&
    left.ratingMin === right.ratingMin &&
    left.nef === right.nef &&
    left.photoBridge === right.photoBridge &&
    left.locationQuery === right.locationQuery
  );
}

function hasSearchFilters(filters: SearchFilters): boolean {
  return (
    filters.photoStates.length > 0 ||
    filters.albumIds.length > 0 ||
    filters.groupIds.length > 0 ||
    filters.filenamePattern.trim().length > 0 ||
    filters.captureDateFrom.length > 0 ||
    filters.captureDateTo.length > 0 ||
    filters.captureDateAvailability !== 'datedOnly' ||
    filters.peopleIds.length > 0 ||
    filters.excludedPeopleIds.length > 0 ||
    filters.hasNoPeople ||
    filters.hasConfirmedPeople ||
    filters.hasReviewableFaces ||
    filters.hasKeywords ||
    filters.keywordQuery.include.length > 0 ||
    filters.keywordQuery.exclude.length > 0 ||
    filters.isManuallyEditedImport !== 'any' ||
    filters.isAiEditedImport !== 'any' ||
    filters.hasManuallyEditedVersion !== 'any' ||
    filters.hasAiEditedVersion !== 'any' ||
    filters.inEditQueue !== 'any' ||
    filters.ratingMin > 0 ||
    filters.nef !== 'any' ||
    filters.photoBridge !== 'any'
  );
}

function getAdjacentReplacementAssetId(list: MediaAsset[], currentAssetId: string): string | null {
  const currentIndex = list.findIndex((asset) => asset.id === currentAssetId);
  if (currentIndex < 0) {
    return null;
  }

  const nextAsset = list[currentIndex + 1];
  if (nextAsset) {
    return nextAsset.id;
  }

  const previousAsset = list[currentIndex - 1];
  if (previousAsset) {
    return previousAsset.id;
  }

  return null;
}

function getOverlapLength(startA: number, endA: number, startB: number, endB: number): number {
  return Math.max(0, Math.min(endA, endB) - Math.max(startA, startB));
}

type GridCardLayout = {
  assetId: string;
  node: HTMLElement;
  rect: DOMRect;
  centerX: number;
  centerY: number;
};

function getGridRowTolerance(height: number): number {
  return Math.max(height * 0.6, 24);
}

type AlbumAssetSection = {
  albumId: string;
  albumLabel: string;
  assets: MediaAsset[];
};

function getAncestorGroupIdsForAlbumIds(
  albumIds: string[],
  albumNodesById: Map<string, AlbumTreeNode>
): string[] {
  const ancestorGroupIds = new Set<string>();

  for (const albumId of albumIds) {
    let currentNode = albumNodesById.get(albumId) ?? null;
    let parentId = currentNode?.parentId ?? null;

    while (parentId) {
      currentNode = albumNodesById.get(parentId) ?? null;
      if (!currentNode) {
        break;
      }

      if (currentNode.nodeType === 'Group') {
        ancestorGroupIds.add(currentNode.id);
      }

      parentId = currentNode.parentId;
    }
  }

  return Array.from(ancestorGroupIds);
}

function getAncestorGroupIdsForParentId(
  parentId: string | null,
  albumNodesById: Map<string, AlbumTreeNode>
): string[] {
  const ancestorGroupIds = new Set<string>();
  let currentParentId = parentId;

  while (currentParentId) {
    const currentNode = albumNodesById.get(currentParentId);
    if (!currentNode) {
      break;
    }

    if (currentNode.nodeType === 'Group') {
      ancestorGroupIds.add(currentNode.id);
    }

    currentParentId = currentNode.parentId;
  }

  return Array.from(ancestorGroupIds);
}

function resolveAlbumTreeCreationParentId(selectedNode: AlbumTreeNode | null): string | null {
  if (!selectedNode) {
    return null;
  }

  if (selectedNode.nodeType === 'Group') {
    return selectedNode.id;
  }

  return selectedNode.parentId ?? null;
}

function getPhotoStateBadgeLabel(photoState: PhotoState): string {
  if (photoState === PhotoState.Keep) {
    return 'Keep';
  }

  if (photoState === PhotoState.Pending) {
    return 'Pending';
  }

  if (photoState === PhotoState.Discard) {
    return 'Discard';
  }

  return 'New';
}

function getPhotoStateBadgeColor(photoState: PhotoState): string {
  if (photoState === PhotoState.Keep) {
    return '#1f8f4d';
  }

  if (photoState === PhotoState.Pending) {
    return '#b58813';
  }

  if (photoState === PhotoState.Discard) {
    return '#b4232f';
  }

  return '#5b6573';
}

/** A supplied display can change (rotation, replacement) while the original doesn't. */
function getAssetDisplayVersion(asset: MediaAsset): string | null {
  return asset.displayContentHash ?? asset.originalContentHash ?? null;
}

function getAssetDisplayImageUrl(asset: MediaAsset): string | null {
  if (typeof asset.id === 'string' && asset.id.trim().length > 0) {
    return getDisplayMediaUrl(asset.id, getAssetDisplayVersion(asset));
  }

  return null;
}

function getAssetThumbnailImageUrl(asset: MediaAsset): string | null {
  if (typeof asset.id === 'string' && asset.id.trim().length > 0) {
    return getThumbnailMediaUrl(asset.id, asset.displayContentHash ?? asset.originalContentHash);
  }

  return getAssetDisplayImageUrl(asset);
}

type AssetCardProps = {
  asset: MediaAsset;
  isSelected: boolean;
  isActive: boolean;
  isUpdating: boolean;
  showPhotoStateBadge: boolean;
  showKeywordAssignmentBadge: boolean;
  showHasKeywordsBadge: boolean;
  showAiQueueBadge: boolean;
  showEditedImportBadge: boolean;
  showHasEditedVersionBadge: boolean;
  editMethodBadges: EditMethod[];
  showPhotoBridgeReadyBadge: boolean;
  showPhotoBridgeEditedBadge: boolean;
  showRatingBadge: boolean;
  showPeopleBadge: boolean;
  showFilename?: boolean;
  aiQueueEntry: EditQueueEntryWithFilename | null;
  touchSelectionMode: boolean;
  onCardClick: (event: ReactMouseEvent<HTMLElement>, assetId: string) => void;
  onCardDoubleClick: (assetId: string) => void;
  onLongPress: (assetId: string) => void;
  onCardContextMenu?: (event: ReactMouseEvent<HTMLElement>, assetId: string) => void;
  orderingBadge?: 'suspect' | 'pinned' | null;
  manualOrderDragEnabled?: boolean;
  isManualOrderDragSource?: boolean;
  manualOrderDropEdge?: 'left' | 'right' | null;
  onManualOrderDragStart?: (assetId: string) => void;
  onManualOrderDragOver?: (event: ReactDragEvent<HTMLElement>, assetId: string) => void;
  onManualOrderDrop?: (event: ReactDragEvent<HTMLElement>, assetId: string) => void;
  onManualOrderDragEnd?: () => void;
};

function AssetCard({
  asset,
  isSelected,
  isActive,
  isUpdating,
  showPhotoStateBadge,
  showKeywordAssignmentBadge,
  showHasKeywordsBadge,
  showAiQueueBadge,
  showEditedImportBadge,
  showHasEditedVersionBadge,
  editMethodBadges,
  showPhotoBridgeReadyBadge,
  showPhotoBridgeEditedBadge,
  showRatingBadge,
  showPeopleBadge,
  showFilename = false,
  aiQueueEntry,
  touchSelectionMode,
  onCardClick,
  onCardDoubleClick,
  onLongPress,
  onCardContextMenu,
  orderingBadge = null,
  manualOrderDragEnabled = false,
  isManualOrderDragSource = false,
  manualOrderDropEdge = null,
  onManualOrderDragStart,
  onManualOrderDragOver,
  onManualOrderDrop,
  onManualOrderDragEnd
}: AssetCardProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const pendingClickTimeoutRef = useRef<number | null>(null);
  // Long-press detection for touch multi-select.
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressTriggeredRef = useRef(false);
  const thumbnailImageUrl = getAssetThumbnailImageUrl(asset);
  const displayImageUrl = getAssetDisplayImageUrl(asset);
  const imageUrl = imageFailed ? displayImageUrl : thumbnailImageUrl;
  const photoStateBadgeColor = getPhotoStateBadgeColor(asset.photoState);
  const photoStateLabel = getPhotoStateBadgeLabel(asset.photoState);

  useEffect(() => {
    setImageFailed(false);
  }, [thumbnailImageUrl, displayImageUrl]);

  useEffect(() => {
    return () => {
      if (pendingClickTimeoutRef.current !== null) {
        window.clearTimeout(pendingClickTimeoutRef.current);
      }
      if (longPressTimerRef.current !== null) {
        clearTimeout(longPressTimerRef.current);
      }
    };
  }, []);

  function handleTouchStart(): void {
    longPressTriggeredRef.current = false;
    longPressTimerRef.current = setTimeout(() => {
      longPressTriggeredRef.current = true;
      longPressTimerRef.current = null;
      onLongPress(asset.id);
    }, 500);
  }

  function handleTouchMove(): void {
    // Finger moved — user is scrolling, cancel the long-press.
    if (longPressTimerRef.current !== null) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }

  function handleTouchEnd(): void {
    if (longPressTimerRef.current !== null) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }

  function handleClick(event: ReactMouseEvent<HTMLElement>): void {
    // Suppress the synthetic click that fires right after a long-press touch sequence.
    if (longPressTriggeredRef.current) {
      longPressTriggeredRef.current = false;
      return;
    }

    if (event.shiftKey || event.metaKey || event.ctrlKey || event.altKey) {
      if (pendingClickTimeoutRef.current !== null) {
        window.clearTimeout(pendingClickTimeoutRef.current);
        pendingClickTimeoutRef.current = null;
      }
      onCardClick(event, asset.id);
      return;
    }

    // In touch selection mode every tap is an immediate toggle — no double-click
    // delay needed since double-tap is suppressed via touch-action: manipulation.
    if (touchSelectionMode) {
      onCardClick(event, asset.id);
      return;
    }

    if (event.detail > 1) {
      return;
    }

    if (pendingClickTimeoutRef.current !== null) {
      window.clearTimeout(pendingClickTimeoutRef.current);
    }

    pendingClickTimeoutRef.current = window.setTimeout(() => {
      pendingClickTimeoutRef.current = null;
      onCardClick(event, asset.id);
    }, 220);
  }

  function handleDoubleClick(): void {
    if (touchSelectionMode) return; // no double-click action in touch selection mode
    if (pendingClickTimeoutRef.current !== null) {
      window.clearTimeout(pendingClickTimeoutRef.current);
      pendingClickTimeoutRef.current = null;
    }

    onCardDoubleClick(asset.id);
  }

  return (
    <article
      data-grid-card="true"
      data-asset-id={asset.id}
      data-active={isActive ? 'true' : undefined}
      style={
        isActive
          ? {
              ...cardStyle,
              ...(isSelected ? selectedCardStyle : {}),
              ...activeCardStyle,
              touchAction: 'manipulation',
              ...(isManualOrderDragSource ? { opacity: 0.4 } : {})
            }
          : isSelected
            ? {
                ...cardStyle,
                ...selectedCardStyle,
                touchAction: 'manipulation',
                ...(isManualOrderDragSource ? { opacity: 0.4 } : {})
              }
            : {
                ...cardStyle,
                touchAction: 'manipulation',
                ...(isManualOrderDragSource ? { opacity: 0.4 } : {})
              }
      }
      onClick={handleClick}
      onDoubleClick={handleDoubleClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onContextMenu={(e) => {
        e.preventDefault();
        onCardContextMenu?.(e, asset.id);
      }}
      title={asset.filename}
      draggable={manualOrderDragEnabled}
      onDragStart={
        manualOrderDragEnabled && onManualOrderDragStart
          ? (event) => {
              event.dataTransfer.effectAllowed = 'move';
              onManualOrderDragStart(asset.id);
            }
          : undefined
      }
      onDragOver={
        onManualOrderDragOver ? (event) => onManualOrderDragOver(event, asset.id) : undefined
      }
      onDrop={onManualOrderDrop ? (event) => onManualOrderDrop(event, asset.id) : undefined}
      onDragEnd={onManualOrderDragEnd}
    >
      {manualOrderDropEdge ? (
        <span
          style={{
            ...cardDropIndicatorStyle,
            ...(manualOrderDropEdge === 'left' ? { left: 0 } : { right: 0 })
          }}
        />
      ) : null}
      <div style={thumbnailFrameStyle}>
        <span style={cardTopBadgeRowStyle}>
          {showPhotoStateBadge ? (
            <span
              style={{ ...cardBadgeChipStyle, backgroundColor: photoStateBadgeColor }}
              title={`Review state: ${photoStateLabel}`}
            >
              {getPhotoStateChipIcon(asset.photoState)}
            </span>
          ) : null}
          {showEditedImportBadge && asset.sourceAssetId != null ? (
            <span
              style={{ ...cardBadgeChipStyle, backgroundColor: '#0d9488' }}
              title="Imported from Edit Queue"
            >
              <AutoFixHighIcon style={cardBadgeIconStyle} />
            </span>
          ) : showHasEditedVersionBadge && asset.sourceAssetId == null && (asset.editedAssetIds?.length ?? 0) > 0 ? (
            <span
              style={{ ...cardBadgeChipStyle, backgroundColor: '#6366f1' }}
              title="An edited version of this photo exists"
            >
              <AutoFixHighIcon style={cardBadgeIconStyle} />
            </span>
          ) : null}
          {editMethodBadges.map((method) => (
            <span
              key={method}
              style={{ ...cardBadgeChipStyle, backgroundColor: method === 'ai' ? '#c026d3' : '#57534e' }}
              title={method === 'ai' ? 'Edited with AI' : 'Edited manually'}
            >
              {method === 'ai' ? <AutoAwesomeIcon style={cardBadgeIconStyle} /> : <BrushIcon style={cardBadgeIconStyle} />}
            </span>
          ))}
          {showPhotoBridgeReadyBadge ? (
            <span style={{ ...cardBadgeChipStyle, backgroundColor: '#ea580c' }} title="Ready to edit with PhotoBridge">
              <ScheduleIcon style={cardBadgeIconStyle} />
            </span>
          ) : null}
          {showPhotoBridgeEditedBadge ? (
            <span style={{ ...cardBadgeChipStyle, backgroundColor: '#1e3a8a' }} title="Edited with PhotoBridge">
              <PhotoFilterIcon style={cardBadgeIconStyle} />
            </span>
          ) : null}
          {showRatingBadge && asset.rating ? (
            <span
              style={{ ...cardBadgeChipStyle, backgroundColor: '#f59e0b' }}
              title={`Rating: ${asset.rating} star${asset.rating !== 1 ? 's' : ''}`}
            >
              <span style={{ ...cardBadgeIconStyle, fontWeight: 700 }}>{asset.rating}</span>
            </span>
          ) : null}
          {typeof asset.linkedAudioArchivePath === 'string' && asset.linkedAudioArchivePath.length > 0 ? (
            <span
              style={{ ...cardBadgeChipStyle, backgroundColor: '#ea580c' }}
              title={
                typeof asset.linkedAudioDurationSeconds === 'number'
                  ? `Has linked audio (${Math.round(asset.linkedAudioDurationSeconds)}s)`
                  : 'Has linked audio'
              }
            >
              <VolumeUpIcon style={cardBadgeIconStyle} />
            </span>
          ) : null}
        </span>
        <span style={cardBottomBadgeRowStyle}>
          {showHasKeywordsBadge && (asset.keywordIds?.length ?? 0) > 0 ? (
            <span
              style={{ ...cardBadgeChipStyle, backgroundColor: '#475569' }}
              title={`Has ${asset.keywordIds?.length ?? 0} keyword${asset.keywordIds?.length === 1 ? '' : 's'}`}
            >
              <TagIcon style={cardBadgeIconStyle} />
            </span>
          ) : null}
          {showKeywordAssignmentBadge && asset.keywordAssignmentStatus ? (
            <span
              style={{
                ...cardBadgeChipStyle,
                backgroundColor: getAssetKeywordStatusDotColor(asset.keywordAssignmentStatus)
              }}
              title={`Keywords: ${asset.keywordAssignmentStatus}`}
            >
              <LabelIcon style={cardBadgeIconStyle} />
            </span>
          ) : null}
          {orderingBadge ? (
            <span
              style={{
                ...cardBadgeChipStyle,
                backgroundColor: orderingBadge === 'suspect' ? '#b45309' : '#1f6feb'
              }}
              title={
                orderingBadge === 'suspect'
                  ? 'Capture date is suspect (weak EXIF, changed after import, or marked wrong)'
                  : 'Manually placed in this album'
              }
            >
              {orderingBadge === 'suspect' ? <WarningAmberIcon style={cardBadgeIconStyle} /> : <SwapVertIcon style={cardBadgeIconStyle} />}
            </span>
          ) : null}
          {showAiQueueBadge && aiQueueEntry ? (
            <span
              style={{ ...cardBadgeChipStyle, backgroundColor: '#9333ea' }}
              title={`In Edit Queue${SHOW_EDIT_TYPE ? `: ${EDIT_TYPE_LABELS[aiQueueEntry.editType]}` : ''}${aiQueueEntry.note ? ` — ${aiQueueEntry.note}` : ''}`}
            >
              <PsychologyIcon style={cardBadgeIconStyle} />
            </span>
          ) : null}
        </span>
        {showPeopleBadge && asset.people && asset.people.length > 0 ? (
          <span
            style={{ ...cardPeopleBadgeChipStyle, ...cardBadgeChipStyle, backgroundColor: '#0891b2' }}
            title={`People: ${asset.people.map((p) => p.displayName).join(', ')}`}
          >
            <FaceIcon style={cardBadgeIconStyle} />
          </span>
        ) : null}
        {isSelected
          ? <span style={cardSelectedBadgeStyle}>✓</span>
          : touchSelectionMode
            ? <span style={touchSelectEmptyRingStyle} />
            : null}
        {isActive ? <span style={cardActiveRingStyle} /> : null}
        {imageUrl && !imageFailed ? (
          <img
            src={imageUrl}
            alt={asset.filename}
            style={thumbnailImageStyle}
            loading="lazy"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <span style={thumbnailFallbackStyle}>No preview</span>
        )}
        <span
          style={{
            ...cardHoverLabelStyle,
            opacity: isHovered && !showFilename ? 1 : 0,
            border: isUpdating ? '1px solid #d68e00' : undefined
          }}
        >
          {asset.filename}
        </span>
      </div>
      {showFilename ? <div style={cardFilenameCaptionStyle}>{asset.filename}</div> : null}
    </article>
  );
}

type AssetDetailPanelProps = {
  asset: MediaAsset | null;
};

function AssetDetailPanel({ asset }: AssetDetailPanelProps) {
  if (!asset) {
    return <p style={detailPanelStyle}>No asset selected.</p>;
  }

  const imageUrl = getAssetDisplayImageUrl(asset);

  return (
    <section style={detailPanelStyle}>
      {imageUrl ? (
        <img src={imageUrl} alt={asset.filename} style={detailImageStyle} />
      ) : null}
      <p>
        <strong>Filename:</strong> {asset.filename}
      </p>
      <p>
        <strong>Captured:</strong> {formatCaptureDate(asset.captureDateTime)}
      </p>
      <p>
        <strong>Photo State:</strong> {asset.photoState}
      </p>
    </section>
  );
}

// Right-click, plus long-press on touch, opens the photo context menu on a
// single-photo view (no touch multi-select to conflict with there).
function useImageContextMenuHandlers(onOpenContextMenu: (x: number, y: number) => void) {
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressFiredRef = useRef(false);

  useEffect(() => {
    return () => {
      if (longPressTimerRef.current !== null) {
        clearTimeout(longPressTimerRef.current);
      }
    };
  }, []);

  function cancelLongPress(): void {
    if (longPressTimerRef.current !== null) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }

  return {
    onContextMenu: (event: ReactMouseEvent<HTMLElement>): void => {
      event.preventDefault();
      // Touch long-press is handled by the timer below.
      if ((event.nativeEvent as PointerEvent).pointerType !== 'touch') {
        onOpenContextMenu(event.clientX, event.clientY);
      }
    },
    onTouchStart: (event: ReactTouchEvent<HTMLElement>): void => {
      cancelLongPress();
      longPressFiredRef.current = false;
      const touch = event.touches[0];
      if (event.touches.length !== 1 || !touch) {
        return;
      }

      const { clientX, clientY } = touch;
      longPressTimerRef.current = setTimeout(() => {
        longPressTimerRef.current = null;
        longPressFiredRef.current = true;
        onOpenContextMenu(clientX, clientY);
      }, 500);
    },
    onTouchMove: cancelLongPress,
    onTouchEnd: (event: ReactTouchEvent<HTMLElement>): void => {
      cancelLongPress();
      // Swallow the synthetic click so lifting the finger can't hit a menu item.
      if (longPressFiredRef.current) {
        longPressFiredRef.current = false;
        event.preventDefault();
      }
    },
    onTouchCancel: cancelLongPress
  };
}

type LoupeViewerProps = {
  asset: MediaAsset;
  onOpenImmersive: (assetId: string) => void;
  onOpenContextMenu: (x: number, y: number) => void;
};

function LoupeViewer({
  asset,
  onOpenImmersive,
  onOpenContextMenu
}: LoupeViewerProps) {
  const imageUrl = getAssetDisplayImageUrl(asset);
  const contextMenuHandlers = useImageContextMenuHandlers(onOpenContextMenu);

  return (
    <section style={loupeViewerStyle}>
      <div style={loupeImageWrapStyle}>
        <div style={loupeImageScrollerStyle}>
          <div
            style={loupeImageStageStyle}
            onDoubleClick={() => onOpenImmersive(asset.id)}
            {...contextMenuHandlers}
          >
            {imageUrl ? (
              <img
                src={imageUrl}
                alt={asset.filename}
                style={{ ...loupeImageStyle, WebkitTouchCallout: 'none' }}
                draggable={false}
              />
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}

type ImmersiveViewerProps = {
  asset: MediaAsset;
  index: number;
  total: number;
  hasPrevious: boolean;
  hasNext: boolean;
  showFilename: boolean;
  onClose: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onActiveImageLoad: (assetId: string) => void;
  onOpenContextMenu: (x: number, y: number) => void;
};

function ImmersiveViewer({
  asset,
  showFilename,
  onClose,
  onActiveImageLoad,
  onOpenContextMenu
}: ImmersiveViewerProps) {
  const imageUrl = getAssetDisplayImageUrl(asset);
  const contextMenuHandlers = useImageContextMenuHandlers(onOpenContextMenu);

  return (
    <div style={immersiveOverlayStyle} onClick={onClose}>
      <section
        style={{ width: '100%', height: '100%', display: 'flex', minHeight: 0 }}
        onClick={(event) => event.stopPropagation()}
      >
        <div style={immersiveImageWrapStyle} {...contextMenuHandlers}>
          {imageUrl ? (
            <img
              key={asset.id}
              src={imageUrl}
              alt={asset.filename}
              style={{ ...immersiveImageStyle, WebkitTouchCallout: 'none' }}
              draggable={false}
              onLoad={() => onActiveImageLoad(asset.id)}
            />
          ) : (
            <div style={immersiveImageStyle} />
          )}
          {showFilename ? <span style={immersiveFilenameLabelStyle}>{asset.filename}</span> : null}
        </div>
      </section>
    </div>
  );
}

type SlideshowViewerProps = {
  asset: MediaAsset;
  index: number;
  total: number;
  isPlaying: boolean;
  isLooping: boolean;
  isShuffled: boolean;
  intervalMs: number;
  keywordLabels: string[];
  // Already resolved against the photo / album / global display choice; never coordinates.
  locationText: string | null;
  onExit: () => void;
  onFirst: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onLast: () => void;
  onTogglePlayPause: () => void;
  onToggleLoop: () => void;
  onToggleShuffle: () => void;
  onSetIntervalMs: (ms: number) => void;
  onActiveImageLoad: (assetId: string) => void;
};

function SlideshowViewer({
  asset,
  index,
  total,
  isPlaying,
  isLooping,
  isShuffled,
  intervalMs,
  keywordLabels,
  locationText,
  onExit,
  onFirst,
  onPrevious,
  onNext,
  onLast,
  onTogglePlayPause,
  onToggleLoop,
  onToggleShuffle,
  onSetIntervalMs,
  onActiveImageLoad,
}: SlideshowViewerProps) {
  const [isHovered, setIsHovered] = useState(false);
  const showOverlay = isHovered || !isPlaying;
  const [controlsVisible, setControlsVisible] = useState(true);
  const isPlayingRef = useRef(isPlaying);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Keep ref in sync with prop
  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  const showAndScheduleHide = useCallback(() => {
    setControlsVisible(true);
    if (hideTimerRef.current !== null) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    if (isPlayingRef.current) {
      hideTimerRef.current = setTimeout(() => {
        setControlsVisible(false);
        hideTimerRef.current = null;
      }, 3000);
    }
  }, []);

  // Show controls when paused; schedule hide when playing
  useEffect(() => {
    if (isPlaying) {
      showAndScheduleHide();
    } else {
      if (hideTimerRef.current !== null) {
        clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }
      setControlsVisible(true);
    }
    return () => {
      if (hideTimerRef.current !== null) {
        clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }
    };
  }, [isPlaying, showAndScheduleHide]);

  const imageUrl = getAssetDisplayImageUrl(asset);
  const progressPercent = total > 1 ? (index / (total - 1)) * 100 : 100;


  const peopleNames = (asset.people ?? []).map((p) => p.displayName);

  return (
    <div style={slideshowOverlayStyle} onTouchStart={showAndScheduleHide}>
      <div
        style={slideshowImageAreaStyle}
        onClick={() => { showAndScheduleHide(); onTogglePlayPause(); }}
        onMouseEnter={() => { setIsHovered(true); showAndScheduleHide(); }}
        onMouseLeave={() => setIsHovered(false)}
        title={isPlaying ? 'Click to pause' : 'Click to play'}
      >
        {imageUrl ? (
          <img
            key={asset.id}
            src={imageUrl}
            alt={asset.filename}
            style={slideshowImageStyle}
            draggable={false}
            onLoad={() => onActiveImageLoad(asset.id)}
          />
        ) : (
          <div style={slideshowImageStyle} />
        )}
        <div style={{ ...slideshowInfoOverlayStyle, opacity: showOverlay ? 1 : 0 }}>
          <strong style={{ fontSize: '14px' }}>{asset.filename}</strong>
          {asset.captureDateTime ? <span>{formatCaptureDate(asset.captureDateTime)}</span> : null}
          {locationText ? <span>{locationText}</span> : null}
          {peopleNames.length > 0 ? <span>People: {peopleNames.join(', ')}</span> : null}
          {keywordLabels.length > 0 ? <span>Keywords: {keywordLabels.join(', ')}</span> : null}
        </div>
      </div>

      <div style={{ ...slideshowControlsBarStyle, opacity: controlsVisible ? 1 : 0, pointerEvents: controlsVisible ? 'auto' : 'none' }}>
        <div style={slideshowProgressTrackStyle}>
          <div
            style={{
              height: '100%',
              width: `${progressPercent}%`,
              backgroundColor: '#666',
              borderRadius: '2px',
              transition: 'width 0.4s ease',
            }}
          />
        </div>

        <div style={slideshowControlsRowStyle}>
          <button type="button" style={slideshowBtnStyle} onClick={onFirst} title="First (Home)">
            ⏮
          </button>
          <button type="button" style={slideshowBtnStyle} onClick={onPrevious} title="Previous (←)">
            ◀
          </button>
          <button
            type="button"
            style={{ ...slideshowBtnStyle, minWidth: '60px' }}
            onClick={onTogglePlayPause}
            title="Play / Pause (Space)"
          >
            {isPlaying ? '⏸ Pause' : '▶ Play'}
          </button>
          <button type="button" style={slideshowBtnStyle} onClick={onNext} title="Next (→)">
            ▶
          </button>
          <button type="button" style={slideshowBtnStyle} onClick={onLast} title="Last (End)">
            ⏭
          </button>

          <span style={{ color: '#888', fontSize: '12px', minWidth: '56px' }}>
            {index + 1} / {total}
          </span>

          <button
            type="button"
            style={isLooping ? slideshowBtnActiveStyle : slideshowBtnStyle}
            onClick={onToggleLoop}
            title="Toggle loop"
          >
            Loop
          </button>
          <button
            type="button"
            style={isShuffled ? slideshowBtnActiveStyle : slideshowBtnStyle}
            onClick={onToggleShuffle}
            title="Toggle shuffle (S)"
          >
            Shuffle
          </button>

          <div style={slideshowSpeedGroupStyle}>
            <span>{(intervalMs / 1000).toFixed(intervalMs % 1000 === 0 ? 0 : 1)}s</span>
            <input
              type="range"
              min={2000}
              max={30000}
              step={500}
              value={intervalMs}
              onChange={(e) => onSetIntervalMs(Number(e.target.value))}
              list="tdg-slideshow-speed-ticks"
              style={{ width: '110px', accentColor: '#5585b5' }}
              title="Slide speed"
            />
            <datalist id="tdg-slideshow-speed-ticks">
              <option value={2000} label="2s" />
              <option value={5000} label="5s" />
              <option value={10000} label="10s" />
              <option value={20000} label="20s" />
              <option value={30000} label="30s" />
            </datalist>
          </div>

          <button
            type="button"
            style={{ ...slideshowBtnStyle, marginLeft: 'auto' }}
            onClick={onExit}
            title="Exit slideshow (Esc)"
          >
            Exit
          </button>
        </div>

        <p style={slideshowHintStyle}>
          Space play/pause · ← → navigate · Home/End first/last · F fullscreen · S shuffle · Esc exit
        </p>
      </div>
    </div>
  );
}

type SurveyModeProps = {
  assets: MediaAsset[];
  focusedAsset: MediaAsset;
  focusedIndex: number;
  isUpdating: boolean;
  canSetPhotoState: boolean;
  onClose: () => void;
  onFocusAsset: (assetId: string) => void;
  onOpenImmersiveAsset: (assetId: string) => void;
  onSetPhotoState: (assetId: string, photoState: PhotoState) => void;
};

function SurveyZoomableTile({
  asset,
  layoutMode,
  onFocus,
  onOpenImmersive
}: {
  asset: MediaAsset;
  layoutMode: SurveyLayoutMode;
  onFocus: () => void;
  onOpenImmersive: () => void;
}) {
  const imageUrl = getAssetDisplayImageUrl(asset);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [imageDimensions, setImageDimensions] = useState<{ width: number; height: number } | null>(
    asset.width && asset.height ? { width: asset.width, height: asset.height } : null
  );
  const dragStartRef = useRef<{ x: number; y: number; originX: number; originY: number } | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);

  function clampOffset(nextScale: number, nextOffset: { x: number; y: number }) {
    if (nextScale <= 1) {
      return { x: 0, y: 0 };
    }

    const viewport = viewportRef.current;
    const naturalWidth = imageDimensions?.width ?? asset.width ?? 0;
    const naturalHeight = imageDimensions?.height ?? asset.height ?? 0;

    if (!viewport || naturalWidth <= 0 || naturalHeight <= 0) {
      return nextOffset;
    }

    const viewportWidth = viewport.clientWidth;
    const viewportHeight = viewport.clientHeight;

    if (viewportWidth <= 0 || viewportHeight <= 0) {
      return nextOffset;
    }

    const containScale = Math.min(viewportWidth / naturalWidth, viewportHeight / naturalHeight);
    const fittedWidth = naturalWidth * containScale;
    const fittedHeight = naturalHeight * containScale;
    const scaledWidth = fittedWidth * nextScale;
    const scaledHeight = fittedHeight * nextScale;
    const maxOffsetX = Math.max(0, (scaledWidth - viewportWidth) / 2);
    const maxOffsetY = Math.max(0, (scaledHeight - viewportHeight) / 2);

    return {
      x: Math.max(-maxOffsetX, Math.min(maxOffsetX, nextOffset.x)),
      y: Math.max(-maxOffsetY, Math.min(maxOffsetY, nextOffset.y))
    };
  }

  function handleWheel(event: ReactWheelEvent<HTMLDivElement>): void {
    event.preventDefault();
    const nextScale = Math.max(1, Math.min(4, Number((scale + (event.deltaY < 0 ? 0.25 : -0.25)).toFixed(2))));
    setScale((previous) => {
      if (previous === nextScale) {
        return previous;
      }

      setOffset((currentOffset) => clampOffset(nextScale, currentOffset));
      return nextScale;
    });
  }

  function handleSetScale(nextScale: number): void {
    const clampedScale = Math.max(1, Math.min(4, Number(nextScale.toFixed(2))));
    setScale((previous) => {
      if (previous === clampedScale) {
        return previous;
      }

      setOffset((currentOffset) => clampOffset(clampedScale, currentOffset));
      return clampedScale;
    });
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>): void {
    onFocus();
    if (scale <= 1) {
      return;
    }

    dragStartRef.current = {
      x: event.clientX,
      y: event.clientY,
      originX: offset.x,
      originY: offset.y
    };
    setIsDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>): void {
    if (!dragStartRef.current || scale <= 1) {
      return;
    }

    const deltaX = event.clientX - dragStartRef.current.x;
    const deltaY = event.clientY - dragStartRef.current.y;
    const nextOffset = {
      x: dragStartRef.current.originX + deltaX,
      y: dragStartRef.current.originY + deltaY
    };

    setOffset(clampOffset(scale, nextOffset));
  }

  function handlePointerUp(event: ReactPointerEvent<HTMLDivElement>): void {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    dragStartRef.current = null;
    setIsDragging(false);
  }

  function resetZoom(): void {
    setScale(1);
    setOffset({ x: 0, y: 0 });
    setIsDragging(false);
  }

  return (
    <div
      ref={viewportRef}
      style={{
        ...surveyPaneViewportStyle,
        ...(layoutMode === 'portrait' ? surveyPaneViewportPortraitStyle : surveyPaneViewportLandscapeStyle),
        cursor: scale > 1 ? (isDragging ? 'grabbing' : 'grab') : 'zoom-in'
      }}
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onDoubleClick={onOpenImmersive}
    >
      <div style={surveyPaneStageStyle}>
        <div
          style={{
            ...surveyImageTransformStyle,
            transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`
          }}
        >
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={asset.filename}
              style={{
                ...surveyImageStyle,
                cursor: scale > 1 ? (isDragging ? 'grabbing' : 'grab') : 'zoom-in'
              }}
              draggable={false}
              onLoad={(event) =>
                setImageDimensions({
                  width: event.currentTarget.naturalWidth,
                  height: event.currentTarget.naturalHeight
                })
              }
            />
          ) : (
            <div style={{ ...surveyImageStyle, width: '100%', height: '100%' }} />
          )}
        </div>
      </div>
      <div
        style={surveyPaneZoomControlsStyle}
        onClick={(event) => event.stopPropagation()}
        onPointerDown={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          style={surveyPaneZoomButtonStyle}
          onClick={() => handleSetScale(scale + 0.25)}
          aria-label={`Zoom in ${asset.filename}`}
        >
          +
        </button>
        <button
          type="button"
          style={surveyPaneZoomButtonStyle}
          onClick={() => handleSetScale(scale - 0.25)}
          aria-label={`Zoom out ${asset.filename}`}
        >
          -
        </button>
        <button
          type="button"
          style={surveyPaneResetButtonStyle}
          onClick={resetZoom}
          disabled={scale === 1 && offset.x === 0 && offset.y === 0}
        >
          Reset
        </button>
      </div>
    </div>
  );
}

function SurveyMode({
  assets,
  focusedAsset,
  focusedIndex,
  isUpdating,
  canSetPhotoState,
  onClose,
  onFocusAsset,
  onOpenImmersiveAsset,
  onSetPhotoState
}: SurveyModeProps) {
  const [layoutMode, setLayoutMode] = useState<SurveyLayoutMode>('landscape');
  const surveyGridLayoutStyle =
    layoutMode === 'landscape'
      ? {
          ...surveyGridLandscapeStyle,
          gridTemplateColumns: 'minmax(0, 1fr)',
          gridTemplateRows: `repeat(${assets.length}, minmax(0, 1fr))`
        }
      : {
          ...surveyGridPortraitStyle,
          gridTemplateColumns: `repeat(${assets.length}, minmax(0, 1fr))`,
          gridTemplateRows: 'minmax(0, 1fr)'
        };

  return (
    <div style={surveyOverlayStyle} onClick={onClose}>
      <section style={surveyContainerStyle} onClick={(event) => event.stopPropagation()}>
        <div style={surveyHeaderStyle}>
          <div style={surveyHeaderTopRowStyle}>
            <div style={surveyHeaderIdentityStyle}>
              <span style={surveyTitleBadgeStyle}>Survey</span>
              <span style={surveyFocusedFilenameStyle} title={focusedAsset.filename}>
                {focusedAsset.filename}
              </span>
              <span style={surveyCountBadgeStyle}>
                {focusedIndex + 1} / {assets.length}
              </span>
            </div>
            <div style={surveyHeaderControlsStyle}>
              <div style={surveySegmentedControlStyle} aria-label="Survey layout mode">
                <button
                  type="button"
                  style={{
                    ...surveySegmentButtonStyle,
                    ...(layoutMode === 'landscape' ? surveySegmentButtonActiveStyle : {})
                  }}
                  onClick={() => setLayoutMode('landscape')}
                >
                  Landscape Compare
                </button>
                <button
                  type="button"
                  style={{
                    ...surveySegmentButtonStyle,
                    ...(layoutMode === 'portrait' ? surveySegmentButtonActiveStyle : {})
                  }}
                  onClick={() => setLayoutMode('portrait')}
                >
                  Portrait Compare
                </button>
              </div>
              <button type="button" style={surveyActionButtonStyle} onClick={onClose}>
                Close
              </button>
            </div>
          </div>
          <div style={surveyActionStripStyle}>
            {reviewActions.map((state) => (
              <button
                key={state}
                type="button"
                style={
                  !canSetPhotoState || isUpdating || focusedAsset.photoState === state
                    ? { ...surveyActionButtonStyle, opacity: 0.35, cursor: !canSetPhotoState ? 'not-allowed' : 'default' }
                    : surveyActionButtonStyle
                }
                onClick={() => canSetPhotoState && onSetPhotoState(focusedAsset.id, state)}
                disabled={!canSetPhotoState || isUpdating || focusedAsset.photoState === state}
                title={!canSetPhotoState ? 'Your role cannot change photo state' : `Set focused image to ${state}`}
              >
                {state}
              </button>
            ))}
          </div>
        </div>

        <div style={surveyWorkspaceStyle}>
          <div
            style={{
              ...surveyGridStyle,
              ...surveyGridLayoutStyle
            }}
          >
          {assets.map((asset) => {
            const photoStateColor = getPhotoStateBadgeColor(asset.photoState);
            const isFocused = asset.id === focusedAsset.id;

            return (
              <article
                key={asset.id}
                style={{
                  ...surveyTileStyle,
                  ...(layoutMode === 'landscape' ? surveyLandscapeTileStyle : surveyPortraitTileStyle),
                  ...(isFocused ? surveyFocusedTileStyle : {})
                }}
                onClick={() => onFocusAsset(asset.id)}
                title={`${asset.filename} | ${asset.photoState} | ${formatCaptureDate(asset.captureDateTime)}`}
              >
                <SurveyZoomableTile
                  asset={asset}
                  layoutMode={layoutMode}
                  onFocus={() => onFocusAsset(asset.id)}
                  onOpenImmersive={() => onOpenImmersiveAsset(asset.id)}
                />
                <div style={surveyPaneOverlayTopStyle}>
                  <div style={surveyPaneBadgeGroupStyle}>
                    <span style={surveyPaneBadgeStyle} title={asset.filename}>
                      {asset.filename}
                    </span>
                    {isFocused ? <span style={surveyPaneFocusedBadgeStyle}>Focused</span> : null}
                  </div>
                  <div style={surveyPaneBadgeGroupStyle}>
                    <span
                      style={{
                        ...surveyPaneBadgeStyle,
                        backgroundColor: photoStateColor,
                        borderColor: photoStateColor,
                        color: '#fff'
                      }}
                    >
                      {getPhotoStateBadgeLabel(asset.photoState)}
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
          </div>
        </div>
      </section>
    </div>
  );
}

function computePeopleRunSummary(
  requestedAssetIds: string[],
  results: PromiseSettledResult<{ assetId: string; response: ProcessPeopleAssetResponse }>[],
  scopeLabel: string,
  scopeType: string
): PeopleRecognitionRunSummary {
  const processedAssetIds: string[] = [];
  const notProcessedAssetIds: string[] = [];
  const failedAssetIds: string[] = [];
  const assetIdsWithFacesDetected: string[] = [];
  const assetIdsWithSuggestedMatches: string[] = [];
  const assetIdsWithConfirmedPeople: string[] = [];
  const assetIdsWithUnmatchedFaces: string[] = [];
  const assetIdsWithUserIgnoredFaces: string[] = [];
  const assetIdsWithPipelineIgnoredFaces: string[] = [];
  const assetIdsWithNoFacesDetected: string[] = [];

  results.forEach((result, index) => {
    const assetId = requestedAssetIds[index];
    if (assetId === undefined) return;

    if (result.status === 'rejected') {
      failedAssetIds.push(assetId);
      return;
    }

    const { response } = result.value;

    if (!response.processed) {
      notProcessedAssetIds.push(assetId);
      return;
    }

    processedAssetIds.push(assetId);

    if (response.detections.length === 0) {
      assetIdsWithNoFacesDetected.push(assetId);
      return;
    }

    assetIdsWithFacesDetected.push(assetId);

    if (response.detections.some((d) => d.matchStatus === 'suggested' || d.matchStatus === 'autoMatched')) {
      assetIdsWithSuggestedMatches.push(assetId);
    }
    if (response.detections.some((d) => d.matchStatus === 'confirmed')) {
      assetIdsWithConfirmedPeople.push(assetId);
    }
    if (response.detections.some((d) => d.matchStatus === 'unmatched')) {
      assetIdsWithUnmatchedFaces.push(assetId);
    }

    const userIgnoredDetectionIds = new Set(
      response.reviews.filter((r) => r.decision === 'ignored').map((r) => r.faceDetectionId)
    );
    if (response.detections.some((d) => d.matchStatus === 'ignored' && userIgnoredDetectionIds.has(d.id))) {
      assetIdsWithUserIgnoredFaces.push(assetId);
    }
    if (response.detections.some((d) => d.matchStatus === 'ignored' && !userIgnoredDetectionIds.has(d.id))) {
      assetIdsWithPipelineIgnoredFaces.push(assetId);
    }
  });

  return {
    scopeLabel,
    scopeType,
    requestedAssetIds,
    processedAssetIds,
    assetIdsWithFacesDetected,
    assetIdsWithSuggestedMatches,
    assetIdsWithConfirmedPeople,
    assetIdsWithUnmatchedFaces,
    assetIdsWithUserIgnoredFaces,
    assetIdsWithPipelineIgnoredFaces,
    assetIdsWithNoFacesDetected,
    failedAssetIds,
    notProcessedAssetIds
  };
}

export default function App() {
  const { user, users, logout, can, canInAlbum } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [healthStatus, setHealthStatus] = useState('loading');
  const [assets, setAssets] = useState<MediaAsset[]>(() => {
    const cached = appBootstrapCache.assets ?? readCachedBootstrapAssets();
    if (cached) {
      appBootstrapCache.assets = cached;
      return cached.items;
    }

    return [];
  });
  const [albumTreeNodes, setAlbumTreeNodes] = useState<AlbumTreeNode[]>(() => {
    const cached = appBootstrapCache.albumTreeNodes ?? readCachedBootstrapAlbumTreeNodes();
    if (cached) {
      appBootstrapCache.albumTreeNodes = cached;
      return cached;
    }

    return [];
  });
  const [albumCaptureDateRanges, setAlbumCaptureDateRanges] = useState<AlbumCaptureDateRange[]>([]);
  // null = not yet loaded (every album's count badge shows loading); once
  // loaded, every album gets a real count, regardless of checked/scope state.
  const [albumAssetCountsFromServer, setAlbumAssetCountsFromServer] = useState<AlbumAssetCount[] | null>(null);
  const [assetsLoading, setAssetsLoading] = useState(() => !(appBootstrapCache.assets ?? readCachedBootstrapAssets()));
  const [assetsScopeLoadStatus, setAssetsScopeLoadStatus] = useState<AssetsScopeLoadStatus>(() =>
    appBootstrapCache.assets ?? readCachedBootstrapAssets() ? 'indeterminate' : 'loading'
  );
  const [loadedAssetsScope, setLoadedAssetsScope] = useState<AssetsBootstrapScope>(() => {
    const cached = appBootstrapCache.assets ?? readCachedBootstrapAssets();
    if (cached) {
      appBootstrapCache.assets = cached;
      return cached.scope;
    }

    return { kind: 'all' };
  });
  const [albumTreeLoading, setAlbumTreeLoading] = useState(
    () => !(appBootstrapCache.albumTreeNodes ?? readCachedBootstrapAlbumTreeNodes())
  );
  const [assetsError, setAssetsError] = useState<string | null>(null);
  const [albumTreeError, setAlbumTreeError] = useState<string | null>(null);
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [suppliedDisplayImportOpen, setSuppliedDisplayImportOpen] = useState(false);
  const [attachNefOpen, setAttachNefOpen] = useState(false);
  const [assetIdsToMove, setAssetIdsToMove] = useState<string[] | null>(null);
  const [importDialogInitialAlbumDestination, setImportDialogInitialAlbumDestination] =
    useState<ImportAssetsDialogInitialAlbumDestination | null>(null);
  const [moveDialogNodeId, setMoveDialogNodeId] = useState<string | null>(null);
  const [createTopLevelGroupDialogOpen, setCreateTopLevelGroupDialogOpen] = useState(false);
  const [moveAssetsDialogOpen, setMoveAssetsDialogOpen] = useState(false);
  const [setCaptureDateDialogOpen, setSetCaptureDateDialogOpen] = useState(false);
  const [setLocationDialogOpen, setSetLocationDialogOpen] = useState(false);
  const [editQueueEntries, setEditQueueEntries] = useState<EditQueueEntryWithFilename[]>([]);
  const [editQueueLoading, setEditQueueLoading] = useState(false);
  const [editQueueRefreshing, setEditQueueRefreshing] = useState(false);
  const [editQueueError, setEditQueueError] = useState<string | null>(null);
  const [addToEditQueueDialogOpen, setAddToEditQueueDialogOpen] = useState(false);
  const [slidesToPrepare, setSlidesToPrepare] = useState<{ slides: SlideToPrepare[]; otherCount: number } | null>(null);
  // 'add' = bulk-add the current selection (toolbar); 'edit' = change the note &
  // type of the single already-queued selected asset (AI menu).
  const [addToEditQueueDialogMode, setAddToEditQueueDialogMode] = useState<'add' | 'edit'>('add');
  const [editQueueDialogOpen, setEditQueueDialogOpen] = useState(false);
  const [editQueueExportNotice, setEditQueueExportNotice] = useState<string | null>(null);
  const [editQueueExportError, setEditQueueExportError] = useState<string | null>(null);
  const [editQueueExporting, setEditQueueExporting] = useState(false);
  const [editQueueExportDialogOpen, setEditQueueExportDialogOpen] = useState(false);
  const [editQueueExportForChatGpt, setEditQueueExportForChatGpt] = useState(false);
  const [autoImportNotice, setAutoImportNotice] = useState<string | null>(null);
  const [editQueueImportResults, setEditQueueImportResults] = useState<ImportEditedResult[] | null>(null);
  const [editQueueImportError, setEditQueueImportError] = useState<string | null>(null);
  const [editQueueImporting, setEditQueueImporting] = useState(false);
  const [editQueueClassifyCandidates, setEditQueueClassifyCandidates] = useState<EditedFileCandidate[]>([]);
  const [editQueueClassifyCommitting, setEditQueueClassifyCommitting] = useState(false);
  const [editQueueClearFolderNotice, setEditQueueClearFolderNotice] = useState<string | null>(null);
  const [editQueueClearFolderError, setEditQueueClearFolderError] = useState<string | null>(null);
  const [editFolderFiles, setEditFolderFiles] = useState<EditFolderFile[]>([]);
  const [editFolderInfo, setEditFolderInfo] = useState<EditFolderInfo | null>(null);
  const [editQueueExportResults, setEditQueueExportResults] = useState<ExportItemResult[] | null>(null);
  const [editFolderFilesLoading, setEditFolderFilesLoading] = useState(false);
  const [editFolderFilesError, setEditFolderFilesError] = useState<string | null>(null);
  const [editQueueImportCandidateCount, setEditQueueImportCandidateCount] = useState(0);
  const [publishToGooglePhotosOpen, setPublishToGooglePhotosOpen] = useState(false);
  const [printDialogOpen, setPrintDialogOpen] = useState(false);
  const [exportPhotosDialogOpen, setExportPhotosDialogOpen] = useState(false);
  const [sendToFrameOpen, setSendToFrameOpen] = useState(false);
  const [addToShowOpen, setAddToShowOpen] = useState(false);
  const [frameEnabled, setFrameEnabled] = useState(false);
  useEffect(() => {
    getFrameStatus()
      .then((status) => setFrameEnabled(status.enabled))
      .catch(() => setFrameEnabled(false));
  }, []);
  const [editHistoryDialogOpen, setEditHistoryDialogOpen] = useState(false);
  const [editLookupDialogOpen, setEditLookupDialogOpen] = useState(false);
  const [editDiagnosticsDialogOpen, setEditDiagnosticsDialogOpen] = useState(false);
  const [editHistoryEntries, setEditHistoryEntries] = useState<EditHistoryEntryWithNavigation[]>([]);
  const [editHistoryLoading, setEditHistoryLoading] = useState(false);
  const [editHistoryError, setEditHistoryError] = useState<string | null>(null);
  const [editHistoryArchives, setEditHistoryArchives] = useState<EditHistoryArchive[]>([]);
  const [editHistoryArchivesDialogOpen, setEditHistoryArchivesDialogOpen] = useState(false);
  const [editHistoryArchivesLoading, setEditHistoryArchivesLoading] = useState(false);
  const [editHistoryArchivesError, setEditHistoryArchivesError] = useState<string | null>(null);
  const [editHistoryArchiveViewDialogOpen, setEditHistoryArchiveViewDialogOpen] = useState(false);
  const [editHistoryArchiveViewName, setEditHistoryArchiveViewName] = useState('');
  const [editHistoryArchiveViewEntries, setEditHistoryArchiveViewEntries] = useState<EditHistoryEntryWithNavigation[]>([]);
  const [editHistoryArchiveViewLoading, setEditHistoryArchiveViewLoading] = useState(false);
  const [editHistoryArchiveViewError, setEditHistoryArchiveViewError] = useState<string | null>(null);
  const [maintenanceDialogOpen, setMaintenanceDialogOpen] = useState(false);
  const [helpDialogOpen, setHelpDialogOpen] = useState(false);
  const [manageWritersAlbum, setManageWritersAlbum] = useState<AlbumTreeNode | null>(null);
  const [defaultLocationAlbum, setDefaultLocationAlbum] = useState<AlbumTreeNode | null>(null);
  const [locationDisplayAlbum, setLocationDisplayAlbum] = useState<AlbumTreeNode | null>(null);
  const [fillMissingLocationsAlbum, setFillMissingLocationsAlbum] = useState<AlbumTreeNode | null>(null);
  const [changePinOpen, setChangePinOpen] = useState(false);
  const [keywordManagementDialogOpen, setKeywordManagementDialogOpen] = useState(false);
  const [assetPeopleReviewDialogOpen, setAssetPeopleReviewDialogOpen] = useState(false);
  const [albumTreeContextMenu, setAlbumTreeContextMenu] = useState<AlbumTreeContextMenuState | null>(null);
  const [albumTreeOrderSubmenuOpen, setAlbumTreeOrderSubmenuOpen] = useState(false);
  const [albumTreeKeywordStatusSubmenuOpen, setAlbumTreeKeywordStatusSubmenuOpen] = useState(false);
  const [albumTreeReviewStatusSubmenuOpen, setAlbumTreeReviewStatusSubmenuOpen] = useState(false);
  const [albumTreePeopleStatusSubmenuOpen, setAlbumTreePeopleStatusSubmenuOpen] = useState(false);
  const albumTreeContextMenuRef = useRef<HTMLDivElement | null>(null);
  const [assetContextMenu, setAssetContextMenu] = useState<AssetContextMenuState | null>(null);
  const assetContextMenuRef = useRef<HTMLDivElement | null>(null);
  const albumTreeListRef = useRef<HTMLDivElement | null>(null);
  const albumTreeNodeButtonRefs = useRef(new Map<string, HTMLButtonElement>());
  const checkedAlbumRevealIndexRef = useRef(-1);
  const pendingCheckedAlbumRevealIdRef = useRef<string | null>(null);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [albumMembershipNotice, setAlbumMembershipNotice] = useState<{
    kind: 'success' | 'error';
    message: string;
  } | null>(null);
  const [peopleRecognitionNotice, setPeopleRecognitionNotice] = useState<{
    kind: 'success' | 'error';
    message: string;
    reviewAssetId?: string;
  } | null>(null);
  const [scopedPeopleDialogOpen, setScopedPeopleDialogOpen] = useState(false);
  const [scopedPeopleSummary, setScopedPeopleSummary] = useState<PeopleScopedAssetSummaryResponse | null>(null);
  const [scopedPeopleSummaryLoading, setScopedPeopleSummaryLoading] = useState(false);
  const [scopedPeopleBusyAction, setScopedPeopleBusyAction] = useState<null | 'process' | 'reprocess'>(null);
  const [scopedPeopleError, setScopedPeopleError] = useState<string | null>(null);
  const [scopedPeopleNotice, setScopedPeopleNotice] = useState<string | null>(null);
  const [assetMaintenanceBusy, setAssetMaintenanceBusy] = useState<null | 'reimport' | 'rebuild'>(null);
  const [assetMaintenanceMessage, setAssetMaintenanceMessage] = useState<string | null>(null);
  const [assetMaintenanceError, setAssetMaintenanceError] = useState(false);
  const [isCropping, setIsCropping] = useState(false);
  const [cropAssetId, setCropAssetId] = useState<string | null>(null);
  const [cropBaselineMtime, setCropBaselineMtime] = useState<number | null>(null);
  const [updatingAssetIds, setUpdatingAssetIds] = useState<Record<string, boolean>>({});
  const [peopleRecognitionBusy, setPeopleRecognitionBusy] = useState(false);
  const [runSummary, setRunSummary] = useState<PeopleRecognitionRunSummary | null>(
    () => readSessionStorageJson<PeopleRecognitionRunSummary>(peopleRunSummaryStorageKey)
  );
  const [runSummaryRefreshing, setRunSummaryRefreshing] = useState(false);
  const [runSummaryConfirmingSuggested, setRunSummaryConfirmingSuggested] = useState(false);
  const [mediaTypeFilters, setMediaTypeFilters] = useState<MediaType[]>([]);
  const [libraryVisiblePhotoStates, setLibraryVisiblePhotoStates] = useState<PhotoState[]>(() => {
    if (typeof window === 'undefined') {
      return [PhotoState.Keep];
    }

    return parsePhotoStatesFromStorage(
      window.localStorage.getItem(libraryVisiblePhotoStatesStorageKey),
      [PhotoState.Keep]
    );
  });
  const [searchPhotoStates, setSearchPhotoStates] = useState<PhotoState[]>(() => {
    if (typeof window === 'undefined') {
      return [];
    }

    return parsePhotoStatesFromStorage(window.localStorage.getItem(searchPhotoStatesStorageKey), []);
  });
  const [searchAlbumIds, setSearchAlbumIds] = useState<string[]>(() => {
    if (typeof window === 'undefined') {
      return [];
    }

    return parseStringArrayFromStorage(window.localStorage.getItem(searchAlbumIdsStorageKey));
  });
  const [searchGroupIds, setSearchGroupIds] = useState<string[]>(() => {
    if (typeof window === 'undefined') {
      return [];
    }

    return parseStringArrayFromStorage(window.localStorage.getItem(searchGroupIdsStorageKey));
  });
  const [searchFilenamePattern, setSearchFilenamePattern] = useState<string>(() => {
    if (typeof window === 'undefined') {
      return '';
    }

    return window.localStorage.getItem(searchFilenamePatternStorageKey) ?? '';
  });
  const [searchLocationQuery, setSearchLocationQuery] = useState<string>(() => {
    if (typeof window === 'undefined') {
      return '';
    }

    return window.localStorage.getItem(searchLocationQueryStorageKey) ?? '';
  });
  const [searchCaptureDateFrom, setSearchCaptureDateFrom] = useState<string>(() => {
    if (typeof window === 'undefined') {
      return '';
    }

    return window.localStorage.getItem(searchCaptureDateFromStorageKey) ?? '';
  });
  const [searchCaptureDateTo, setSearchCaptureDateTo] = useState<string>(() => {
    if (typeof window === 'undefined') {
      return '';
    }

    return window.localStorage.getItem(searchCaptureDateToStorageKey) ?? '';
  });
  const [searchCaptureDateAvailability, setSearchCaptureDateAvailability] =
    useState<SearchCaptureDateAvailabilityMode>(() => {
    if (typeof window === 'undefined') {
      return 'datedOnly';
    }

    return parseSearchCaptureDateAvailabilityModeFromStorage(
      window.localStorage.getItem(searchCaptureDateAvailabilityStorageKey),
      window.localStorage.getItem(searchIncludeNoCaptureDateStorageKey)
    );
  });
  const [searchPeopleIds, setSearchPeopleIds] = useState<string[]>(() => {
    if (typeof window === 'undefined') {
      return [];
    }

    return parseStringArrayFromStorage(window.localStorage.getItem(searchPeopleIdsStorageKey));
  });
  const [searchPeopleMatchMode, setSearchPeopleMatchMode] = useState<SearchPeopleMatchMode>(() => {
    if (typeof window === 'undefined') {
      return 'Any';
    }

    return parseSearchPeopleMatchModeFromStorage(window.localStorage.getItem(searchPeopleMatchModeStorageKey));
  });
  const [searchExcludedPeopleIds, setSearchExcludedPeopleIds] = useState<string[]>(() =>
    typeof window !== 'undefined'
      ? parseStringArrayFromStorage(window.localStorage.getItem(searchExcludedPeopleIdsStorageKey))
      : []
  );
  const [searchHasNoPeople, setSearchHasNoPeople] = useState<boolean>(() => {
    if (typeof window === 'undefined') {
      return false;
    }

    return parseBooleanFromStorage(window.localStorage.getItem(searchHasNoPeopleStorageKey));
  });
  const [searchHasConfirmedPeople, setSearchHasConfirmedPeople] = useState<boolean>(() => {
    if (typeof window === 'undefined') {
      return false;
    }

    return parseBooleanFromStorage(window.localStorage.getItem(searchHasConfirmedPeopleStorageKey));
  });
  const [searchHasReviewableFaces, setSearchHasReviewableFaces] = useState<boolean>(() => {
    if (typeof window === 'undefined') {
      return false;
    }

    return parseBooleanFromStorage(window.localStorage.getItem(searchHasReviewableFacesStorageKey));
  });
  const [searchHasKeywords, setSearchHasKeywords] = useState<boolean>(() => {
    if (typeof window === 'undefined') {
      return false;
    }

    return parseBooleanFromStorage(window.localStorage.getItem(searchHasKeywordsStorageKey));
  });
  const [searchIsManuallyEditedImport, setSearchIsManuallyEditedImport] = useState<TriState>(() => {
    if (typeof window === 'undefined') return 'any';
    return parseTriStateFromStorage(window.localStorage.getItem(searchIsManuallyEditedImportStorageKey));
  });
  const [searchIsAiEditedImport, setSearchIsAiEditedImport] = useState<TriState>(() => {
    if (typeof window === 'undefined') return 'any';
    return parseTriStateFromStorage(window.localStorage.getItem(searchIsAiEditedImportStorageKey));
  });
  const [searchHasManuallyEditedVersion, setSearchHasManuallyEditedVersion] = useState<TriState>(() => {
    if (typeof window === 'undefined') return 'any';
    return parseTriStateFromStorage(window.localStorage.getItem(searchHasManuallyEditedVersionStorageKey));
  });
  const [searchHasAiEditedVersion, setSearchHasAiEditedVersion] = useState<TriState>(() => {
    if (typeof window === 'undefined') return 'any';
    return parseTriStateFromStorage(window.localStorage.getItem(searchHasAiEditedVersionStorageKey));
  });
  const [searchInEditQueue, setSearchInEditQueue] = useState<TriState>(() => {
    if (typeof window === 'undefined') return 'any';
    return parseTriStateFromStorage(window.localStorage.getItem(searchInEditQueueStorageKey));
  });
  const [searchEditQueueMatchMode, setSearchEditQueueMatchMode] = useState<EditQueueMatchMode>(() => {
    if (typeof window === 'undefined') return 'and';
    return parseEditQueueMatchModeFromStorage(window.localStorage.getItem(searchEditQueueMatchModeStorageKey));
  });
  const [searchRatingMin, setSearchRatingMin] = useState<number>(() => {
    if (typeof window === 'undefined') return 0;
    const stored = Number(window.localStorage.getItem(searchRatingMinStorageKey));
    return Number.isInteger(stored) && stored >= 0 && stored <= 5 ? stored : 0;
  });
  const [searchNef, setSearchNef] = useState<NefFilter>(() =>
    typeof window === 'undefined' ? 'any' : parseNefFilter(window.localStorage.getItem(searchNefStorageKey))
  );
  const [searchPhotoBridge, setSearchPhotoBridge] = useState<PhotoBridgeFilter>(() =>
    typeof window === 'undefined' ? 'any' : parsePhotoBridgeFilter(window.localStorage.getItem(searchPhotoBridgeStorageKey))
  );
  const [reviewableDetectionAssetIds, setReviewableDetectionAssetIds] = useState<Set<string> | null>(null);
  const [searchKeywordInclude, setSearchKeywordInclude] = useState<KeywordQueryClause[]>(() =>
    typeof window !== 'undefined'
      ? parseKeywordClausesFromStorage(window.localStorage.getItem(searchKeywordIncludeStorageKey))
      : []
  );
  const [searchKeywordIncludeMode, setSearchKeywordIncludeMode] = useState<'all' | 'any'>(() => {
    if (typeof window === 'undefined') {
      return 'all';
    }

    const stored = window.localStorage.getItem(searchKeywordIncludeModeStorageKey);
    return stored === 'any' ? 'any' : 'all';
  });
  const [searchKeywordExclude, setSearchKeywordExclude] = useState<KeywordQueryClause[]>(() =>
    typeof window !== 'undefined'
      ? parseKeywordClausesFromStorage(window.localStorage.getItem(searchKeywordExcludeStorageKey))
      : []
  );
  const [appliedSearchFilters, setAppliedSearchFilters] = useState<SearchFilters | null>(null);
  const [nlSearchQuery, setNlSearchQuery] = useState('');
  const [nlSearchLoading, setNlSearchLoading] = useState(false);
  const [nlSearchError, setNlSearchError] = useState<string | null>(null);
  const [searchPeopleQuery, setSearchPeopleQuery] = useState('');
  const [searchPeopleOptions, setSearchPeopleOptions] = useState<Person[]>([]);
  const [searchPeopleLoading, setSearchPeopleLoading] = useState(false);
  const [searchPeopleError, setSearchPeopleError] = useState<string | null>(null);
  const [searchKeywordsSectionCollapsed, setSearchKeywordsSectionCollapsed] = useState(() =>
    localStorage.getItem('tdg-search-section-keywords-collapsed') === 'true'
  );
  const [searchPeopleSectionCollapsed, setSearchPeopleSectionCollapsed] = useState(() =>
    localStorage.getItem('tdg-search-section-people-collapsed') === 'true'
  );
  const [searchDateRangeSectionCollapsed, setSearchDateRangeSectionCollapsed] = useState(() =>
    localStorage.getItem('tdg-search-section-date-range-collapsed') === 'true'
  );
  const [searchPhotoStateSectionCollapsed, setSearchPhotoStateSectionCollapsed] = useState(() =>
    localStorage.getItem('tdg-search-section-photo-state-collapsed') === 'true'
  );
  const [searchFileNameSectionCollapsed, setSearchFileNameSectionCollapsed] = useState(() =>
    localStorage.getItem('tdg-search-section-file-name-collapsed') === 'true'
  );
  const [searchAlbumsSectionCollapsed, setSearchAlbumsSectionCollapsed] = useState(() => {
    const stored = localStorage.getItem('tdg-search-section-albums-collapsed');
    return stored === null ? true : stored === 'true';
  });
  const [searchGroupsSectionCollapsed, setSearchGroupsSectionCollapsed] = useState(() => {
    const stored = localStorage.getItem('tdg-search-section-groups-collapsed');
    return stored === null ? true : stored === 'true';
  });
  const [searchEditQueueSectionCollapsed, setSearchEditQueueSectionCollapsed] = useState(() => {
    const stored = localStorage.getItem('tdg-search-section-edit-queue-collapsed');
    return stored === null ? true : stored === 'true';
  });
  const [searchRatingSectionCollapsed, setSearchRatingSectionCollapsed] = useState(() =>
    localStorage.getItem('tdg-search-section-rating-collapsed') === 'true'
  );
  const searchPeopleAttemptedRef = useRef(false);
  useEffect(() => {
    if (!location.search) {
      return;
    }

    const params = new URLSearchParams(location.search);
    const requestedArea = params.get('area');
    const requestedPeopleIds = (params.get('people') ?? '')
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean);
    const requestedPeopleMode = params.get('peopleMode');
    const requestedHasNoPeople = params.get('hasNoPeople');
    const requestedHasReviewableFaces = params.get('hasReviewableFaces');
    const requestedPeopleQuery = params.get('peopleQuery');

    let applied = false;

    if (
      requestedArea === 'Search' ||
      requestedPeopleIds.length > 0 ||
      requestedHasNoPeople === 'true' ||
      requestedHasReviewableFaces === 'true'
    ) {
      setPrimaryArea('Search');
      applied = true;
    } else if (requestedArea === 'Library') {
      setPrimaryArea(requestedArea);
      applied = true;
    }

    if (requestedPeopleIds.length > 0) {
      setSearchPeopleIds(requestedPeopleIds);
      setSearchHasNoPeople(false);
      applied = true;
    }

    if (requestedPeopleMode === 'Any' || requestedPeopleMode === 'All') {
      setSearchPeopleMatchMode(requestedPeopleMode);
      applied = true;
    }

    if (requestedHasNoPeople === 'true' || requestedHasNoPeople === 'false') {
      const nextHasNoPeople = requestedHasNoPeople === 'true';
      setSearchHasNoPeople(nextHasNoPeople);
      if (nextHasNoPeople) {
        setSearchPeopleIds([]);
      }
      applied = true;
    }

    if (requestedHasReviewableFaces === 'true' || requestedHasReviewableFaces === 'false') {
      setSearchHasReviewableFaces(requestedHasReviewableFaces === 'true');
      applied = true;
    }

    if (requestedPeopleQuery !== null) {
      setSearchPeopleQuery(requestedPeopleQuery);
      applied = true;
    }

    if (!applied) {
      return;
    }

    void navigate(
      {
        pathname: location.pathname,
        search: ''
      },
      { replace: true }
    );
  }, [location.pathname, location.search, navigate]);
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null);
  const [selectedAssetIds, setSelectedAssetIds] = useState<string[]>([]);
  const [pendingNavigateAssetId, setPendingNavigateAssetId] = useState<string | null>(null);
  const [selectedAssetDetails, setSelectedAssetDetails] = useState<MediaAsset | null>(null);
  const [selectedAssetPeopleStatus, setSelectedAssetPeopleStatus] = useState<ListAssetFaceDetectionsResponse | null>(null);
  const [selectedAssetLocationSuggestion, setSelectedAssetLocationSuggestion] = useState<LocationSuggestion | null>(null);
  const [dismissedLocationSuggestionAssetId, setDismissedLocationSuggestionAssetId] = useState<string | null>(null);
  const [selectedAssetPeopleStatusLoading, setSelectedAssetPeopleStatusLoading] = useState(false);
  const [selectedAssetPeopleStatusError, setSelectedAssetPeopleStatusError] = useState<string | null>(null);
  const [keywords, setKeywords] = useState<Keyword[]>([]);
  const [keywordsLoading, setKeywordsLoading] = useState(false);
  const [keywordsError, setKeywordsError] = useState<string | null>(null);
  const [keywordUpdateBusy, setKeywordUpdateBusy] = useState(false);
  const [recentKeywordIds, setRecentKeywordIds] = useState<string[]>(() => readRecentKeywordIds());
  const [smartAlbums, setSmartAlbums] = useState<SmartAlbum[]>([]);
  const [smartAlbumsLoading, setSmartAlbumsLoading] = useState(false);
  const [smartAlbumsError, setSmartAlbumsError] = useState<string | null>(null);
  const [activeSmartAlbumId, setActiveSmartAlbumId] = useState<string | null>(null);
  const [smartAlbumSaveLabel, setSmartAlbumSaveLabel] = useState('');
  const [smartAlbumSaveBusy, setSmartAlbumSaveBusy] = useState(false);
  const [smartAlbumSaveError, setSmartAlbumSaveError] = useState<string | null>(null);
  const [smartAlbumSaveNotice, setSmartAlbumSaveNotice] = useState<string | null>(null);
  const assetsLoadGenerationRef = useRef(0);
  const [selectionAnchorAssetId, setSelectionAnchorAssetId] = useState<string | null>(null);
  const [viewerMode, setViewerMode] = useState<ViewerMode>('Grid');
  const [immersiveOpen, setImmersiveOpen] = useState(false);
  const [surveyOpen, setSurveyOpen] = useState(false);
  const [slideshowActive, setSlideshowActive] = useState(false);
  const [slideshowPlaying, setSlideshowPlaying] = useState(false);
  const [slideshowIntervalMs, setSlideshowIntervalMs] = useState<number>(() => {
    if (typeof window === 'undefined') return 5000;
    const stored = Number(window.localStorage.getItem(slideshowIntervalMsStorageKey));
    return stored >= 2000 && stored <= 30000 ? stored : 5000;
  });
  const [slideshowLoop, setSlideshowLoop] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    const stored = window.localStorage.getItem(slideshowLoopStorageKey);
    return stored === null ? true : stored === 'true';
  });
  const [slideshowShuffle, setSlideshowShuffle] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem(slideshowShuffleStorageKey) === 'true';
  });
  const [slideshowShuffledIds, setSlideshowShuffledIds] = useState<string[]>([]);
  const [detailsPanelsVisible, setDetailsPanelsVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined') {
      return true;
    }

    const stored = window.localStorage.getItem(detailsPanelsVisibleStorageKey);
    return stored === null ? true : stored === 'true';
  });
  const [leftPanelVisible, setLeftPanelVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined') {
      return true;
    }

    const stored = window.localStorage.getItem(leftPanelVisibleStorageKey);
    return stored === null ? true : stored === 'true';
  });
  const [peopleReviewSimplifiedView, setPeopleReviewSimplifiedView] = useState<boolean>(() => {
    const stored = window.localStorage.getItem(peopleReviewSimplifiedViewStorageKey);
    return stored === null ? true : stored === 'true';
  });
  const [showFilmstrip, setShowFilmstrip] = useState<boolean>(() => {
    if (typeof window === 'undefined') {
      return true;
    }

    const stored = window.localStorage.getItem(showFilmstripStorageKey);
    return stored === null ? true : stored === 'true';
  });
  const [showThumbnailPhotoStateBadges, setShowThumbnailPhotoStateBadges] = useState<boolean>(() => {
    if (typeof window === 'undefined') {
      return true;
    }

    const stored = window.localStorage.getItem(showThumbnailPhotoStateBadgesStorageKey);
    return stored === null ? true : stored === 'true';
  });
  const [showThumbnailKeywordBadges, setShowThumbnailKeywordBadges] = useState<boolean>(() => {
    if (typeof window === 'undefined') {
      return false;
    }

    return window.localStorage.getItem(showThumbnailKeywordBadgesStorageKey) === 'true';
  });
  const [showThumbnailHasKeywordsBadges, setShowThumbnailHasKeywordsBadges] = useState<boolean>(() => {
    if (typeof window === 'undefined') {
      return false;
    }

    return window.localStorage.getItem(showThumbnailHasKeywordsBadgesStorageKey) === 'true';
  });
  const [showThumbnailEditQueueBadges, setShowThumbnailEditQueueBadges] = useState<boolean>(() => {
    if (typeof window === 'undefined') {
      return true;
    }

    const stored = window.localStorage.getItem(showThumbnailEditQueueBadgesStorageKey);
    return stored === null ? true : stored === 'true';
  });
  const [showThumbnailEditedImportBadges, setShowThumbnailEditedImportBadges] = useState<boolean>(() => {
    if (typeof window === 'undefined') {
      return false;
    }
    return window.localStorage.getItem(showThumbnailEditedImportBadgesStorageKey) === 'true';
  });
  const [showThumbnailHasEditedVersionBadges, setShowThumbnailHasEditedVersionBadges] = useState<boolean>(() => {
    if (typeof window === 'undefined') {
      return false;
    }
    return window.localStorage.getItem(showThumbnailHasEditedVersionBadgesStorageKey) === 'true';
  });
  const [showThumbnailEditMethodBadges, setShowThumbnailEditMethodBadges] = useState<boolean>(() => {
    if (typeof window === 'undefined') {
      return false;
    }
    return window.localStorage.getItem(showThumbnailEditMethodBadgesStorageKey) === 'true';
  });
  const [showThumbnailPhotoBridgeReadyBadges, setShowThumbnailPhotoBridgeReadyBadges] = useState<boolean>(() => {
    if (typeof window === 'undefined') {
      return true;
    }
    return window.localStorage.getItem(showThumbnailPhotoBridgeReadyBadgesStorageKey) !== 'false';
  });
  const [showThumbnailPhotoBridgeEditedBadges, setShowThumbnailPhotoBridgeEditedBadges] = useState<boolean>(() => {
    if (typeof window === 'undefined') {
      return true;
    }
    return window.localStorage.getItem(showThumbnailPhotoBridgeEditedBadgesStorageKey) !== 'false';
  });
  const photoBridgeBadges = usePhotoBridgeBadges(
    showThumbnailPhotoBridgeReadyBadges || showThumbnailPhotoBridgeEditedBadges || searchPhotoBridge !== 'any' || (appliedSearchFilters?.photoBridge ?? 'any') !== 'any',
    assets,
    editQueueEntries
  );
  const [showThumbnailPeopleBadges, setShowThumbnailPeopleBadges] = useState<boolean>(() => {
    if (typeof window === 'undefined') {
      return false;
    }

    return window.localStorage.getItem(showThumbnailPeopleBadgesStorageKey) === 'true';
  });
  const [showThumbnailOrderingBadges, setShowThumbnailOrderingBadges] = useState<boolean>(() => {
    if (typeof window === 'undefined') {
      return false;
    }

    return window.localStorage.getItem(showThumbnailOrderingBadgesStorageKey) === 'true';
  });
  const [showThumbnailRatingBadges, setShowThumbnailRatingBadges] = useState<boolean>(() => {
    if (typeof window === 'undefined') {
      return false;
    }

    return window.localStorage.getItem(showThumbnailRatingBadgesStorageKey) === 'true';
  });
  const [showImmersiveFilename, setShowImmersiveFilename] = useState<boolean>(() => {
    if (typeof window === 'undefined') {
      return false;
    }

    return window.localStorage.getItem(showImmersiveFilenameStorageKey) === 'true';
  });
  const [showGridFilenames, setShowGridFilenames] = useState<boolean>(() => {
    if (typeof window === 'undefined') {
      return false;
    }

    return window.localStorage.getItem(showGridFilenamesStorageKey) === 'true';
  });
  const [showAlbumKeywordStatusBadge, setShowAlbumKeywordStatusBadge] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const own = window.localStorage.getItem(showAlbumKeywordStatusBadgeStorageKey);
    if (own !== null) return own === 'true';
    // migrate from old albumStatusBadgeMode
    const legacy = window.localStorage.getItem(albumStatusBadgeModeStorageKey);
    if (legacy === 'keyword') return true;
    // migrate from even older showAlbumKeywordBadges
    return window.localStorage.getItem(showAlbumKeywordBadgesStorageKey) === 'true';
  });
  const [showAlbumReviewStatusBadge, setShowAlbumReviewStatusBadge] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const own = window.localStorage.getItem(showAlbumReviewStatusBadgeStorageKey);
    if (own !== null) return own === 'true';
    const legacy = window.localStorage.getItem(albumStatusBadgeModeStorageKey);
    return legacy === 'review';
  });
  const [showAlbumPeopleStatusBadge, setShowAlbumPeopleStatusBadge] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    const stored = window.localStorage.getItem(showAlbumPeopleStatusBadgeStorageKey);
    return stored === null ? true : stored === 'true';
  });
  // What the Location field shows when neither the photo nor its album has its own choice.
  const [globalLocationDisplayMode, setGlobalLocationDisplayMode] = useState<LocationDisplayMode>(loadGlobalLocationDisplayMode);
  const [showAlbumDateRangeCaption, setShowAlbumDateRangeCaption] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    const stored = window.localStorage.getItem(showAlbumDateRangeCaptionStorageKey);
    return stored === null ? true : stored === 'true';
  });
  const [showVisibilityPanel, setShowVisibilityPanel] = useState<boolean>(() => {
    if (typeof window === 'undefined') {
      return true;
    }

    const stored = window.localStorage.getItem(showVisibilityPanelStorageKey);
    return stored === null ? true : stored === 'true';
  });
  const [thumbnailSizeMenuOpen, setThumbnailSizeMenuOpen] = useState(false);
  const [aiMenuOpen, setAiMenuOpen] = useState(false);
  const [layoutMenuOpen, setLayoutMenuOpen] = useState(false);
  const [orderInAlbumMenuOpen, setOrderInAlbumMenuOpen] = useState(false);
  const [toolbarOverflowOpen, setToolbarOverflowOpen] = useState(false);
  const [primaryArea, setPrimaryArea] = useState<TedographyPrimaryArea>(() => {
    if (typeof window === 'undefined') {
      return 'Library';
    }
    const urlArea = new URLSearchParams(window.location.search).get('area');
    if (urlArea) return parsePrimaryAreaFromStorage(urlArea);
    return parsePrimaryAreaFromStorage(window.localStorage.getItem(primaryAreaStorageKey));
  });
  const [checkedAlbumIds, setCheckedAlbumIds] = useState<string[]>(() => {
    if (typeof window === 'undefined') {
      return [];
    }

    const stored = window.localStorage.getItem(checkedAlbumIdsStorageKey);
    if (!stored) {
      return [];
    }

    try {
      const parsed = JSON.parse(stored) as unknown;
      if (!Array.isArray(parsed)) {
        return [];
      }

      return parsed.filter((entry): entry is string => typeof entry === 'string');
    } catch {
      return [];
    }
  });
  const [expandedGroupIds, setExpandedGroupIds] = useState<string[]>(() => {
    if (typeof window === 'undefined') {
      return [];
    }

    const stored = window.localStorage.getItem(expandedAlbumTreeGroupIdsStorageKey);
    if (!stored) {
      return [];
    }

    try {
      const parsed = JSON.parse(stored) as unknown;
      if (!Array.isArray(parsed)) {
        return [];
      }

      return parsed.filter((entry): entry is string => typeof entry === 'string');
    } catch {
      return [];
    }
  });
  const [selectedTreeNodeId, setSelectedTreeNodeId] = useState<string | null>(null);
  const [libraryBrowseMode, setLibraryBrowseMode] = useState<LibraryBrowseMode>(() => {
    if (typeof window === 'undefined') {
      return 'Timeline';
    }

    return parseLibraryBrowseModeFromStorage(
      window.localStorage.getItem(libraryBrowseModeStorageKey)
    );
  });
  const [albumResultsPresentation, setAlbumResultsPresentation] =
    useState<AlbumResultsPresentation>(() => {
      if (typeof window === 'undefined') {
        return 'Merged';
      }

      return parseAlbumResultsPresentationFromStorage(
        window.localStorage.getItem(albumResultsPresentationStorageKey)
      );
    });
  const [albumTreeSortMode, setAlbumTreeSortMode] = useState<AlbumTreeSortMode>(() => {
    if (typeof window === 'undefined') {
      return 'Custom';
    }

    return parseAlbumTreeSortModeFromStorage(
      window.localStorage.getItem(albumTreeSortModeStorageKey)
    );
  });
  const [timelineNavExpandedYearKeys, setTimelineNavExpandedYearKeys] = useState<string[]>(() => {
    if (typeof window === 'undefined') {
      return [];
    }

    const stored = window.localStorage.getItem(timelineNavExpandedYearKeysStorageKey);
    if (!stored) {
      return [];
    }

    try {
      const parsed = JSON.parse(stored) as unknown;
      if (!Array.isArray(parsed)) {
        return [];
      }

      return parsed.filter((entry): entry is string => typeof entry === 'string');
    } catch {
      return [];
    }
  });
  const [timelineZoomLevel, setTimelineZoomLevel] = useState<number>(() => {
    if (typeof window === 'undefined') {
      return 2;
    }

    return parseTimelineZoomLevelFromStorage(
      window.localStorage.getItem(timelineZoomLevelStorageKey)
    );
  });
  const [activeTimelineMonthKey, setActiveTimelineMonthKey] = useState<string | null>(null);
  const mainColumnRef = useRef<HTMLElement | null>(null);
  const presentationChannelRef = useRef<BroadcastChannel | null>(null);
  // When true, the grid is in touch multi-select mode: taps toggle selection
  // rather than replacing it. Entered via long-press on a thumbnail.
  const [touchSelectionMode, setTouchSelectionMode] = useState(false);
  const presentedPhotoRef = useRef<{ assetId: string | null; version: string | null }>({ assetId: null, version: null });
  const thumbnailSizeRootRef = useRef<HTMLDivElement | null>(null);
  const aiMenuRootRef = useRef<HTMLDivElement | null>(null);
  const layoutMenuRootRef = useRef<HTMLDivElement | null>(null);
  const orderInAlbumRootRef = useRef<HTMLDivElement | null>(null);
  const toolbarOverflowRootRef = useRef<HTMLDivElement | null>(null);
  const pendingGridRevealAssetIdRef = useRef<string | null>(null);
  // Where Immersive goes if a move takes the displayed photo out of view.
  const immersiveMoveFallbackAssetIdRef = useRef<string | null>(null);
  const timelineSectionRefs = useRef<Record<string, HTMLElement | null>>({});
  const previousIsTimelineModeRef = useRef(false);
  const pendingTimelineRestoreRef = useRef<{ scrollY: number; contentSignature: string } | null>(null);
  const timelineScrollMemoryRef = useRef<{ scrollY: number; contentSignature: string } | null>(null);
  const pendingTimelineZoomAnchorKeyRef = useRef<string | null>(null);
  const [thumbnailSizeMenuPosition, setThumbnailSizeMenuPosition] = useState<{ top: number; right: number }>({
    top: 0,
    right: 0
  });
  const [toolbarOverflowMenuPosition, setToolbarOverflowMenuPosition] = useState<{ top: number; right: number; maxHeight: number }>({
    top: 0,
    right: 0,
    maxHeight: 600
  });
  const [aiMenuPosition, setAiMenuPosition] = useState<{ top: number; right: number; maxHeight: number }>({
    top: 0,
    right: 0,
    maxHeight: 400
  });
  const [layoutMenuPosition, setLayoutMenuPosition] = useState<{ top: number; right: number; maxHeight: number }>({
    top: 0,
    right: 0,
    maxHeight: 400
  });
  const [orderInAlbumMenuPosition, setOrderInAlbumMenuPosition] = useState<{ top: number; right: number }>({
    top: 0,
    right: 0
  });
  const [stateButtonsCompact, setStateButtonsCompact] = useState<boolean>(() => {
    const stored = localStorage.getItem('tdg-state-buttons-compact');
    // Default is true (icons only); labels must be explicitly opted into.
    return stored === null ? true : stored === 'true';
  });
  const [showTrashIcon, setShowTrashIcon] = useState<boolean>(() => {
    // Default is false — hidden unless explicitly opted into, since Trash
    // permanently deletes the Tedography record (unlike Discard).
    return localStorage.getItem('tdg-show-trash-icon') === 'true';
  });

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((data) => {
        if (typeof data.status === 'string') {
          setHealthStatus(data.status);
          return;
        }
        setHealthStatus(data.ok ? 'ok' : 'error');
      })
      .catch(() => setHealthStatus('error'));
  }, []);

  useEffect(() => {
    if (!thumbnailSizeMenuOpen) {
      return;
    }

    function updateThumbnailSizeMenuPosition(): void {
      const rect = thumbnailSizeRootRef.current?.getBoundingClientRect();
      if (!rect) {
        return;
      }

      setThumbnailSizeMenuPosition({
        top: rect.bottom + 6,
        right: Math.max(window.innerWidth - rect.right, 8)
      });
    }

    updateThumbnailSizeMenuPosition();

    function handleWindowPointerDown(event: MouseEvent): void {
      if (!(event.target instanceof Node)) {
        setThumbnailSizeMenuOpen(false);
        return;
      }

      const menuRoot = document.getElementById('tdg-thumbnail-size-root');
      if (menuRoot?.contains(event.target)) {
        return;
      }

      setThumbnailSizeMenuOpen(false);
    }

    window.addEventListener('resize', updateThumbnailSizeMenuPosition);
    window.addEventListener('scroll', updateThumbnailSizeMenuPosition, true);
    window.addEventListener('mousedown', handleWindowPointerDown);
    return () => {
      window.removeEventListener('resize', updateThumbnailSizeMenuPosition);
      window.removeEventListener('scroll', updateThumbnailSizeMenuPosition, true);
      window.removeEventListener('mousedown', handleWindowPointerDown);
    };
  }, [thumbnailSizeMenuOpen]);

  useEffect(() => {
    if (!toolbarOverflowOpen) {
      return;
    }

    function updateToolbarOverflowMenuPosition(): void {
      const rect = toolbarOverflowRootRef.current?.getBoundingClientRect();
      if (!rect) {
        return;
      }

      setToolbarOverflowMenuPosition({
        top: rect.bottom + 6,
        right: Math.max(window.innerWidth - rect.right, 8),
        maxHeight: Math.max(window.innerHeight - rect.bottom - 14, 120)
      });
    }

    updateToolbarOverflowMenuPosition();

    function handleWindowPointerDown(event: MouseEvent): void {
      if (!(event.target instanceof Node)) {
        setToolbarOverflowOpen(false);
        return;
      }

      const menuRoot = document.getElementById('tdg-toolbar-overflow-root');
      if (menuRoot?.contains(event.target)) {
        return;
      }

      setToolbarOverflowOpen(false);
    }

    window.addEventListener('resize', updateToolbarOverflowMenuPosition);
    window.addEventListener('scroll', updateToolbarOverflowMenuPosition, true);
    window.addEventListener('mousedown', handleWindowPointerDown);
    return () => {
      window.removeEventListener('resize', updateToolbarOverflowMenuPosition);
      window.removeEventListener('scroll', updateToolbarOverflowMenuPosition, true);
      window.removeEventListener('mousedown', handleWindowPointerDown);
    };
  }, [toolbarOverflowOpen]);

  useEffect(() => {
    if (!aiMenuOpen) {
      return;
    }

    function updateAiMenuPosition(): void {
      const rect = aiMenuRootRef.current?.getBoundingClientRect();
      if (!rect) {
        return;
      }
      setAiMenuPosition({
        top: rect.bottom + 6,
        right: Math.max(window.innerWidth - rect.right, 8),
        maxHeight: Math.max(window.innerHeight - rect.bottom - 14, 120)
      });
    }

    updateAiMenuPosition();

    function handleWindowPointerDown(event: MouseEvent): void {
      if (!(event.target instanceof Node)) {
        setAiMenuOpen(false);
        return;
      }
      const menuRoot = document.getElementById('tdg-ai-menu-root');
      if (menuRoot?.contains(event.target)) {
        return;
      }
      setAiMenuOpen(false);
    }

    window.addEventListener('resize', updateAiMenuPosition);
    window.addEventListener('scroll', updateAiMenuPosition, true);
    window.addEventListener('mousedown', handleWindowPointerDown);
    return () => {
      window.removeEventListener('resize', updateAiMenuPosition);
      window.removeEventListener('scroll', updateAiMenuPosition, true);
      window.removeEventListener('mousedown', handleWindowPointerDown);
    };
  }, [aiMenuOpen]);

  useEffect(() => {
    if (!layoutMenuOpen) {
      return;
    }

    function updateLayoutMenuPosition(): void {
      const rect = layoutMenuRootRef.current?.getBoundingClientRect();
      if (!rect) {
        return;
      }
      setLayoutMenuPosition({
        top: rect.bottom + 6,
        right: Math.max(window.innerWidth - rect.right, 8),
        maxHeight: Math.max(window.innerHeight - rect.bottom - 14, 120)
      });
    }

    updateLayoutMenuPosition();

    function handleWindowPointerDown(event: MouseEvent): void {
      if (!(event.target instanceof Node)) {
        setLayoutMenuOpen(false);
        return;
      }
      const menuRoot = document.getElementById('tdg-layout-menu-root');
      if (menuRoot?.contains(event.target)) {
        return;
      }
      setLayoutMenuOpen(false);
    }

    window.addEventListener('resize', updateLayoutMenuPosition);
    window.addEventListener('scroll', updateLayoutMenuPosition, true);
    window.addEventListener('mousedown', handleWindowPointerDown);
    return () => {
      window.removeEventListener('resize', updateLayoutMenuPosition);
      window.removeEventListener('scroll', updateLayoutMenuPosition, true);
      window.removeEventListener('mousedown', handleWindowPointerDown);
    };
  }, [layoutMenuOpen]);

  useEffect(() => {
    if (!orderInAlbumMenuOpen) {
      return;
    }

    function updateOrderInAlbumMenuPosition(): void {
      const rect = orderInAlbumRootRef.current?.getBoundingClientRect();
      if (!rect) {
        return;
      }
      setOrderInAlbumMenuPosition({
        top: rect.bottom + 6,
        right: Math.max(window.innerWidth - rect.right, 8)
      });
    }

    updateOrderInAlbumMenuPosition();

    function handleWindowPointerDown(event: MouseEvent): void {
      if (!(event.target instanceof Node)) {
        setOrderInAlbumMenuOpen(false);
        return;
      }
      const menuRoot = document.getElementById('tdg-order-in-album-root');
      if (menuRoot?.contains(event.target)) {
        return;
      }
      setOrderInAlbumMenuOpen(false);
    }

    window.addEventListener('resize', updateOrderInAlbumMenuPosition);
    window.addEventListener('scroll', updateOrderInAlbumMenuPosition, true);
    window.addEventListener('mousedown', handleWindowPointerDown);
    return () => {
      window.removeEventListener('resize', updateOrderInAlbumMenuPosition);
      window.removeEventListener('scroll', updateOrderInAlbumMenuPosition, true);
      window.removeEventListener('mousedown', handleWindowPointerDown);
    };
  }, [orderInAlbumMenuOpen]);

  useEffect(() => {
    window.localStorage.setItem(
      libraryVisiblePhotoStatesStorageKey,
      JSON.stringify(libraryVisiblePhotoStates)
    );
  }, [libraryVisiblePhotoStates]);

  useEffect(() => {
    window.localStorage.setItem(detailsPanelsVisibleStorageKey, detailsPanelsVisible ? 'true' : 'false');
  }, [detailsPanelsVisible]);

  useEffect(() => {
    window.localStorage.setItem(leftPanelVisibleStorageKey, leftPanelVisible ? 'true' : 'false');
  }, [leftPanelVisible]);

  useEffect(() => {
    window.localStorage.setItem(showFilmstripStorageKey, showFilmstrip ? 'true' : 'false');
  }, [showFilmstrip]);

  useEffect(() => {
    window.localStorage.setItem(peopleReviewSimplifiedViewStorageKey, peopleReviewSimplifiedView ? 'true' : 'false');
  }, [peopleReviewSimplifiedView]);

  useEffect(() => {
    window.localStorage.setItem(
      showThumbnailPhotoStateBadgesStorageKey,
      showThumbnailPhotoStateBadges ? 'true' : 'false'
    );
  }, [showThumbnailPhotoStateBadges]);

  useEffect(() => {
    window.localStorage.setItem(
      showThumbnailKeywordBadgesStorageKey,
      showThumbnailKeywordBadges ? 'true' : 'false'
    );
  }, [showThumbnailKeywordBadges]);

  useEffect(() => {
    window.localStorage.setItem(
      showThumbnailHasKeywordsBadgesStorageKey,
      showThumbnailHasKeywordsBadges ? 'true' : 'false'
    );
  }, [showThumbnailHasKeywordsBadges]);

  useEffect(() => {
    window.localStorage.setItem(
      showThumbnailEditQueueBadgesStorageKey,
      showThumbnailEditQueueBadges ? 'true' : 'false'
    );
  }, [showThumbnailEditQueueBadges]);

  useEffect(() => {
    window.localStorage.setItem(
      showThumbnailEditedImportBadgesStorageKey,
      showThumbnailEditedImportBadges ? 'true' : 'false'
    );
  }, [showThumbnailEditedImportBadges]);

  useEffect(() => {
    window.localStorage.setItem(
      showThumbnailHasEditedVersionBadgesStorageKey,
      showThumbnailHasEditedVersionBadges ? 'true' : 'false'
    );
  }, [showThumbnailHasEditedVersionBadges]);

  useEffect(() => {
    window.localStorage.setItem(
      showThumbnailEditMethodBadgesStorageKey,
      showThumbnailEditMethodBadges ? 'true' : 'false'
    );
  }, [showThumbnailEditMethodBadges]);

  useEffect(() => {
    window.localStorage.setItem(showThumbnailPhotoBridgeReadyBadgesStorageKey, showThumbnailPhotoBridgeReadyBadges ? 'true' : 'false');
  }, [showThumbnailPhotoBridgeReadyBadges]);

  useEffect(() => {
    window.localStorage.setItem(showThumbnailPhotoBridgeEditedBadgesStorageKey, showThumbnailPhotoBridgeEditedBadges ? 'true' : 'false');
  }, [showThumbnailPhotoBridgeEditedBadges]);

  useEffect(() => {
    window.localStorage.setItem(
      showThumbnailPeopleBadgesStorageKey,
      showThumbnailPeopleBadges ? 'true' : 'false'
    );
  }, [showThumbnailPeopleBadges]);

  useEffect(() => {
    window.localStorage.setItem(
      showThumbnailOrderingBadgesStorageKey,
      showThumbnailOrderingBadges ? 'true' : 'false'
    );
  }, [showThumbnailOrderingBadges]);

  useEffect(() => {
    window.localStorage.setItem(
      showThumbnailRatingBadgesStorageKey,
      showThumbnailRatingBadges ? 'true' : 'false'
    );
  }, [showThumbnailRatingBadges]);

  useEffect(() => {
    window.localStorage.setItem(
      showImmersiveFilenameStorageKey,
      showImmersiveFilename ? 'true' : 'false'
    );
  }, [showImmersiveFilename]);

  useEffect(() => {
    window.localStorage.setItem(showGridFilenamesStorageKey, showGridFilenames ? 'true' : 'false');
  }, [showGridFilenames]);

  useEffect(() => {
    window.localStorage.setItem(showAlbumKeywordStatusBadgeStorageKey, showAlbumKeywordStatusBadge ? 'true' : 'false');
  }, [showAlbumKeywordStatusBadge]);

  useEffect(() => {
    window.localStorage.setItem(showAlbumReviewStatusBadgeStorageKey, showAlbumReviewStatusBadge ? 'true' : 'false');
  }, [showAlbumReviewStatusBadge]);

  useEffect(() => {
    window.localStorage.setItem(showAlbumPeopleStatusBadgeStorageKey, showAlbumPeopleStatusBadge ? 'true' : 'false');
  }, [showAlbumPeopleStatusBadge]);

  useEffect(() => {
    window.localStorage.setItem(showAlbumDateRangeCaptionStorageKey, showAlbumDateRangeCaption ? 'true' : 'false');
  }, [showAlbumDateRangeCaption]);

  useEffect(() => {
    try {
      window.localStorage.setItem(globalLocationDisplayModeStorageKey, globalLocationDisplayMode);
    } catch {
      // Storage unavailable — the choice just won't persist.
    }
  }, [globalLocationDisplayMode]);

  useEffect(() => {
    window.localStorage.setItem(showVisibilityPanelStorageKey, showVisibilityPanel ? 'true' : 'false');
  }, [showVisibilityPanel]);

  useEffect(() => {
    window.localStorage.setItem(primaryAreaStorageKey, primaryArea);
  }, [primaryArea]);

  useEffect(() => {
    window.localStorage.setItem(libraryBrowseModeStorageKey, libraryBrowseMode);
  }, [libraryBrowseMode]);

  // ── Presentation channel ──────────────────────────────────────────────────
  // The version goes with the photo: image URLs are cached for good, so without it
  // the presentation window could show a photo as it was before an edit or rotation.
  const selectedAssetVersion = useMemo(() => {
    const asset = assets.find((candidate) => candidate.id === selectedAssetId);
    return asset ? getAssetDisplayVersion(asset) : null;
  }, [assets, selectedAssetId]);

  // Keep a ref so the hello-handler always reads the latest photo.
  useEffect(() => {
    presentedPhotoRef.current = { assetId: selectedAssetId, version: selectedAssetVersion };
  }, [selectedAssetId, selectedAssetVersion]);

  useEffect(() => {
    const channel = new BroadcastChannel(PRESENTATION_CHANNEL_NAME);
    presentationChannelRef.current = channel;

    channel.addEventListener('message', (event: MessageEvent<PresentationMessage>) => {
      if (event.data.type === 'hello') {
        // Presentation window just opened — send it the current photo.
        channel.postMessage({ type: 'current', ...presentedPhotoRef.current } satisfies PresentationMessage);
      }
    });

    return () => {
      channel.close();
      presentationChannelRef.current = null;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Broadcast the current photo to any open presentation window whenever it, or its image, changes.
  useEffect(() => {
    const channel = presentationChannelRef.current;
    if (!channel) return;
    if (selectedAssetId) {
      channel.postMessage({
        type: 'photo',
        assetId: selectedAssetId,
        version: selectedAssetVersion
      } satisfies PresentationMessage);
    } else {
      channel.postMessage({ type: 'clear' } satisfies PresentationMessage);
    }
  }, [selectedAssetId, selectedAssetVersion]);

  useEffect(() => {
    window.localStorage.setItem(slideshowLoopStorageKey, slideshowLoop ? 'true' : 'false');
  }, [slideshowLoop]);

  useEffect(() => {
    window.localStorage.setItem(slideshowShuffleStorageKey, slideshowShuffle ? 'true' : 'false');
  }, [slideshowShuffle]);

  useEffect(() => {
    window.localStorage.setItem(slideshowIntervalMsStorageKey, String(slideshowIntervalMs));
  }, [slideshowIntervalMs]);

  useEffect(() => {
    window.localStorage.setItem(albumResultsPresentationStorageKey, albumResultsPresentation);
  }, [albumResultsPresentation]);

  useEffect(() => {
    window.localStorage.setItem(albumTreeSortModeStorageKey, albumTreeSortMode);
  }, [albumTreeSortMode]);

  useEffect(() => {
    window.localStorage.setItem(
      timelineNavExpandedYearKeysStorageKey,
      JSON.stringify(timelineNavExpandedYearKeys)
    );
  }, [timelineNavExpandedYearKeys]);

  useEffect(() => {
    window.localStorage.setItem(timelineZoomLevelStorageKey, String(timelineZoomLevel));
  }, [timelineZoomLevel]);

  useEffect(() => {
    window.localStorage.setItem(checkedAlbumIdsStorageKey, JSON.stringify(checkedAlbumIds));
  }, [checkedAlbumIds]);

  useEffect(() => {
    window.localStorage.setItem(expandedAlbumTreeGroupIdsStorageKey, JSON.stringify(expandedGroupIds));
  }, [expandedGroupIds]);

  useEffect(() => {
    window.localStorage.setItem(searchPhotoStatesStorageKey, JSON.stringify(searchPhotoStates));
  }, [searchPhotoStates]);

  useEffect(() => {
    window.localStorage.setItem(searchAlbumIdsStorageKey, JSON.stringify(searchAlbumIds));
  }, [searchAlbumIds]);

  useEffect(() => {
    window.localStorage.setItem(searchGroupIdsStorageKey, JSON.stringify(searchGroupIds));
  }, [searchGroupIds]);

  useEffect(() => {
    window.localStorage.setItem(searchFilenamePatternStorageKey, searchFilenamePattern);
  }, [searchFilenamePattern]);

  useEffect(() => {
    window.localStorage.setItem(searchLocationQueryStorageKey, searchLocationQuery);
  }, [searchLocationQuery]);

  useEffect(() => {
    window.localStorage.setItem(searchCaptureDateFromStorageKey, searchCaptureDateFrom);
  }, [searchCaptureDateFrom]);

  useEffect(() => {
    window.localStorage.setItem(searchCaptureDateToStorageKey, searchCaptureDateTo);
  }, [searchCaptureDateTo]);

  useEffect(() => {
    window.localStorage.setItem(
      searchCaptureDateAvailabilityStorageKey,
      searchCaptureDateAvailability
    );
  }, [searchCaptureDateAvailability]);

  useEffect(() => {
    window.localStorage.setItem(searchPeopleIdsStorageKey, JSON.stringify(searchPeopleIds));
  }, [searchPeopleIds]);

  useEffect(() => {
    window.localStorage.setItem(searchPeopleMatchModeStorageKey, searchPeopleMatchMode);
  }, [searchPeopleMatchMode]);

  useEffect(() => {
    window.localStorage.setItem(searchExcludedPeopleIdsStorageKey, JSON.stringify(searchExcludedPeopleIds));
  }, [searchExcludedPeopleIds]);

  useEffect(() => {
    window.localStorage.setItem(searchHasNoPeopleStorageKey, String(searchHasNoPeople));
  }, [searchHasNoPeople]);

  useEffect(() => {
    window.localStorage.setItem(searchHasConfirmedPeopleStorageKey, String(searchHasConfirmedPeople));
  }, [searchHasConfirmedPeople]);

  useEffect(() => {
    window.localStorage.setItem(searchHasReviewableFacesStorageKey, String(searchHasReviewableFaces));
  }, [searchHasReviewableFaces]);

  useEffect(() => {
    window.localStorage.setItem(searchHasKeywordsStorageKey, String(searchHasKeywords));
  }, [searchHasKeywords]);

  useEffect(() => {
    window.localStorage.setItem(searchIsManuallyEditedImportStorageKey, String(searchIsManuallyEditedImport));
  }, [searchIsManuallyEditedImport]);

  useEffect(() => {
    window.localStorage.setItem(searchIsAiEditedImportStorageKey, String(searchIsAiEditedImport));
  }, [searchIsAiEditedImport]);

  useEffect(() => {
    window.localStorage.setItem(searchHasManuallyEditedVersionStorageKey, String(searchHasManuallyEditedVersion));
  }, [searchHasManuallyEditedVersion]);

  useEffect(() => {
    window.localStorage.setItem(searchHasAiEditedVersionStorageKey, String(searchHasAiEditedVersion));
  }, [searchHasAiEditedVersion]);

  useEffect(() => {
    window.localStorage.setItem(searchInEditQueueStorageKey, String(searchInEditQueue));
  }, [searchInEditQueue]);

  useEffect(() => {
    window.localStorage.setItem(searchEditQueueMatchModeStorageKey, searchEditQueueMatchMode);
  }, [searchEditQueueMatchMode]);

  useEffect(() => {
    window.localStorage.setItem(searchRatingMinStorageKey, String(searchRatingMin));
  }, [searchRatingMin]);

  useEffect(() => {
    window.localStorage.setItem(searchNefStorageKey, searchNef);
  }, [searchNef]);

  useEffect(() => {
    window.localStorage.setItem(searchPhotoBridgeStorageKey, searchPhotoBridge);
  }, [searchPhotoBridge]);

  useEffect(() => {
    if (!searchHasReviewableFaces) {
      setReviewableDetectionAssetIds(null);
      return;
    }
    listAssetIdsWithReviewableDetections()
      .then((ids) => { setReviewableDetectionAssetIds(new Set(ids)); })
      .catch(() => { setReviewableDetectionAssetIds(new Set()); });
  }, [searchHasReviewableFaces]);

  useEffect(() => {
    window.localStorage.setItem(searchKeywordIncludeStorageKey, JSON.stringify(searchKeywordInclude));
  }, [searchKeywordInclude]);

  useEffect(() => {
    window.localStorage.setItem(searchKeywordIncludeModeStorageKey, searchKeywordIncludeMode);
  }, [searchKeywordIncludeMode]);

  useEffect(() => {
    window.localStorage.setItem(searchKeywordExcludeStorageKey, JSON.stringify(searchKeywordExclude));
  }, [searchKeywordExclude]);

  useEffect(() => {
    if (assets.length > 0) {
      writeSessionStorageJson(assetsBootstrapStorageKey, {
        items: assets,
        scope: appBootstrapCache.assets?.scope ?? { kind: 'all' }
      } satisfies CachedBootstrapAssets);
    }
  }, [assets]);

  useEffect(() => {
    if (albumTreeNodes.length > 0) {
      writeSessionStorageJson(albumTreeBootstrapStorageKey, albumTreeNodes);
    }
  }, [albumTreeNodes]);

  const preferredStartupAssetsScope = useMemo<AssetsBootstrapScope>(() => {
    if (primaryArea !== 'Library' || libraryBrowseMode !== 'Albums' || checkedAlbumIds.length === 0) {
      return { kind: 'all' };
    }

    return normalizeAssetsBootstrapScope({
      kind: 'albums',
      albumIds: checkedAlbumIds
    });
  }, [checkedAlbumIds, libraryBrowseMode, primaryArea]);

  async function loadAssets(options?: {
    showLoading?: boolean;
    scope?: AssetsBootstrapScope;
    preserveCachedFirstPage?: boolean;
  }): Promise<void> {
    const startedAt = typeof window !== 'undefined' ? performance.now() : 0;
    const generation = assetsLoadGenerationRef.current + 1;
    assetsLoadGenerationRef.current = generation;
    const scope = normalizeAssetsBootstrapScope(options?.scope ?? preferredStartupAssetsScope);
    const scopeKey = getAssetsBootstrapScopeKey(scope);
    const cachedAssets = appBootstrapCache.assets;
    const cachedAssetsForScope =
      cachedAssets && getAssetsBootstrapScopeKey(cachedAssets.scope) === scopeKey ? cachedAssets.items : null;
    if (options?.showLoading ?? true) {
      setAssetsLoading(true);
    }

    setLoadedAssetsScope(scope);
    setAssetsScopeLoadStatus('loading');
    setAssetsError(null);

    try {
      const response = await fetch(buildAssetsPageRequestPath(scope, 0, initialAssetsPageSize));
      if (!response.ok) {
        throw new Error(`Request failed with status ${response.status}`);
      }
      logBootstrapTiming('assets fetch response', startedAt);

      const data = (await response.json()) as AssetPageResponse;
      logBootstrapTiming(`assets json parsed (${data.items.length} assets in first page)`, startedAt);
      if (generation !== assetsLoadGenerationRef.current) {
        return;
      }

      // Keep showing a longer cached list (it survives reloads in this tab) while the
      // rest loads, rather than shrinking to the first page. The cached items are
      // never trusted as data: the full list is re-fetched and swapped in at the end.
      const shouldPreserveCachedAssets =
        options?.preserveCachedFirstPage !== false &&
        data.hasMore &&
        Array.isArray(cachedAssetsForScope) &&
        cachedAssetsForScope.length > data.items.length;
      const initialAssets = shouldPreserveCachedAssets ? cachedAssetsForScope : data.items;

      setAssets(initialAssets);
      appBootstrapCache.assets = {
        items: initialAssets,
        scope
      };
      if (typeof window !== 'undefined') {
        requestAnimationFrame(() => {
          logBootstrapTiming('assets scheduled into React state', startedAt);
        });
      }

      if (data.hasMore) {
        void (async () => {
          let combined = data.items;
          let nextOffset = data.offset + data.items.length;
          let hasMore = data.hasMore;

          while (hasMore && generation === assetsLoadGenerationRef.current) {
            const pageResponse = await fetch(buildAssetsPageRequestPath(scope, nextOffset, backgroundAssetsPageSize));
            if (!pageResponse.ok) {
              throw new Error(`Request failed with status ${pageResponse.status}`);
            }

            const page = (await pageResponse.json()) as AssetPageResponse;
            if (generation !== assetsLoadGenerationRef.current) {
              return;
            }

            combined = [...combined, ...page.items];
            nextOffset = page.offset + page.items.length;
            hasMore = page.hasMore;

            // While the cached list is on screen, wait for the complete fresh list.
            if (!shouldPreserveCachedAssets) {
              setAssets(combined);
              appBootstrapCache.assets = {
                items: combined,
                scope
              };
            }
          }

          if (generation === assetsLoadGenerationRef.current) {
            if (shouldPreserveCachedAssets) {
              setAssets(combined);
              appBootstrapCache.assets = {
                items: combined,
                scope
              };
            }
            setAssetsScopeLoadStatus('complete');
          }
        })().catch((error: unknown) => {
          if (generation !== assetsLoadGenerationRef.current) {
            return;
          }

          setAssetsScopeLoadStatus('indeterminate');
          if (error instanceof Error) {
            setAssetsError(error.message);
          } else {
            setAssetsError('Unknown error');
          }
        });
      } else {
        setAssetsScopeLoadStatus('complete');
      }
    } catch (error: unknown) {
      setAssetsScopeLoadStatus('indeterminate');
      if (error instanceof Error) {
        setAssetsError(error.message);
        return;
      }
      setAssetsError('Unknown error');
    } finally {
      setAssetsLoading(false);
    }
  }

  async function loadAssetDetails(assetId: string): Promise<MediaAsset> {
    const response = await fetch(`/api/assets/${encodeURIComponent(assetId)}`);
    if (!response.ok) {
      throw new Error(`Request failed with status ${response.status}`);
    }

    return (await response.json()) as MediaAsset;
  }

  async function loadSelectedAssetPeopleStatus(assetId: string): Promise<void> {
    setSelectedAssetPeopleStatusLoading(true);
    setSelectedAssetPeopleStatusError(null);

    try {
      const state = await getPeoplePipelineAssetState(assetId);
      setSelectedAssetPeopleStatus(state);
      setAssets((previous) =>
        previous.map((asset) =>
          asset.id === assetId
            ? {
                ...asset,
                people: state.people,
                detectionsCount: state.detections.length,
                reviewableDetectionsCount: state.detections.filter(
                  (detection) =>
                    detection.matchStatus === 'unmatched' ||
                    detection.matchStatus === 'suggested' ||
                    detection.matchStatus === 'autoMatched'
                ).length,
                confirmedDetectionsCount: state.detections.filter(
                  (detection) => detection.matchStatus === 'confirmed'
                ).length
              }
            : asset
        )
      );
      setSelectedAssetDetails((current) =>
        current?.id === assetId
          ? {
              ...current,
              people: state.people,
              detectionsCount: state.detections.length,
              reviewableDetectionsCount: state.detections.filter(
                (detection) =>
                  detection.matchStatus === 'unmatched' ||
                  detection.matchStatus === 'suggested' ||
                  detection.matchStatus === 'autoMatched'
              ).length,
              confirmedDetectionsCount: state.detections.filter(
                (detection) => detection.matchStatus === 'confirmed'
              ).length
            }
          : current
      );
    } catch (error) {
      setSelectedAssetPeopleStatus(null);
      setSelectedAssetPeopleStatusError(
        error instanceof Error ? error.message : 'Failed to load people status'
      );
    } finally {
      setSelectedAssetPeopleStatusLoading(false);
    }
  }

  async function loadAlbumTreeNodes(options?: { showLoading?: boolean }): Promise<void> {
    if (options?.showLoading ?? true) {
      setAlbumTreeLoading(true);
    }

    setAlbumTreeError(null);

    try {
      const data = await listAlbumTreeNodes();
      setAlbumTreeNodes(data);
      appBootstrapCache.albumTreeNodes = data;
    } catch (error: unknown) {
      if (error instanceof Error) {
        setAlbumTreeError(error.message);
      } else {
        setAlbumTreeError('Unknown error');
      }
    } finally {
      setAlbumTreeLoading(false);
    }
  }

  async function loadAlbumCaptureDateRanges(): Promise<void> {
    try {
      const ranges = await getAlbumCaptureDateRangesRequest();
      setAlbumCaptureDateRanges(ranges);
    } catch (error: unknown) {
      // Non-critical — the "Capture Date" order mode and date-range caption
      // just fall back to no range data; every other feature is unaffected.
      console.error('Failed to load album capture date ranges', error);
    }
  }

  async function loadAlbumAssetCounts(): Promise<void> {
    try {
      const counts = await getAlbumAssetCountsRequest();
      setAlbumAssetCountsFromServer(counts);
    } catch (error: unknown) {
      // Non-critical — the count badge just stays in its loading state;
      // every other feature is unaffected.
      console.error('Failed to load album asset counts', error);
    }
  }

  async function loadKeywords(options?: { showLoading?: boolean }): Promise<void> {
    if (options?.showLoading ?? true) {
      setKeywordsLoading(true);
    }

    setKeywordsError(null);

    try {
      const response = await listKeywordsRequest();
      setKeywords(sortKeywordsByPath(response.items));
    } catch (error) {
      setKeywordsError(error instanceof Error ? error.message : 'Failed to load keywords');
    } finally {
      setKeywordsLoading(false);
    }
  }

  async function loadSmartAlbums(options?: { showLoading?: boolean }): Promise<void> {
    if (options?.showLoading ?? true) {
      setSmartAlbumsLoading(true);
    }

    setSmartAlbumsError(null);

    try {
      const response = await listSmartAlbumsRequest();
      setSmartAlbums(response.items);
    } catch (error) {
      setSmartAlbumsError(error instanceof Error ? error.message : 'Failed to load Smart Albums');
    } finally {
      setSmartAlbumsLoading(false);
    }
  }

  async function loadEditQueue({ showLoading = true } = {}): Promise<void> {
    if (showLoading) setEditQueueLoading(true);
    setEditQueueError(null);
    try {
      const entries = await getEditQueue();
      setEditQueueEntries(entries);
    } catch (err) {
      setEditQueueError(err instanceof Error ? err.message : 'Failed to load edit queue');
    } finally {
      setEditQueueLoading(false);
    }
  }

  async function loadEditFolderFiles(): Promise<void> {
    setEditFolderFilesLoading(true);
    setEditFolderFilesError(null);
    try {
      const info = await listEditFolderFiles();
      setEditFolderInfo(info);
      setEditFolderFiles(info.files);
    } catch (err) {
      setEditFolderFilesError(err instanceof Error ? err.message : 'Failed to load edit folder files');
    } finally {
      setEditFolderFilesLoading(false);
    }
  }

  async function refreshImportCandidateCount(): Promise<void> {
    try {
      const { files } = await scanEditedFiles();
      setEditQueueImportCandidateCount(files.length);
    } catch {
      setEditQueueImportCandidateCount(0);
    }
  }

  // Picks up changes made outside Tedography (e.g. an edit just saved from
  // Lightroom). The queue stays on screen so the scroll position is kept.
  async function refreshEditQueueDialog(): Promise<void> {
    setEditQueueRefreshing(true);
    await Promise.all([loadEditFolderFiles(), refreshImportCandidateCount(), loadEditQueue({ showLoading: false })]);
    setEditQueueRefreshing(false);
  }

  const autoImportAttention = usePhotoBridgeAutoImport(can('maintenance'), (imported) => {
    const names = imported.map((i) => i.filename.replace(/(?:__tdg[0-9a-f]+)?_edited_photobridge.*$/i, ''));
    setAutoImportNotice(`Imported from PhotoBridge: ${names.join(', ')}`);
    void loadAssets({ showLoading: false, preserveCachedFirstPage: true });
    void refreshEditQueueDialog();
  });

  function rememberRecentKeywordIds(keywordIds: string[]): void {
    if (keywordIds.length === 0) {
      return;
    }

    setRecentKeywordIds((current) => {
      const next = [...keywordIds, ...current.filter((keywordId) => !keywordIds.includes(keywordId))].slice(0, 8);
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(recentKeywordIdsStorageKey, JSON.stringify(next));
        } catch {
          // Best-effort only.
        }
      }

      return next;
    });
  }

  useEffect(() => {
    const hasCachedAssets = Array.isArray(appBootstrapCache.assets?.items);
    const hasCachedAlbumTree = Array.isArray(appBootstrapCache.albumTreeNodes);

    if (hasCachedAssets && appBootstrapCache.assets) {
      setAssets(appBootstrapCache.assets.items);
      setAssetsLoading(false);
      void loadAssets({ showLoading: false });
    } else {
      void loadAssets({ showLoading: true });
    }

    if (hasCachedAlbumTree && appBootstrapCache.albumTreeNodes) {
      setAlbumTreeNodes(appBootstrapCache.albumTreeNodes);
      setAlbumTreeLoading(false);
      void loadAlbumTreeNodes({ showLoading: false });
    } else {
      void loadAlbumTreeNodes({ showLoading: true });
    }

    void loadKeywords({ showLoading: true });
    void loadSmartAlbums({ showLoading: true });
    void loadEditQueue();
    void loadAlbumCaptureDateRanges();
    void loadAlbumAssetCounts();
  }, []);

  useEffect(() => {
    const currentScope = appBootstrapCache.assets?.scope ?? { kind: 'all' };
    if (currentScope.kind !== 'albums') {
      return;
    }

    const currentScopeKey = getAssetsBootstrapScopeKey(currentScope);
    const preferredScopeKey = getAssetsBootstrapScopeKey(preferredStartupAssetsScope);
    if (currentScopeKey === preferredScopeKey) {
      return;
    }

    void loadAssets({ showLoading: false, scope: preferredStartupAssetsScope });
  }, [preferredStartupAssetsScope]);

  useEffect(() => {
    if (!selectedAssetId) {
      setSelectedAssetDetails(null);
      return;
    }

    let cancelled = false;

    void (async () => {
      try {
        const asset = await loadAssetDetails(selectedAssetId);
        if (!cancelled) {
          setSelectedAssetDetails(asset);
        }
      } catch {
        if (!cancelled) {
          setSelectedAssetDetails(null);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [selectedAssetId]);

  useEffect(() => {
    if ((primaryArea !== 'Library' && primaryArea !== 'Search') || !selectedAssetId || selectedAssetIds.length !== 1) {
      setSelectedAssetPeopleStatus(null);
      setSelectedAssetPeopleStatusError(null);
      setSelectedAssetPeopleStatusLoading(false);
      setAssetPeopleReviewDialogOpen(false);
      return;
    }

    void loadSelectedAssetPeopleStatus(selectedAssetId);
  }, [primaryArea, selectedAssetId, selectedAssetIds.length]);

  useEffect(() => {
    if (searchPeopleOptions.length > 0 || searchPeopleLoading || searchPeopleAttemptedRef.current) {
      return;
    }

    let cancelled = false;
    const abortController = new AbortController();
    const timeoutId = window.setTimeout(() => {
      abortController.abort();
    }, 8000);
    setSearchPeopleLoading(true);
    setSearchPeopleError(null);
    searchPeopleAttemptedRef.current = true;

    void listPeople({ signal: abortController.signal })
      .then((response) => {
        if (cancelled) {
          return;
        }

        setSearchPeopleOptions(response.items);
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return;
        }

        if (error instanceof DOMException && error.name === 'AbortError') {
          setSearchPeopleError('Timed out loading the people list. Showing confirmed people already present in library data.');
          return;
        }

        setSearchPeopleError(error instanceof Error ? error.message : 'Failed to load people');
      })
      .finally(() => {
        if (!cancelled) {
          window.clearTimeout(timeoutId);
          setSearchPeopleLoading(false);
        }
      });

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
      abortController.abort();
    };
  }, [searchPeopleLoading, searchPeopleOptions.length]);

  useEffect(() => {
    if (albumTreeLoading) {
      return;
    }

    const albumNodeIds = new Set(
      albumTreeNodes.filter((node) => node.nodeType === 'Album').map((node) => node.id)
    );

    const nextCheckedIds = checkedAlbumIds.filter((id) => albumNodeIds.has(id));
    if (!arraysEqual(nextCheckedIds, checkedAlbumIds)) {
      setCheckedAlbumIds(nextCheckedIds);
    }

    const nextSearchAlbumIds = searchAlbumIds.filter((id) => albumNodeIds.has(id));
    if (!arraysEqual(nextSearchAlbumIds, searchAlbumIds)) {
      setSearchAlbumIds(nextSearchAlbumIds);
    }

    const groupNodeIds = new Set(
      albumTreeNodes.filter((node) => node.nodeType === 'Group').map((node) => node.id)
    );
    const nextSearchGroupIds = searchGroupIds.filter((id) => groupNodeIds.has(id));
    if (!arraysEqual(nextSearchGroupIds, searchGroupIds)) {
      setSearchGroupIds(nextSearchGroupIds);
    }
    const nextExpandedIds = expandedGroupIds.filter((id) => groupNodeIds.has(id));
    if (!arraysEqual(nextExpandedIds, expandedGroupIds)) {
      setExpandedGroupIds(nextExpandedIds);
    }

    if (selectedTreeNodeId) {
      const exists = albumTreeNodes.some((node) => node.id === selectedTreeNodeId);
      if (!exists) {
        setSelectedTreeNodeId(null);
      }
    }
  }, [
    albumTreeLoading,
    albumTreeNodes,
    checkedAlbumIds,
    expandedGroupIds,
    searchAlbumIds,
    searchGroupIds,
    selectedTreeNodeId
  ]);

  const selectedAssetIdsForAlbumAction = useMemo(() => {
    return selectedAssetIds;
  }, [selectedAssetIds]);

  const albumNodesById = useMemo(
    () =>
      new Map<string, AlbumTreeNode>(
        albumTreeNodes.map((node) => [node.id, node])
      ),
    [albumTreeNodes]
  );
  const assetsById = useMemo(
    () =>
      new Map<string, MediaAsset>(
        assets.map((asset) => [asset.id, asset])
      ),
    [assets]
  );
  const editQueueAssetIdSet = useMemo(
    () => new Set<string>(editQueueEntries.map((e) => e.assetId)),
    [editQueueEntries]
  );
  const editQueueEntriesByAssetId = useMemo(
    () => new Map<string, EditQueueEntryWithFilename>(editQueueEntries.map((e) => [e.assetId, e])),
    [editQueueEntries]
  );
  const selectedTreeNode = useMemo(
    () => (selectedTreeNodeId ? albumNodesById.get(selectedTreeNodeId) ?? null : null),
    [albumNodesById, selectedTreeNodeId]
  );
  const implicitAlbumForMembershipAction = useMemo(
    () =>
      (primaryArea === 'Library' && libraryBrowseMode === 'Albums') &&
      checkedAlbumIds.length === 1
        ? (() => {
            const candidate = albumNodesById.get(checkedAlbumIds[0] ?? '');
            return candidate?.nodeType === 'Album' ? candidate : null;
          })()
        : null,
    [albumNodesById, checkedAlbumIds, libraryBrowseMode, primaryArea]
  );
  const focusedAlbumForMembershipAction = useMemo(
    () =>
      selectedTreeNode?.nodeType === 'Album'
        ? selectedTreeNode
        : implicitAlbumForMembershipAction,
    [implicitAlbumForMembershipAction, selectedTreeNode]
  );
  // When a focused album is known, resolve its writerUserIds (defaulting missing field to []).
  // Pass undefined only when there is no album context, signaling canInAlbum to be optimistic.
  const focusedAlbumWriterIds: string[] | undefined = focusedAlbumForMembershipAction
    ? (focusedAlbumForMembershipAction.writerUserIds ?? [])
    : undefined;
  const albumTreeCreationParentId = useMemo(
    () => resolveAlbumTreeCreationParentId(selectedTreeNode),
    [selectedTreeNode]
  );
  const canCreateGroupNode = !albumTreeLoading;
  const canCreateAlbumNode = !albumTreeLoading;

  const albumNodes = useMemo(
    () => albumTreeNodes.filter((node) => node.nodeType === 'Album'),
    [albumTreeNodes]
  );

  // Sourced from a dedicated server-side aggregate (getAlbumAssetCounts),
  // not from the loaded `assets` array — that array is scoped to whatever's
  // currently checked/viewed, not the full library, so deriving counts from
  // it left every unchecked album with a permanent "unknown" placeholder.
  // Excludes Discard-state assets, matching the aggregate's own semantics.
  const albumAssetCounts = useMemo(() => {
    const counts = new Map<string, number>();
    if (albumAssetCountsFromServer) {
      for (const entry of albumAssetCountsFromServer) {
        counts.set(entry.albumId, entry.count);
      }
    }
    return counts;
  }, [albumAssetCountsFromServer]);
  // Count accuracy (albumAssetCountsFromServer, above) and "are this album's
  // actual photos loaded into the browser" (loadedAssetsScope/
  // assetsScopeLoadStatus) are two independent things. The count is always
  // shown once known; this only decides the badge's color — green once both
  // the count is known AND this album's photos are actually loaded and
  // browsable, amber otherwise (count still shown, just not yet backed by
  // loaded photos for this specific album).
  const albumAssetCountStatuses = useMemo(() => {
    const statuses = new Map<string, AlbumAssetCountStatus>();

    for (const album of albumNodes) {
      if (!albumAssetCountsFromServer) {
        statuses.set(album.id, 'loading-indeterminate');
        continue;
      }

      const assetsLoadedForAlbum =
        loadedAssetsScope.kind === 'all' ||
        (loadedAssetsScope.kind === 'albums' && loadedAssetsScope.albumIds.includes(album.id));

      statuses.set(
        album.id,
        assetsLoadedForAlbum && assetsScopeLoadStatus === 'complete' ? 'known-complete' : 'not-in-current-scope'
      );
    }

    return statuses;
  }, [albumNodes, albumAssetCountsFromServer, loadedAssetsScope, assetsScopeLoadStatus]);

  const areaDefaultPhotoStates = useMemo(
    () => getDefaultPhotoStatesForPrimaryArea(primaryArea),
    [primaryArea]
  );

  const currentAreaPhotoStates = useMemo(() => {
    if (primaryArea === 'Library') {
      return libraryVisiblePhotoStates;
    }

    return areaDefaultPhotoStates ?? photoStateFilterOptions;
  }, [
    areaDefaultPhotoStates,
    libraryVisiblePhotoStates,
    primaryArea
  ]);

  const areaPhotoStateVisibleAssets = useMemo(
    () =>
      primaryArea === 'Search'
        ? assets
        : assets.filter((asset) => currentAreaPhotoStates.includes(asset.photoState)),
    [assets, currentAreaPhotoStates, primaryArea]
  );
  const pendingSearchFilters = useMemo<SearchFilters>(
    () => ({
      photoStates: searchPhotoStates,
      albumIds: searchAlbumIds,
      groupIds: searchGroupIds,
      filenamePattern: searchFilenamePattern,
      captureDateFrom: searchCaptureDateFrom,
      captureDateTo: searchCaptureDateTo,
      captureDateAvailability: searchCaptureDateAvailability,
      peopleIds: searchPeopleIds,
      peopleMatchMode: searchPeopleMatchMode,
      excludedPeopleIds: searchExcludedPeopleIds,
      hasNoPeople: searchHasNoPeople,
      hasConfirmedPeople: searchHasConfirmedPeople,
      hasReviewableFaces: searchHasReviewableFaces,
      hasKeywords: searchHasKeywords,
      keywordQuery: {
        include: searchKeywordInclude,
        includeMode: searchKeywordIncludeMode,
        exclude: searchKeywordExclude
      },
      isManuallyEditedImport: searchIsManuallyEditedImport,
      isAiEditedImport: searchIsAiEditedImport,
      hasManuallyEditedVersion: searchHasManuallyEditedVersion,
      hasAiEditedVersion: searchHasAiEditedVersion,
      inEditQueue: searchInEditQueue,
      editQueueMatchMode: searchEditQueueMatchMode,
      ratingMin: searchRatingMin,
      nef: searchNef,
      photoBridge: searchPhotoBridge,
      locationQuery: searchLocationQuery,
    }),
    [
      searchAlbumIds,
      searchCaptureDateAvailability,
      searchCaptureDateFrom,
      searchCaptureDateTo,
      searchFilenamePattern,
      searchGroupIds,
      searchExcludedPeopleIds,
      searchHasNoPeople,
      searchHasConfirmedPeople,
      searchHasReviewableFaces,
      searchHasKeywords,
      searchKeywordInclude,
      searchKeywordIncludeMode,
      searchKeywordExclude,
      searchPeopleIds,
      searchPeopleMatchMode,
      searchPhotoStates,
      searchIsManuallyEditedImport,
      searchIsAiEditedImport,
      searchHasManuallyEditedVersion,
      searchHasAiEditedVersion,
      searchInEditQueue,
      searchEditQueueMatchMode,
      searchRatingMin,
      searchNef,
      searchPhotoBridge,
      searchLocationQuery,
    ]
  );
  const searchResults = useMemo(() => {
    if (primaryArea !== 'Search' || appliedSearchFilters === null) {
      return [];
    }

    const searchAlbumIdsSet = new Set(appliedSearchFilters.albumIds);
    const searchGroupAlbumIdsSet = new Set(
      getDescendantAlbumIdsForGroupIds(albumTreeNodes, appliedSearchFilters.groupIds)
    );
    const { include, includeMode, exclude } = appliedSearchFilters.keywordQuery;

    const includeMatchSets = include.map((c) =>
      c.includeDescendants ? collectKeywordDescendantIds(keywords, c.keywordId) : new Set([c.keywordId])
    );
    const excludeMatchSets = exclude.map((c) =>
      c.includeDescendants ? collectKeywordDescendantIds(keywords, c.keywordId) : new Set([c.keywordId])
    );

    const filtered = areaPhotoStateVisibleAssets.filter((asset) => {
      const matchesPhotoState =
        appliedSearchFilters.photoStates.length === 0 ||
        appliedSearchFilters.photoStates.includes(asset.photoState);
      const matchesAlbum =
        appliedSearchFilters.albumIds.length === 0 ||
        (asset.albumIds ?? []).some((albumId) => searchAlbumIdsSet.has(albumId));
      const matchesGroup =
        appliedSearchFilters.groupIds.length === 0 ||
        (asset.albumIds ?? []).some((albumId) => searchGroupAlbumIdsSet.has(albumId));
      const matchesFilename = doesAssetMatchSearchFilename(asset, appliedSearchFilters.filenamePattern);
      const matchesCaptureDateRange = doesAssetMatchSearchCaptureDateRange(
        asset,
        appliedSearchFilters.captureDateFrom,
        appliedSearchFilters.captureDateTo,
        appliedSearchFilters.captureDateAvailability
      );
      const matchesPeople = doesAssetMatchSearchPeopleFilters(
        asset,
        appliedSearchFilters.peopleIds,
        appliedSearchFilters.peopleMatchMode,
        appliedSearchFilters.excludedPeopleIds,
        appliedSearchFilters.hasNoPeople,
        appliedSearchFilters.hasConfirmedPeople,
        appliedSearchFilters.hasReviewableFaces,
        reviewableDetectionAssetIds
      );
      const assetKeywordIds = asset.keywordIds ?? [];
      let includePass = true;
      if (includeMatchSets.length > 0) {
        if (includeMode === 'all') {
          includePass = includeMatchSets.every((matchSet) =>
            assetKeywordIds.some((id) => matchSet.has(id))
          );
        } else {
          includePass = includeMatchSets.some((matchSet) =>
            assetKeywordIds.some((id) => matchSet.has(id))
          );
        }
      }
      const matchesKeyword =
        (!appliedSearchFilters.hasKeywords || assetKeywordIds.length > 0) &&
        includePass &&
        !excludeMatchSets.some((matchSet) => assetKeywordIds.some((id) => matchSet.has(id)));

      const editQueueConstraints: boolean[] = [];
      if (appliedSearchFilters.isManuallyEditedImport !== 'any') {
        editQueueConstraints.push(
          (appliedSearchFilters.isManuallyEditedImport === 'yes') ===
            (asset.sourceAssetId != null && asset.editMethod === 'manual')
        );
      }
      if (appliedSearchFilters.isAiEditedImport !== 'any') {
        editQueueConstraints.push(
          (appliedSearchFilters.isAiEditedImport === 'yes') ===
            (asset.sourceAssetId != null && asset.editMethod === 'ai')
        );
      }
      if (appliedSearchFilters.hasManuallyEditedVersion !== 'any') {
        const hasManualEditedVersion = (asset.editedAssetIds ?? []).some(
          (id) => assetsById.get(id)?.editMethod === 'manual'
        );
        editQueueConstraints.push(
          (appliedSearchFilters.hasManuallyEditedVersion === 'yes') === hasManualEditedVersion
        );
      }
      if (appliedSearchFilters.hasAiEditedVersion !== 'any') {
        const hasAiEditedVersion = (asset.editedAssetIds ?? []).some(
          (id) => assetsById.get(id)?.editMethod === 'ai'
        );
        editQueueConstraints.push(
          (appliedSearchFilters.hasAiEditedVersion === 'yes') === hasAiEditedVersion
        );
      }
      if (appliedSearchFilters.inEditQueue !== 'any') {
        editQueueConstraints.push(
          (appliedSearchFilters.inEditQueue === 'yes') === editQueueAssetIdSet.has(asset.id)
        );
      }
      const matchesEditQueueFilters =
        editQueueConstraints.length === 0
          ? true
          : appliedSearchFilters.editQueueMatchMode === 'or'
            ? editQueueConstraints.some(Boolean)
            : editQueueConstraints.every(Boolean);

      const matchesRating =
        appliedSearchFilters.ratingMin === 0 || (asset.rating ?? 0) >= appliedSearchFilters.ratingMin;

      const locationQuery = appliedSearchFilters.locationQuery.trim().toLowerCase();
      const matchesLocation =
        locationQuery.length === 0 ||
        [asset.city, asset.state, asset.country, asset.locationLabel, asset.placeName, asset.customLocationLabel].some(
          (value) => typeof value === 'string' && value.toLowerCase().includes(locationQuery)
        );

      return (
        matchesPhotoState &&
        matchesAlbum &&
        matchesGroup &&
        matchesFilename &&
        matchesCaptureDateRange &&
        matchesPeople &&
        matchesKeyword &&
        matchesEditQueueFilters &&
        matchesRating &&
        matchesNefFilter(asset, appliedSearchFilters.nef) &&
        matchesPhotoBridgeFilter(asset, appliedSearchFilters.photoBridge, photoBridgeBadges) &&
        matchesLocation
      );
    });

    return sortVisibleAssetsForTimeline(filtered);
  }, [
    appliedSearchFilters,
    albumTreeNodes,
    areaPhotoStateVisibleAssets,
    assetsById,
    editQueueAssetIdSet,
    keywords,
    photoBridgeBadges,
    primaryArea,
    reviewableDetectionAssetIds,
  ]);

  const assetsAfterAdditionalFilters = useMemo(() => {
    return areaPhotoStateVisibleAssets;
  }, [areaPhotoStateVisibleAssets]);

  const checkedAlbumIdsSet = useMemo(() => new Set(checkedAlbumIds), [checkedAlbumIds]);

  const hasAssetsInCheckedAlbumsInAreaScope = useMemo(() => {
    if (checkedAlbumIds.length === 0) {
      return false;
    }

    return areaPhotoStateVisibleAssets.some((asset) =>
      (asset.albumIds ?? []).some((albumId) => checkedAlbumIdsSet.has(albumId))
    );
  }, [checkedAlbumIds.length, checkedAlbumIdsSet, areaPhotoStateVisibleAssets]);

  const checkedAlbumsAssetsById = useMemo(() => {
    if (
      !(primaryArea === 'Library' && libraryBrowseMode === 'Albums') ||
      checkedAlbumIds.length === 0
    ) {
      return new Map<string, MediaAsset[]>();
    }

    const byAlbum = new Map<string, MediaAsset[]>();

    for (const albumId of checkedAlbumIds) {
      byAlbum.set(albumId, []);
    }

    for (const asset of assetsAfterAdditionalFilters) {
      for (const albumId of asset.albumIds ?? []) {
        if (!checkedAlbumIdsSet.has(albumId)) {
          continue;
        }

        const albumAssets = byAlbum.get(albumId);
        if (albumAssets) {
          albumAssets.push(asset);
        }
      }
    }

    return byAlbum;
  }, [assetsAfterAdditionalFilters, checkedAlbumIds, checkedAlbumIdsSet, libraryBrowseMode, primaryArea]);

  const checkedAlbumSections = useMemo<AlbumAssetSection[]>(() => {
    if (
      !(primaryArea === 'Library' && libraryBrowseMode === 'Albums') ||
      checkedAlbumIds.length === 0
    ) {
      return [];
    }

    return checkedAlbumIds
      .map((albumId) => {
        const albumNode = albumNodesById.get(albumId);
        if (!albumNode || albumNode.nodeType !== 'Album') {
          return null;
        }

        const scopedAssets = sortAssetsForSmartAlbumOrder(
          checkedAlbumsAssetsById.get(albumId) ?? [],
          albumId
        );
        if (scopedAssets.length === 0) {
          return null;
        }

        return {
          albumId,
          albumLabel: albumNode.label,
          assets: scopedAssets
        };
      })
      .filter((section): section is AlbumAssetSection => section !== null);
  }, [albumNodesById, checkedAlbumIds, checkedAlbumsAssetsById, libraryBrowseMode, primaryArea]);

  const mergedAlbumAssets = useMemo(() => {
    if (checkedAlbumSections.length === 1) {
      return checkedAlbumSections[0]?.assets ?? [];
    }

    const deduped = new Map<string, MediaAsset>();
    for (const section of checkedAlbumSections) {
      for (const asset of section.assets) {
        if (!deduped.has(asset.id)) {
          deduped.set(asset.id, asset);
        }
      }
    }

    return [...deduped.values()];
  }, [checkedAlbumSections]);

  const groupedAlbumNavigationAssets = useMemo(() => {
    if (
      !(primaryArea === 'Library' && libraryBrowseMode === 'Albums') ||
      checkedAlbumSections.length === 0
    ) {
      return [];
    }

    const deduped = new Map<string, MediaAsset>();
    for (const section of checkedAlbumSections) {
      for (const asset of section.assets) {
        if (!deduped.has(asset.id)) {
          deduped.set(asset.id, asset);
        }
      }
    }

    return [...deduped.values()];
  }, [checkedAlbumSections, libraryBrowseMode, primaryArea]);

  const sortedAssetsAfterAdditionalFilters = useMemo(
    () => sortVisibleAssetsForTimeline(assetsAfterAdditionalFilters),
    [assetsAfterAdditionalFilters]
  );

  // The scanned slides among the selected photos, for Prepare for PhotoBridge.
  const selectedSlides = useMemo<SlideToPrepare[]>(
    () =>
      selectedAssetIds
        .flatMap((id) => {
          const asset = assetsById.get(id);
          return asset && isSlideScanSlide(asset) ? [{ id, filename: asset.filename }] : [];
        })
        .sort((a, b) => a.filename.localeCompare(b.filename, undefined, { numeric: true })),
    [assetsById, selectedAssetIds]
  );

  // The selected photos ChatGPT can edit through the Edit Queue, in the order shown.
  const selectedForChatGpt = useMemo<string[]>(() => {
    const editable = new Set(
      selectedAssetIds.filter((id) => {
        const asset = assetsById.get(id);
        return asset && !isSlideScanSlide(asset) && (asset.rawOriginal != null || isPhotoBridgeFile(asset.filename));
      })
    );
    const shown = sortedAssetsAfterAdditionalFilters.map((a) => a.id).filter((id) => editable.has(id));
    return [...new Set([...shown, ...editable])];
  }, [assetsById, selectedAssetIds, sortedAssetsAfterAdditionalFilters]);

  const visibleAssets = useMemo(() => {
    if (primaryArea === 'Search') {
      return searchResults;
    }

    const isLibraryAlbumsMode = primaryArea === 'Library' && libraryBrowseMode === 'Albums';
    if (!isLibraryAlbumsMode) {
      return sortedAssetsAfterAdditionalFilters;
    }

    if (checkedAlbumIds.length === 0) {
      return [];
    }

    if (albumResultsPresentation === 'GroupedByAlbum') {
      return groupedAlbumNavigationAssets;
    }

    return mergedAlbumAssets;
  }, [
    albumResultsPresentation,
    checkedAlbumIds.length,
    groupedAlbumNavigationAssets,
    libraryBrowseMode,
    mergedAlbumAssets,
    primaryArea,
    searchResults,
    sortedAssetsAfterAdditionalFilters
  ]);

  useEffect(() => {
    if (assetsLoading || assets.length === 0) {
      return;
    }

    console.info(
      `[tedography bootstrap] post-load render with ${assets.length} assets, ${visibleAssets.length} visible assets, area=${primaryArea}`
    );
  }, [assets.length, assetsLoading, primaryArea, visibleAssets.length]);

  const timelineMonthGroups = useMemo(
    () =>
      primaryArea === 'Library' && libraryBrowseMode === 'Timeline'
        ? groupAssetsByCaptureMonth(visibleAssets)
        : [],
    [libraryBrowseMode, primaryArea, visibleAssets]
  );

  const timelineNavigationYears = useMemo<TimelineNavigationYear[]>(
    () => buildTimelineNavigationYears(timelineMonthGroups),
    [timelineMonthGroups]
  );
  const timelineContentSignature = useMemo(
    () => getTimelineContentSignature(timelineMonthGroups),
    [timelineMonthGroups]
  );
  const activeThumbnailZoomLevel = timelineZoomLevels[timelineZoomLevel] ?? timelineZoomLevels[2];

  const browseGridStyle = useMemo<CSSProperties>(
    () => {
      return {
        ...gridStyle,
        gridTemplateColumns: `repeat(auto-fill, minmax(${activeThumbnailZoomLevel.minWidth}px, 1fr))`
      };
    },
    [activeThumbnailZoomLevel.minWidth]
  );


  const selectedAsset = useMemo(
    () => visibleAssets.find((asset) => asset.id === selectedAssetId) ?? null,
    [visibleAssets, selectedAssetId]
  );
  const singleCheckedAlbumSection = useMemo(
    () => (checkedAlbumSections.length === 1 ? checkedAlbumSections[0] ?? null : null),
    [checkedAlbumSections]
  );
  const singleCheckedAlbumId = singleCheckedAlbumSection?.albumId ?? null;
  // With interleaved ordering, every photo in the single checked album is
  // reorderable; the section's assets are already in display order.
  const currentAlbumOrderedAssets = useMemo(
    () => singleCheckedAlbumSection?.assets ?? [],
    [singleCheckedAlbumSection]
  );
  const currentAlbumAssetIdSet = useMemo(
    () => new Set(currentAlbumOrderedAssets.map((asset) => asset.id)),
    [currentAlbumOrderedAssets]
  );
  const selectedAssetIdsInCurrentAlbum = useMemo(() => {
    if (!singleCheckedAlbumId) {
      return [];
    }

    const selectedIdSet = new Set(selectedAssetIds);
    // Keep display order so block placement preserves what the user sees.
    return currentAlbumOrderedAssets
      .filter((asset) => selectedIdSet.has(asset.id))
      .map((asset) => asset.id);
  }, [currentAlbumOrderedAssets, selectedAssetIds, singleCheckedAlbumId]);
  const selectedAssetIndexInCurrentAlbum = useMemo(() => {
    if (!selectedAsset) {
      return -1;
    }

    return currentAlbumOrderedAssets.findIndex((asset) => asset.id === selectedAsset.id);
  }, [currentAlbumOrderedAssets, selectedAsset]);
  // Drag-and-drop reordering within a single checked album.
  const [manualOrderDragAssetId, setManualOrderDragAssetId] = useState<string | null>(null);
  const [manualOrderDropTarget, setManualOrderDropTarget] = useState<{
    assetId: string;
    edge: 'left' | 'right';
  } | null>(null);
  const selectedAssetForDetails = useMemo(() => {
    if (!selectedAsset) {
      return null;
    }

    if (selectedAssetDetails?.id === selectedAsset.id) {
      return { ...selectedAsset, ...selectedAssetDetails };
    }

    return selectedAsset;
  }, [selectedAsset, selectedAssetDetails]);
  const selectedAssetAlbumLabels = useMemo(() => {
    if (!selectedAsset) {
      return [];
    }

    return (selectedAsset.albumIds ?? [])
      .map((albumId) => albumNodesById.get(albumId))
      .filter((node): node is AlbumTreeNode => node?.nodeType === 'Album')
      .map((node) => node.label);
  }, [albumNodesById, selectedAsset]);
  const selectedAssetResolvedLocation = useMemo(
    () =>
      selectedAssetForDetails
        ? resolveAssetLocation(selectedAssetForDetails, albumNodesById, singleCheckedAlbumId, globalLocationDisplayMode)
        : null,
    [albumNodesById, globalLocationDisplayMode, selectedAssetForDetails, singleCheckedAlbumId]
  );
  const selectedAssetHasOwnLocation = selectedAssetResolvedLocation?.text != null;
  const selectedAssetInheritedAlbumLocation = useMemo(() => {
    if (!selectedAssetForDetails || !selectedAssetResolvedLocation || selectedAssetResolvedLocation.text !== null) {
      return null;
    }

    // Custom text with nothing typed can't happen (the API rejects it), so a
    // null mode here only means "no location" — fall back to the global mode.
    const mode = selectedAssetResolvedLocation.mode ?? globalLocationDisplayMode;
    for (const albumId of selectedAssetForDetails.albumIds ?? []) {
      const album = albumNodesById.get(albumId);
      if (!album || album.nodeType !== 'Album') {
        continue;
      }

      const albumDefaultLocation = formatAlbumDefaultLocation(album, mode);
      if (albumDefaultLocation) {
        return { label: albumDefaultLocation, albumLabel: album.label };
      }
    }

    return null;
  }, [albumNodesById, globalLocationDisplayMode, selectedAssetForDetails, selectedAssetResolvedLocation]);
  useEffect(() => {
    const asset = selectedAssetForDetails;
    if (!asset || selectedAssetIds.length !== 1) {
      setSelectedAssetLocationSuggestion(null);
      return;
    }

    const hasOwnLocation = selectedAssetHasOwnLocation;

    if (hasOwnLocation || selectedAssetInheritedAlbumLocation || dismissedLocationSuggestionAssetId === asset.id) {
      setSelectedAssetLocationSuggestion(null);
      return;
    }

    let cancelled = false;
    void getAssetLocationSuggestion(asset.id)
      .then((suggestion) => {
        if (!cancelled) {
          setSelectedAssetLocationSuggestion(suggestion);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSelectedAssetLocationSuggestion(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    dismissedLocationSuggestionAssetId,
    selectedAssetForDetails,
    selectedAssetHasOwnLocation,
    selectedAssetIds.length,
    selectedAssetInheritedAlbumLocation
  ]);
  const selectedAssetAlbumOrderingModeLabel = useMemo(() => {
    if (!singleCheckedAlbumId || selectedAssetIds.length !== 1 || !selectedAsset) {
      return null;
    }

    return formatAlbumOrderingModeLabel(
      getAlbumOrderingModeInAlbum(selectedAsset, singleCheckedAlbumId)
    );
  }, [selectedAsset, selectedAssetIds.length, singleCheckedAlbumId]);
  const compareAssets = useMemo(
    () => visibleAssets.filter((asset) => selectedAssetIds.includes(asset.id)),
    [visibleAssets, selectedAssetIds]
  );
  const framePlaceFor = (asset: MediaAsset): string | null =>
    resolveAssetLocation(asset, albumNodesById, singleCheckedAlbumId, globalLocationDisplayMode).text;
  const selectedAssetsForKeywordEditing = useMemo(() => {
    if (selectedAssetIds.length === 0) {
      return [];
    }

    if (selectedAssetIds.length === 1) {
      return selectedAssetForDetails ? [selectedAssetForDetails] : [];
    }

    return selectedAssetIds
      .map((assetId) => assetsById.get(assetId) ?? null)
      .filter((asset): asset is MediaAsset => asset !== null);
  }, [assetsById, selectedAssetForDetails, selectedAssetIds]);
  const keywordsById = useMemo(
    () => new Map(keywords.map((keyword) => [keyword.id, keyword])),
    [keywords]
  );
  const recentKeywords = useMemo(
    () =>
      recentKeywordIds
        .map((keywordId) => keywordsById.get(keywordId) ?? null)
        .filter((keyword): keyword is Keyword => keyword !== null),
    [keywordsById, recentKeywordIds]
  );
  const displayedKeywordsForSelection = useMemo(() => {
    if (selectedAssetsForKeywordEditing.length === 0) {
      return [];
    }

    const keywordIdSets = selectedAssetsForKeywordEditing.map(
      (asset) => new Set(asset.keywordIds ?? [])
    );
    const commonKeywordIds = Array.from(keywordIdSets[0] ?? []);
    const filteredIds = commonKeywordIds.filter((keywordId) =>
      keywordIdSets.every((set) => set.has(keywordId))
    );

    return sortKeywordsByPath(
      filteredIds
        .map((keywordId) => keywordsById.get(keywordId) ?? null)
        .filter((keyword): keyword is Keyword => keyword !== null)
    );
  }, [keywordsById, selectedAssetsForKeywordEditing]);
  const sharedKeywordAssignmentStatus = useMemo((): AssetKeywordAssignmentStatus | null => {
    if (selectedAssetsForKeywordEditing.length === 0) {
      return null;
    }

    const first = selectedAssetsForKeywordEditing[0]?.keywordAssignmentStatus ?? null;
    const allMatch = selectedAssetsForKeywordEditing.every(
      (asset) => (asset.keywordAssignmentStatus ?? null) === first
    );
    return allMatch ? first : null;
  }, [selectedAssetsForKeywordEditing]);
  const selectedAssetsForAlbumMembershipAction = useMemo(
    () =>
      selectedAssetIdsForAlbumAction
        .map((assetId) => assetsById.get(assetId) ?? null)
        .filter((asset): asset is MediaAsset => asset !== null),
    [assetsById, selectedAssetIdsForAlbumAction]
  );
  const selectedAssetsInFocusedAlbum = useMemo(() => {
    if (!focusedAlbumForMembershipAction) {
      return [];
    }

    return selectedAssetsForAlbumMembershipAction.filter((asset) =>
      (asset.albumIds ?? []).includes(focusedAlbumForMembershipAction.id)
    );
  }, [focusedAlbumForMembershipAction, selectedAssetsForAlbumMembershipAction]);
  const selectedAssetsAlreadyOutsideFocusedAlbumCount = useMemo(() => {
    return Math.max(
      0,
      selectedAssetsForAlbumMembershipAction.length - selectedAssetsInFocusedAlbum.length
    );
  }, [selectedAssetsForAlbumMembershipAction.length, selectedAssetsInFocusedAlbum.length]);
  const searchPeopleById = useMemo(
    () => new Map(searchPeopleOptions.map((person) => [person.id, person])),
    [searchPeopleOptions]
  );
  const fallbackSearchPeople = useMemo(() => {
    const byId = new Map<string, Person>();

    for (const asset of assets) {
      for (const person of asset.people ?? []) {
        if (!byId.has(person.personId)) {
          byId.set(person.personId, {
            id: person.personId,
            displayName: person.displayName,
            sortName: null,
            aliases: [],
            notes: null,
            isHidden: false,
            isArchived: false,
            createdAt: '',
            updatedAt: ''
          });
        }
      }
    }

    return Array.from(byId.values()).sort((left, right) => left.displayName.localeCompare(right.displayName));
  }, [assets]);
  const availableSearchPeopleOptions = searchPeopleOptions.length > 0 ? searchPeopleOptions : fallbackSearchPeople;
  const smartAlbumsById = useMemo(
    () => new Map(smartAlbums.map((smartAlbum) => [smartAlbum.id, smartAlbum])),
    [smartAlbums]
  );
  const yearGroupOptions = useMemo(
    () =>
      albumTreeNodes
        .filter(isYearGroupNode)
        .sort((left, right) => left.label.localeCompare(right.label, undefined, { numeric: true }))
        .map((node) => ({ id: node.id, label: node.label })),
    [albumTreeNodes]
  );
  const yearGroupById = useMemo(
    () => new Map(yearGroupOptions.map((group) => [group.id, group])),
    [yearGroupOptions]
  );
  const activeSmartAlbum = useMemo(
    () => (activeSmartAlbumId ? smartAlbumsById.get(activeSmartAlbumId) ?? null : null),
    [activeSmartAlbumId, smartAlbumsById]
  );
  function getSmartAlbumFilterSpecForSearchFilters(filters: SearchFilters): SmartAlbumFilterSpec | null {
    // Anything a Smart Album can't store must block saving; otherwise it would be dropped silently.
    const activeUnsupportedFilters =
      filters.albumIds.length > 0 ||
      filters.filenamePattern.trim().length > 0 ||
      filters.hasReviewableFaces ||
      filters.photoStates.length > 1 ||
      filters.groupIds.length > 1 ||
      filters.isManuallyEditedImport !== 'any' ||
      filters.isAiEditedImport !== 'any' ||
      filters.hasManuallyEditedVersion !== 'any' ||
      filters.hasAiEditedVersion !== 'any' ||
      filters.inEditQueue !== 'any' ||
      filters.nef !== 'any' ||
      filters.photoBridge !== 'any' ||
      filters.keywordQuery.include.length > 1 ||
      filters.keywordQuery.exclude.length > 0 ||
      // Harmless next to a chosen keyword or person, which already implies it.
      (filters.hasKeywords && filters.keywordQuery.include.length === 0) ||
      (filters.hasConfirmedPeople && filters.peopleIds.length === 0);

    if (activeUnsupportedFilters) {
      return null;
    }

    const firstSearchGroupId = filters.groupIds[0];
    const yearGroupId =
      filters.groupIds.length === 1 &&
      typeof firstSearchGroupId === 'string' &&
      yearGroupById.has(firstSearchGroupId)
        ? firstSearchGroupId
        : null;

    if (filters.groupIds.length === 1 && !yearGroupId) {
      return null;
    }

    const firstSearchPhotoState =
      filters.photoStates.length === 1 ? (filters.photoStates[0] ?? null) : null;
    const includedKeyword = filters.keywordQuery.include[0];

    const filterSpec = normalizeSmartAlbumFilterSpecForComparison({
      keywordId: includedKeyword?.keywordId ?? null,
      keywordIncludeDescendants: includedKeyword?.includeDescendants ?? null,
      photoState: firstSearchPhotoState,
      yearGroupId,
      peopleIds: filters.peopleIds.length > 0 ? filters.peopleIds : null,
      peopleMatchMode: filters.peopleIds.length > 0 ? filters.peopleMatchMode : null,
      excludedPeopleIds: filters.excludedPeopleIds.length > 0 ? filters.excludedPeopleIds : null,
      hasNoPeople: filters.hasNoPeople || null,
      captureDateFrom: filters.captureDateFrom || null,
      captureDateTo: filters.captureDateTo || null,
      captureDateAvailability: filters.captureDateAvailability !== 'datedOnly' ? filters.captureDateAvailability : null,
      ratingMin: filters.ratingMin > 0 ? filters.ratingMin : null,
      locationQuery: filters.locationQuery.trim() || null
    });

    const hasAnyFilter =
      filterSpec.keywordId ||
      filterSpec.photoState ||
      filterSpec.yearGroupId ||
      (filterSpec.peopleIds?.length ?? 0) > 0 ||
      (filterSpec.excludedPeopleIds?.length ?? 0) > 0 ||
      filterSpec.hasNoPeople ||
      filterSpec.captureDateFrom ||
      filterSpec.captureDateTo ||
      filterSpec.captureDateAvailability ||
      filterSpec.ratingMin ||
      filterSpec.locationQuery;

    if (!hasAnyFilter) {
      return null;
    }

    return filterSpec;
  }
  const appliedSearchSmartAlbumFilterSpec = useMemo<SmartAlbumFilterSpec | null>(
    () => (appliedSearchFilters ? getSmartAlbumFilterSpecForSearchFilters(appliedSearchFilters) : null),
    [
      appliedSearchFilters,
      yearGroupById
    ]
  );
  const isActiveSmartAlbumView = useMemo(
    () =>
      primaryArea === 'Search' &&
      activeSmartAlbum !== null &&
      appliedSearchSmartAlbumFilterSpec !== null &&
      smartAlbumFilterSpecsEqual(activeSmartAlbum.filterSpec, appliedSearchSmartAlbumFilterSpec),
    [activeSmartAlbum, appliedSearchSmartAlbumFilterSpec, primaryArea]
  );
  useEffect(() => {
    if (keywordsLoading || keywordsError) {
      return;
    }

    setSearchKeywordInclude((prev) => prev.filter((c) => keywordsById.has(c.keywordId)));
    setSearchKeywordExclude((prev) => prev.filter((c) => keywordsById.has(c.keywordId)));
  }, [keywordsById, keywordsError, keywordsLoading]);
  useEffect(() => {
    if (activeSmartAlbumId && !smartAlbumsById.has(activeSmartAlbumId)) {
      setActiveSmartAlbumId(null);
    }
  }, [activeSmartAlbumId, smartAlbumsById]);
  const selectedSearchPeople = useMemo(
    () =>
      searchPeopleIds
        .map((personId) => (searchPeopleById.get(personId) ?? availableSearchPeopleOptions.find((person) => person.id === personId)))
        .filter((person): person is Person => Boolean(person)),
    [availableSearchPeopleOptions, searchPeopleById, searchPeopleIds]
  );
  const selectedExcludedPeople = useMemo(
    () =>
      searchExcludedPeopleIds
        .map((personId) => (searchPeopleById.get(personId) ?? availableSearchPeopleOptions.find((person) => person.id === personId)))
        .filter((person): person is Person => Boolean(person)),
    [availableSearchPeopleOptions, searchPeopleById, searchExcludedPeopleIds]
  );
  const filteredSearchPeopleOptions = useMemo(() => {
    const query = searchPeopleQuery.trim().toLowerCase();
    const selectedIds = new Set(searchPeopleIds);
    const unselected = availableSearchPeopleOptions.filter((person) => !selectedIds.has(person.id));

    if (!query) {
      return unselected.slice(0, 18);
    }

    return unselected
      .filter((person) => person.displayName.toLowerCase().includes(query))
      .slice(0, 18);
  }, [availableSearchPeopleOptions, searchPeopleIds, searchPeopleQuery]);

  const selectedAlbumTreeGroupNode = useMemo(() => {
    if (!selectedTreeNodeId) {
      return null;
    }

    const node = albumNodesById.get(selectedTreeNodeId);
    return node?.nodeType === 'Group' ? node : null;
  }, [albumNodesById, selectedTreeNodeId]);
  const selectedAlbumTreeAlbumNode = useMemo(() => {
    if (!selectedTreeNodeId) {
      return null;
    }

    const node = albumNodesById.get(selectedTreeNodeId);
    return node?.nodeType === 'Album' ? node : null;
  }, [albumNodesById, selectedTreeNodeId]);
  const selectedTreeNodeParent = useMemo(
    () => (selectedTreeNode?.parentId ? albumNodesById.get(selectedTreeNode.parentId) ?? null : null),
    [albumNodesById, selectedTreeNode]
  );
  const selectedGroupChildOrderMode = useMemo(
    () => getEffectiveGroupChildOrderMode(selectedAlbumTreeGroupNode),
    [selectedAlbumTreeGroupNode]
  );
  const selectedAlbumTreeNodeCustomSiblings = useMemo(() => {
    if (!selectedTreeNode) {
      return [];
    }

    return getOrderedAlbumTreeSiblingsForCustomSort(albumTreeNodes, selectedTreeNode);
  }, [albumTreeNodes, selectedTreeNode]);
  const selectedAlbumTreeNodeCustomSiblingIndex = useMemo(() => {
    if (!selectedTreeNode) {
      return -1;
    }

    return selectedAlbumTreeNodeCustomSiblings.findIndex((node) => node.id === selectedTreeNode.id);
  }, [selectedAlbumTreeNodeCustomSiblings, selectedTreeNode]);
  const selectedTreeNodeSiblingOrderMode = useMemo<AlbumTreeChildOrderMode>(() => {
    if (!selectedTreeNode) {
      return 'Custom';
    }

    if (selectedTreeNodeParent?.nodeType === 'Group' && selectedTreeNode.nodeType === 'Album') {
      return getEffectiveGroupChildOrderMode(selectedTreeNodeParent);
    }

    return albumTreeSortMode === 'Custom' ? 'Custom' : 'Name';
  }, [albumTreeSortMode, selectedTreeNode, selectedTreeNodeParent]);
  const canUseCustomReorderCommands = selectedTreeNodeSiblingOrderMode === 'Custom';
  const canMoveSelectedTreeNodeUp =
    canUseCustomReorderCommands && selectedAlbumTreeNodeCustomSiblingIndex > 0;
  const canMoveSelectedTreeNodeDown =
    canUseCustomReorderCommands &&
    selectedAlbumTreeNodeCustomSiblingIndex >= 0 &&
    selectedAlbumTreeNodeCustomSiblingIndex < selectedAlbumTreeNodeCustomSiblings.length - 1;
  const moveDialogNode = useMemo(
    () => (moveDialogNodeId ? albumNodesById.get(moveDialogNodeId) ?? null : null),
    [albumNodesById, moveDialogNodeId]
  );

  const slideshowAssets = useMemo(
    () => (selectedAssetIds.length > 1 ? compareAssets : visibleAssets),
    [compareAssets, selectedAssetIds.length, visibleAssets]
  );

  const loupeAssets = useMemo(
    () => (compareAssets.length > 1 ? compareAssets : visibleAssets),
    [compareAssets, visibleAssets]
  );

  const immersiveAssets = useMemo(
    () => (compareAssets.length > 1 ? compareAssets : visibleAssets),
    [compareAssets, visibleAssets]
  );

  const selectedAssetIndex = useMemo(
    () => visibleAssets.findIndex((asset) => asset.id === selectedAssetId),
    [visibleAssets, selectedAssetId]
  );

  const loupeSelectedAssetIndex = useMemo(
    () => loupeAssets.findIndex((asset) => asset.id === selectedAssetId),
    [loupeAssets, selectedAssetId]
  );

  const immersiveSelectedAssetIndex = useMemo(
    () => immersiveAssets.findIndex((asset) => asset.id === selectedAssetId),
    [immersiveAssets, selectedAssetId]
  );

  const slideshowSelectedAssetIndex = useMemo(
    () => slideshowAssets.findIndex((asset) => asset.id === selectedAssetId),
    [slideshowAssets, selectedAssetId]
  );

  const slideshowEffectiveIndex = useMemo(() => {
    if (slideshowShuffle && slideshowShuffledIds.length > 0) {
      return selectedAssetId ? slideshowShuffledIds.indexOf(selectedAssetId) : -1;
    }
    return slideshowSelectedAssetIndex;
  }, [slideshowShuffle, slideshowShuffledIds, selectedAssetId, slideshowSelectedAssetIndex]);

  const surveyFocusedAsset = useMemo(
    () => compareAssets.find((asset) => asset.id === selectedAssetId) ?? compareAssets[0] ?? null,
    [compareAssets, selectedAssetId]
  );

  const surveyFocusedIndex = useMemo(() => {
    if (!surveyFocusedAsset) {
      return -1;
    }

    return compareAssets.findIndex((asset) => asset.id === surveyFocusedAsset.id);
  }, [compareAssets, surveyFocusedAsset]);

  const hasNoAssets = !assetsLoading && !assetsError && assets.length === 0;
  const hasAreaScopedAssets = areaPhotoStateVisibleAssets.length > 0;
  const hasFilteredAssets = visibleAssets.length > 0;
  const hasActiveFilters = !photoStatesEqual(
    currentAreaPhotoStates,
    areaDefaultPhotoStates ?? currentAreaPhotoStates
  );
  const hasActiveSearchFilters = hasSearchFilters(pendingSearchFilters);
  const hasAppliedSearch = appliedSearchFilters !== null;
  const isPendingSearchDefault = searchFiltersEqual(pendingSearchFilters, getDefaultSearchFilters());
  const hasPendingSearchChanges = appliedSearchFilters === null
    ? !isPendingSearchDefault
    : !searchFiltersEqual(pendingSearchFilters, appliedSearchFilters);
  const appliedKeywordQuery: KeywordQueryState | null = appliedSearchFilters
    ? appliedSearchFilters.keywordQuery
    : null;
  const appliedKeywordQueryActive =
    (appliedKeywordQuery?.include.length ?? 0) > 0 || (appliedKeywordQuery?.exclude.length ?? 0) > 0;
  const canSaveCurrentSearchAsSmartAlbum =
    appliedSearchSmartAlbumFilterSpec !== null &&
    !hasPendingSearchChanges &&
    normalizeSmartAlbumSaveLabel(smartAlbumSaveLabel).length > 0 &&
    !smartAlbumSaveBusy;
  const hasUnsupportedActiveSearchFiltersForSmartAlbums =
    appliedSearchFilters !== null &&
    hasSearchFilters(appliedSearchFilters) &&
    appliedSearchSmartAlbumFilterSpec === null;
  const hasCheckedAlbums = checkedAlbumIds.length > 0;
  const hasAssetsInCheckedAlbumsAfterFilters = checkedAlbumSections.length > 0;
  const isLibraryArea = primaryArea === 'Library';
  const isSearchArea = primaryArea === 'Search';
  const isTimelineMode = isLibraryArea && libraryBrowseMode === 'Timeline';
  const isTimelineGridMode = isTimelineMode && viewerMode === 'Grid';
  const isLibraryAlbumsMode = isLibraryArea && libraryBrowseMode === 'Albums';
  const isAlbumsMode = isLibraryAlbumsMode;
  const isFlatBrowseMode = isLibraryArea && libraryBrowseMode === 'Flat';
  const showsThumbnailSizeControl =
    viewerMode === 'Grid' && (isFlatBrowseMode || isTimelineMode || isAlbumsMode);
  const photoStateSummaryScopeAssets = useMemo(() => {
    if (primaryArea === 'Search') {
      return [];
    }

    if (!isAlbumsMode) {
      return assets;
    }

    if (checkedAlbumIds.length === 0) {
      return [];
    }

    const deduped = new Map<string, MediaAsset>();
    for (const asset of assets) {
      if ((asset.albumIds ?? []).some((albumId) => checkedAlbumIdsSet.has(albumId))) {
        deduped.set(asset.id, asset);
      }
    }

    return [...deduped.values()];
  }, [assets, checkedAlbumIds.length, checkedAlbumIdsSet, isAlbumsMode, primaryArea]);
  const photoStateSummaryCounts = useMemo(() => {
    const counts = new Map<PhotoState, number>();
    for (const state of photoStateFilterOptions) {
      counts.set(state, 0);
    }

    for (const asset of photoStateSummaryScopeAssets) {
      counts.set(asset.photoState, (counts.get(asset.photoState) ?? 0) + 1);
    }

    return counts;
  }, [photoStateSummaryScopeAssets]);
  const isGroupedAlbumsPresentation =
    isLibraryAlbumsMode && albumResultsPresentation === 'GroupedByAlbum';
  const isLoupeMode = viewerMode === 'Loupe' && (isLibraryArea || isSearchArea);
  const showDetailsPanels = detailsPanelsVisible;
  const selectionCount = selectedAssetIds.length;
  const hasSelectedAssets = selectionCount > 0;
  const canSetOrderingModeForCurrentAlbumSelection =
    isAlbumsMode &&
    singleCheckedAlbumId !== null &&
    selectedAssetIdsInCurrentAlbum.length > 0;
  const canManuallyReorderCurrentAlbumSelection =
    isAlbumsMode &&
    singleCheckedAlbumId !== null &&
    selectedAssetIds.length === 1 &&
    selectedAssetIndexInCurrentAlbum >= 0 &&
    currentAlbumOrderedAssets.length > 1;
  const canDragReorderInCurrentAlbum =
    isAlbumsMode &&
    singleCheckedAlbumId !== null &&
    currentAlbumOrderedAssets.length > 1 &&
    !touchSelectionMode;
  const canMoveCurrentAlbumSelectionToTop =
    canManuallyReorderCurrentAlbumSelection && selectedAssetIndexInCurrentAlbum > 0;
  const canMoveCurrentAlbumSelectionUp =
    canManuallyReorderCurrentAlbumSelection && selectedAssetIndexInCurrentAlbum > 0;
  const canMoveCurrentAlbumSelectionDown =
    canManuallyReorderCurrentAlbumSelection &&
    selectedAssetIndexInCurrentAlbum < currentAlbumOrderedAssets.length - 1;
  const canMoveCurrentAlbumSelectionToBottom =
    canManuallyReorderCurrentAlbumSelection &&
    selectedAssetIndexInCurrentAlbum < currentAlbumOrderedAssets.length - 1;
  const checkedAlbumScopeAssetIds = useMemo(
    () => Array.from(new Set(checkedAlbumSections.flatMap((section) => section.assets.map((asset) => asset.id)))),
    [checkedAlbumSections]
  );
  const checkedAlbumScopeLabel = useMemo(
    () => summarizeScopeLabels(checkedAlbumSections.map((section) => section.albumLabel), 'Checked albums'),
    [checkedAlbumSections]
  );
  const currentScopedPeopleScope = useMemo<{
    source: 'librarySelection' | 'albumScope' | 'searchDateRange' | 'searchResults';
    scopeType: string;
    scopeLabel: string;
    scopeSourceLabel: string;
    assetIds: string[];
  } | null>(() => {
    if (isLibraryArea && selectedAssetIds.length > 0) {
      return {
        source: 'librarySelection',
        scopeType: 'Library selection',
        scopeLabel:
          selectedAssetIds.length === 1
            ? 'Run or review people work for the current Library selection.'
            : `Run or review people work for ${selectedAssetIds.length} selected Library assets.`,
        scopeSourceLabel: 'Library selection',
        assetIds: selectedAssetIds
      };
    }

    if (isLibraryArea && libraryBrowseMode === 'Albums' && checkedAlbumScopeAssetIds.length > 0) {
      return {
        source: 'albumScope',
        scopeType: 'Album',
        scopeLabel: `Album scope: ${checkedAlbumScopeLabel}`,
        scopeSourceLabel: `Album: ${checkedAlbumScopeLabel}`,
        assetIds: checkedAlbumScopeAssetIds
      };
    }

    if (
      isSearchArea &&
      appliedSearchFilters &&
      (appliedSearchFilters.captureDateFrom.trim().length > 0 ||
        appliedSearchFilters.captureDateTo.trim().length > 0) &&
      visibleAssets.length > 0
    ) {
      const dateLabel = formatScopedDateLabel(
        appliedSearchFilters.captureDateFrom,
        appliedSearchFilters.captureDateTo
      );
      return {
        source: 'searchDateRange',
        scopeType: 'Date range',
        scopeLabel: `Date range scope: ${dateLabel}`,
        scopeSourceLabel: `Date range: ${dateLabel}`,
        assetIds: visibleAssets.map((asset) => asset.id)
      };
    }

    if (isSearchArea && visibleAssets.length > 0) {
      return {
        source: 'searchResults',
        scopeType: 'Search results',
        scopeLabel:
          visibleAssets.length === 1
            ? 'Run or review people work for the current Search result.'
            : `Run or review people work for ${visibleAssets.length} current Search results.`,
        scopeSourceLabel: 'Current Search results',
        assetIds: visibleAssets.map((asset) => asset.id)
      };
    }

    return null;
  }, [
    checkedAlbumScopeAssetIds,
    checkedAlbumScopeLabel,
    appliedSearchFilters,
    isLibraryArea,
    isSearchArea,
    libraryBrowseMode,
    selectedAssetIds,
    visibleAssets
  ]);

  useEffect(() => {
    if (!scopedPeopleDialogOpen || !currentScopedPeopleScope) {
      return;
    }

    void loadScopedPeopleSummary(currentScopedPeopleScope.assetIds);
  }, [currentScopedPeopleScope, scopedPeopleDialogOpen]);

  // Refresh bucket counts whenever the dialog reappears after navigation (e.g. returning
  // from the People Review page). The summary in session storage may reflect stale face
  // statuses if the user confirmed or rejected faces while away.
  useEffect(() => {
    const restored = readSessionStorageJson<PeopleRecognitionRunSummary>(peopleRunSummaryStorageKey);
    if (restored) {
      void refreshRunSummaryBuckets(restored);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // intentionally runs once on mount only

  const mainPaneDescription = isLibraryArea
    ? 'Library: photo-first browsing. Keys: arrows navigate, Enter/Space full screen, Esc clears selection.'
    : 'Search: structured photo finding by state, album, and date.';
  const isSearchFromSmartAlbum = isSearchArea && activeSmartAlbum !== null;
  const hasPendingSmartAlbumSearchChanges =
    isSearchFromSmartAlbum && isActiveSmartAlbumView && hasPendingSearchChanges;
  const hasDivergedSmartAlbumSearch =
    isSearchFromSmartAlbum && !isActiveSmartAlbumView;
  const activeContextSummary = useMemo(() => {
    if (isSearchFromSmartAlbum && activeSmartAlbum) {
      if (hasPendingSmartAlbumSearchChanges) {
        return {
          title: `Search (from Smart Album: ${activeSmartAlbum.label})`,
          badge: 'Pending Changes',
          meta: 'Current results still match the saved Smart Album. Run Search to view the edited filters.',
          kind: 'smart-album' as const
        };
      }

      if (hasDivergedSmartAlbumSearch) {
        return {
          title: `Search (from Smart Album: ${activeSmartAlbum.label})`,
          badge: 'Derived Search',
          meta: 'Filters no longer match the saved Smart Album. Exit Smart Album to return to ordinary Search.',
          kind: 'smart-album' as const
        };
      }

      return {
        title: `Smart Album: ${activeSmartAlbum.label}`,
        badge: 'Saved Filters',
        meta: 'Derived from saved filters. It is not a manual album and photos are not stored in it.',
        kind: 'smart-album' as const
      };
    }

    if (isSearchArea) {
      return {
        title: hasAppliedSearch ? 'Search' : 'Search',
        badge: hasAppliedSearch ? 'Ad Hoc Results' : 'Ready',
        meta: hasAppliedSearch
          ? 'Ordinary Search results from the current filters. Save supported filters as a Smart Album when needed.'
          : 'Set filters and run Search to view results.',
        kind: 'search' as const
      };
    }

    if (isAlbumsMode && singleCheckedAlbumSection) {
      return {
        title: `Album: ${singleCheckedAlbumSection.albumLabel}`,
        badge: 'Manual Album',
        meta: 'Curated album membership. Move, remove, and manual ordering actions apply to this album.',
        kind: 'album' as const
      };
    }

    if (isAlbumsMode && checkedAlbumIds.length > 1) {
      return {
        title: `Albums: ${checkedAlbumIds.length} checked`,
        badge: 'Manual Albums',
        meta: 'Curated album membership. Asset actions add to or move between manual albums.',
        kind: 'album' as const
      };
    }

    return null;
  }, [
    activeSmartAlbum,
    checkedAlbumIds.length,
    hasAppliedSearch,
    hasDivergedSmartAlbumSearch,
    hasPendingSmartAlbumSearchChanges,
    isAlbumsMode,
    isSearchArea,
    isSearchFromSmartAlbum,
    singleCheckedAlbumSection
  ]);
  // Earliest/latest capture time per album, across the whole archive — backs
  // both the "Capture Date" album order mode and the sidebar's date-range
  // caption. Computed server-side (albumCaptureDateRanges, loaded once at
  // startup) rather than from the loaded `assets` array: that array is
  // scoped/paginated to whatever's currently checked or viewed, not the
  // full library, so most sibling albums would have no assets present in
  // it at all — deriving ranges from it silently produced empty ranges for
  // everything but the currently-scoped album(s), which is why a first cut
  // of this at computing from `assets` looked like the sort had no effect.
  const albumCaptureTimeRangeById = useMemo(() => {
    const ranges = new Map<string, { minTime: number; maxTime: number }>();
    for (const range of albumCaptureDateRanges) {
      const minTime = new Date(range.minCaptureDateTime).getTime();
      const maxTime = new Date(range.maxCaptureDateTime).getTime();
      if (Number.isNaN(minTime) || Number.isNaN(maxTime)) continue;
      ranges.set(range.albumId, { minTime, maxTime });
    }
    return ranges;
  }, [albumCaptureDateRanges]);
  const albumEarliestCaptureTimeById = useMemo(() => {
    const map = new Map<string, number | null>();
    for (const [albumId, range] of albumCaptureTimeRangeById) {
      map.set(albumId, range.minTime);
    }
    return map;
  }, [albumCaptureTimeRangeById]);
  const treeDisplayNodes = useMemo(
    () => buildAlbumTreeDisplayList(albumTreeNodes, expandedGroupIds, albumTreeSortMode, albumEarliestCaptureTimeById),
    [albumTreeNodes, expandedGroupIds, albumTreeSortMode, albumEarliestCaptureTimeById]
  );
  const checkedAlbumIdsInTreeOrder = useMemo(() => {
    const allGroupIds = albumTreeNodes
      .filter((node) => node.nodeType === 'Group')
      .map((node) => node.id);
    const checkedSet = new Set(checkedAlbumIds);

    return buildAlbumTreeDisplayList(albumTreeNodes, allGroupIds, albumTreeSortMode, albumEarliestCaptureTimeById)
      .filter((node) => node.nodeType === 'Album' && checkedSet.has(node.id))
      .map((node) => node.id);
  }, [albumTreeNodes, albumTreeSortMode, albumEarliestCaptureTimeById, checkedAlbumIds]);

  /**
   * For each Group, compute a rollup status badge to show on the Group row.
   * A rollup is shown only when ALL descendant Albums (recursively through
   * sub-groups) share the same non-null value for that status type.
   */
  const groupStatusRollup = useMemo(() => {
    const keyword = new Map<string, AlbumKeywordAssignmentStatus>();
    const review = new Map<string, AlbumReviewAssignmentStatus>();
    const people = new Map<string, AlbumPeopleAssignmentStatus>();

    // Build a parent → children index once for efficient traversal.
    const childrenByParent = new Map<string, AlbumTreeNode[]>();
    for (const node of albumTreeNodes) {
      if (node.parentId !== null) {
        const siblings = childrenByParent.get(node.parentId) ?? [];
        siblings.push(node);
        childrenByParent.set(node.parentId, siblings);
      }
    }

    // Collect all descendant Album nodes for a given group id.
    function collectDescendantAlbums(groupId: string): AlbumTreeNode[] {
      const result: AlbumTreeNode[] = [];
      for (const child of childrenByParent.get(groupId) ?? []) {
        if (child.nodeType === 'Album') {
          result.push(child);
        } else {
          result.push(...collectDescendantAlbums(child.id));
        }
      }
      return result;
    }

    for (const group of albumTreeNodes.filter((n) => n.nodeType === 'Group')) {
      const allAlbums = collectDescendantAlbums(group.id);
      if (allAlbums.length === 0) continue;

      const kwFirst = allAlbums[0]?.keywordAssignmentStatus ?? null;
      if (kwFirst !== null && allAlbums.every((a) => a.keywordAssignmentStatus === kwFirst)) {
        keyword.set(group.id, kwFirst);
      }

      const rvFirst = allAlbums[0]?.reviewAssignmentStatus ?? null;
      if (rvFirst !== null && allAlbums.every((a) => a.reviewAssignmentStatus === rvFirst)) {
        review.set(group.id, rvFirst);
      }

      const ppFirst = allAlbums[0]?.peopleAssignmentStatus ?? null;
      if (ppFirst !== null && allAlbums.every((a) => a.peopleAssignmentStatus === ppFirst)) {
        people.set(group.id, ppFirst);
      }
    }

    return { keyword, review, people };
  }, [albumTreeNodes]);

  useEffect(() => {
    checkedAlbumRevealIndexRef.current = -1;
    pendingCheckedAlbumRevealIdRef.current = null;
  }, [checkedAlbumIdsInTreeOrder]);

  useEffect(() => {
    const pendingAlbumId = pendingCheckedAlbumRevealIdRef.current;
    if (!pendingAlbumId) {
      return;
    }

    const targetButton = albumTreeNodeButtonRefs.current.get(pendingAlbumId);
    if (!targetButton) {
      return;
    }

    pendingCheckedAlbumRevealIdRef.current = null;
    targetButton.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  }, [treeDisplayNodes]);

  function getTopVisibleTimelineMonthKey(): string | null {
    if (timelineMonthGroups.length === 0) {
      return null;
    }

    let currentKey = timelineMonthGroups[0]?.key ?? null;
    for (const group of timelineMonthGroups) {
      const sectionElement = timelineSectionRefs.current[group.key];
      if (!sectionElement) {
        continue;
      }

      const rect = sectionElement.getBoundingClientRect();
      if (rect.top <= timelineActiveMonthOffsetPx) {
        currentKey = group.key;
        continue;
      }

      break;
    }

    return currentKey;
  }

  useEffect(() => {
    const validYearKeys = new Set(timelineNavigationYears.map((year) => year.key));
    const pruned = timelineNavExpandedYearKeys.filter((key) => validYearKeys.has(key));
    if (!arraysEqual(pruned, timelineNavExpandedYearKeys)) {
      setTimelineNavExpandedYearKeys(pruned);
    }
  }, [timelineNavExpandedYearKeys, timelineNavigationYears]);

  useEffect(() => {
    if (timelineNavigationYears.length === 0 || timelineNavExpandedYearKeys.length > 0) {
      return;
    }

    setTimelineNavExpandedYearKeys(timelineNavigationYears.map((year) => year.key));
  }, [timelineNavExpandedYearKeys.length, timelineNavigationYears]);

  useEffect(() => {
    if (!isTimelineGridMode) {
      setActiveTimelineMonthKey(null);
      return;
    }

    let animationFrameId = 0;

    const updateActiveMonth = () => {
      animationFrameId = 0;
      setActiveTimelineMonthKey(getTopVisibleTimelineMonthKey());
    };

    const handleScrollOrResize = () => {
      if (animationFrameId !== 0) {
        return;
      }

      animationFrameId = window.requestAnimationFrame(updateActiveMonth);
    };

    updateActiveMonth();
    window.addEventListener('scroll', handleScrollOrResize, { passive: true });
    window.addEventListener('resize', handleScrollOrResize);

    return () => {
      if (animationFrameId !== 0) {
        window.cancelAnimationFrame(animationFrameId);
      }
      window.removeEventListener('scroll', handleScrollOrResize);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [isTimelineGridMode, timelineContentSignature, timelineMonthGroups]);

  useEffect(() => {
    const wasTimelineMode = previousIsTimelineModeRef.current;

    if (wasTimelineMode && !isTimelineGridMode) {
      timelineScrollMemoryRef.current = {
        scrollY: window.scrollY,
        contentSignature: timelineContentSignature
      };
    }

    if (!wasTimelineMode && isTimelineGridMode) {
      const stored = timelineScrollMemoryRef.current;
      if (stored && stored.contentSignature === timelineContentSignature) {
        pendingTimelineRestoreRef.current = stored;
      }
    }

    previousIsTimelineModeRef.current = isTimelineGridMode;
  }, [isTimelineGridMode, timelineContentSignature]);

  useEffect(() => {
    if (!isTimelineGridMode) {
      return;
    }

    const anchorKey = pendingTimelineZoomAnchorKeyRef.current;
    if (anchorKey) {
      pendingTimelineZoomAnchorKeyRef.current = null;
      window.requestAnimationFrame(() => {
        const sectionElement = timelineSectionRefs.current[anchorKey];
        if (sectionElement) {
          sectionElement.scrollIntoView({ block: 'start' });
        }
      });
      return;
    }

    const pendingRestore = pendingTimelineRestoreRef.current;
    if (!pendingRestore || pendingRestore.contentSignature !== timelineContentSignature) {
      return;
    }

    pendingTimelineRestoreRef.current = null;
    window.requestAnimationFrame(() => {
      window.scrollTo({ top: pendingRestore.scrollY });
    });
  }, [isTimelineGridMode, timelineContentSignature, timelineZoomLevel]);

  useEffect(() => {
    const visibleIds = new Set(visibleAssets.map((asset) => asset.id));
    const prunedSelected = selectedAssetIds.filter((id) => visibleIds.has(id));

    let nextFocused: string | null = selectedAssetId;
    if (!nextFocused || !visibleIds.has(nextFocused)) {
      nextFocused = prunedSelected[0] ?? visibleAssets[0]?.id ?? null;
    }

    if (!arraysEqual(selectedAssetIds, prunedSelected)) {
      setSelectedAssetIds(prunedSelected);
    }

    if (selectedAssetId !== nextFocused) {
      setSelectedAssetId(nextFocused);
    }

    if (selectionAnchorAssetId && !visibleIds.has(selectionAnchorAssetId)) {
      setSelectionAnchorAssetId(nextFocused);
    }
  }, [selectionAnchorAssetId, visibleAssets, selectedAssetId, selectedAssetIds]);

  // Deferred navigation: once the target asset appears in visibleAssets (after album
  // switch + React commit), select it and scroll it into view.  Defined after the
  // selection-pruning effect above so our setSelectedAssetId call wins the batch.
  useEffect(() => {
    if (!pendingNavigateAssetId) return;
    const isVisible = visibleAssets.some((a) => a.id === pendingNavigateAssetId);
    if (!isVisible) return;

    const assetId = pendingNavigateAssetId;
    setPendingNavigateAssetId(null);
    setSelectedAssetId(assetId);
    setSelectedAssetIds([assetId]);

    // Scroll after the selection state commits to the DOM.
    requestAnimationFrame(() => {
      const card = mainColumnRef.current?.querySelector<HTMLElement>(
        `[data-grid-card="true"][data-asset-id="${assetId}"]`
      );
      card?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    });
  }, [pendingNavigateAssetId, visibleAssets]);

  useEffect(() => {
    if (immersiveOpen && !selectedAsset) {
      closeImmersive();
    }
  }, [immersiveOpen, selectedAsset]);

  useEffect(() => {
    setAssetMaintenanceMessage(null);
    setAssetMaintenanceError(false);
  }, [selectedAssetId]);

  useEffect(() => {
    setAlbumMembershipNotice(null);
  }, [selectedTreeNodeId]);

  useEffect(() => {
    const handleFullscreenChange = (): void => {
      if (!document.fullscreenElement) {
        setImmersiveOpen(false);
      }
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  useEffect(() => {
    if (surveyOpen && compareAssets.length < 2) {
      setSurveyOpen(false);
    }
  }, [compareAssets, surveyOpen]);

  useEffect(() => {
    if (surveyOpen && surveyFocusedAsset && selectedAssetId !== surveyFocusedAsset.id) {
      setSelectedAssetId(surveyFocusedAsset.id);
    }
  }, [selectedAssetId, surveyFocusedAsset, surveyOpen]);

  useEffect(() => {
    if (slideshowActive && slideshowAssets.length === 0) {
      setSlideshowActive(false);
      setSlideshowPlaying(false);
    }
  }, [slideshowActive, slideshowAssets]);

  useEffect(() => {
    if (viewerMode === 'Loupe' && !selectedAsset) {
      setViewerMode('Grid');
    }
  }, [selectedAsset, viewerMode]);

  useEffect(() => {
    if (!isLoupeMode || loupeAssets.length === 0) {
      return;
    }

    if (selectedAssetId && loupeAssets.some((asset) => asset.id === selectedAssetId)) {
      return;
    }

    setSelectedAssetId(loupeAssets[0]?.id ?? null);
  }, [isLoupeMode, loupeAssets, selectedAssetId]);

  // In Loupe mode the displayed asset is always the "selected" asset.
  // Keep selectedAssetIds in sync with selectedAssetId so that all toolbar
  // and details-panel actions gated on selectedAssetIds.length === 1 work
  // correctly when navigating with arrow keys without an explicit grid click.
  useEffect(() => {
    if (!isLoupeMode || !selectedAssetId) return;
    if (selectedAssetIds.includes(selectedAssetId)) return;
    setSelectedAssetIds([selectedAssetId]);
  }, [isLoupeMode, selectedAssetId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!slideshowActive || !slideshowPlaying || slideshowAssets.length < 2) {
      return;
    }

    const navIds =
      slideshowShuffle && slideshowShuffledIds.length > 0
        ? slideshowShuffledIds
        : slideshowAssets.map((a) => a.id);

    const timerId = window.setInterval(() => {
      setSelectedAssetId((previous) => {
        const currentIndex = previous ? navIds.indexOf(previous) : -1;
        if (currentIndex < 0) {
          return navIds[0] ?? previous;
        }
        const isLast = currentIndex === navIds.length - 1;
        if (isLast && !slideshowLoop) {
          return previous;
        }
        const nextIndex = (currentIndex + 1) % navIds.length;
        return navIds[nextIndex] ?? previous;
      });
    }, slideshowIntervalMs);

    return () => {
      window.clearInterval(timerId);
    };
  }, [slideshowActive, slideshowAssets, slideshowIntervalMs, slideshowLoop, slideshowPlaying, slideshowShuffle, slideshowShuffledIds]);

  function setAssetUpdating(assetId: string, isUpdating: boolean): void {
    setUpdatingAssetIds((previous) => ({ ...previous, [assetId]: isUpdating }));
  }

  async function handleSetPhotoState(assetId: string, photoState: PhotoState): Promise<void> {
    const isActiveAssetUpdate = assetId === selectedAssetId;
    const navigationList = surveyOpen
      ? compareAssets
      : immersiveOpen
        ? immersiveAssets
        : isLoupeMode
          ? loupeAssets
          : visibleAssets;
    const currentIndex = navigationList.findIndex((asset) => asset.id === assetId);

    setAssetUpdating(assetId, true);
    setUpdateError(null);

    try {
      const response = await fetch(`/api/assets/${assetId}/photoState`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ photoState })
      });

      if (!response.ok) {
        throw new Error(`Request failed with status ${response.status}`);
      }

      const updatedAsset = (await response.json()) as MediaAsset;
      const previousPhotoState = assets.find((asset) => asset.id === assetId)?.photoState;
      setAssets((previous) =>
        previous.map((asset) => (asset.id === updatedAsset.id ? updatedAsset : asset))
      );
      if (selectedAssetId === updatedAsset.id) {
        setSelectedAssetDetails(updatedAsset);
      }
      // Album count badges exclude Discard, so entering or leaving Discard
      // changes them.
      if (previousPhotoState !== updatedAsset.photoState &&
        (previousPhotoState === PhotoState.Discard || updatedAsset.photoState === PhotoState.Discard)) {
        void loadAlbumAssetCounts();
      }

      const remainsVisibleAfterUpdate = (() => {
        if (primaryArea === 'Search' && appliedSearchFilters) {
          const searchAlbumIdsSet = new Set(appliedSearchFilters.albumIds);
          const searchGroupAlbumIdsSet = new Set(
            getDescendantAlbumIdsForGroupIds(albumTreeNodes, appliedSearchFilters.groupIds)
          );
          const matchesSearchPhotoState =
            appliedSearchFilters.photoStates.length === 0 ||
            appliedSearchFilters.photoStates.includes(updatedAsset.photoState);
          const matchesSearchAlbum =
            appliedSearchFilters.albumIds.length === 0 ||
            (updatedAsset.albumIds ?? []).some((albumId) => searchAlbumIdsSet.has(albumId));
          const matchesSearchGroup =
            appliedSearchFilters.groupIds.length === 0 ||
            (updatedAsset.albumIds ?? []).some((albumId) => searchGroupAlbumIdsSet.has(albumId));
          const matchesSearchFilename = doesAssetMatchSearchFilename(
            updatedAsset,
            appliedSearchFilters.filenamePattern
          );
          const matchesSearchDate = doesAssetMatchSearchCaptureDateRange(
            updatedAsset,
            appliedSearchFilters.captureDateFrom,
            appliedSearchFilters.captureDateTo,
            appliedSearchFilters.captureDateAvailability
          );
          const matchesSearchPeople = doesAssetMatchSearchPeopleFilters(
            updatedAsset,
            appliedSearchFilters.peopleIds,
            appliedSearchFilters.peopleMatchMode,
            appliedSearchFilters.excludedPeopleIds,
            appliedSearchFilters.hasNoPeople,
            appliedSearchFilters.hasConfirmedPeople,
            appliedSearchFilters.hasReviewableFaces,
            reviewableDetectionAssetIds
          );

          return (
            matchesSearchPhotoState &&
            matchesSearchAlbum &&
            matchesSearchGroup &&
            matchesSearchFilename &&
            matchesSearchDate &&
            matchesSearchPeople
          );
        }

        const matchesPhotoStateAfterUpdate = currentAreaPhotoStates.includes(updatedAsset.photoState);
        const matchesMediaTypeAfterUpdate =
          mediaTypeFilters.length === 0 || mediaTypeFilters.includes(updatedAsset.mediaType);
        return matchesPhotoStateAfterUpdate && matchesMediaTypeAfterUpdate;
      })();

      if (isActiveAssetUpdate && !remainsVisibleAfterUpdate) {
        const replacementAssetId = getAdjacentReplacementAssetId(navigationList, assetId);
        setSelectedAssetId(replacementAssetId);
      }
    } catch (error: unknown) {
      if (error instanceof Error) {
        setUpdateError(`Failed to update asset ${assetId}: ${error.message}`);
      } else {
        setUpdateError(`Failed to update asset ${assetId}`);
      }
    } finally {
      setAssetUpdating(assetId, false);
    }
  }

  async function handleDiscardDisplayedImmersiveAsset(): Promise<void> {
    if (!immersiveOpen || selectedAssetId === null || updatingAssetIds[selectedAssetId] === true) {
      return;
    }

    const assetId = selectedAssetId;
    const replacementAssetId =
      getAdjacentReplacementAssetId(immersiveAssets, assetId) ??
      getAdjacentReplacementAssetId(visibleAssets, assetId);

    await handleSetPhotoState(assetId, PhotoState.Discard);

    setSelectedAssetIds((previous) => previous.filter((id) => id !== assetId));
    if (selectionAnchorAssetId === assetId) {
      setSelectionAnchorAssetId(replacementAssetId);
    }
    if (selectedAssetId === assetId) {
      setSelectedAssetId(replacementAssetId);
    }
  }

  async function handleApplyPhotoStateToSelectedAssets(photoState: PhotoState): Promise<void> {
    const assetIds = selectedAssetIds;

    if (assetIds.length === 0) {
      return;
    }

    for (const assetId of assetIds) {
      setAssetUpdating(assetId, true);
    }
    setUpdateError(null);

    try {
      const response = await fetch('/api/assets/photoState/bulk', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ assetIds, photoState })
      });

      if (!response.ok) {
        throw new Error(`Request failed with status ${response.status}`);
      }

      const updatedAssets = (await response.json()) as MediaAsset[];

      const updatesById = new Map(updatedAssets.map((asset) => [asset.id, asset]));
      const crossesDiscardBoundary = assets.some((asset) => {
        const updated = updatesById.get(asset.id);
        return (
          updated !== undefined &&
          updated.photoState !== asset.photoState &&
          (asset.photoState === PhotoState.Discard || updated.photoState === PhotoState.Discard)
        );
      });
      setAssets((previous) =>
        previous.map((asset) => updatesById.get(asset.id) ?? asset)
      );
      // Album count badges exclude Discard, so entering or leaving Discard
      // changes them.
      if (crossesDiscardBoundary) {
        void loadAlbumAssetCounts();
      }
    } catch (error: unknown) {
      setUpdateError(error instanceof Error ? error.message : 'Failed to update selected assets');
    } finally {
      for (const assetId of assetIds) {
        setAssetUpdating(assetId, false);
      }
    }
  }

  // Unlike handleApplyPhotoStateToSelectedAssets (Discard), Trash permanently
  // deletes the Tedography record — the original file is moved to a Trash
  // folder on disk, but the asset is gone from the app for good.
  async function handleTrashAssets(assetIds: string[]): Promise<void> {
    if (assetIds.length === 0) {
      return;
    }

    const navigationList = surveyOpen
      ? compareAssets
      : immersiveOpen
        ? immersiveAssets
        : isLoupeMode
          ? loupeAssets
          : visibleAssets;
    const trashedIdSetForReplacement = new Set(assetIds);
    const replacementAssetId =
      selectedAssetId && trashedIdSetForReplacement.has(selectedAssetId)
        ? getAdjacentReplacementAssetId(navigationList, selectedAssetId)
        : null;

    for (const assetId of assetIds) {
      setAssetUpdating(assetId, true);
    }
    setUpdateError(null);

    try {
      const response = await trashAssets(assetIds);
      const trashedIds = new Set(
        response.results.filter((result) => result.status === 'Trashed').map((result) => result.assetId)
      );
      const failedResults = response.results.filter((result) => result.status !== 'Trashed');

      if (trashedIds.size > 0) {
        setAssets((previous) => previous.filter((asset) => !trashedIds.has(asset.id)));
        setSelectedAssetIds((previous) => previous.filter((id) => !trashedIds.has(id)));
        if (selectionAnchorAssetId && trashedIds.has(selectionAnchorAssetId)) {
          setSelectionAnchorAssetId(replacementAssetId);
        }
        if (selectedAssetId && trashedIds.has(selectedAssetId)) {
          setSelectedAssetId(replacementAssetId);
        }
        void loadAlbumAssetCounts();
        void loadAlbumCaptureDateRanges();
      }

      if (failedResults.length > 0) {
        setUpdateError(
          `Failed to trash ${failedResults.length} of ${assetIds.length} photo${assetIds.length === 1 ? '' : 's'}: ${failedResults[0]?.message ?? 'Unknown error'}`
        );
      }
    } catch (error: unknown) {
      setUpdateError(error instanceof Error ? error.message : 'Failed to trash selected photos');
    } finally {
      for (const assetId of assetIds) {
        setAssetUpdating(assetId, false);
      }
    }
  }

  function applyKeywordIdsToLocalAssets(
    assetIds: string[],
    updateKeywordIds: (currentKeywordIds: string[]) => string[]
  ): void {
    const assetIdSet = new Set(assetIds);

    setAssets((previous) =>
      previous.map((asset) =>
        assetIdSet.has(asset.id)
          ? { ...asset, keywordIds: updateKeywordIds(asset.keywordIds ?? []) }
          : asset
      )
    );
    setSelectedAssetDetails((previous) =>
      previous && assetIdSet.has(previous.id)
        ? { ...previous, keywordIds: updateKeywordIds(previous.keywordIds ?? []) }
        : previous
    );
  }

  async function ensureKeywordForEntry(entry: Keyword | string): Promise<Keyword> {
    if (typeof entry !== 'string') {
      return entry;
    }

    const trimmedLabel = entry.trim().replace(/\s+/g, ' ');
    const normalizedLabel = normalizeKeywordLabel(trimmedLabel);
    const existing = keywords.find((keyword) => keyword.normalizedLabel === normalizedLabel);
    if (existing) {
      return existing;
    }

    try {
      const response = await createKeywordRequest({ label: trimmedLabel });
      setKeywords((previous) => sortKeywordsByPath([...previous, response.item]));
      return response.item;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to create keyword';
      if (message.toLowerCase().includes('already exists')) {
        const response = await listKeywordsRequest();
        const sorted = sortKeywordsByPath(response.items);
        setKeywords(sorted);
        const matched = sorted.find((keyword) => keyword.normalizedLabel === normalizedLabel);
        if (matched) {
          return matched;
        }
      }

      throw error;
    }
  }

  async function handleAddKeywordsToSelectedAssets(entries: Array<Keyword | string>): Promise<boolean> {
    const assetIds = selectedAssetIds;
    if (assetIds.length === 0 || entries.length === 0) {
      return false;
    }

    setKeywordUpdateBusy(true);
    setUpdateError(null);

    try {
      const resolvedKeywords = await Promise.all(entries.map((entry) => ensureKeywordForEntry(entry)));
      const keywordIds = Array.from(new Set(resolvedKeywords.map((keyword) => keyword.id)));
      if (keywordIds.length === 0) {
        return false;
      }

      await addKeywordsToAssetsRequest({ assetIds, keywordIds });
      applyKeywordIdsToLocalAssets(assetIds, (currentKeywordIds) =>
        Array.from(new Set([...currentKeywordIds, ...keywordIds]))
      );
      rememberRecentKeywordIds(keywordIds);
      return true;
    } catch (error) {
      setUpdateError(error instanceof Error ? error.message : 'Failed to add keywords');
      return false;
    } finally {
      setKeywordUpdateBusy(false);
    }
  }

  async function handleRemoveKeywordFromSelectedAssets(keyword: Keyword): Promise<void> {
    const assetIds = selectedAssetIds;
    if (assetIds.length === 0) {
      return;
    }

    setKeywordUpdateBusy(true);
    setUpdateError(null);

    try {
      await removeKeywordsFromAssetsRequest({ assetIds, keywordIds: [keyword.id] });
      applyKeywordIdsToLocalAssets(assetIds, (currentKeywordIds) =>
        currentKeywordIds.filter((keywordId) => keywordId !== keyword.id)
      );
    } catch (error) {
      setUpdateError(error instanceof Error ? error.message : 'Failed to remove keyword');
    } finally {
      setKeywordUpdateBusy(false);
    }
  }

  async function handleSetAlbumKeywordAssignmentStatus(
    albumId: string,
    status: AlbumKeywordAssignmentStatus | null
  ): Promise<void> {
    closeAlbumTreeContextMenu();
    try {
      const updatedNode = await setAlbumKeywordAssignmentStatusRequest(albumId, status);
      setAlbumTreeNodes((previous) =>
        previous.map((node) => (node.id === updatedNode.id ? updatedNode : node))
      );
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'Failed to update keyword assignment status.');
    }
  }

  async function handleSetAlbumReviewAssignmentStatus(
    albumId: string,
    status: AlbumReviewAssignmentStatus | null
  ): Promise<void> {
    closeAlbumTreeContextMenu();
    try {
      const updatedNode = await setAlbumReviewAssignmentStatusRequest(albumId, status);
      setAlbumTreeNodes((previous) =>
        previous.map((node) => (node.id === updatedNode.id ? updatedNode : node))
      );
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'Failed to update review assignment status.');
    }
  }

  async function handleSetAlbumPeopleAssignmentStatus(
    albumId: string,
    status: AlbumPeopleAssignmentStatus | null
  ): Promise<void> {
    closeAlbumTreeContextMenu();
    try {
      const updatedNode = await setAlbumPeopleAssignmentStatusRequest(albumId, status);
      setAlbumTreeNodes((previous) =>
        previous.map((node) => (node.id === updatedNode.id ? updatedNode : node))
      );
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'Failed to update people assignment status.');
    }
  }

  async function handleSetAssetKeywordAssignmentStatus(
    status: AssetKeywordAssignmentStatus | null
  ): Promise<void> {
    const assetIds = selectedAssetIds;
    if (assetIds.length === 0) {
      return;
    }

    setKeywordUpdateBusy(true);
    try {
      await setAssetKeywordAssignmentStatusRequest({ assetIds, status });
      const assetIdSet = new Set(assetIds);
      setAssets((previous) =>
        previous.map((asset) =>
          assetIdSet.has(asset.id) ? { ...asset, keywordAssignmentStatus: status ?? null } : asset
        )
      );
      setSelectedAssetDetails((previous) =>
        previous && assetIdSet.has(previous.id)
          ? { ...previous, keywordAssignmentStatus: status ?? null }
          : previous
      );
    } catch (error) {
      setUpdateError(error instanceof Error ? error.message : 'Failed to update keyword assignment status');
    } finally {
      setKeywordUpdateBusy(false);
    }
  }

  function handleOpenSetCaptureDateDialog(): void {
    if (selectedAssetIds.length === 0) {
      return;
    }

    setSetCaptureDateDialogOpen(true);
  }

  async function handleUpdateSelectedAssetsCaptureDateTime(input: {
    captureDateTime?: string | null;
    captureDate?: string;
  }): Promise<void> {
    const assetIds = selectedAssetIds;
    if (assetIds.length === 0) {
      return;
    }

    setUpdateError(null);

    try {
      const request: {
        assetIds: string[];
        captureDateTime?: string | null;
        captureDate?: string;
      } = {
        assetIds,
        ...(input.captureDateTime !== undefined ? { captureDateTime: input.captureDateTime } : {}),
        ...(input.captureDate !== undefined ? { captureDate: input.captureDate } : {})
      };

      const updatedAssets = await updateAssetsCaptureDateTime(request);

      const updatesById = new Map(updatedAssets.map((asset) => [asset.id, asset]));
      setAssets((previous) =>
        previous.map((asset) => updatesById.get(asset.id) ?? asset)
      );

      if (selectedAssetId && updatesById.has(selectedAssetId)) {
        setSelectedAssetDetails((previous) => {
          const updatedAsset = updatesById.get(selectedAssetId);
          if (!updatedAsset) {
            return previous;
          }

          return previous && previous.id === selectedAssetId
            ? { ...previous, ...updatedAsset }
            : updatedAsset;
        });
      }

      setSetCaptureDateDialogOpen(false);
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Failed to update capture date.';
      setUpdateError(message);
      throw error instanceof Error ? error : new Error(message);
    }
  }

  async function handleSetCaptureDateMarkedWrong(markedWrong: boolean): Promise<void> {
    const assetIds = selectedAssetIds;
    if (assetIds.length === 0) {
      return;
    }

    setUpdateError(null);

    try {
      const updatedAssets = await updateAssetsCaptureDateMarkedWrong({ assetIds, markedWrong });
      const updatesById = new Map(updatedAssets.map((asset) => [asset.id, asset]));
      setAssets((previous) => previous.map((asset) => updatesById.get(asset.id) ?? asset));

      if (selectedAssetId && updatesById.has(selectedAssetId)) {
        setSelectedAssetDetails((previous) =>
          previous && previous.id === selectedAssetId
            ? { ...previous, ...(updatesById.get(selectedAssetId) ?? previous) }
            : previous
        );
      }
    } catch (error: unknown) {
      setUpdateError(
        error instanceof Error ? error.message : 'Failed to update the capture-date wrong flag'
      );
    }
  }

  async function handleApplyLocationSuggestion(): Promise<void> {
    const suggestion = selectedAssetLocationSuggestion;
    const assetId = selectedAssetForDetails?.id;
    if (!suggestion || !assetId) {
      return;
    }

    setUpdateError(null);
    try {
      const updatedAssets = await updateAssetsLocation({
        assetIds: [assetId],
        placeName: suggestion.placeName,
        locationLabel: suggestion.locationLabel,
        city: suggestion.city,
        state: suggestion.state,
        country: suggestion.country,
        locationLatitude: suggestion.locationLatitude,
        locationLongitude: suggestion.locationLongitude,
        source: 'inherited'
      });

      const updatesById = new Map(updatedAssets.map((asset) => [asset.id, asset]));
      setAssets((previous) => previous.map((asset) => updatesById.get(asset.id) ?? asset));
      if (updatesById.has(assetId)) {
        setSelectedAssetDetails((previous) =>
          previous && previous.id === assetId ? { ...previous, ...(updatesById.get(assetId) ?? previous) } : previous
        );
      }
      setSelectedAssetLocationSuggestion(null);
    } catch (error: unknown) {
      setUpdateError(error instanceof Error ? error.message : 'Failed to apply suggested location.');
    }
  }

  function handleDismissLocationSuggestion(): void {
    if (selectedAssetForDetails) {
      setDismissedLocationSuggestionAssetId(selectedAssetForDetails.id);
    }
    setSelectedAssetLocationSuggestion(null);
  }

  function handleOpenSetLocationDialog(): void {
    if (selectedAssetIds.length === 0) {
      return;
    }

    setSetLocationDialogOpen(true);
  }

  async function handleSaveLocation(input: { clear: true } | SetLocationSaveInput): Promise<void> {
    const assetIds = selectedAssetIds;
    if (assetIds.length === 0) {
      return;
    }

    setUpdateError(null);

    try {
      let updatedAssets: MediaAsset[] = [];
      if ('clear' in input) {
        updatedAssets = await clearAssetsLocation(assetIds);
      } else {
        if (input.place) {
          updatedAssets = await updateAssetsLocation({
            assetIds,
            placeName: input.place.placeName,
            locationLabel: input.place.locationLabel,
            city: input.place.city,
            state: input.place.state,
            country: input.place.country,
            locationLatitude: input.place.locationLatitude,
            locationLongitude: input.place.locationLongitude
          });
        }
        if (input.display) {
          // Returns the photos with both updates applied.
          updatedAssets = await updateAssetsLocationDisplay({
            assetIds,
            displayMode: input.display.mode,
            customLocationLabel: input.display.customLocationLabel
          });
        }
      }

      const updatesById = new Map(updatedAssets.map((asset) => [asset.id, asset]));
      setAssets((previous) => previous.map((asset) => updatesById.get(asset.id) ?? asset));

      if (selectedAssetId && updatesById.has(selectedAssetId)) {
        setSelectedAssetDetails((previous) => {
          const updatedAsset = updatesById.get(selectedAssetId);
          if (!updatedAsset) {
            return previous;
          }

          return previous && previous.id === selectedAssetId
            ? { ...previous, ...updatedAsset }
            : updatedAsset;
        });
      }

      setSetLocationDialogOpen(false);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to update location.';
      setUpdateError(message);
      throw error instanceof Error ? error : new Error(message);
    }
  }

  async function handleSaveAlbumDefaultLocation(
    input: { clear: true } | ResolvedLocationSelection
  ): Promise<void> {
    if (!defaultLocationAlbum) {
      return;
    }

    const request =
      'clear' in input
        ? { clear: true as const }
        : {
            placeName: input.placeName,
            locationLabel: input.locationLabel,
            city: input.city,
            state: input.state,
            country: input.country,
            locationLatitude: input.locationLatitude,
            locationLongitude: input.locationLongitude
          };

    const updated = await updateAlbumDefaultLocationRequest(defaultLocationAlbum.id, request);
    setAlbumTreeNodes((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
    setDefaultLocationAlbum(null);
  }

  async function handleSaveAlbumLocationDisplay(mode: LocationDisplayMode | null): Promise<void> {
    if (!locationDisplayAlbum) {
      return;
    }

    const updated = await updateAlbumLocationDisplayModeRequest(locationDisplayAlbum.id, mode);
    setAlbumTreeNodes((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
    setLocationDisplayAlbum(null);
  }

  async function handleArrangeSelectionByFilename(): Promise<void> {
    if (!singleCheckedAlbumId || selectedAssetIdsInCurrentAlbum.length < 2) {
      return;
    }

    const selectedIdSet = new Set(selectedAssetIdsInCurrentAlbum);
    const selectedAssetsInAlbum = currentAlbumOrderedAssets.filter((asset) =>
      selectedIdSet.has(asset.id)
    );
    const arrangedAssetIds = [...selectedAssetsInAlbum]
      .sort((left, right) => compareFilenamesNatural(left.filename, right.filename))
      .map((asset) => asset.id);

    // Keep the block where the selection currently starts.
    const currentOrder = currentAlbumOrderedAssets.map((asset) => asset.id);
    const firstSelectedIndex = currentOrder.findIndex((assetId) => selectedIdSet.has(assetId));
    const placeAfterAssetId =
      firstSelectedIndex > 0 ? (currentOrder[firstSelectedIndex - 1] ?? null) : null;

    await applyAlbumPlacement(arrangedAssetIds, placeAfterAssetId);
  }

  async function handleAddToEditQueue(note: string, editType: EditType): Promise<void> {
    try {
      if (addToEditQueueDialogMode === 'edit') {
        if (!selectedAsset) return;
        await addToEditQueue(selectedAsset.id, note);
        await updateEditQueueEntryEditType(selectedAsset.id, editType);
        await loadEditQueue();
        return;
      }

      // 'add' mode: queue every selected asset that isn't already queued, all
      // sharing the same note + edit type. Recompute here so an asset queued
      // between opening the dialog and confirming is still skipped cleanly.
      const targetIds = selectedAssetIds.filter((id) => !editQueueAssetIdSet.has(id));
      if (targetIds.length === 0) return;
      const result = await bulkAddToEditQueue(targetIds, note, editType);
      await loadEditQueue();
      if (result.skippedCount > 0) {
        setUpdateError(
          `Added ${result.addedCount} to the edit queue; skipped ${result.skippedCount} already queued.`
        );
      }
      if (result.added.length > 0) await handleExportEditQueue(result.added, 'queued');
    } catch (err) {
      console.error('Failed to add to edit queue', err);
      setUpdateError(err instanceof Error ? err.message : 'Failed to add to edit queue');
    }
  }

  async function handleRemoveFromEditQueue(assetId: string): Promise<void> {
    try {
      await removeFromEditQueue(assetId);
      await loadEditQueue();
    } catch (err) {
      console.error('Failed to remove from edit queue', err);
    }
  }

  async function handleClearEditQueue(): Promise<void> {
    try {
      await clearEditQueue();
      setEditQueueEntries([]);
    } catch (err) {
      console.error('Failed to clear edit queue', err);
    }
  }

  /**
   * Copies photos to the export folder. `purpose`: 'chatgpt' copies the request for ChatGPT too;
   * 'queued' (exporting what was just queued) stays silent unless something needs attention.
   */
  async function handleExportEditQueue(assetIds: string[], purpose: 'export' | 'chatgpt' | 'queued', forceAssetIds: string[] = []): Promise<void> {
    const again = forceAssetIds.length > 0;
    const earlier = again ? editQueueExportResults : null;
    if (!again) setEditQueueExportForChatGpt(purpose === 'chatgpt');
    setEditQueueExportNotice(null);
    setEditQueueExportError(null);
    if (!again) setEditQueueExportResults(null);
    setEditQueueExporting(true);
    if (purpose !== 'queued') setEditQueueExportDialogOpen(true);
    try {
      const result = await exportEditQueue(assetIds, forceAssetIds);
      const results = mergeResults(earlier, result.results);
      setEditQueueExportNotice(exportNotice(results, result.exportPath));
      setEditQueueExportResults(results);
      if (results.some((r) => r.status !== 'exported' && r.status !== 'alreadyExported')) setEditQueueExportDialogOpen(true);
      await loadEditFolderFiles();
      await refreshImportCandidateCount();
      await loadEditQueue();
    } catch (err) {
      setEditQueueExportError(err instanceof Error ? err.message : 'Export failed');
      setEditQueueExportDialogOpen(true);
    } finally {
      setEditQueueExporting(false);
    }
  }

  /** Queues the photos if they aren't yet, exports them and copies the request for ChatGPT, for just these photos. */
  async function handleEditWithChatGpt(assetIds: string[]): Promise<void> {
    if (assetIds.length === 0 || editQueueExporting) return;
    const toQueue = assetIds.filter((id) => !editQueueAssetIdSet.has(id));
    try {
      if (toQueue.length > 0) await bulkAddToEditQueue(toQueue, '', EditType.Unspecified);
    } catch (err) {
      setUpdateError(err instanceof Error ? err.message : 'Failed to add to edit queue');
      return;
    }
    await handleExportEditQueue(assetIds, 'chatgpt');
  }

  async function handleImportEditedFiles(): Promise<void> {
    setEditQueueImportResults(null);
    setEditQueueImportError(null);
    setEditQueueImporting(true);
    try {
      const { files } = await scanEditedFiles();
      setEditQueueImportCandidateCount(files.length);
      if (files.length === 0) {
        setEditQueueImportResults([]);
        return;
      }
      setEditQueueClassifyCandidates(files);
    } catch (err) {
      setEditQueueImportError(err instanceof Error ? err.message : 'Scan failed');
    } finally {
      setEditQueueImporting(false);
    }
  }

  function handleCancelClassifyImport(): void {
    setEditQueueClassifyCandidates([]);
  }

  async function handleConfirmClassifyImport(files: { filename: string; editMethod: EditMethod }[]): Promise<void> {
    setEditQueueClassifyCommitting(true);
    setEditQueueImportError(null);
    try {
      const { results } = await importEditedFiles(files);
      setEditQueueImportResults(results);
      setEditQueueClassifyCandidates([]);
      await loadEditQueue();
      await loadEditFolderFiles();
      await refreshImportCandidateCount();
      if (results.some((r) => r.status === 'imported')) {
        await loadAssets({ showLoading: false, preserveCachedFirstPage: false });
      }
    } catch (err) {
      setEditQueueImportError(err instanceof Error ? err.message : 'Import failed');
    } finally {
      setEditQueueClassifyCommitting(false);
    }
  }

  async function handleClearEditFolder(filenames: string[]): Promise<void> {
    setEditQueueClearFolderNotice(null);
    setEditQueueClearFolderError(null);
    try {
      const result = await clearEditFolder(filenames);
      setEditQueueClearFolderNotice(`Deleted ${result.deletedCount} waiting edit${result.deletedCount !== 1 ? 's' : ''}`);
      await loadEditFolderFiles();
      await refreshImportCandidateCount();
      await loadEditQueue();
    } catch (err) {
      setEditQueueClearFolderError(err instanceof Error ? err.message : 'Failed to clear edit folder');
    }
  }

  async function handleDeleteEditFolderFile(filename: string): Promise<void> {
    try {
      await deleteEditFolderFile(filename);
      await loadEditFolderFiles();
      await refreshImportCandidateCount();
      await loadEditQueue();
    } catch (err) {
      setEditFolderFilesError(err instanceof Error ? err.message : 'Failed to delete file');
    }
  }

  function handleShowInLibrary(): void {
    // Collect album IDs from all selected assets (first album per asset).
    const albumIds = selectedAssetIds
      .map((id) => assetsById.get(id)?.albumIds?.[0])
      .filter((id): id is string => typeof id === 'string' && id.length > 0);
    const uniqueAlbumIds = [...new Set(albumIds)];
    if (uniqueAlbumIds.length === 0) return;

    // Navigate to Library / Albums mode with those albums checked.
    setCheckedAlbumIds(uniqueAlbumIds);
    setSelectedTreeNodeId(uniqueAlbumIds[0] ?? null);
    setLibraryBrowseMode('Albums');
    setPrimaryArea('Library');
    setViewerMode('Grid');

    // Scroll to and select the first selected asset once it appears in visibleAssets.
    const firstAssetId = selectedAssetIds[0];
    if (firstAssetId) {
      setPendingNavigateAssetId(firstAssetId);
    }
  }

  function handleNavigateToEditQueueAsset(assetId: string, albumId: string | null): void {
    setEditQueueDialogOpen(false);
    setEditHistoryDialogOpen(false);
    setEditLookupDialogOpen(false);
    if (albumId) {
      setCheckedAlbumIds([albumId]);
      setSelectedTreeNodeId(albumId);
      setLibraryBrowseMode('Albums');
      setPrimaryArea('Library');
    }
    setViewerMode('Grid');
    // Selection + scroll handled by the pendingNavigateAssetId effect once the
    // album's assets are committed to visibleAssets.
    setPendingNavigateAssetId(assetId);
  }

  async function handleSaveEditQueueNote(assetId: string, note: string): Promise<void> {
    await addToEditQueue(assetId, note);
    await loadEditQueue();
  }

  async function handleSaveEditQueueEditType(assetId: string, editType: EditType): Promise<void> {
    await updateEditQueueEntryEditType(assetId, editType);
    await loadEditQueue();
  }

  async function handleChangeAssetEditMethod(assetId: string, editMethod: EditMethod): Promise<void> {
    await updateAssetEditMethod(assetId, editMethod);
    setAssets((previous) =>
      previous.map((asset) => (asset.id === assetId ? { ...asset, editMethod } : asset))
    );
    setSelectedAssetDetails((previous) =>
      previous && previous.id === assetId ? { ...previous, editMethod } : previous
    );
  }

  async function handleChangeAssetRating(assetId: string, rating: number): Promise<void> {
    const updated = await updateAssetRating(assetId, rating === 0 ? null : rating);
    const normalizedRating = updated.rating ?? null;
    setAssets((previous) =>
      previous.map((asset) => (asset.id === assetId ? { ...asset, rating: normalizedRating } : asset))
    );
    setSelectedAssetDetails((previous) =>
      previous && previous.id === assetId ? { ...previous, rating: normalizedRating } : previous
    );
  }

  async function handleSaveEditHistoryNote(entryId: string, note: string): Promise<void> {
    await updateEditHistoryNote(entryId, note);
    setEditHistoryEntries((prev) =>
      prev.map((e) => (e.id === entryId ? { ...e, note } : e))
    );
  }

  async function handleOpenEditHistory(): Promise<void> {
    setEditHistoryDialogOpen(true);
    setEditHistoryLoading(true);
    setEditHistoryError(null);
    try {
      const [entries, archives] = await Promise.all([getEditHistory(), getEditHistoryArchives()]);
      setEditHistoryEntries(entries);
      setEditHistoryArchives(archives);
    } catch (err) {
      setEditHistoryError(err instanceof Error ? err.message : 'Failed to load history');
    } finally {
      setEditHistoryLoading(false);
    }
  }

  async function handleOpenEditHistoryArchives(): Promise<void> {
    setEditHistoryArchivesDialogOpen(true);
    setEditHistoryArchivesLoading(true);
    setEditHistoryArchivesError(null);
    try {
      const archives = await getEditHistoryArchives();
      setEditHistoryArchives(archives);
    } catch (err) {
      setEditHistoryArchivesError(err instanceof Error ? err.message : 'Failed to load archives');
    } finally {
      setEditHistoryArchivesLoading(false);
    }
  }

  async function handleCreateEditHistoryArchive(entryIds: string[], name?: string): Promise<void> {
    await createEditHistoryArchive(entryIds, name);
    // Refresh active history and archives list
    const [entries, archives] = await Promise.all([getEditHistory(), getEditHistoryArchives()]);
    setEditHistoryEntries(entries);
    setEditHistoryArchives(archives);
  }

  async function handleAppendToEditHistoryArchive(entryIds: string[], archiveId: string): Promise<void> {
    await appendToEditHistoryArchive(archiveId, entryIds);
    const [entries, archives] = await Promise.all([getEditHistory(), getEditHistoryArchives()]);
    setEditHistoryEntries(entries);
    setEditHistoryArchives(archives);
  }

  async function handleViewEditHistoryArchive(archiveId: string, archiveName: string): Promise<void> {
    setEditHistoryArchiveViewName(archiveName);
    setEditHistoryArchiveViewDialogOpen(true);
    setEditHistoryArchiveViewLoading(true);
    setEditHistoryArchiveViewError(null);
    try {
      const { entries } = await getEditHistoryArchiveEntries(archiveId);
      setEditHistoryArchiveViewEntries(entries);
    } catch (err) {
      setEditHistoryArchiveViewError(err instanceof Error ? err.message : 'Failed to load archive');
    } finally {
      setEditHistoryArchiveViewLoading(false);
    }
  }

  async function handleRenameEditHistoryArchive(archiveId: string, newName: string): Promise<void> {
    await renameEditHistoryArchive(archiveId, newName);
    const archives = await getEditHistoryArchives();
    setEditHistoryArchives(archives);
  }

  async function handleDeleteEditHistoryArchive(archiveId: string): Promise<void> {
    await deleteEditHistoryArchive(archiveId);
    const archives = await getEditHistoryArchives();
    setEditHistoryArchives(archives);
  }

  async function handleMoveSelectedAssetWithinAlbum(
    destination: 'top' | 'up' | 'down' | 'bottom'
  ): Promise<void> {
    if (!singleCheckedAlbumId || !selectedAsset || !canManuallyReorderCurrentAlbumSelection) {
      return;
    }

    const currentOrder = currentAlbumOrderedAssets.map((asset) => asset.id);
    const currentIndex = currentOrder.indexOf(selectedAsset.id);
    if (currentIndex < 0 || currentOrder.length < 2) {
      return;
    }

    if ((destination === 'top' || destination === 'up') && currentIndex === 0) {
      return;
    }
    if ((destination === 'bottom' || destination === 'down') && currentIndex === currentOrder.length - 1) {
      return;
    }

    // Indices below are in "remaining" coordinates (order without the moved asset);
    // elements before the moved asset keep their indices, later ones shift down one.
    const remaining = currentOrder.filter((assetId) => assetId !== selectedAsset.id);
    let placeAfterAssetId: string | null;
    switch (destination) {
      case 'top':
        placeAfterAssetId = null;
        break;
      case 'up':
        placeAfterAssetId = currentIndex >= 2 ? (remaining[currentIndex - 2] ?? null) : null;
        break;
      case 'down':
        placeAfterAssetId = remaining[currentIndex] ?? null;
        break;
      case 'bottom':
        placeAfterAssetId = remaining[remaining.length - 1] ?? null;
        break;
    }

    await applyAlbumPlacement([selectedAsset.id], placeAfterAssetId);
  }

  async function applyAlbumPlacement(
    movedAssetIds: string[],
    placeAfterAssetId: string | null
  ): Promise<void> {
    if (!singleCheckedAlbumId || movedAssetIds.length === 0) {
      return;
    }

    for (const assetId of movedAssetIds) {
      setAssetUpdating(assetId, true);
    }
    setUpdateError(null);

    try {
      const updatedAssets = await placeAssetsInAlbum(singleCheckedAlbumId, {
        assetIds: movedAssetIds,
        placeAfterAssetId
      });
      const updatesById = new Map(updatedAssets.map((asset) => [asset.id, asset]));
      setAssets((previous) => previous.map((asset) => updatesById.get(asset.id) ?? asset));

      if (selectedAssetId && updatesById.has(selectedAssetId)) {
        setSelectedAssetDetails((previous) =>
          previous && previous.id === selectedAssetId
            ? { ...previous, ...(updatesById.get(selectedAssetId) ?? previous) }
            : previous
        );
      }
    } catch (error: unknown) {
      setUpdateError(
        error instanceof Error ? error.message : 'Failed to reorder the selected album assets'
      );
    } finally {
      for (const assetId of movedAssetIds) {
        setAssetUpdating(assetId, false);
      }
    }
  }

  function getOrderingBadgeForAsset(asset: MediaAsset): 'suspect' | 'pinned' | null {
    if (!showThumbnailOrderingBadges) {
      return null;
    }

    if (
      asset.captureDateTimeMarkedWrong === true ||
      asset.captureDateTimeSource === 'exif-weak' ||
      asset.captureDateTimeSource === 'changed-after-import'
    ) {
      return 'suspect';
    }

    if (singleCheckedAlbumId) {
      const mode = getAlbumOrderingModeInAlbum(asset, singleCheckedAlbumId);
      if (mode === 'manual' || mode === 'manual-no-capture-time') {
        return 'pinned';
      }
    }

    return null;
  }

  // Returns the distinct edit methods to badge for this asset: its own method when
  // it's an edited copy, or the methods of its edited children when it's an original.
  function getEditMethodBadgesForAsset(asset: MediaAsset): EditMethod[] {
    if (!showThumbnailEditMethodBadges) {
      return [];
    }

    if (asset.sourceAssetId != null) {
      return asset.editMethod ? [asset.editMethod] : [];
    }

    const methods = new Set<EditMethod>();
    for (const editedAssetId of asset.editedAssetIds ?? []) {
      const sibling = assetsById.get(editedAssetId);
      if (sibling?.editMethod) {
        methods.add(sibling.editMethod);
      }
    }
    return (['manual', 'ai'] as const).filter((method) => methods.has(method));
  }

  // When the dragged photo is part of a multi-selection, the whole selection
  // moves as a block, preserving its display order.
  function getDragBlockAssetIds(draggedAssetId: string): string[] {
    if (
      selectedAssetIdsInCurrentAlbum.length > 1 &&
      selectedAssetIdsInCurrentAlbum.includes(draggedAssetId)
    ) {
      return selectedAssetIdsInCurrentAlbum;
    }
    return [draggedAssetId];
  }

  function handleManualOrderCardDragStart(assetId: string): void {
    if (!canDragReorderInCurrentAlbum || !currentAlbumAssetIdSet.has(assetId)) {
      return;
    }

    setManualOrderDragAssetId(assetId);
    setManualOrderDropTarget(null);
  }

  function handleManualOrderCardDragOver(
    event: ReactDragEvent<HTMLElement>,
    assetId: string
  ): void {
    if (!manualOrderDragAssetId || !currentAlbumAssetIdSet.has(assetId)) {
      return;
    }

    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';

    if (getDragBlockAssetIds(manualOrderDragAssetId).includes(assetId)) {
      setManualOrderDropTarget(null);
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    const edge: 'left' | 'right' = event.clientX < rect.left + rect.width / 2 ? 'left' : 'right';
    setManualOrderDropTarget((previous) =>
      previous && previous.assetId === assetId && previous.edge === edge
        ? previous
        : { assetId, edge }
    );
  }

  function handleManualOrderCardDrop(event: ReactDragEvent<HTMLElement>, assetId: string): void {
    if (!manualOrderDragAssetId) {
      return;
    }

    event.preventDefault();
    const draggedAssetId = manualOrderDragAssetId;
    const dropTarget = manualOrderDropTarget;
    setManualOrderDragAssetId(null);
    setManualOrderDropTarget(null);

    const blockAssetIds = getDragBlockAssetIds(draggedAssetId);
    if (blockAssetIds.includes(assetId) || !currentAlbumAssetIdSet.has(assetId)) {
      return;
    }

    const currentOrder = currentAlbumOrderedAssets.map((id) => id.id);
    const remaining = currentOrder.filter((id) => !blockAssetIds.includes(id));
    const targetIndex = remaining.indexOf(assetId);
    if (targetIndex < 0) {
      return;
    }

    const edge = dropTarget?.assetId === assetId ? dropTarget.edge : 'left';
    const placeAfterAssetId =
      edge === 'left' ? (targetIndex > 0 ? (remaining[targetIndex - 1] ?? null) : null) : assetId;

    // Skip drops that would not change the visible order.
    const insertionIndex =
      placeAfterAssetId === null ? 0 : remaining.indexOf(placeAfterAssetId) + 1;
    const simulatedOrder = [
      ...remaining.slice(0, insertionIndex),
      ...blockAssetIds,
      ...remaining.slice(insertionIndex)
    ];
    if (simulatedOrder.every((id, index) => id === currentOrder[index])) {
      return;
    }

    void applyAlbumPlacement(blockAssetIds, placeAfterAssetId);
  }

  function handleManualOrderCardDragEnd(): void {
    setManualOrderDragAssetId(null);
    setManualOrderDropTarget(null);
  }

  useEffect(() => {
    if (!manualOrderDragAssetId) return;
    const container = mainColumnRef.current;
    if (!container) return;

    const SCROLL_ZONE = 80; // px from edge to trigger scroll
    const MAX_SPEED = 12;   // px per frame at edge
    let rafId: number | null = null;
    let lastClientY = 0;

    function scroll() {
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const distFromTop = lastClientY - rect.top;
      const distFromBottom = rect.bottom - lastClientY;

      let speed = 0;
      if (distFromTop < SCROLL_ZONE && distFromTop >= 0) {
        speed = -MAX_SPEED * (1 - distFromTop / SCROLL_ZONE);
      } else if (distFromBottom < SCROLL_ZONE && distFromBottom >= 0) {
        speed = MAX_SPEED * (1 - distFromBottom / SCROLL_ZONE);
      }

      if (speed !== 0) {
        container.scrollTop += speed;
      }
      rafId = requestAnimationFrame(scroll);
    }

    function onDragOver(event: DragEvent) {
      lastClientY = event.clientY;
    }

    container.addEventListener('dragover', onDragOver);
    rafId = requestAnimationFrame(scroll);

    return () => {
      container.removeEventListener('dragover', onDragOver);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [manualOrderDragAssetId]);

  async function handleSetSelectedAssetAlbumOrderingMode(forceManualOrder: boolean): Promise<void> {
    if (!singleCheckedAlbumId || selectedAssetIdsInCurrentAlbum.length === 0) {
      return;
    }

    const assetIds = selectedAssetIdsInCurrentAlbum;
    for (const assetId of assetIds) {
      setAssetUpdating(assetId, true);
    }
    setUpdateError(null);

    try {
      const updatedAssets = await updateAlbumOrderingMode(singleCheckedAlbumId, {
        assetIds,
        forceManualOrder
      });
      const updatesById = new Map(updatedAssets.map((asset) => [asset.id, asset]));
      setAssets((previous) => previous.map((asset) => updatesById.get(asset.id) ?? asset));
      if (selectedAssetId && updatesById.has(selectedAssetId)) {
        setSelectedAssetDetails((previous) =>
          previous && previous.id === selectedAssetId
            ? { ...previous, ...(updatesById.get(selectedAssetId) ?? previous) }
            : previous
        );
      }
    } catch (error: unknown) {
      setUpdateError(
        error instanceof Error
          ? error.message
          : 'Failed to update album ordering mode for the selection'
      );
    } finally {
      for (const assetId of assetIds) {
        setAssetUpdating(assetId, false);
      }
    }
  }

  async function handleRotateSelectedAssets(
    direction: 'clockwise' | 'counterclockwise' | '180'
  ): Promise<void> {
    const assetIds = selectedAssetIds;
    if (assetIds.length === 0) {
      return;
    }

    for (const assetId of assetIds) {
      setAssetUpdating(assetId, true);
    }
    setUpdateError(null);

    try {
      const results = await Promise.allSettled(
        assetIds.map(async (assetId) => {
          const updatedAsset =
            direction === 'clockwise'
              ? await rotateAssetClockwise(assetId)
              : direction === '180'
                ? await rotateAsset180(assetId)
                : await rotateAssetCounterclockwise(assetId);
          return { assetId, updatedAsset };
        })
      );

      const succeeded = results.filter((result): result is PromiseFulfilledResult<{ assetId: string; updatedAsset: MediaAsset }> => result.status === 'fulfilled');
      const failed = results.filter((result): result is PromiseRejectedResult => result.status === 'rejected');

      if (succeeded.length > 0) {
        const updatesById = new Map(succeeded.map((result) => [result.value.updatedAsset.id, result.value.updatedAsset]));
        setAssets((previous) => previous.map((asset) => updatesById.get(asset.id) ?? asset));

        if (selectedAssetId && updatesById.has(selectedAssetId)) {
          const refreshedAsset = await loadAssetDetails(selectedAssetId);
          setSelectedAssetDetails(refreshedAsset);
        }
      }

      if (failed.length > 0) {
        const errorLines = failed.map((result) =>
          result.reason instanceof Error ? result.reason.message : 'Failed to rotate one or more assets'
        );
        setUpdateError(errorLines.join(' | '));
      }
    } finally {
      for (const assetId of assetIds) {
        setAssetUpdating(assetId, false);
      }
    }
  }

  async function handleRunPeopleRecognitionForSelectedAssets(): Promise<void> {
    const assetIds = selectedAssetIds;
    if (assetIds.length === 0 || peopleRecognitionBusy) {
      return;
    }

    setPeopleRecognitionBusy(true);
    setPeopleRecognitionNotice(null);
    setUpdateError(null);

    try {
      const results = await Promise.allSettled(
        assetIds.map(async (assetId) => {
          const response = await processPeopleAsset(assetId);
          return { assetId, response };
        })
      );

      const succeeded = results.filter(
        (result): result is PromiseFulfilledResult<{ assetId: string; response: ProcessPeopleAssetResponse }> =>
          result.status === 'fulfilled'
      );
      const failed = results.filter((result) => result.status === 'rejected');

      if (succeeded.length === 0 && failed.length > 0) {
        setPeopleRecognitionNotice({
          kind: 'error',
          message:
            failed[0]?.reason instanceof Error
              ? `People recognition failed: ${failed[0].reason.message}`
              : 'People recognition failed for all selected assets.'
        });
        return;
      }

      // Update asset detection counts in the grid
      if (succeeded.length > 0) {
        const updatesById = new Map(
          succeeded.map(({ value }) => [
            value.assetId,
            {
              people: value.response.people,
              detectionsCount: value.response.detections.length,
              reviewableDetectionsCount: value.response.detections.filter(
                (d) => d.matchStatus === 'unmatched' || d.matchStatus === 'suggested' || d.matchStatus === 'autoMatched'
              ).length,
              confirmedDetectionsCount: value.response.detections.filter(
                (d) => d.matchStatus === 'confirmed'
              ).length
            }
          ])
        );
        setAssets((previous) =>
          previous.map((asset) => {
            const update = updatesById.get(asset.id);
            return update ? { ...asset, ...update } : asset;
          })
        );
      }

      if (assetIds.length === 1 && selectedAssetId === assetIds[0]) {
        await loadSelectedAssetPeopleStatus(assetIds[0]);
      }

      const scopeLabel =
        assetIds.length === 1
          ? (assets.find((a) => a.id === assetIds[0])?.filename ?? '1 selected asset')
          : `${assetIds.length} selected assets`;

      const newRunSummary = computePeopleRunSummary(assetIds, results, scopeLabel, 'selected-assets');
      writeSessionStorageJson(peopleRunSummaryStorageKey, newRunSummary);
      setRunSummary(newRunSummary);
    } finally {
      setPeopleRecognitionBusy(false);
    }
  }

  async function handleAddManualPersonTag(personId: string): Promise<void> {
    if (!selectedAssetId) {
      return;
    }
    const assetId = selectedAssetId;
    const updatedPeople = await addManualPersonTag(assetId, personId);
    setAssets((previous) =>
      previous.map((asset) => asset.id === assetId ? { ...asset, people: updatedPeople } : asset)
    );
    setSelectedAssetDetails((current) =>
      current?.id === assetId ? { ...current, people: updatedPeople } : current
    );
    setSelectedAssetPeopleStatus((current) =>
      current ? { ...current, people: updatedPeople } : current
    );
  }

  async function handleRemoveManualPersonTag(personId: string): Promise<void> {
    if (!selectedAssetId) {
      return;
    }
    const assetId = selectedAssetId;
    const updatedPeople = await removeManualPersonTag(assetId, personId);
    setAssets((previous) =>
      previous.map((asset) => asset.id === assetId ? { ...asset, people: updatedPeople } : asset)
    );
    setSelectedAssetDetails((current) =>
      current?.id === assetId ? { ...current, people: updatedPeople } : current
    );
    setSelectedAssetPeopleStatus((current) =>
      current ? { ...current, people: updatedPeople } : current
    );
  }

  async function handleAddManualPersonTagToAll(personId: string): Promise<void> {
    if (selectedAssetIds.length === 0) {
      return;
    }
    const results = await Promise.all(
      selectedAssetIds.map((assetId) => addManualPersonTag(assetId, personId))
    );
    const updatedById = new Map(selectedAssetIds.map((assetId, i) => [assetId, results[i] ?? []]));
    setAssets((previous) =>
      previous.map((asset) => {
        const updated = updatedById.get(asset.id);
        return updated ? { ...asset, people: updated } : asset;
      })
    );
  }

  async function loadScopedPeopleSummary(assetIds: string[]): Promise<void> {
    if (assetIds.length === 0) {
      setScopedPeopleSummary(null);
      return;
    }

    setScopedPeopleSummaryLoading(true);
    setScopedPeopleError(null);
    try {
      const summary = await getPeopleScopedAssetSummary({ assetIds });
      setScopedPeopleSummary(summary);
    } catch (error) {
      setScopedPeopleError(error instanceof Error ? error.message : 'Failed to load scoped people summary');
    } finally {
      setScopedPeopleSummaryLoading(false);
    }
  }

  function handleOpenScopedPeopleDialog(): void {
    if (!currentScopedPeopleScope || currentScopedPeopleScope.assetIds.length === 0) {
      return;
    }

    setScopedPeopleDialogOpen(true);
    setScopedPeopleNotice(null);
    void loadScopedPeopleSummary(currentScopedPeopleScope.assetIds);
  }

  async function runPeopleRecognitionForAssetScope(force: boolean): Promise<void> {
    if (!currentScopedPeopleScope || currentScopedPeopleScope.assetIds.length === 0 || scopedPeopleBusyAction) {
      return;
    }

    const { assetIds, scopeType, scopeSourceLabel } = currentScopedPeopleScope;

    if (assetIds.length > 300) {
      const confirmed = window.confirm(
        `${force ? 'Reprocess' : 'Run'} people recognition for ${assetIds.length} assets in ${scopeSourceLabel}?`
      );
      if (!confirmed) {
        return;
      }
    }
    setScopedPeopleBusyAction(force ? 'reprocess' : 'process');
    setScopedPeopleError(null);
    setScopedPeopleNotice(null);

    try {
      const results = await Promise.allSettled(
        assetIds.map(async (assetId) => {
          const response = await processPeopleAsset(assetId, force ? { force: true } : undefined);
          return { assetId, response };
        })
      );

      const succeeded = results.filter(
        (result): result is PromiseFulfilledResult<{ assetId: string; response: ProcessPeopleAssetResponse }> =>
          result.status === 'fulfilled'
      );
      const failed = results.filter((result) => result.status === 'rejected');

      if (succeeded.length > 0) {
        const updatesById = new Map(
          succeeded.map(({ value }) => [
            value.assetId,
            {
              people: value.response.people,
              detectionsCount: value.response.detections.length,
              reviewableDetectionsCount: value.response.detections.filter(
                (detection) =>
                  detection.matchStatus === 'unmatched' ||
                  detection.matchStatus === 'suggested' ||
                  detection.matchStatus === 'autoMatched'
              ).length,
              confirmedDetectionsCount: value.response.detections.filter(
                (detection) => detection.matchStatus === 'confirmed'
              ).length
            }
          ])
        );

        setAssets((previous) =>
          previous.map((asset) => {
            const update = updatesById.get(asset.id);
            return update ? { ...asset, ...update } : asset;
          })
        );
      }

      await loadScopedPeopleSummary(assetIds);

      const skipped = succeeded.filter(({ value }) => value.response.processed === false).length;
      const processed = succeeded.filter(({ value }) => value.response.processed === true).length;
      const failureCount = failed.length;

      setScopedPeopleNotice(
        `${force ? 'Reprocessed' : 'Processed'} ${processed} asset${processed === 1 ? '' : 's'}${
          skipped > 0 ? `, skipped ${skipped}` : ''
        }${failureCount > 0 ? `, failed ${failureCount}` : ''}.`
      );

      const newRunSummary = computePeopleRunSummary(assetIds, results, scopeSourceLabel, scopeType);
      writeSessionStorageJson(peopleRunSummaryStorageKey, newRunSummary);
      setRunSummary(newRunSummary);
    } catch (error) {
      setScopedPeopleError(error instanceof Error ? error.message : 'Failed to run scoped people recognition');
    } finally {
      setScopedPeopleBusyAction(null);
    }
  }

  function handleOpenScopedPeopleReview(): void {
    if (!currentScopedPeopleScope || currentScopedPeopleScope.assetIds.length === 0) {
      return;
    }

    writeSessionStorageJson(scopedPeopleReviewAssetIdsStorageKey, {
      assetIds: currentScopedPeopleScope.assetIds,
      scopeType: currentScopedPeopleScope.scopeType,
      scopeLabel: currentScopedPeopleScope.scopeLabel,
      scopeSourceLabel: currentScopedPeopleScope.scopeSourceLabel
    } satisfies ScopedPeopleReviewAssetIdsState);
    setScopedPeopleDialogOpen(false);
    void navigate('/people/review?scopeAssetIds=active');
  }

  function handleOpenAssetPeopleReviewDialog(): void {
    if (!isLibraryArea || selectedAssetIds.length !== 1 || !selectedAsset) {
      return;
    }

    setAssetPeopleReviewDialogOpen(true);
  }

  async function refreshRunSummaryBuckets(summary: PeopleRecognitionRunSummary): Promise<void> {
    if (summary.processedAssetIds.length === 0) return;
    setRunSummaryRefreshing(true);
    try {
      // TODO: replace with a bulk detection-status endpoint for large runs
      const results = await Promise.allSettled(
        summary.processedAssetIds.map(async (assetId) => {
          const state = await getPeoplePipelineAssetState(assetId);
          return { assetId, state };
        })
      );

      const assetIdsWithFacesDetected: string[] = [];
      const assetIdsWithSuggestedMatches: string[] = [];
      const assetIdsWithConfirmedPeople: string[] = [];
      const assetIdsWithUnmatchedFaces: string[] = [];
      const assetIdsWithUserIgnoredFaces: string[] = [];
      const assetIdsWithPipelineIgnoredFaces: string[] = [];
      const assetIdsWithNoFacesDetected: string[] = [];

      const succeededResults = new Map<string, { assetId: string; state: ListAssetFaceDetectionsResponse }>();

      results.forEach((result, index) => {
        const assetId = summary.processedAssetIds[index];
        if (assetId === undefined || result.status === 'rejected') {
          console.warn('[refreshBuckets] skipping asset', assetId, '— result status:', result.status);
          return;
        }

        const { state } = result.value;
        const { detections, reviews } = state;
        succeededResults.set(assetId, result.value);
        console.log(`[refreshBuckets] asset ${assetId}: ${detections.length} detections —`, detections.map((d) => ({ id: d.id, matchStatus: d.matchStatus })));
        if (detections.length === 0) {
          assetIdsWithNoFacesDetected.push(assetId);
          return;
        }

        assetIdsWithFacesDetected.push(assetId);
        if (detections.some((d) => d.matchStatus === 'suggested' || d.matchStatus === 'autoMatched')) {
          assetIdsWithSuggestedMatches.push(assetId);
        }
        if (detections.some((d) => d.matchStatus === 'confirmed')) {
          assetIdsWithConfirmedPeople.push(assetId);
        }
        if (detections.some((d) => d.matchStatus === 'unmatched')) {
          assetIdsWithUnmatchedFaces.push(assetId);
        }

        const userIgnoredDetectionIds = new Set(
          reviews.filter((r) => r.decision === 'ignored').map((r) => r.faceDetectionId)
        );
        if (detections.some((d) => d.matchStatus === 'ignored' && userIgnoredDetectionIds.has(d.id))) {
          assetIdsWithUserIgnoredFaces.push(assetId);
        }
        if (detections.some((d) => d.matchStatus === 'ignored' && !userIgnoredDetectionIds.has(d.id))) {
          assetIdsWithPipelineIgnoredFaces.push(assetId);
        }
      });

      const refreshed: PeopleRecognitionRunSummary = {
        ...summary,
        assetIdsWithFacesDetected,
        assetIdsWithSuggestedMatches,
        assetIdsWithConfirmedPeople,
        assetIdsWithUnmatchedFaces,
        assetIdsWithUserIgnoredFaces,
        assetIdsWithPipelineIgnoredFaces,
        assetIdsWithNoFacesDetected
      };

      const pendingAttentionCount = new Set([
        ...assetIdsWithSuggestedMatches,
        ...assetIdsWithUnmatchedFaces,
        ...assetIdsWithPipelineIgnoredFaces
      ]).size;

      console.log('[refreshBuckets] new counts — suggested:', assetIdsWithSuggestedMatches.length, 'unmatched:', assetIdsWithUnmatchedFaces.length, 'pipelineIgnored:', assetIdsWithPipelineIgnoredFaces.length, 'pendingAttention:', pendingAttentionCount);

      if (pendingAttentionCount === 0) {
        window.sessionStorage.removeItem(peopleRunSummaryStorageKey);
        setRunSummary(null);
      } else {
        writeSessionStorageJson(peopleRunSummaryStorageKey, refreshed);
        setRunSummary(refreshed);
      }

      // Update the asset grid and detail panel with the fresh people data so
      // the People section reflects confirmations without requiring a re-select.
      if (succeededResults.size > 0) {
        setAssets((previous) =>
          previous.map((asset) => {
            const entry = succeededResults.get(asset.id);
            if (!entry) return asset;
            const { detections } = entry.state;
            return {
              ...asset,
              people: entry.state.people,
              detectionsCount: detections.length,
              reviewableDetectionsCount: detections.filter(
                (d) => d.matchStatus === 'unmatched' || d.matchStatus === 'suggested' || d.matchStatus === 'autoMatched'
              ).length,
              confirmedDetectionsCount: detections.filter((d) => d.matchStatus === 'confirmed').length
            };
          })
        );
        setSelectedAssetDetails((current) => {
          if (!current) return current;
          const entry = succeededResults.get(current.id);
          if (!entry) return current;
          const { detections } = entry.state;
          return {
            ...current,
            people: entry.state.people,
            detectionsCount: detections.length,
            reviewableDetectionsCount: detections.filter(
              (d) => d.matchStatus === 'unmatched' || d.matchStatus === 'suggested' || d.matchStatus === 'autoMatched'
            ).length,
            confirmedDetectionsCount: detections.filter((d) => d.matchStatus === 'confirmed').length
          };
        });
        const selectedEntry = selectedAssetId ? succeededResults.get(selectedAssetId) : undefined;
        if (selectedEntry) {
          setSelectedAssetPeopleStatus(selectedEntry.state);
        }
      }
    } catch (err) {
      console.error('[refreshBuckets] error during refresh:', err);
      // Keep existing counts on error — user can dismiss and re-run if needed
    } finally {
      setRunSummaryRefreshing(false);
    }
  }

  function dismissRunSummary(): void {
    setRunSummary(null);
    window.sessionStorage.removeItem(peopleRunSummaryStorageKey);
  }

  function handleRunSummaryReview(): void {
    if (!runSummary) return;
    const assetIds = [
      ...new Set([
        ...runSummary.assetIdsWithSuggestedMatches,
        ...runSummary.assetIdsWithUnmatchedFaces,
        ...runSummary.assetIdsWithPipelineIgnoredFaces
      ])
    ];
    if (assetIds.length === 0) return;
    writeSessionStorageJson(peopleRunSummaryStorageKey, runSummary);
    writeSessionStorageJson(scopedPeopleReviewAssetIdsStorageKey, {
      assetIds,
      scopeType: runSummary.scopeType,
      scopeLabel: `Run summary – pending review (${assetIds.length} asset${assetIds.length === 1 ? '' : 's'})`,
      scopeSourceLabel: runSummary.scopeLabel
    } satisfies ScopedPeopleReviewAssetIdsState);
    void navigate('/people/review?scopeAssetIds=active');
  }

  async function handleRunSummaryConfirmSuggested(): Promise<void> {
    console.log('[confirmSuggested] start — assetIdsWithSuggestedMatches:', runSummary?.assetIdsWithSuggestedMatches);
    if (!runSummary || runSummary.assetIdsWithSuggestedMatches.length === 0) {
      console.log('[confirmSuggested] bailing early — no suggested assets');
      return;
    }
    setRunSummaryConfirmingSuggested(true);
    const snapshot = runSummary;
    try {
      console.log('[confirmSuggested] fetching queue for', snapshot.assetIdsWithSuggestedMatches.length, 'assets');
      const { items } = await listPeopleReviewQueue({
        statuses: ['suggested', 'autoMatched'],
        assetIds: snapshot.assetIdsWithSuggestedMatches,
      });
      console.log('[confirmSuggested] queue returned', items.length, 'items:', items.map((i) => ({
        detectionId: i.detection.id,
        matchStatus: i.detection.matchStatus,
        autoMatchCandidatePersonId: i.detection.autoMatchCandidatePersonId,
        matchedPersonId: i.detection.matchedPersonId,
      })));

      if (items.length === 0) {
        console.log('[confirmSuggested] no items to confirm — returning');
        return;
      }

      const results = await Promise.allSettled(
        items.map(async (item) => {
          const personId = item.detection.autoMatchCandidatePersonId ?? item.detection.matchedPersonId;
          console.log(`[confirmSuggested] detection ${item.detection.id}: personId=${personId ?? 'NONE'}`);
          if (!personId) {
            console.warn(`[confirmSuggested] skipping detection ${item.detection.id} — no personId`);
            return Promise.resolve();
          }
          console.log(`[confirmSuggested] POSTing confirm for detection ${item.detection.id} → person ${personId}`);
          const result = await reviewFaceDetection(item.detection.id, {
            action: 'confirm',
            personId,
            reviewer: 'people-review-ui'
          });
          console.log(`[confirmSuggested] confirm result for ${item.detection.id}:`, result);
          return result;
        })
      );

      console.log('[confirmSuggested] allSettled results:', results.map((r) => r.status));
      const failed = results.filter((r) => r.status === 'rejected');
      if (failed.length > 0) {
        console.error(`[confirmSuggested] ${failed.length} of ${results.length} confirm calls failed`, failed);
      } else {
        console.log('[confirmSuggested] all confirms succeeded');
      }
    } catch (error) {
      console.error('[confirmSuggested] outer catch — failed to fetch or confirm:', error);
    } finally {
      setRunSummaryConfirmingSuggested(false);
      console.log('[confirmSuggested] refreshing run summary buckets…');
      await refreshRunSummaryBuckets(snapshot);
      console.log('[confirmSuggested] done');
    }
  }

  function handleRunSummaryShowNoFaceAssets(): void {
    if (!runSummary || runSummary.assetIdsWithNoFacesDetected.length === 0) return;
    setSelectedAssetIds(runSummary.assetIdsWithNoFacesDetected);
    setSelectedAssetId(runSummary.assetIdsWithNoFacesDetected[0] ?? null);
    dismissRunSummary();
  }

  function handleRunSummaryShowFailedAssets(): void {
    if (!runSummary || runSummary.failedAssetIds.length === 0) return;
    setSelectedAssetIds(runSummary.failedAssetIds);
    setSelectedAssetId(runSummary.failedAssetIds[0] ?? null);
    dismissRunSummary();
  }

  function handleSelectRelativeInList(list: MediaAsset[], offset: number): void {
    if (selectedAssetId === null || list.length === 0) {
      return;
    }

    const currentIndex = list.findIndex((asset) => asset.id === selectedAssetId);
    if (currentIndex < 0) {
      return;
    }

    const nextIndex = Math.min(Math.max(currentIndex + offset, 0), list.length - 1);
    const nextAsset = list[nextIndex];
    if (nextAsset) {
      setSelectedAssetId(nextAsset.id);
    }
  }

  function handleDeselectCurrentImmersiveSelection(): void {
    if (!immersiveOpen || selectedAssetId === null || compareAssets.length === 0) {
      return;
    }

    const currentSelectedAsset = compareAssets.find((asset) => asset.id === selectedAssetId);
    if (!currentSelectedAsset) {
      return;
    }

    const replacementAssetId =
      getAdjacentReplacementAssetId(compareAssets, selectedAssetId) ??
      getAdjacentReplacementAssetId(visibleAssets, selectedAssetId);
    const nextSelectedIds = selectedAssetIds.filter((id) => id !== selectedAssetId);

    setSelectedAssetIds(nextSelectedIds);
    setSelectedAssetId(replacementAssetId);

    if (selectionAnchorAssetId === selectedAssetId) {
      setSelectionAnchorAssetId(nextSelectedIds[0] ?? replacementAssetId);
    }
  }

  function handleSelectAbsolute(position: 'first' | 'last'): void {
    if (visibleAssets.length === 0) {
      return;
    }

    const nextAsset =
      position === 'first' ? visibleAssets[0] : visibleAssets[visibleAssets.length - 1];
    if (nextAsset) {
      setSelectedAssetId(nextAsset.id);
    }
  }

  function getRenderedGridCardLayouts(): GridCardLayout[] {
    if (!mainColumnRef.current) {
      return [];
    }

    return Array.from(
      mainColumnRef.current.querySelectorAll<HTMLElement>('[data-grid-card="true"][data-asset-id]')
    )
      .map((node) => {
        const assetId = node.dataset.assetId;
        if (!assetId) {
          return null;
        }

        const rect = node.getBoundingClientRect();
        return {
          assetId,
          node,
          rect,
          centerX: (rect.left + rect.right) / 2,
          centerY: (rect.top + rect.bottom) / 2
        };
      })
      .filter((entry): entry is GridCardLayout => entry !== null);
  }

  function handleSelectGridDirectional(direction: 'left' | 'right' | 'up' | 'down'): void {
    if (!selectedAssetId || !mainColumnRef.current) {
      return;
    }

    const layouts = getRenderedGridCardLayouts();
    if (layouts.length === 0) {
      return;
    }

    const currentLayout =
      layouts.find(
        (layout) =>
          layout.assetId === selectedAssetId &&
          layout.node.dataset.active === 'true'
      ) ?? layouts.find((layout) => layout.assetId === selectedAssetId);
    if (!currentLayout) {
      return;
    }

    const { rect: currentRect, centerX: currentCenterX, centerY: currentCenterY } = currentLayout;
    const rowTolerance = getGridRowTolerance(currentRect.height);
    const columnTolerance = Math.max(currentRect.width * 0.75, 24);

    let bestLayout: GridCardLayout | null = null;
    let bestPrimary = Number.POSITIVE_INFINITY;
    let bestSecondary = Number.POSITIVE_INFINITY;

    for (const layout of layouts) {
      if (layout.node === currentLayout.node) {
        continue;
      }

      const { rect, centerX, centerY } = layout;
      const horizontalOverlap = getOverlapLength(rect.left, rect.right, currentRect.left, currentRect.right);
      const verticalOverlap = getOverlapLength(rect.top, rect.bottom, currentRect.top, currentRect.bottom);
      let primaryDistance = Number.POSITIVE_INFINITY;
      let secondaryDistance = Number.POSITIVE_INFINITY;

      if (direction === 'right') {
        if (centerX <= currentCenterX) {
          continue;
        }

        const rowAligned =
          verticalOverlap > Math.min(rect.height, currentRect.height) * 0.35 ||
          Math.abs(centerY - currentCenterY) <= rowTolerance;
        if (!rowAligned) {
          continue;
        }

        primaryDistance = centerX - currentCenterX;
        secondaryDistance = Math.abs(centerY - currentCenterY);
      } else if (direction === 'left') {
        if (centerX >= currentCenterX) {
          continue;
        }

        const rowAligned =
          verticalOverlap > Math.min(rect.height, currentRect.height) * 0.35 ||
          Math.abs(centerY - currentCenterY) <= rowTolerance;
        if (!rowAligned) {
          continue;
        }

        primaryDistance = currentCenterX - centerX;
        secondaryDistance = Math.abs(centerY - currentCenterY);
      } else if (direction === 'down') {
        if (centerY <= currentCenterY) {
          continue;
        }

        const columnAligned =
          horizontalOverlap > Math.min(rect.width, currentRect.width) * 0.35 ||
          Math.abs(centerX - currentCenterX) <= columnTolerance;
        if (!columnAligned) {
          continue;
        }

        primaryDistance = centerY - currentCenterY;
        secondaryDistance = Math.abs(centerX - currentCenterX);
      } else {
        if (centerY >= currentCenterY) {
          continue;
        }

        const columnAligned =
          horizontalOverlap > Math.min(rect.width, currentRect.width) * 0.35 ||
          Math.abs(centerX - currentCenterX) <= columnTolerance;
        if (!columnAligned) {
          continue;
        }

        primaryDistance = currentCenterY - centerY;
        secondaryDistance = Math.abs(centerX - currentCenterX);
      }

      if (
        primaryDistance < bestPrimary ||
        (Math.abs(primaryDistance - bestPrimary) < 0.5 && secondaryDistance < bestSecondary)
      ) {
        bestLayout = layout;
        bestPrimary = primaryDistance;
        bestSecondary = secondaryDistance;
      }
    }

    let nextAssetId = bestLayout?.assetId ?? null;
    const currentRowLayouts = layouts
      .filter((layout) => Math.abs(layout.centerY - currentCenterY) <= rowTolerance)
      .sort((left, right) => left.centerX - right.centerX);
    const currentRowIndex = currentRowLayouts.findIndex((layout) => layout.assetId === currentLayout.assetId);

    if (!nextAssetId && (direction === 'right' || direction === 'left') && currentRowIndex >= 0) {
      const sortedRows = [...layouts]
        .sort((left, right) =>
          Math.abs(left.centerY - right.centerY) < rowTolerance
            ? left.centerX - right.centerX
            : left.centerY - right.centerY
        )
        .reduce<GridCardLayout[][]>((rows, layout) => {
          const lastRow = rows[rows.length - 1];
          if (!lastRow) {
            rows.push([layout]);
            return rows;
          }

          const rowCenterY =
            lastRow.reduce((sum, rowLayout) => sum + rowLayout.centerY, 0) / lastRow.length;
          if (Math.abs(layout.centerY - rowCenterY) <= rowTolerance) {
            lastRow.push(layout);
            lastRow.sort((left, right) => left.centerX - right.centerX);
          } else {
            rows.push([layout]);
          }

          return rows;
        }, []);

      const currentVisualRowIndex = sortedRows.findIndex((row) =>
        row.some((layout) => layout.assetId === currentLayout.assetId)
      );

      if (currentVisualRowIndex >= 0) {
        if (direction === 'right') {
          const nextRow = sortedRows[currentVisualRowIndex + 1];
          nextAssetId = nextRow?.[0]?.assetId ?? null;
        } else {
          const previousRow = sortedRows[currentVisualRowIndex - 1];
          nextAssetId = previousRow?.[previousRow.length - 1]?.assetId ?? null;
        }
      }
    }

    if (nextAssetId) {
      pendingGridRevealAssetIdRef.current = nextAssetId;
      setSelectedAssetId(nextAssetId);
    }
  }

  async function requestBrowserFullscreen(): Promise<void> {
    if (document.fullscreenElement) {
      return;
    }

    const fullscreenTarget = document.documentElement;
    if (typeof fullscreenTarget.requestFullscreen !== 'function') {
      return;
    }

    try {
      await fullscreenTarget.requestFullscreen();
    } catch {
      // Ignore browser/fullscreen permission failures and continue with overlay fallback.
    }
  }

  async function exitBrowserFullscreenIfNeeded(): Promise<void> {
    if (!document.fullscreenElement || typeof document.exitFullscreen !== 'function') {
      return;
    }

    try {
      await document.exitFullscreen();
    } catch {
      // Ignore browser/fullscreen permission failures during cleanup.
    }
  }

  function openImmersive(): void {
    if (!selectedAsset) {
      return;
    }
    openImmersiveForAsset(selectedAsset.id);
  }

  function openImmersiveForAsset(assetId: string): void {
    const targetAssetExists =
      visibleAssets.some((asset) => asset.id === assetId) ||
      loupeAssets.some((asset) => asset.id === assetId) ||
      compareAssets.some((asset) => asset.id === assetId);

    if (!targetAssetExists) {
      return;
    }

    if (selectedAssetIds.length === 1) {
      setSelectedAssetIds([]);
    }

    setSelectedAssetId(assetId);
    setSlideshowActive(false);
    setSlideshowPlaying(false);
    setSurveyOpen(false);
    setImmersiveOpen(true);
    void requestBrowserFullscreen();
  }

  function closeImmersive(): void {
    setImmersiveOpen(false);
    void exitBrowserFullscreenIfNeeded();
  }

  function openSurveyMode(): void {
    if (compareAssets.length < 2) {
      return;
    }

    setSlideshowActive(false);
    setSlideshowPlaying(false);
    setImmersiveOpen(false);
    void exitBrowserFullscreenIfNeeded();
    setSurveyOpen(true);
  }

  function buildShuffledIds(assets: MediaAsset[], currentId: string | null): string[] {
    const ids = assets.map((a) => a.id);
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j]!, ids[i]!];
    }
    if (currentId) {
      const pos = ids.indexOf(currentId);
      if (pos > 0) {
        ids.splice(pos, 1);
        ids.unshift(currentId);
      }
    }
    return ids;
  }

  function startSlideshow(): void {
    if (slideshowAssets.length === 0) {
      return;
    }

    const startId =
      selectedAssetId && slideshowAssets.some((a) => a.id === selectedAssetId)
        ? selectedAssetId
        : (slideshowAssets[0]?.id ?? null);

    if (slideshowShuffle) {
      setSlideshowShuffledIds(buildShuffledIds(slideshowAssets, startId));
    }

    setSurveyOpen(false);
    setImmersiveOpen(false);
    void exitBrowserFullscreenIfNeeded();
    setSlideshowActive(true);
    setSlideshowPlaying(true);
    setSelectedAssetId(startId);
  }

  function stopSlideshow(): void {
    setSlideshowActive(false);
    setSlideshowPlaying(false);
    setSlideshowShuffledIds([]);
  }

  function toggleSlideshowPlayPause(): void {
    setSlideshowPlaying((previous) => !previous);
  }

  function getSlideshowNavIds(): string[] {
    return slideshowShuffle && slideshowShuffledIds.length > 0
      ? slideshowShuffledIds
      : slideshowAssets.map((a) => a.id);
  }

  function handleSlideshowRelative(offset: number): void {
    if (slideshowAssets.length === 0) {
      return;
    }

    const navIds = getSlideshowNavIds();
    setSelectedAssetId((previous) => {
      const currentIndex = previous ? navIds.indexOf(previous) : -1;
      if (currentIndex < 0) {
        return navIds[0] ?? previous;
      }
      const next = currentIndex + offset;
      if (!slideshowLoop && (next < 0 || next >= navIds.length)) {
        return previous;
      }
      const nextIndex = (next + navIds.length) % navIds.length;
      return navIds[nextIndex] ?? previous;
    });
  }

  function handleSlideshowFirst(): void {
    const navIds = getSlideshowNavIds();
    const first = navIds[0];
    if (first) setSelectedAssetId(first);
  }

  function handleSlideshowLast(): void {
    const navIds = getSlideshowNavIds();
    const last = navIds[navIds.length - 1];
    if (last) setSelectedAssetId(last);
  }

  function handleToggleSlideshowLoop(): void {
    setSlideshowLoop((prev) => !prev);
  }

  function handleToggleSlideshowShuffle(): void {
    setSlideshowShuffle((prev) => {
      const next = !prev;
      if (next) {
        setSlideshowShuffledIds(buildShuffledIds(slideshowAssets, selectedAssetId));
      } else {
        setSlideshowShuffledIds([]);
      }
      return next;
    });
  }

  function setCurrentAreaPhotoStateVisibility(nextPhotoStates: PhotoState[]): void {
    if (primaryArea === 'Library') {
      setLibraryVisiblePhotoStates(nextPhotoStates);
    }
  }

  function toggleCurrentAreaPhotoState(photoState: PhotoState): void {
    const rawNextPhotoStates = currentAreaPhotoStates.includes(photoState)
      ? currentAreaPhotoStates.filter((state) => state !== photoState)
      : [...currentAreaPhotoStates, photoState];
    const nextPhotoStates = photoStateFilterOptions.filter((state) =>
      rawNextPhotoStates.includes(state)
    );

    setCurrentAreaPhotoStateVisibility(nextPhotoStates);
  }

  function toggleMediaTypeFilter(mediaType: MediaType): void {
    setMediaTypeFilters((previous) =>
      previous.includes(mediaType)
        ? previous.filter((type) => type !== mediaType)
        : [...previous, mediaType]
    );
  }

  function toggleSearchPhotoState(photoState: PhotoState): void {
    setSearchPhotoStates((previous) =>
      previous.includes(photoState)
        ? previous.filter((state) => state !== photoState)
        : [...previous, photoState]
    );
  }

  function toggleSearchAlbum(albumId: string): void {
    setSearchAlbumIds((previous) =>
      previous.includes(albumId)
        ? previous.filter((id) => id !== albumId)
        : [...previous, albumId]
    );
  }

  function toggleSearchGroup(groupId: string): void {
    setSearchGroupIds((previous) =>
      previous.includes(groupId)
        ? previous.filter((id) => id !== groupId)
        : [...previous, groupId]
    );
  }

  function toggleSearchPerson(personId: string): void {
    setSearchHasNoPeople(false);
    setSearchPeopleIds((previous) =>
      previous.includes(personId)
        ? previous.filter((id) => id !== personId)
        : [...previous, personId]
    );
  }

  function setPendingSearchFilters(filters: SearchFilters): void {
    setSearchPhotoStates(filters.photoStates);
    setSearchAlbumIds(filters.albumIds);
    setSearchGroupIds(filters.groupIds);
    setSearchFilenamePattern(filters.filenamePattern);
    setSearchCaptureDateFrom(filters.captureDateFrom);
    setSearchCaptureDateTo(filters.captureDateTo);
    setSearchCaptureDateAvailability(filters.captureDateAvailability);
    setSearchPeopleIds(filters.peopleIds);
    setSearchPeopleMatchMode(filters.peopleMatchMode);
    setSearchExcludedPeopleIds(filters.excludedPeopleIds);
    setSearchHasNoPeople(filters.hasNoPeople);
    setSearchHasConfirmedPeople(filters.hasConfirmedPeople);
    setSearchHasReviewableFaces(filters.hasReviewableFaces);
    setSearchHasKeywords(filters.hasKeywords);
    setSearchKeywordInclude(filters.keywordQuery.include);
    setSearchKeywordIncludeMode(filters.keywordQuery.includeMode);
    setSearchKeywordExclude(filters.keywordQuery.exclude);
    setSearchIsManuallyEditedImport(filters.isManuallyEditedImport);
    setSearchIsAiEditedImport(filters.isAiEditedImport);
    setSearchHasManuallyEditedVersion(filters.hasManuallyEditedVersion);
    setSearchHasAiEditedVersion(filters.hasAiEditedVersion);
    setSearchInEditQueue(filters.inEditQueue);
    setSearchEditQueueMatchMode(filters.editQueueMatchMode);
    setSearchRatingMin(filters.ratingMin);
    setSearchNef(filters.nef);
    setSearchPhotoBridge(filters.photoBridge);
    setSearchLocationQuery(filters.locationQuery);
  }

  function applyPendingSearchFilters(): void {
    setAppliedSearchFilters(pendingSearchFilters);
    setSmartAlbumSaveError(null);
    setSmartAlbumSaveNotice(null);
    setSelectedAssetId(null);
    setSelectedAssetIds([]);
    setSelectionAnchorAssetId(null);
  }

  async function handleNaturalLanguageSearch(): Promise<void> {
    const query = nlSearchQuery.trim();
    if (!query) return;
    setNlSearchLoading(true);
    setNlSearchError(null);
    try {
      const result = await translateNaturalLanguageSearch(query);
      // Merge Claude's result over current pending filters — fields Claude
      // didn't mention (undefined) fall back to whatever is already set.
      const merged: SearchFilters = {
        ...pendingSearchFilters,
        ...(result.photoStates !== undefined && { photoStates: result.photoStates as PhotoState[] }),
        ...(result.albumIds !== undefined && { albumIds: result.albumIds }),
        ...(result.groupIds !== undefined && { groupIds: result.groupIds }),
        ...(result.filenamePattern !== undefined && { filenamePattern: result.filenamePattern }),
        ...(result.captureDateFrom !== undefined && { captureDateFrom: result.captureDateFrom }),
        ...(result.captureDateTo !== undefined && { captureDateTo: result.captureDateTo }),
        ...(result.captureDateAvailability !== undefined && { captureDateAvailability: result.captureDateAvailability }),
        ...(result.peopleIds !== undefined && { peopleIds: result.peopleIds }),
        ...(result.peopleMatchMode !== undefined && { peopleMatchMode: result.peopleMatchMode }),
        ...(result.excludedPeopleIds !== undefined && { excludedPeopleIds: result.excludedPeopleIds }),
        ...(result.hasNoPeople !== undefined && { hasNoPeople: result.hasNoPeople }),
        ...(result.hasKeywords !== undefined && { hasKeywords: result.hasKeywords }),
        ...(result.keywordQuery !== undefined && { keywordQuery: result.keywordQuery }),
        ...(result.isManuallyEditedImport !== undefined && { isManuallyEditedImport: result.isManuallyEditedImport ? 'yes' as const : 'no' as const }),
        ...(result.isAiEditedImport !== undefined && { isAiEditedImport: result.isAiEditedImport ? 'yes' as const : 'no' as const }),
        ...(result.hasManuallyEditedVersion !== undefined && { hasManuallyEditedVersion: result.hasManuallyEditedVersion ? 'yes' as const : 'no' as const }),
        ...(result.hasAiEditedVersion !== undefined && { hasAiEditedVersion: result.hasAiEditedVersion ? 'yes' as const : 'no' as const }),
        ...(result.inEditQueue !== undefined && { inEditQueue: result.inEditQueue ? 'yes' as const : 'no' as const }),
      };
      setPendingSearchFilters(merged);
      setAppliedSearchFilters(merged);
      setSelectedAssetId(null);
      setSelectedAssetIds([]);
      setSelectionAnchorAssetId(null);
    } catch (err) {
      setNlSearchError(err instanceof Error ? err.message : 'Search failed');
    } finally {
      setNlSearchLoading(false);
    }
  }

  function clearFilters(): void {
    const defaultStates = getDefaultPhotoStatesForPrimaryArea(primaryArea);
    if (defaultStates) {
      setCurrentAreaPhotoStateVisibility(defaultStates);
    }
    setMediaTypeFilters([]);
  }

  function clearSearchFilters(): void {
    setPendingSearchFilters(getDefaultSearchFilters());
    setAppliedSearchFilters(null);
    setSearchPeopleQuery('');
    setActiveSmartAlbumId(null);
    setSmartAlbumSaveError(null);
    setSmartAlbumSaveNotice(null);
    setSelectedAssetId(null);
    setSelectedAssetIds([]);
    setSelectionAnchorAssetId(null);
  }

  function applySmartAlbumToSearch(smartAlbum: SmartAlbum): void {
    const filterSpec = normalizeSmartAlbumFilterSpecForComparison(smartAlbum.filterSpec);
    const nextFilters: SearchFilters = {
      ...getDefaultSearchFilters(),
      photoStates: filterSpec.photoState ? [filterSpec.photoState] : [],
      groupIds: filterSpec.yearGroupId ? [filterSpec.yearGroupId] : [],
      keywordQuery: filterSpec.keywordId
        ? {
            include: [
              { keywordId: filterSpec.keywordId, includeDescendants: filterSpec.keywordIncludeDescendants === true }
            ],
            includeMode: 'all',
            exclude: []
          }
        : { include: [], includeMode: 'all', exclude: [] },
      peopleIds: filterSpec.peopleIds ?? [],
      peopleMatchMode: filterSpec.peopleMatchMode ?? 'Any',
      excludedPeopleIds: filterSpec.excludedPeopleIds ?? [],
      hasNoPeople: filterSpec.hasNoPeople ?? false,
      captureDateFrom: filterSpec.captureDateFrom ?? '',
      captureDateTo: filterSpec.captureDateTo ?? '',
      captureDateAvailability: filterSpec.captureDateAvailability ?? 'datedOnly',
      ratingMin: filterSpec.ratingMin ?? 0,
      locationQuery: filterSpec.locationQuery ?? ''
    };

    setPrimaryArea('Search');
    setPendingSearchFilters(nextFilters);
    setAppliedSearchFilters(nextFilters);
    setSearchPeopleQuery('');
    setActiveSmartAlbumId(smartAlbum.id);
    setSmartAlbumSaveError(null);
    setSmartAlbumSaveNotice(null);
    setSelectedAssetId(null);
    setSelectedAssetIds([]);
    setSelectionAnchorAssetId(null);
  }

  async function handleSaveCurrentSearchAsSmartAlbum(): Promise<void> {
    if (hasPendingSearchChanges) {
      setSmartAlbumSaveError('Run Search before saving a Smart Album.');
      setSmartAlbumSaveNotice(null);
      return;
    }

    if (!appliedSearchSmartAlbumFilterSpec) {
      setSmartAlbumSaveError(
        smartAlbumUnsupportedFiltersMessage
      );
      setSmartAlbumSaveNotice(null);
      return;
    }

    const label = normalizeSmartAlbumSaveLabel(smartAlbumSaveLabel);
    if (label.length === 0) {
      setSmartAlbumSaveError('Enter a Smart Album label.');
      setSmartAlbumSaveNotice(null);
      return;
    }

    setSmartAlbumSaveBusy(true);
    setSmartAlbumSaveError(null);
    setSmartAlbumSaveNotice(null);

    try {
      const response = await createSmartAlbumRequest({
        label,
        filterSpec: appliedSearchSmartAlbumFilterSpec
      });
      setSmartAlbums((previous) =>
        [...previous, response.item].sort((left, right) =>
          left.label.localeCompare(right.label, undefined, { sensitivity: 'base' })
        )
      );
      setSmartAlbumSaveLabel('');
      setSmartAlbumSaveNotice(`Saved Smart Album "${response.item.label}".`);
      setActiveSmartAlbumId(response.item.id);
      await loadSmartAlbums({ showLoading: false });
    } catch (error) {
      setSmartAlbumSaveError(error instanceof Error ? error.message : 'Failed to save Smart Album');
    } finally {
      setSmartAlbumSaveBusy(false);
    }
  }

  function clearSelection(): void {
    setSelectedAssetIds([]);
    setSelectionAnchorAssetId(selectedAssetId);
  }

  function handleSetLibraryBrowseMode(mode: LibraryBrowseMode): void {
    setLibraryBrowseMode(mode);
  }

  function handleSetTimelineZoomLevel(nextLevel: number): void {
    if (nextLevel === timelineZoomLevel) {
      return;
    }

    pendingTimelineZoomAnchorKeyRef.current = getTopVisibleTimelineMonthKey();
    setTimelineZoomLevel(nextLevel);
  }

  function handleSetAlbumResultsPresentation(mode: AlbumResultsPresentation): void {
    setAlbumResultsPresentation(mode);
  }

  function toggleTimelineYearExpanded(yearKey: string): void {
    setTimelineNavExpandedYearKeys((previous) =>
      previous.includes(yearKey)
        ? previous.filter((key) => key !== yearKey)
        : [...previous, yearKey]
    );
  }

  function handleJumpToTimelineMonth(groupKey: string): void {
    setActiveTimelineMonthKey(groupKey);
    const sectionElement = timelineSectionRefs.current[groupKey];
    if (sectionElement) {
      sectionElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function toggleGroupExpanded(groupId: string): void {
    setExpandedGroupIds((previous) =>
      previous.includes(groupId)
        ? previous.filter((id) => id !== groupId)
        : [...previous, groupId]
    );
  }

  function toggleAlbumChecked(albumId: string): void {
    if (primaryArea === 'Library') {
      setLibraryBrowseMode('Albums');
    }
    setCheckedAlbumIds((previous) =>
      previous.includes(albumId)
        ? previous.filter((id) => id !== albumId)
        : [...previous, albumId]
    );
  }

  function clearCheckedAlbums(): void {
    setCheckedAlbumIds([]);
  }

  function collapseAllAlbumGroups(): void {
    setExpandedGroupIds([]);
  }

  function revealCheckedAlbums(): void {
    if (checkedAlbumIdsInTreeOrder.length === 0) {
      return;
    }

    const nextIndex = (checkedAlbumRevealIndexRef.current + 1) % checkedAlbumIdsInTreeOrder.length;
    const targetAlbumId = checkedAlbumIdsInTreeOrder[nextIndex] ?? null;
    if (!targetAlbumId) {
      return;
    }

    checkedAlbumRevealIndexRef.current = nextIndex;
    pendingCheckedAlbumRevealIdRef.current = targetAlbumId;

    const ancestorGroupIds = getAncestorGroupIdsForAlbumIds([targetAlbumId], albumNodesById);
    setExpandedGroupIds((previous) => {
      const merged = new Set(previous);
      for (const ancestorId of ancestorGroupIds) {
        merged.add(ancestorId);
      }

      return Array.from(merged);
    });
  }

  async function handleCreateAlbumTreeNode(
    nodeType: 'Group' | 'Album',
    parentId: string | null,
    targetIndex?: number
  ): Promise<void> {
    const canCreateNode = nodeType === 'Group' ? canCreateGroupNode : canCreateAlbumNode;
    if (!canCreateNode) {
      setUpdateError('Album tree is still loading.');
      return;
    }

    const input = window.prompt(nodeType === 'Group' ? 'Group label' : 'Album label');
    if (!input) {
      return;
    }

    const label = input.trim();
    if (label.length === 0) {
      return;
    }

    try {
      const created = await createAlbumTreeNode({
        label,
        nodeType,
        parentId,
        ...(targetIndex !== undefined ? { targetIndex } : {})
      });

      if (nodeType === 'Album') {
        if (primaryArea === 'Library') {
          setLibraryBrowseMode('Albums');
        }
        setCheckedAlbumIds((previous) => (previous.includes(created.id) ? previous : [...previous, created.id]));
      }

      if (parentId && !expandedGroupIds.includes(parentId)) {
        setExpandedGroupIds((previous) => (previous.includes(parentId) ? previous : [...previous, parentId]));
      }

      setSelectedTreeNodeId(created.id);
      await loadAlbumTreeNodes({ showLoading: false });
    } catch (error: unknown) {
      setUpdateError(
        error instanceof Error
          ? error.message
          : nodeType === 'Group'
            ? 'Failed to create group'
            : 'Failed to create album'
      );
    }
  }

  async function handleCreateGroup(): Promise<void> {
    await handleCreateAlbumTreeNode('Group', albumTreeCreationParentId);
  }

  async function handleCreateTopLevelGroup(): Promise<void> {
    if (!canCreateGroupNode) {
      setUpdateError('Album tree is still loading.');
      return;
    }

    setCreateTopLevelGroupDialogOpen(true);
  }

  async function handleCreateTopLevelGroupWithPosition(input: {
    label: string;
    targetIndex: number;
  }): Promise<void> {
    try {
      const created = await createAlbumTreeNode({
        label: input.label,
        nodeType: 'Group',
        parentId: null,
        targetIndex: input.targetIndex
      });

      setSelectedTreeNodeId(created.id);
      setCreateTopLevelGroupDialogOpen(false);
      await loadAlbumTreeNodes({ showLoading: false });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to create group';
      setUpdateError(message);
      throw error instanceof Error ? error : new Error(message);
    }
  }

  async function handleCreateAlbum(): Promise<void> {
    await handleCreateAlbumTreeNode('Album', albumTreeCreationParentId);
  }

  async function handleCreateTopLevelAlbum(): Promise<void> {
    await handleCreateAlbumTreeNode('Album', null);
  }

  function handleOpenImportDialog(
    initialAlbumDestination: ImportAssetsDialogInitialAlbumDestination | null = null
  ): void {
    setImportDialogInitialAlbumDestination(initialAlbumDestination);
    setImportDialogOpen(true);
  }

  function closeAlbumTreeContextMenu(): void {
    setAlbumTreeOrderSubmenuOpen(false);
    setAlbumTreeKeywordStatusSubmenuOpen(false);
    setAlbumTreeReviewStatusSubmenuOpen(false);
    setAlbumTreePeopleStatusSubmenuOpen(false);
    setAlbumTreeContextMenu(null);
  }

  function handleAlbumTreeNodeContextMenu(
    event: ReactMouseEvent<HTMLDivElement>,
    node: AlbumTreeNode
  ): void {
    if (selectedTreeNodeId !== node.id) {
      return;
    }

    if (node.nodeType !== 'Group' && node.nodeType !== 'Album') {
      return;
    }

    event.preventDefault();
    setAlbumTreeOrderSubmenuOpen(false);
    setAlbumTreeContextMenu({
      nodeId: node.id,
      x: event.clientX,
      y: event.clientY
    });
  }

  function handleImportAlbumFromSelectedGroup(): void {
    if (!selectedAlbumTreeGroupNode) {
      return;
    }

    closeAlbumTreeContextMenu();
    handleOpenImportDialog({
      mode: 'new',
      parentGroupId: selectedAlbumTreeGroupNode.id
    });
  }

  async function handleSetSelectedGroupChildOrderMode(
    childOrderMode: AlbumTreeChildOrderMode
  ): Promise<void> {
    if (!selectedAlbumTreeGroupNode) {
      return;
    }

    closeAlbumTreeContextMenu();

    try {
      const updatedNode = await updateAlbumTreeChildOrderMode(selectedAlbumTreeGroupNode.id, {
        childOrderMode
      });
      setAlbumTreeNodes((previous) =>
        previous.map((node) => (node.id === updatedNode.id ? updatedNode : node))
      );
      setSelectedTreeNodeId(updatedNode.id);
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'Failed to update group child order mode.');
    }
  }

  function handleAlbumTreeMoveToPlaceholder(): void {
    closeAlbumTreeContextMenu();
  }

  function openMoveDialogForSelectedTreeNode(): void {
    if (!selectedTreeNodeId) {
      return;
    }

    closeAlbumTreeContextMenu();
    setMoveDialogNodeId(selectedTreeNodeId);
  }

  async function handleReorderSelectedTreeNode(direction: 'up' | 'down'): Promise<void> {
    if (!selectedTreeNodeId) {
      return;
    }

    if (!canUseCustomReorderCommands) {
      closeAlbumTreeContextMenu();
      return;
    }

    if (direction === 'up' && !canMoveSelectedTreeNodeUp) {
      closeAlbumTreeContextMenu();
      return;
    }

    if (direction === 'down' && !canMoveSelectedTreeNodeDown) {
      closeAlbumTreeContextMenu();
      return;
    }

    closeAlbumTreeContextMenu();

    try {
      await reorderAlbumTreeNode(selectedTreeNodeId, { direction });
      await loadAlbumTreeNodes({ showLoading: false });
      setSelectedTreeNodeId(selectedTreeNodeId);
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'Failed to reorder album tree node.');
    }
  }

  function handleImportPhotosIntoSelectedAlbum(): void {
    if (!selectedAlbumTreeAlbumNode) {
      return;
    }

    closeAlbumTreeContextMenu();
    handleOpenImportDialog({
      mode: 'existing',
      albumId: selectedAlbumTreeAlbumNode.id
    });
  }

  async function handleMoveTreeNode(input: { destinationParentId: string | null; targetIndex: number }): Promise<void> {
    if (!moveDialogNode) {
      return;
    }

    setUpdateError(null);

    try {
      const moved = await moveAlbumTreeNode(moveDialogNode.id, {
        parentId: input.destinationParentId,
        targetIndex: input.targetIndex
      });
      const ancestorGroupIds = getAncestorGroupIdsForParentId(input.destinationParentId, albumNodesById);

      if (ancestorGroupIds.length > 0) {
        setExpandedGroupIds((previous) => {
          const merged = new Set(previous);
          for (const groupId of ancestorGroupIds) {
            merged.add(groupId);
          }
          return Array.from(merged);
        });
      }

      setSelectedTreeNodeId(moved.id);
      setMoveDialogNodeId(null);
      await loadAlbumTreeNodes({ showLoading: false });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to move node';
      setUpdateError(message);
      throw error instanceof Error ? error : new Error(message);
    }
  }

  async function handleRenameSelectedTreeNode(): Promise<void> {
    if (!selectedTreeNodeId) {
      return;
    }

    const current = albumNodesById.get(selectedTreeNodeId);
    if (!current) {
      return;
    }

    const input = window.prompt('Rename node', current.label);
    if (!input) {
      return;
    }

    const label = input.trim();
    if (label.length === 0) {
      return;
    }

    try {
      await renameAlbumTreeNode(selectedTreeNodeId, label);
      await loadAlbumTreeNodes({ showLoading: false });
    } catch (error: unknown) {
      setUpdateError(error instanceof Error ? error.message : 'Failed to rename node');
    }
  }

  async function handleDeleteSelectedTreeNode(): Promise<void> {
    if (!selectedTreeNodeId) {
      return;
    }

    const current = albumNodesById.get(selectedTreeNodeId);
    if (!current) {
      return;
    }

    const confirmed = window.confirm(`Delete ${current.nodeType.toLowerCase()} "${current.label}"?`);
    if (!confirmed) {
      return;
    }

    try {
      await deleteAlbumTreeNode(current.id);
      setSelectedTreeNodeId(null);
      if (current.nodeType === 'Album') {
        setCheckedAlbumIds((previous) => previous.filter((id) => id !== current.id));
      }
      await loadAlbumTreeNodes({ showLoading: false });
      await loadAssets({ showLoading: false, preserveCachedFirstPage: false });
      void loadAlbumAssetCounts();
      void loadAlbumCaptureDateRanges();
    } catch (error: unknown) {
      setUpdateError(error instanceof Error ? error.message : 'Failed to delete node');
    }
  }

  async function handleAddSelectedToAlbum(): Promise<void> {
    if (selectedAssetIdsForAlbumAction.length === 0) {
      return;
    }

    if (albumNodes.length === 0) {
      setUpdateError('Create an album first');
      return;
    }

    const options = albumNodes.map((album) => album.label).join(', ');
    const input = window.prompt(`Add selected assets to album (label)\n${options}`);
    if (!input) {
      return;
    }

    const selectedLabel = input.trim().toLowerCase();
    const targetAlbum = albumNodes.find(
      (album) => album.label.trim().toLowerCase() === selectedLabel
    );
    if (!targetAlbum) {
      setUpdateError('Album not found');
      return;
    }

    try {
      await addAssetsToAlbum(targetAlbum.id, {
        assetIds: selectedAssetIdsForAlbumAction
      });
      await loadAssets({ showLoading: false, preserveCachedFirstPage: false });
      void loadAlbumAssetCounts();
      void loadAlbumCaptureDateRanges();
    } catch (error: unknown) {
      setUpdateError(error instanceof Error ? error.message : 'Failed to add assets to album');
    }
  }

  async function handleRemoveSelectedFromFocusedAlbum(): Promise<void> {
    if (!focusedAlbumForMembershipAction) {
      return;
    }

    if (selectedAssetsForAlbumMembershipAction.length === 0) {
      setAlbumMembershipNotice({
        kind: 'error',
        message: `Select one or more assets to remove from "${focusedAlbumForMembershipAction.label}".`
      });
      return;
    }

    if (selectedAssetsInFocusedAlbum.length === 0) {
      setAlbumMembershipNotice({
        kind: 'error',
        message: `Nothing removed. None of the selected assets are in "${focusedAlbumForMembershipAction.label}".`
      });
      return;
    }

    const removalCount = selectedAssetsInFocusedAlbum.length;
    const alreadyOutsideCount = selectedAssetsAlreadyOutsideFocusedAlbumCount;
    const confirmed = window.confirm(
      `Remove ${removalCount} selected ${removalCount === 1 ? 'asset' : 'assets'} from "${focusedAlbumForMembershipAction.label}"?` +
        (alreadyOutsideCount > 0
          ? ` ${alreadyOutsideCount} selected ${alreadyOutsideCount === 1 ? 'asset is' : 'assets are'} already outside this album.`
          : '') +
        ' The assets will remain in Tedography.'
    );
    if (!confirmed) {
      return;
    }

    setAlbumMembershipNotice(null);
    setUpdateError(null);

    try {
      await removeAssetsFromAlbum(focusedAlbumForMembershipAction.id, {
        assetIds: selectedAssetIdsForAlbumAction
      });
      const removedAssetIds = new Set(selectedAssetsInFocusedAlbum.map((asset) => asset.id));
      setAssets((previous) =>
        previous.map((asset) =>
          removedAssetIds.has(asset.id)
            ? {
                ...asset,
                albumIds: (asset.albumIds ?? []).filter((albumId) => albumId !== focusedAlbumForMembershipAction.id)
              }
            : asset
        )
      );
      setAlbumMembershipNotice({
        kind: 'success',
        message:
          `Removed ${removalCount} ${removalCount === 1 ? 'asset' : 'assets'} from "${focusedAlbumForMembershipAction.label}".` +
          (alreadyOutsideCount > 0
            ? ` ${alreadyOutsideCount} selected ${alreadyOutsideCount === 1 ? 'asset was' : 'assets were'} already outside that album.`
            : '')
      });
      await loadAssets({ showLoading: false });
      void loadAlbumAssetCounts();
      void loadAlbumCaptureDateRanges();
    } catch (error: unknown) {
      setAlbumMembershipNotice({
        kind: 'error',
        message:
          error instanceof Error ? error.message : `Failed to remove assets from "${focusedAlbumForMembershipAction.label}".`
      });
      setUpdateError(error instanceof Error ? error.message : 'Failed to remove assets from album');
    }
  }

  async function handleMoveSelectedAssetsToAlbum(input: {
    destinationAlbumId: string;
    keepInSourceAlbum: boolean;
  }): Promise<void> {
    const selectedAssets = selectedAssetsForAlbumMembershipAction;
    if (selectedAssets.length === 0) {
      throw new Error('Select one or more assets first.');
    }

    setAlbumMembershipNotice(null);
    setUpdateError(null);

    const assetIds = selectedAssets.map((asset) => asset.id);
    const destinationAlbum = albumNodesById.get(input.destinationAlbumId);
    const movedAssetIdSet = new Set(assetIds);
    const displayedImmersiveAssetId = immersiveOpen ? selectedAssetId : null;
    const immersiveFallbackAssetId = displayedImmersiveAssetId
      ? (() => {
          // Nearest neighbor that isn't itself part of the move.
          const notMoved = (list: MediaAsset[]): MediaAsset[] =>
            list.filter((asset) => asset.id === displayedImmersiveAssetId || !movedAssetIdSet.has(asset.id));
          return (
            getAdjacentReplacementAssetId(notMoved(immersiveAssets), displayedImmersiveAssetId) ??
            getAdjacentReplacementAssetId(notMoved(visibleAssets), displayedImmersiveAssetId)
          );
        })()
      : null;

    if (input.keepInSourceAlbum) {
      await addAssetsToAlbum(input.destinationAlbumId, { assetIds });
      await loadAssets({ showLoading: false, preserveCachedFirstPage: false });
    } else {
      const updatedAssets = await moveAssetsToAlbumRequest(input.destinationAlbumId, { assetIds });
      const updatesById = new Map(updatedAssets.map((asset) => [asset.id, asset]));
      setAssets((previous) => previous.map((asset) => updatesById.get(asset.id) ?? asset));
      setSelectedAssetDetails((previous) =>
        previous && updatesById.has(previous.id)
          ? { ...previous, ...(updatesById.get(previous.id) ?? previous) }
          : previous
      );
    }

    const count = selectedAssets.length;
    setAlbumMembershipNotice({
      kind: 'success',
      message: `${input.keepInSourceAlbum ? 'Added' : 'Moved'} ${count} ${count === 1 ? 'asset' : 'assets'} to "${destinationAlbum?.label ?? 'the destination album'}".`
    });
    void loadAlbumAssetCounts();
    void loadAlbumCaptureDateRanges();

    // Stay in Immersive: keep the displayed photo, or advance if it left the view.
    if (displayedImmersiveAssetId) {
      // Adding (keep in source) never removes the photo from view.
      if (!input.keepInSourceAlbum) {
        immersiveMoveFallbackAssetIdRef.current = immersiveFallbackAssetId;
      }
      return;
    }

    setSelectedAssetIds([]);
    setSelectedAssetId(null);
    setSelectionAnchorAssetId(null);
  }

  useEffect(() => {
    if (!immersiveOpen) {
      immersiveMoveFallbackAssetIdRef.current = null;
      return;
    }

    if (immersiveMoveFallbackAssetIdRef.current === null) {
      return;
    }

    const fallbackAssetId = immersiveMoveFallbackAssetIdRef.current;
    immersiveMoveFallbackAssetIdRef.current = null;
    if (selectedAssetId && !immersiveAssets.some((asset) => asset.id === selectedAssetId)) {
      if (immersiveAssets.some((asset) => asset.id === fallbackAssetId)) {
        setSelectedAssetId(fallbackAssetId);
      } else {
        closeImmersive();
      }
    }
  }, [immersiveOpen, immersiveAssets, selectedAssetId]); // eslint-disable-line react-hooks/exhaustive-deps

  function handleFilmstripSelectAsset(assetId: string): void {
    setSelectedAssetId(assetId);
  }

  async function handleStartCrop(): Promise<void> {
    if (!selectedAsset) {
      return;
    }

    try {
      const stat = await getAssetFileStat(selectedAsset.id);
      await openAssetInPreview(selectedAsset.id);
      setCropAssetId(selectedAsset.id);
      setCropBaselineMtime(stat.mtimeMs);
      setIsCropping(true);
    } catch (error) {
      setAssetMaintenanceError(true);
      setAssetMaintenanceMessage(
        error instanceof Error ? error.message : 'Failed to open asset in Preview'
      );
    }
  }

  /** After SlideScan replaced a slide's display: reload so the new image (versioned by its hash) shows. */
  async function handleSlideDisplayReplaced(): Promise<void> {
    if (!selectedAsset) {
      return;
    }
    await loadAssets({ showLoading: false });
    setSelectedAssetDetails(await loadAssetDetails(selectedAsset.id));
  }

  async function handleReimportSelectedAsset(): Promise<void> {
    if (!selectedAsset) {
      return;
    }

    setAssetMaintenanceBusy('reimport');
    setAssetMaintenanceMessage(null);
    setAssetMaintenanceError(false);

    try {
      const response = await reimportAsset(selectedAsset.id);
      const result = response.results[0];
      if (!result || result.status === 'Error' || result.status === 'SourceMissing') {
        throw new Error(result?.message ?? 'Asset reimport failed');
      }

      setAssetMaintenanceMessage(`Reimported ${selectedAsset.filename}.`);
      await loadAssets({ showLoading: false });
      const refreshedAsset = await loadAssetDetails(selectedAsset.id);
      setSelectedAssetDetails(refreshedAsset);
    } catch (error: unknown) {
      setAssetMaintenanceError(true);
      setAssetMaintenanceMessage(error instanceof Error ? error.message : 'Failed to reimport asset');
    } finally {
      setAssetMaintenanceBusy(null);
    }
  }

  async function handleRebuildDerivedFilesForSelectedAsset(): Promise<void> {
    if (!selectedAsset) {
      return;
    }

    setAssetMaintenanceBusy('rebuild');
    setAssetMaintenanceMessage(null);
    setAssetMaintenanceError(false);

    try {
      const response = await rebuildAssetDerivedFiles(selectedAsset.id);
      const result = response.results[0];
      if (!result || result.status === 'Error' || result.status === 'SourceMissing') {
        throw new Error(result?.message ?? 'Derived rebuild failed');
      }

      setAssetMaintenanceMessage(`Rebuilt derived files for ${selectedAsset.filename}.`);
      await loadAssets({ showLoading: false });
    } catch (error: unknown) {
      setAssetMaintenanceError(true);
      setAssetMaintenanceMessage(
        error instanceof Error ? error.message : 'Failed to rebuild derived files for asset'
      );
    } finally {
      setAssetMaintenanceBusy(null);
    }
  }

  function handleShowSelectedAssetInAlbum(): void {
    if (!selectedAsset) return;
    const firstAlbumId = selectedAsset.albumIds?.[0];
    if (!firstAlbumId) return;
    setCheckedAlbumIds([firstAlbumId]);
    setLibraryBrowseMode('Albums');
    setPrimaryArea('Library');
  }

  function handleImmersiveActiveImageLoad(loadedAssetId: string): void {
    if (!immersiveOpen && !slideshowActive) {
      return;
    }

    const navigationAssets = immersiveOpen ? immersiveAssets : slideshowAssets;
    const navigationIndex = immersiveOpen ? immersiveSelectedAssetIndex : slideshowSelectedAssetIndex;

    // Guard against stale load events when fast navigation changes the active asset.
    if (!selectedAssetId || loadedAssetId !== selectedAssetId || navigationIndex < 0) {
      return;
    }

    const nextAsset = navigationAssets[navigationIndex + 1];
    const previousAsset = navigationAssets[navigationIndex - 1];

    // Prefetch forward first because next-image navigation is the primary review flow.
    if (nextAsset) {
      prefetchImage(getDisplayMediaUrl(nextAsset.id, getAssetDisplayVersion(nextAsset)));
    }

    if (previousAsset) {
      prefetchImage(getDisplayMediaUrl(previousAsset.id, getAssetDisplayVersion(previousAsset)));
    }
  }

  function isDiscardKeyboardEvent(event: KeyboardEvent): boolean {
    const key = event.key.toLowerCase();
    const code = event.code.toLowerCase();
    return (
      key === 'delete' ||
      key === 'backspace' ||
      code === 'delete' ||
      code === 'backspace' ||
      event.keyCode === 8 ||
      event.keyCode === 46
    );
  }

  async function handleKeyboardReview(shortcutKey: string): Promise<void> {
    if (!canInAlbum('set-photo-state', focusedAlbumWriterIds)) {
      return;
    }

    const key = shortcutKey.toLowerCase();
    if (key === 'delete' || key === 'backspace') {
      if (selectedAssetIds.length > 0) {
        await handleApplyPhotoStateToSelectedAssets(PhotoState.Discard);
        return;
      }

      if (!selectedAsset || updatingAssetIds[selectedAsset.id] === true) {
        return;
      }

      await handleSetPhotoState(selectedAsset.id, PhotoState.Discard);
      return;
    }

    if (!selectedAsset || updatingAssetIds[selectedAsset.id] === true) {
      return;
    }

    if (key === 's') {
      await handleSetPhotoState(selectedAsset.id, PhotoState.Keep);
      return;
    }

    if (key === 'p') {
      await handleSetPhotoState(selectedAsset.id, PhotoState.Pending);
      return;
    }

    if (key === 'r') {
      await handleSetPhotoState(selectedAsset.id, PhotoState.Discard);
      return;
    }

    if (key === 'u') {
      await handleSetPhotoState(selectedAsset.id, PhotoState.New);
    }
  }

  function handleCardClick(event: ReactMouseEvent<HTMLElement>, assetId: string): void {
    // Suppress the synthetic click that fires right after a drag-select gesture.
    if (dragSelectHappenedRef.current) return;

    if (event.shiftKey) {
      const anchorId = selectionAnchorAssetId ?? selectedAssetId ?? assetId;
      const anchorIndex = visibleAssets.findIndex((asset) => asset.id === anchorId);
      const targetIndex = visibleAssets.findIndex((asset) => asset.id === assetId);

      if (anchorIndex >= 0 && targetIndex >= 0) {
        const start = Math.min(anchorIndex, targetIndex);
        const end = Math.max(anchorIndex, targetIndex);
        const rangeSelection = visibleAssets.slice(start, end + 1).map((asset) => asset.id);
        setSelectedAssetIds(rangeSelection);
        setSelectedAssetId(assetId);
        return;
      }
    }

    // In touch selection mode every tap is a toggle (no modifier needed).
    const isToggleSelection = event.metaKey || event.ctrlKey || touchSelectionMode;

    if (!isToggleSelection) {
      setSelectedAssetId(assetId);
      setSelectedAssetIds([assetId]);
      setSelectionAnchorAssetId(assetId);
      return;
    }

    const alreadySelected = selectedAssetIds.includes(assetId);
    if (!alreadySelected) {
      setSelectedAssetIds([...selectedAssetIds, assetId]);
      setSelectedAssetId(assetId);
      setSelectionAnchorAssetId(assetId);
      return;
    }

    const nextSelectedIds = selectedAssetIds.filter((id) => id !== assetId);
    setSelectedAssetIds(nextSelectedIds);
    setSelectionAnchorAssetId(assetId);

    if (selectedAssetId === assetId) {
      setSelectedAssetId(nextSelectedIds[0] ?? null);
    }
  }

  function handleAssetCardContextMenu(event: ReactMouseEvent<HTMLElement>, assetId: string): void {
    // Touch long-press is reserved for multi-select mode.
    if (touchSelectionMode || (event.nativeEvent as PointerEvent).pointerType === 'touch') {
      return;
    }

    // Right-clicking outside the selection targets just that photo (Finder-style).
    if (!selectedAssetIds.includes(assetId)) {
      setSelectedAssetId(assetId);
      setSelectedAssetIds([assetId]);
      setSelectionAnchorAssetId(assetId);
    }

    setAssetContextMenu({ x: event.clientX, y: event.clientY });
  }

  function handleFilmstripContextMenu(event: ReactMouseEvent<HTMLElement>, assetId: string): void {
    if (!isLoupeMode) {
      handleAssetCardContextMenu(event, assetId);
      return;
    }

    if ((event.nativeEvent as PointerEvent).pointerType === 'touch') {
      return;
    }

    // In Loupe the filmstrip navigates rather than selects, so right-click shows
    // that photo first; the Loupe sync effect keeps it within the selection.
    setSelectedAssetId(assetId);
    setAssetContextMenu({ x: event.clientX, y: event.clientY });
  }

  function handleImmersiveContextMenu(x: number, y: number): void {
    if (!selectedAssetId) {
      return;
    }

    // Opening Immersive clears a single selection, so target the photo on screen;
    // a multi-photo set being stepped through (which includes it) is kept.
    if (!selectedAssetIds.includes(selectedAssetId)) {
      setSelectedAssetIds([selectedAssetId]);
      setSelectionAnchorAssetId(selectedAssetId);
    }

    setAssetContextMenu({ x, y });
  }

  function runAssetContextMenuAction(action: () => void): void {
    setAssetContextMenu(null);
    action();
  }

  function handleLongPress(assetId: string): void {
    setTouchSelectionMode(true);
    // Select the long-pressed card if it isn't already selected.
    if (!selectedAssetIds.includes(assetId)) {
      setSelectedAssetIds([assetId]);
      setSelectedAssetId(assetId);
      setSelectionAnchorAssetId(assetId);
    }
  }

  // Auto-exit touch selection mode when the selection is fully cleared.
  useEffect(() => {
    if (touchSelectionMode && selectedAssetIds.length === 0) {
      setTouchSelectionMode(false);
    }
  }, [touchSelectionMode, selectedAssetIds.length]);

  // ── Drag-to-select (touch) ───────────────────────────────────────────────
  // A ref that handleCardClick checks to suppress the synthetic click that
  // fires after a drag gesture ends.
  const dragSelectHappenedRef = useRef(false);

  useEffect(() => {
    if (!touchSelectionMode) return;

    const dragStart = { x: 0, y: 0 };
    let dragging = false;
    let lastAssetId: string | null = null;

    function cardAtPoint(x: number, y: number): string | null {
      const el = document.elementFromPoint(x, y);
      const card = el?.closest('[data-grid-card]');
      return card?.getAttribute('data-asset-id') ?? null;
    }

    let startedOnCard = false;

    function onTouchStart(e: TouchEvent) {
      const touch = e.touches[0];
      if (!touch) return;
      // Only track drags that start on a grid card.
      const assetId = cardAtPoint(touch.clientX, touch.clientY);
      startedOnCard = !!assetId;
      if (!assetId) return;
      dragStart.x = touch.clientX;
      dragStart.y = touch.clientY;
      dragging = false;
      lastAssetId = null;
    }

    function onTouchMove(e: TouchEvent) {
      // If the gesture didn't start on a card, don't interfere with scrolling.
      if (!startedOnCard) return;
      const touch = e.touches[0];
      if (!touch) return;
      const dx = touch.clientX - dragStart.x;
      const dy = touch.clientY - dragStart.y;

      // Start drag-selecting once the finger has moved at least 8 px.
      if (!dragging) {
        if (Math.sqrt(dx * dx + dy * dy) < 8) return;
        dragging = true;
      }

      // Prevent the page from scrolling while drag-selecting.
      e.preventDefault();

      const assetId = cardAtPoint(touch.clientX, touch.clientY);
      if (!assetId || assetId === lastAssetId) return;
      lastAssetId = assetId;

      setSelectedAssetIds((prev) =>
        prev.includes(assetId) ? prev : [...prev, assetId]
      );
    }

    function onTouchEnd() {
      if (dragging) {
        // Flag so that handleCardClick suppresses the synthetic click.
        dragSelectHappenedRef.current = true;
        setTimeout(() => { dragSelectHappenedRef.current = false; }, 300);
      }
      dragging = false;
      startedOnCard = false;
      lastAssetId = null;
    }

    document.addEventListener('touchstart', onTouchStart, { passive: true });
    // Non-passive so we can call preventDefault() to suppress scroll while dragging.
    document.addEventListener('touchmove', onTouchMove, { passive: false });
    document.addEventListener('touchend', onTouchEnd, { passive: true });
    return () => {
      document.removeEventListener('touchstart', onTouchStart);
      document.removeEventListener('touchmove', onTouchMove);
      document.removeEventListener('touchend', onTouchEnd);
    };
  }, [touchSelectionMode]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (isEditableTarget(event.target)) {
        return;
      }

      if (
        viewerMode === 'Grid' &&
        (event.metaKey || event.ctrlKey) &&
        !event.shiftKey &&
        !event.altKey &&
        event.key.toLowerCase() === 'a' &&
        visibleAssets.length > 0 &&
        selectedAssetId !== null
      ) {
        event.preventDefault();
        setSelectedAssetIds(visibleAssets.map((asset) => asset.id));
        setSelectionAnchorAssetId(selectedAssetId);
        return;
      }

      // Browser and system shortcuts (⌘R reload, ⌘S, ⌘P, ⌘⌫…) aren't ours:
      // without this, ⌘R reached the "r" (Discard) shortcut before reloading.
      if (event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }

      if (event.key === 'Escape' && albumTreeContextMenu) {
        event.preventDefault();
        closeAlbumTreeContextMenu();
        return;
      }

      // An open photo menu swallows keys so navigation can't change the photo behind it.
      if (assetContextMenu) {
        event.preventDefault();
        setAssetContextMenu(null);
        return;
      }

      if (event.key === 'Escape' && surveyOpen) {
        setSurveyOpen(false);
        return;
      }

      if (event.key === 'Escape' && slideshowActive) {
        event.preventDefault();
        stopSlideshow();
        return;
      }

      if (event.key === 'Escape' && immersiveOpen) {
        closeImmersive();
        return;
      }

      if (event.key === 'Escape' && selectedAssetIds.length > 0) {
        event.preventDefault();
        clearSelection();
        return;
      }

      if (visibleAssets.length === 0 || selectedAssetId === null) {
        return;
      }

      if (surveyOpen) {
        if (event.key === 'ArrowRight') {
          event.preventDefault();
          handleSelectRelativeInList(compareAssets, 1);
        }

        if (event.key === 'ArrowLeft') {
          event.preventDefault();
          handleSelectRelativeInList(compareAssets, -1);
        }

        if (canInAlbum('set-photo-state', focusedAlbumWriterIds) && isDiscardKeyboardEvent(event) && surveyFocusedAsset) {
          event.preventDefault();
          void handleSetPhotoState(surveyFocusedAsset.id, PhotoState.Discard);
          return;
        }

        void handleKeyboardReview(event.key);
        return;
      }

      if (slideshowActive) {
        if (event.key === ' ') {
          event.preventDefault();
          toggleSlideshowPlayPause();
          return;
        }

        if (event.key === 'ArrowRight') {
          event.preventDefault();
          handleSlideshowRelative(1);
          return;
        }

        if (event.key === 'ArrowLeft') {
          event.preventDefault();
          handleSlideshowRelative(-1);
          return;
        }

        if (event.key === 'Home') {
          event.preventDefault();
          handleSlideshowFirst();
          return;
        }

        if (event.key === 'End') {
          event.preventDefault();
          handleSlideshowLast();
          return;
        }

        if (event.key.toLowerCase() === 'f') {
          event.preventDefault();
          if (document.fullscreenElement) {
            void exitBrowserFullscreenIfNeeded();
          } else {
            void requestBrowserFullscreen();
          }
          return;
        }

        if (event.key.toLowerCase() === 's') {
          event.preventDefault();
          handleToggleSlideshowShuffle();
          return;
        }

        return;
      }

      if (immersiveOpen) {
        const immersiveNavigationAssets = immersiveAssets;
        if (
          event.key.toLowerCase() === 'u' &&
          compareAssets.length > 0 &&
          compareAssets.some((asset) => asset.id === selectedAssetId)
        ) {
          event.preventDefault();
          handleDeselectCurrentImmersiveSelection();
          return;
        }

        if (event.key === 'ArrowRight') {
          event.preventDefault();
          handleSelectRelativeInList(immersiveNavigationAssets, 1);
        }

        if (event.key === 'ArrowLeft') {
          event.preventDefault();
          handleSelectRelativeInList(immersiveNavigationAssets, -1);
        }

        if (canInAlbum('set-photo-state', focusedAlbumWriterIds) && isDiscardKeyboardEvent(event)) {
          event.preventDefault();
          void handleDiscardDisplayedImmersiveAsset();
          return;
        }

        void handleKeyboardReview(event.key);
        return;
      }

      const primaryNavigationAssets = isLoupeMode ? loupeAssets : visibleAssets;

      if (viewerMode === 'Grid') {
        if (event.key === 'ArrowRight') {
          event.preventDefault();
          handleSelectGridDirectional('right');
          return;
        }

        if (event.key === 'ArrowLeft') {
          event.preventDefault();
          handleSelectGridDirectional('left');
          return;
        }

        if (event.key === 'ArrowDown') {
          event.preventDefault();
          handleSelectGridDirectional('down');
          return;
        }

        if (event.key === 'ArrowUp') {
          event.preventDefault();
          handleSelectGridDirectional('up');
          return;
        }
      } else {
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
          event.preventDefault();
          handleSelectRelativeInList(primaryNavigationAssets, 1);
        }

        if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
          event.preventDefault();
          handleSelectRelativeInList(primaryNavigationAssets, -1);
        }
      }

      if (event.key === 'Home') {
        event.preventDefault();
        handleSelectAbsolute('first');
      }

      if (event.key === 'End') {
        event.preventDefault();
        handleSelectAbsolute('last');
      }

      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openImmersive();
      }

      if (isLoupeMode && canInAlbum('set-photo-state', focusedAlbumWriterIds) && isDiscardKeyboardEvent(event) && selectedAsset) {
        event.preventDefault();
        void handleSetPhotoState(selectedAsset.id, PhotoState.Discard);
        return;
      }

      void handleKeyboardReview(event.key);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [
    albumTreeContextMenu,
    assetContextMenu,
    canInAlbum,
    compareAssets,
    focusedAlbumWriterIds,
    immersiveAssets,
    immersiveSelectedAssetIndex,
    loupeAssets,
    visibleAssets,
    isLoupeMode,
    immersiveOpen,
    selectedAsset,
    selectedAssetId,
    slideshowAssets,
    slideshowSelectedAssetIndex,
    slideshowActive,
    selectedAssetIds.length,
    surveyFocusedAsset,
    surveyOpen,
    updatingAssetIds,
    viewerMode
  ]);

  useEffect(() => {
    if (!albumTreeContextMenu) {
      return;
    }

    const handlePointerDown = (): void => {
      setAlbumTreeContextMenu(null);
    };

    window.addEventListener('pointerdown', handlePointerDown);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [albumTreeContextMenu]);

  useEffect(() => {
    if (albumTreeContextMenu && albumTreeContextMenu.nodeId !== selectedTreeNodeId) {
      setAlbumTreeContextMenu(null);
    }
  }, [albumTreeContextMenu, selectedTreeNodeId]);

  useEffect(() => {
    if (!assetContextMenu) {
      return;
    }

    const handleDismiss = (): void => {
      setAssetContextMenu(null);
    };

    window.addEventListener('pointerdown', handleDismiss);
    window.addEventListener('scroll', handleDismiss, true);
    window.addEventListener('resize', handleDismiss);
    return () => {
      window.removeEventListener('pointerdown', handleDismiss);
      window.removeEventListener('scroll', handleDismiss, true);
      window.removeEventListener('resize', handleDismiss);
    };
  }, [assetContextMenu]);

  useEffect(() => {
    if (assetContextMenu && selectedAssetIds.length === 0) {
      setAssetContextMenu(null);
    }
  }, [assetContextMenu, selectedAssetIds.length]);

  useEffect(() => {
    setAssetContextMenu(null);
  }, [immersiveOpen, viewerMode]);

  useLayoutEffect(() => {
    const menuBounds = assetContextMenu ? assetContextMenuRef.current?.getBoundingClientRect() : undefined;
    if (!assetContextMenu || !menuBounds) {
      return;
    }

    const maxX = Math.max(
      albumTreeContextMenuViewportPaddingPx,
      window.innerWidth - menuBounds.width - albumTreeContextMenuViewportPaddingPx
    );
    const maxY = Math.max(
      albumTreeContextMenuViewportPaddingPx,
      window.innerHeight - menuBounds.height - albumTreeContextMenuViewportPaddingPx
    );
    const nextX = Math.min(Math.max(assetContextMenu.x, albumTreeContextMenuViewportPaddingPx), maxX);
    const nextY = Math.min(Math.max(assetContextMenu.y, albumTreeContextMenuViewportPaddingPx), maxY);

    if (nextX !== assetContextMenu.x || nextY !== assetContextMenu.y) {
      setAssetContextMenu({ x: nextX, y: nextY });
    }
  }, [assetContextMenu]);

  useEffect(() => {
    if (!albumTreeContextMenu || !albumTreeContextMenuRef.current) {
      return;
    }

    const repositionMenu = (): void => {
      const menuBounds = albumTreeContextMenuRef.current?.getBoundingClientRect();
      if (!menuBounds) {
        return;
      }

      const maxX = Math.max(
        albumTreeContextMenuViewportPaddingPx,
        window.innerWidth - menuBounds.width - albumTreeContextMenuViewportPaddingPx
      );
      const maxY = Math.max(
        albumTreeContextMenuViewportPaddingPx,
        window.innerHeight - menuBounds.height - albumTreeContextMenuViewportPaddingPx
      );
      const nextX = Math.min(Math.max(albumTreeContextMenu.x, albumTreeContextMenuViewportPaddingPx), maxX);
      const nextY = Math.min(Math.max(albumTreeContextMenu.y, albumTreeContextMenuViewportPaddingPx), maxY);

      if (nextX !== albumTreeContextMenu.x || nextY !== albumTreeContextMenu.y) {
        setAlbumTreeContextMenu((previous) =>
          previous
            ? {
                ...previous,
                x: nextX,
                y: nextY
              }
            : previous
        );
      }
    };

    repositionMenu();
    window.addEventListener('resize', repositionMenu);
    return () => {
      window.removeEventListener('resize', repositionMenu);
    };
  }, [albumTreeContextMenu]);

  useEffect(() => {
    if (viewerMode !== 'Grid') {
      pendingGridRevealAssetIdRef.current = null;
      return;
    }

    const pendingAssetId = pendingGridRevealAssetIdRef.current;
    if (!pendingAssetId || pendingAssetId !== selectedAssetId || !mainColumnRef.current) {
      return;
    }

    const targetNode = mainColumnRef.current.querySelector<HTMLElement>(
      `[data-grid-card="true"][data-asset-id="${pendingAssetId}"]`
    );
    pendingGridRevealAssetIdRef.current = null;
    if (!targetNode) {
      return;
    }

    targetNode.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  }, [selectedAssetId, viewerMode, visibleAssets]);

  function renderActiveContextSummary(): ReactElement | null {
    if (!activeContextSummary) {
      return null;
    }

    const isSmartAlbumContext = activeContextSummary.kind === 'smart-album';

    return (
      <section
        style={isSmartAlbumContext ? smartAlbumContextSummaryStyle : contextSummaryStyle}
        aria-label="Current browsing context"
      >
        <div style={contextSummaryTitleRowStyle}>
          <h2 style={contextSummaryTitleStyle}>{activeContextSummary.title}</h2>
          <span style={isSmartAlbumContext ? smartAlbumContextSummaryBadgeStyle : contextSummaryBadgeStyle}>
            {activeContextSummary.badge}
          </span>
          {isSearchFromSmartAlbum ? (
            <button type="button" style={compareButtonStyle} onClick={clearSearchFilters}>
              Exit Smart Album
            </button>
          ) : null}
        </div>
        <p style={contextSummaryMetaStyle}>{activeContextSummary.meta}</p>
      </section>
    );
  }

  function renderAlbumTreeRows(
    checkedIds: string[],
    onToggleChecked: (albumId: string) => void,
    options?: {
      scrollable?: boolean,
      attachScrollRef?: boolean
    }
  ): ReactElement {
    const useScrollableContainer = options?.scrollable === true;
    const attachScrollRef = options?.attachScrollRef === true;

    return (
      <div
        style={useScrollableContainer ? albumTreeScrollableListStyle : albumTreeListStyle}
        ref={attachScrollRef ? albumTreeListRef : undefined}
      >
        {treeDisplayNodes.length === 0 ? (
          <p style={{ margin: 0, color: '#666', fontSize: '12px' }}>No tree nodes yet.</p>
        ) : (
          treeDisplayNodes.map((node) => {
            const isGroup = node.nodeType === 'Group';
            const isExpanded = expandedGroupIds.includes(node.id);
            const isChecked = checkedIds.includes(node.id);
            const isSelected = selectedTreeNodeId === node.id;
            const depthIndent = `${node.depth * 10}px`;
            const countStatus = !isGroup
              ? albumAssetCountStatuses.get(node.id) ?? 'loading-indeterminate'
              : null;
            const albumCount = albumAssetCounts.get(node.id) ?? 0;
            const labelText = node.label;
            const dateRangeCaption = !isGroup
              ? formatAlbumDateRangeCaption(albumCaptureTimeRangeById.get(node.id))
              : null;
            const titleText = !isGroup && countStatus
              ? `${node.label} (${albumCount}) • ${getAlbumAssetCountStatusTitle(countStatus, node.label)}${dateRangeCaption ? ` • ${dateRangeCaption}` : ''}`
              : dateRangeCaption
                ? `${node.label} • ${dateRangeCaption}`
                : node.label;

            return (
              <div
                key={node.id}
                style={{ ...albumTreeRowStyle, marginLeft: depthIndent }}
                onContextMenu={(event) => handleAlbumTreeNodeContextMenu(event, node)}
              >
                {isGroup ? (
                  <button
                    type="button"
                    style={albumTreeChevronButtonStyle}
                    data-selected={isExpanded ? 'true' : undefined}
                    onClick={() => toggleGroupExpanded(node.id)}
                    aria-label={isExpanded ? `Collapse ${node.label}` : `Expand ${node.label}`}
                    title={isExpanded ? 'Collapse group' : 'Expand group'}
                  >
                    {isExpanded ? '▾' : '▸'}
                  </button>
                ) : (
                  <span style={albumTreeSpacerStyle} />
                )}
                <span
                  style={albumTreeCheckboxCellStyle}
                >
                  {!isGroup ? (
                    <input
                      type="checkbox"
                      style={albumTreeShiftedCheckboxStyle}
                      checked={isChecked}
                      onChange={() => onToggleChecked(node.id)}
                      title="Scope to this album"
                    />
                  ) : null}
                </span>
                <button
                  type="button"
                  style={
                    isGroup
                      ? albumTreeLabelButtonStyle
                      : {
                          ...albumTreeLabelButtonStyle,
                          paddingLeft: '10px'
                        }
                  }
                  data-selected={isSelected ? 'true' : undefined}
                  onClick={() => setSelectedTreeNodeId(node.id)}
                  title={titleText}
                  ref={(element) => {
                    if (element) {
                      albumTreeNodeButtonRefs.current.set(node.id, element);
                    } else {
                      albumTreeNodeButtonRefs.current.delete(node.id);
                    }
                  }}
                >
                  <span style={albumTreeLabelContentStyle}>
                    <span style={albumTreeLabelTextStyle}>{labelText}</span>
                    {!isGroup && user?.roleId === 'limited' && !canInAlbum('set-photo-state', node.writerUserIds ?? []) ? (
                      <LockIcon
                        titleAccess="You do not have write access to this album"
                        style={{ flex: '0 0 auto', fontSize: '10px', color: '#bbb' }}
                      />
                    ) : null}
                    {!isGroup && countStatus ? (
                      <span
                        style={getAlbumAssetCountStatusBadgeStyle(countStatus)}
                        aria-label={getAlbumAssetCountStatusTitle(countStatus, node.label)}
                      >
                        {getAlbumAssetCountStatusLabel(countStatus, albumCount)}
                      </span>
                    ) : null}
                    {!isGroup && showAlbumKeywordStatusBadge && node.keywordAssignmentStatus ? (
                      <LabelIcon
                        titleAccess={getAlbumKeywordStatusTitle(node.keywordAssignmentStatus)}
                        style={{
                          flex: '0 0 auto',
                          fontSize: '12px',
                          color: getAlbumStatusIconColor(node.keywordAssignmentStatus)
                        }}
                      />
                    ) : null}
                    {isGroup && showAlbumKeywordStatusBadge && groupStatusRollup.keyword.get(node.id) ? (
                      <LabelIcon
                        titleAccess={`Keyword status: ${getAlbumKeywordStatusTitle(groupStatusRollup.keyword.get(node.id)!)} (all albums)`}
                        style={{
                          flex: '0 0 auto',
                          fontSize: '12px',
                          color: getAlbumStatusIconColor(groupStatusRollup.keyword.get(node.id)!)
                        }}
                      />
                    ) : null}
                    {!isGroup && showAlbumReviewStatusBadge && node.reviewAssignmentStatus ? (
                      <RateReviewIcon
                        titleAccess={getAlbumReviewStatusTitle(node.reviewAssignmentStatus)}
                        style={{
                          flex: '0 0 auto',
                          fontSize: '12px',
                          color: getAlbumStatusIconColor(node.reviewAssignmentStatus)
                        }}
                      />
                    ) : null}
                    {isGroup && showAlbumReviewStatusBadge && groupStatusRollup.review.get(node.id) ? (
                      <RateReviewIcon
                        titleAccess={`Review status: ${getAlbumReviewStatusTitle(groupStatusRollup.review.get(node.id)!)} (all albums)`}
                        style={{
                          flex: '0 0 auto',
                          fontSize: '12px',
                          color: getAlbumStatusIconColor(groupStatusRollup.review.get(node.id)!)
                        }}
                      />
                    ) : null}
                    {!isGroup && showAlbumPeopleStatusBadge && node.peopleAssignmentStatus ? (
                      <PeopleIcon
                        titleAccess={getAlbumPeopleStatusTitle(node.peopleAssignmentStatus)}
                        style={{
                          flex: '0 0 auto',
                          fontSize: '12px',
                          color: getAlbumStatusIconColor(node.peopleAssignmentStatus)
                        }}
                      />
                    ) : null}
                    {isGroup && showAlbumPeopleStatusBadge && groupStatusRollup.people.get(node.id) ? (
                      <PeopleIcon
                        titleAccess={`People status: ${getAlbumPeopleStatusTitle(groupStatusRollup.people.get(node.id)!)} (all albums)`}
                        style={{
                          flex: '0 0 auto',
                          fontSize: '12px',
                          color: getAlbumStatusIconColor(groupStatusRollup.people.get(node.id)!)
                        }}
                      />
                    ) : null}
                  </span>
                  {!isGroup && showAlbumDateRangeCaption && dateRangeCaption ? (
                    <span style={albumTreeDateRangeCaptionStyle}>{dateRangeCaption}</span>
                  ) : null}
                </button>
              </div>
            );
          })
        )}
      </div>
    );
  }

  function renderSearchGroupTreeRows(): ReactElement {
    const groupDisplayNodes = treeDisplayNodes.filter((node) => node.nodeType === 'Group');

    return (
      <div style={albumTreeListStyle}>
        {groupDisplayNodes.length === 0 ? (
          <p style={{ margin: 0, color: '#666', fontSize: '12px' }}>No groups yet.</p>
        ) : (
          groupDisplayNodes.map((node) => {
              const isExpanded = expandedGroupIds.includes(node.id);
              const isChecked = searchGroupIds.includes(node.id);
              const isSelected = selectedTreeNodeId === node.id;
              const depthIndent = `${node.depth * 10}px`;

              return (
                <div
                  key={node.id}
                  style={{ ...albumTreeRowStyle, marginLeft: depthIndent }}
                  onContextMenu={(event) => handleAlbumTreeNodeContextMenu(event, node)}
                >
                  <button
                    type="button"
                    style={albumTreeChevronButtonStyle}
                    data-selected={isExpanded ? 'true' : undefined}
                    onClick={() => toggleGroupExpanded(node.id)}
                    aria-label={isExpanded ? `Collapse ${node.label}` : `Expand ${node.label}`}
                    title={isExpanded ? 'Collapse group' : 'Expand group'}
                  >
                    {isExpanded ? '▾' : '▸'}
                  </button>
                  <span style={albumTreeCheckboxCellStyle}>
                    <input
                      type="checkbox"
                      style={albumTreeShiftedCheckboxStyle}
                      checked={isChecked}
                      onChange={() => toggleSearchGroup(node.id)}
                      title="Limit search to descendant albums"
                    />
                  </span>
                  <button
                    type="button"
                    style={albumTreeLabelButtonStyle}
                    data-selected={isSelected ? 'true' : undefined}
                    onClick={() => setSelectedTreeNodeId(node.id)}
                    title={node.label}
                  >
                    <span style={albumTreeLabelContentStyle}>
                      <span style={albumTreeLabelTextStyle}>{node.label}</span>
                    </span>
                  </button>
                </div>
              );
            })
        )}
      </div>
    );
  }

  function renderAssetContextMenu(): ReactElement | null {
    if (!assetContextMenu || selectedAssetIds.length === 0) {
      return null;
    }

    const canSetState = canInAlbum('set-photo-state', focusedAlbumWriterIds);
    const canTrash = canInAlbum('trash-assets', focusedAlbumWriterIds);
    const canMove = canInAlbum('move-photos-to-album', focusedAlbumWriterIds);
    const canRotateCrop = canInAlbum('rotate-and-crop', focusedAlbumWriterIds);
    const rotateCropDeniedReason = !can('rotate-and-crop')
      ? 'Your role cannot rotate or crop photos'
      : !canRotateCrop
        ? 'No write access to this album'
        : undefined;
    const editQueueAddableIds = selectedAssetIds.filter((id) => !editQueueAssetIdSet.has(id));

    const renderItem = (
      label: string,
      enabled: boolean,
      icon: ReactElement,
      onSelect: () => void,
      title?: string
    ): ReactElement => (
      <button
        type="button"
        style={{
          ...(enabled ? contextMenuItemStyle : disabledContextMenuItemStyle),
          ...contextMenuIconItemLayoutStyle
        }}
        disabled={!enabled}
        title={title}
        onClick={() => runAssetContextMenuAction(onSelect)}
      >
        <span>{label}</span>
        <span style={{ ...contextMenuItemIconStyle, opacity: enabled ? 1 : 0.4 }} aria-hidden="true">
          {icon}
        </span>
      </button>
    );

    return (
      <div
        ref={assetContextMenuRef}
        role="menu"
        className="tdg-asset-context-menu"
        style={{
          ...contextMenuStyle,
          left: `${assetContextMenu.x}px`,
          top: `${assetContextMenu.y}px`
        }}
        onPointerDown={(event) => event.stopPropagation()}
        onContextMenu={(event) => event.preventDefault()}
      >
        {reviewActions.map((state) => (
          <Fragment key={state}>
            {renderItem(
              state,
              canSetState,
              getPhotoStateIcon(state),
              () => {
                // Mirror the toolbar: in Loupe (and Immersive), state applies to the displayed photo.
                if ((isLoupeMode || immersiveOpen) && selectedAsset) {
                  void handleSetPhotoState(selectedAsset.id, state);
                } else {
                  void handleApplyPhotoStateToSelectedAssets(state);
                }
              },
              canSetState ? undefined : 'Your role cannot change photo state'
            )}
          </Fragment>
        ))}
        {showTrashIcon ? (
          <>
            <div style={contextMenuDividerStyle} />
            {renderItem(
              'Move to Trash',
              canTrash,
              <DeleteForeverIcon fontSize="inherit" style={{ ...toolbarIconContentStyle, color: '#cf222e' }} />,
              () => void handleTrashAssets((isLoupeMode || immersiveOpen) && selectedAsset ? [selectedAsset.id] : selectedAssetIds),
              canTrash
                ? 'Move to Trash and permanently delete their Tedography records'
                : 'Your role cannot trash photos'
            )}
          </>
        ) : null}
        <div style={contextMenuDividerStyle} />
        {renderItem(
          'Move to Album…',
          canMove,
          <ArrowForwardIcon fontSize="inherit" style={toolbarIconContentStyle} />,
          () => setMoveAssetsDialogOpen(true),
          canMove ? undefined : 'Your role cannot move photos to albums'
        )}
        {can('maintenance')
          ? renderItem(
              'Move to Folder…',
              true,
              <DriveFileMoveIcon fontSize="inherit" style={toolbarIconContentStyle} />,
              () => setAssetIdsToMove(selectedAssetIds),
              'Move the files to another storage folder. Albums stay as they are.'
            )
          : null}
        {can('maintenance') && selectedForChatGpt.length > 0
          ? renderItem(
              selectedForChatGpt.length === 1 ? 'Edit with ChatGPT' : `Edit ${selectedForChatGpt.length} Photos with ChatGPT`,
              selectedSlides.length === 0 && !editQueueExporting,
              <SmartToyOutlinedIcon fontSize="inherit" style={toolbarIconContentStyle} />,
              () => void handleEditWithChatGpt(selectedForChatGpt),
              selectedSlides.length === 0 ? 'Export if needed, and copy the request for ChatGPT' : 'Select either photos or slides, not both'
            )
          : null}
        {can('maintenance')
          ? renderItem(
              'Add to Edit Queue…',
              editQueueAddableIds.length > 0,
              <span style={{ display: 'flex', alignItems: 'center', gap: '1px' }}>
                <span style={{ fontSize: '11px', fontWeight: 700, lineHeight: 1, marginBottom: '1px' }}>+</span>
                <PsychologyIcon fontSize="inherit" style={toolbarIconContentStyle} />
              </span>,
              () => {
                setAddToEditQueueDialogMode('add');
                setAddToEditQueueDialogOpen(true);
              },
              editQueueAddableIds.length > 0
                ? undefined
                : 'All selected photos are already in the Edit Queue'
            )
          : null}
        {selectedSlides.length > 0
          ? renderItem(
              selectedSlides.length === 1 ? 'Prepare for PhotoBridge…' : `Prepare ${selectedSlides.length} Slides for PhotoBridge…`,
              can('import'),
              <PsychologyIcon fontSize="inherit" style={toolbarIconContentStyle} />,
              () => setSlidesToPrepare({ slides: selectedSlides, otherCount: selectedAssetIds.length - selectedSlides.length }),
              can('import') ? 'Make the working RAWs for ChatGPT to edit; opens nothing' : 'Your role cannot prepare slides'
            )
          : null}
        <div style={contextMenuDividerStyle} />
        {renderItem(
          'Set Capture Date…',
          true,
          <EventIcon fontSize="inherit" style={toolbarIconContentStyle} />,
          handleOpenSetCaptureDateDialog
        )}
        {renderItem(
          'Set Location…',
          true,
          <PlaceIcon fontSize="inherit" style={toolbarIconContentStyle} />,
          handleOpenSetLocationDialog
        )}
        <div style={contextMenuDividerStyle} />
        {renderItem(
          'Rotate Counterclockwise',
          canRotateCrop,
          <RotateLeftIcon fontSize="inherit" style={toolbarIconContentStyle} />,
          () => void handleRotateSelectedAssets('counterclockwise'),
          rotateCropDeniedReason
        )}
        {renderItem(
          'Rotate 180°',
          canRotateCrop,
          <SwapVertIcon fontSize="inherit" style={toolbarIconContentStyle} />,
          () => void handleRotateSelectedAssets('180'),
          rotateCropDeniedReason
        )}
        {renderItem(
          'Rotate Clockwise',
          canRotateCrop,
          <RotateRightIcon fontSize="inherit" style={toolbarIconContentStyle} />,
          () => void handleRotateSelectedAssets('clockwise'),
          rotateCropDeniedReason
        )}
        {/* Hidden in Immersive: Preview would open outside the fullscreen space. */}
        {immersiveOpen ? null : renderItem(
          'Crop in Preview',
          canRotateCrop && selectedAssetIds.length === 1,
          <CropIcon fontSize="inherit" style={toolbarIconContentStyle} />,
          () => void handleStartCrop(),
          rotateCropDeniedReason ??
            (selectedAssetIds.length === 1 ? undefined : 'Select exactly one photo to crop')
        )}
      </div>
    );
  }

  function renderAlbumTreeContextMenu(): ReactElement | null {
    if (!albumTreeContextMenu) {
      return null;
    }

    const isSelectedGroupMenu = selectedAlbumTreeGroupNode?.id === albumTreeContextMenu.nodeId;
    const isSelectedAlbumMenu = selectedAlbumTreeAlbumNode?.id === albumTreeContextMenu.nodeId;
    if (!isSelectedGroupMenu && !isSelectedAlbumMenu) {
      return null;
    }

    return (
      <div
        ref={albumTreeContextMenuRef}
        style={{
          ...contextMenuStyle,
          left: `${albumTreeContextMenu.x}px`,
          top: `${albumTreeContextMenu.y}px`
        }}
        onPointerDown={(event) => event.stopPropagation()}
      >
        {isSelectedGroupMenu ? (
          <>
            <button
              type="button"
              style={can('import') ? contextMenuItemStyle : disabledContextMenuItemStyle}
              disabled={!can('import')}
              title={can('import') ? undefined : 'Your role cannot import photos'}
              onClick={handleImportAlbumFromSelectedGroup}
            >
              Import Album
            </button>
            <div style={contextMenuSubmenuContainerStyle}>
              <button
                type="button"
                style={contextMenuSubmenuTriggerStyle}
                onClick={() => setAlbumTreeOrderSubmenuOpen((previous) => !previous)}
                title="Choose how albums in this group are ordered"
              >
                <span>Album Order</span>
                <span aria-hidden="true">&gt;</span>
              </button>
              {albumTreeOrderSubmenuOpen ? (
                <div style={contextMenuSubmenuStyle}>
                  <button
                    type="button"
                    style={contextMenuItemStyle}
                    onClick={() => {
                      void handleSetSelectedGroupChildOrderMode('Custom');
                    }}
                    title="Use manual/custom ordering for albums in this group"
                  >
                    {selectedGroupChildOrderMode === 'Custom' ? '✓ ' : ''}Custom Order
                  </button>
                  <button
                    type="button"
                    style={contextMenuItemStyle}
                    onClick={() => {
                      void handleSetSelectedGroupChildOrderMode('Name');
                    }}
                    title="Sort albums in this group alphabetically"
                  >
                    {selectedGroupChildOrderMode === 'Name' ? '✓ ' : ''}Name
                  </button>
                  <button
                    type="button"
                    style={contextMenuItemStyle}
                    onClick={() => {
                      void handleSetSelectedGroupChildOrderMode('NumericThenName');
                    }}
                    title="Sort albums in this group numerically, then alphabetically"
                  >
                    {selectedGroupChildOrderMode === 'NumericThenName' ? '✓ ' : ''}Numeric Then Name
                  </button>
                  <button
                    type="button"
                    style={contextMenuItemStyle}
                    onClick={() => {
                      void handleSetSelectedGroupChildOrderMode('CaptureDate');
                    }}
                    title="Sort albums in this group by their earliest photo's capture date"
                  >
                    {selectedGroupChildOrderMode === 'CaptureDate' ? '✓ ' : ''}Capture Date
                  </button>
                </div>
              ) : null}
            </div>
            <button
              type="button"
              style={contextMenuItemStyle}
              onClick={() => {
                closeAlbumTreeContextMenu();
                void handleCreateGroup();
              }}
            >
              Add Group
            </button>
            <button
              type="button"
              style={can('create-albums') ? contextMenuItemStyle : disabledContextMenuItemStyle}
              disabled={!can('create-albums')}
              title={can('create-albums') ? undefined : 'Your role cannot create albums'}
              onClick={() => {
                if (!can('create-albums')) return;
                closeAlbumTreeContextMenu();
                void handleCreateAlbum();
              }}
            >
              Add Album
            </button>
            <button type="button" style={contextMenuItemStyle} onClick={openMoveDialogForSelectedTreeNode}>
              Move To...
            </button>
            <button
              type="button"
              style={canMoveSelectedTreeNodeUp ? contextMenuItemStyle : disabledContextMenuItemStyle}
              onClick={() => {
                void handleReorderSelectedTreeNode('up');
              }}
              disabled={!canMoveSelectedTreeNodeUp}
              title={
                !canUseCustomReorderCommands
                  ? 'Available only when these siblings use Custom order'
                  : canMoveSelectedTreeNodeUp
                    ? 'Move earlier among same-type siblings'
                    : 'Already first in custom order'
              }
            >
              Move Up
            </button>
            <button
              type="button"
              style={canMoveSelectedTreeNodeDown ? contextMenuItemStyle : disabledContextMenuItemStyle}
              onClick={() => {
                void handleReorderSelectedTreeNode('down');
              }}
              disabled={!canMoveSelectedTreeNodeDown}
              title={
                !canUseCustomReorderCommands
                  ? 'Available only when these siblings use Custom order'
                  : canMoveSelectedTreeNodeDown
                    ? 'Move later among same-type siblings'
                    : 'Already last in custom order'
              }
            >
              Move Down
            </button>
            <button
              type="button"
              style={contextMenuItemStyle}
              onClick={() => {
                closeAlbumTreeContextMenu();
                void handleRenameSelectedTreeNode();
              }}
            >
              Rename
            </button>
            <button
              type="button"
              style={contextMenuItemStyle}
              onClick={() => {
                closeAlbumTreeContextMenu();
                void handleDeleteSelectedTreeNode();
              }}
            >
              Delete
            </button>
          </>
        ) : null}
        {isSelectedAlbumMenu ? (
          <>
            <button
              type="button"
              style={can('import') ? contextMenuItemStyle : disabledContextMenuItemStyle}
              disabled={!can('import')}
              title={can('import') ? undefined : 'Your role cannot import photos'}
              onClick={handleImportPhotosIntoSelectedAlbum}
            >
              Import Photos
            </button>
            {(() => {
              const hasAlbumAccess = canInAlbum('set-photo-state', selectedAlbumTreeAlbumNode?.writerUserIds ?? []);
              const noAccessTitle = 'No write access to this album';
              return (
                <>
                  <button
                    type="button"
                    style={hasAlbumAccess ? contextMenuItemStyle : disabledContextMenuItemStyle}
                    disabled={!hasAlbumAccess}
                    title={hasAlbumAccess ? undefined : noAccessTitle}
                    onClick={hasAlbumAccess ? openMoveDialogForSelectedTreeNode : undefined}
                  >
                    Move To...
                  </button>
                  <button
                    type="button"
                    style={hasAlbumAccess && canMoveSelectedTreeNodeUp ? contextMenuItemStyle : disabledContextMenuItemStyle}
                    onClick={() => { if (hasAlbumAccess) void handleReorderSelectedTreeNode('up'); }}
                    disabled={!hasAlbumAccess || !canMoveSelectedTreeNodeUp}
                    title={
                      !hasAlbumAccess ? noAccessTitle
                      : !canUseCustomReorderCommands ? 'Available only when these siblings use Custom order'
                      : canMoveSelectedTreeNodeUp ? 'Move earlier among same-type siblings'
                      : 'Already first in custom order'
                    }
                  >
                    Move Up
                  </button>
                  <button
                    type="button"
                    style={hasAlbumAccess && canMoveSelectedTreeNodeDown ? contextMenuItemStyle : disabledContextMenuItemStyle}
                    onClick={() => { if (hasAlbumAccess) void handleReorderSelectedTreeNode('down'); }}
                    disabled={!hasAlbumAccess || !canMoveSelectedTreeNodeDown}
                    title={
                      !hasAlbumAccess ? noAccessTitle
                      : !canUseCustomReorderCommands ? 'Available only when these siblings use Custom order'
                      : canMoveSelectedTreeNodeDown ? 'Move later among same-type siblings'
                      : 'Already last in custom order'
                    }
                  >
                    Move Down
                  </button>
                </>
              );
            })()}
            <div style={contextMenuSubmenuContainerStyle}>
              <button
                type="button"
                style={can('keyword-management') ? contextMenuSubmenuTriggerStyle : disabledContextMenuSubmenuTriggerStyle}
                disabled={!can('keyword-management')}
                onClick={() => {
                  if (!can('keyword-management')) return;
                  setAlbumTreeReviewStatusSubmenuOpen(false);
                  setAlbumTreePeopleStatusSubmenuOpen(false);
                  setAlbumTreeKeywordStatusSubmenuOpen((prev) => !prev);
                }}
                title={can('keyword-management') ? 'Set keyword assignment status for this album' : 'Your role cannot manage keywords'}
              >
                <span>Keyword Status</span>
                <span aria-hidden="true">&gt;</span>
              </button>
              {albumTreeKeywordStatusSubmenuOpen && selectedTreeNode ? (
                <div style={contextMenuSubmenuStyle}>
                  {(['not-started', 'in-progress', 'complete'] as AlbumKeywordAssignmentStatus[]).map(
                    (status) => (
                      <button
                        key={status}
                        type="button"
                        style={contextMenuItemStyle}
                        onClick={() => void handleSetAlbumKeywordAssignmentStatus(selectedTreeNode.id, status)}
                      >
                        {selectedTreeNode.keywordAssignmentStatus === status ? '✓ ' : ''}
                        {status === 'not-started' ? 'Not Started' : status === 'in-progress' ? 'In Progress' : 'Complete'}
                      </button>
                    )
                  )}
                  {selectedTreeNode.keywordAssignmentStatus ? (
                    <button
                      type="button"
                      style={contextMenuItemStyle}
                      onClick={() => void handleSetAlbumKeywordAssignmentStatus(selectedTreeNode.id, null)}
                    >
                      Clear
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>
            <div style={contextMenuSubmenuContainerStyle}>
              {(() => {
                const canReview = canInAlbum('set-photo-state', selectedAlbumTreeAlbumNode?.writerUserIds ?? []);
                const reviewTitle = !can('set-photo-state')
                  ? 'Your role cannot set review state'
                  : !canReview
                  ? 'No write access to this album'
                  : 'Set review assignment status for this album';
                return (
                  <button
                    type="button"
                    style={canReview ? contextMenuSubmenuTriggerStyle : disabledContextMenuSubmenuTriggerStyle}
                    disabled={!canReview}
                    onClick={() => {
                      if (!canReview) return;
                      setAlbumTreeKeywordStatusSubmenuOpen(false);
                      setAlbumTreePeopleStatusSubmenuOpen(false);
                      setAlbumTreeReviewStatusSubmenuOpen((prev) => !prev);
                    }}
                    title={reviewTitle}
                  >
                    <span>Review State</span>
                    <span aria-hidden="true">&gt;</span>
                  </button>
                );
              })()}
              {albumTreeReviewStatusSubmenuOpen && selectedTreeNode ? (
                <div style={contextMenuSubmenuStyle}>
                  {(['not-started', 'in-progress', 'complete'] as AlbumReviewAssignmentStatus[]).map(
                    (status) => (
                      <button
                        key={status}
                        type="button"
                        style={contextMenuItemStyle}
                        onClick={() => void handleSetAlbumReviewAssignmentStatus(selectedTreeNode.id, status)}
                      >
                        {selectedTreeNode.reviewAssignmentStatus === status ? '✓ ' : ''}
                        {status === 'not-started' ? 'Not Started' : status === 'in-progress' ? 'In Progress' : 'Complete'}
                      </button>
                    )
                  )}
                  {selectedTreeNode.reviewAssignmentStatus ? (
                    <button
                      type="button"
                      style={contextMenuItemStyle}
                      onClick={() => void handleSetAlbumReviewAssignmentStatus(selectedTreeNode.id, null)}
                    >
                      Clear
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>
            <div style={contextMenuSubmenuContainerStyle}>
              {(() => {
                const canPeople = canInAlbum('people-face-review', selectedAlbumTreeAlbumNode?.writerUserIds ?? []);
                const peopleTitle = !can('people-face-review')
                  ? 'Your role cannot set people state'
                  : !canPeople
                  ? 'No write access to this album'
                  : 'Set people assignment status for this album';
                return (
                  <button
                    type="button"
                    style={canPeople ? contextMenuSubmenuTriggerStyle : disabledContextMenuSubmenuTriggerStyle}
                    disabled={!canPeople}
                    onClick={() => {
                      if (!canPeople) return;
                      setAlbumTreeKeywordStatusSubmenuOpen(false);
                      setAlbumTreeReviewStatusSubmenuOpen(false);
                      setAlbumTreePeopleStatusSubmenuOpen((prev) => !prev);
                    }}
                    title={peopleTitle}
                  >
                    <span>People State</span>
                    <span aria-hidden="true">&gt;</span>
                  </button>
                );
              })()}
              {albumTreePeopleStatusSubmenuOpen && selectedTreeNode ? (
                <div style={contextMenuSubmenuStyle}>
                  {(['not-started', 'in-progress', 'complete'] as AlbumPeopleAssignmentStatus[]).map(
                    (status) => (
                      <button
                        key={status}
                        type="button"
                        style={contextMenuItemStyle}
                        onClick={() => void handleSetAlbumPeopleAssignmentStatus(selectedTreeNode.id, status)}
                      >
                        {selectedTreeNode.peopleAssignmentStatus === status ? '✓ ' : ''}
                        {status === 'not-started' ? 'Not Started' : status === 'in-progress' ? 'In Progress' : 'Complete'}
                      </button>
                    )
                  )}
                  {selectedTreeNode.peopleAssignmentStatus ? (
                    <button
                      type="button"
                      style={contextMenuItemStyle}
                      onClick={() => void handleSetAlbumPeopleAssignmentStatus(selectedTreeNode.id, null)}
                    >
                      Clear
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>
            {user?.roleId === 'admin' && selectedAlbumTreeAlbumNode ? (
              <button
                type="button"
                style={contextMenuItemStyle}
                onClick={() => {
                  closeAlbumTreeContextMenu();
                  setManageWritersAlbum(selectedAlbumTreeAlbumNode);
                }}
              >
                Manage Writers…
              </button>
            ) : null}
            {(() => {
              const hasAlbumAccess = canInAlbum('set-photo-state', selectedAlbumTreeAlbumNode?.writerUserIds ?? []);
              const noAccessTitle = 'No write access to this album';
              return (
                <>
                  {selectedAlbumTreeAlbumNode ? (
                    <button
                      type="button"
                      style={hasAlbumAccess ? contextMenuItemStyle : disabledContextMenuItemStyle}
                      disabled={!hasAlbumAccess}
                      title={hasAlbumAccess ? undefined : noAccessTitle}
                      onClick={
                        hasAlbumAccess
                          ? () => { closeAlbumTreeContextMenu(); setDefaultLocationAlbum(selectedAlbumTreeAlbumNode); }
                          : undefined
                      }
                    >
                      Set Default Location…
                    </button>
                  ) : null}
                  {selectedAlbumTreeAlbumNode ? (
                    <button
                      type="button"
                      style={hasAlbumAccess ? contextMenuItemStyle : disabledContextMenuItemStyle}
                      disabled={!hasAlbumAccess}
                      title={hasAlbumAccess ? undefined : noAccessTitle}
                      onClick={
                        hasAlbumAccess
                          ? () => { closeAlbumTreeContextMenu(); setLocationDisplayAlbum(selectedAlbumTreeAlbumNode); }
                          : undefined
                      }
                    >
                      Location Display…
                    </button>
                  ) : null}
                  {selectedAlbumTreeAlbumNode ? (
                    <button
                      type="button"
                      style={hasAlbumAccess ? contextMenuItemStyle : disabledContextMenuItemStyle}
                      disabled={!hasAlbumAccess}
                      title={hasAlbumAccess ? undefined : noAccessTitle}
                      onClick={
                        hasAlbumAccess
                          ? () => { closeAlbumTreeContextMenu(); setFillMissingLocationsAlbum(selectedAlbumTreeAlbumNode); }
                          : undefined
                      }
                    >
                      Fill Missing Locations…
                    </button>
                  ) : null}
                  <button
                    type="button"
                    style={hasAlbumAccess ? contextMenuItemStyle : disabledContextMenuItemStyle}
                    disabled={!hasAlbumAccess}
                    title={hasAlbumAccess ? undefined : noAccessTitle}
                    onClick={hasAlbumAccess ? () => { closeAlbumTreeContextMenu(); void handleRenameSelectedTreeNode(); } : undefined}
                  >
                    Rename
                  </button>
                  <button
                    type="button"
                    style={hasAlbumAccess ? contextMenuItemStyle : disabledContextMenuItemStyle}
                    disabled={!hasAlbumAccess}
                    title={hasAlbumAccess ? undefined : noAccessTitle}
                    onClick={hasAlbumAccess ? () => { closeAlbumTreeContextMenu(); void handleDeleteSelectedTreeNode(); } : undefined}
                  >
                    Delete
                  </button>
                </>
              );
            })()}
          </>
        ) : null}
      </div>
    );
  }

  function renderAlbumTreePanel(): ReactElement | null {
    if (isSearchArea) {
      return null;
    }

    const title = isLibraryAlbumsMode
      ? `Albums (${checkedAlbumIds.length} checked)`
      : 'Albums';

    return (
      <section style={albumPanelSectionStyle}>
        <div style={albumPanelHeaderStyle}>
          <h2 style={sidePanelTitleStyle}>{title}</h2>
          <div style={albumPanelUtilityRowStyle}>
            <Tooltip title="Clear checked albums">
              <span>
                <button
                  type="button"
                  style={
                    checkedAlbumIds.length > 0
                      ? toolbarIconButtonStyle
                      : { ...toolbarIconButtonStyle, ...disabledToolbarActionButtonStyle }
                  }
                  onClick={clearCheckedAlbums}
                  disabled={checkedAlbumIds.length === 0}
                  aria-label="Clear checked albums"
                >
                  <DeselectIcon sx={{ fontSize: 18 }} />
                </button>
              </span>
            </Tooltip>
            <Tooltip title="Reveal checked albums">
              <span>
                <button
                  type="button"
                  style={
                    checkedAlbumIds.length > 0
                      ? toolbarIconButtonStyle
                      : { ...toolbarIconButtonStyle, ...disabledToolbarActionButtonStyle }
                  }
                  onClick={revealCheckedAlbums}
                  disabled={checkedAlbumIds.length === 0}
                  aria-label="Reveal checked albums"
                >
                  <VisibilityIcon sx={{ fontSize: 18 }} />
                </button>
              </span>
            </Tooltip>
            <Tooltip title="Collapse album tree">
              <span>
                <button
                  type="button"
                  style={
                    expandedGroupIds.length > 0
                      ? toolbarIconButtonStyle
                      : { ...toolbarIconButtonStyle, ...disabledToolbarActionButtonStyle }
                  }
                  onClick={collapseAllAlbumGroups}
                  disabled={expandedGroupIds.length === 0}
                  aria-label="Collapse album tree"
                >
                  <UnfoldLessIcon sx={{ fontSize: 18 }} />
                </button>
              </span>
            </Tooltip>
            {isLibraryArea ? (
              <Tooltip title={!can('create-albums') ? 'Your role cannot create albums' : 'Add top-level group'}>
                <span>
                  <button
                    type="button"
                    style={
                      (can('create-albums') && canCreateGroupNode)
                        ? toolbarIconButtonStyle
                        : { ...toolbarIconButtonStyle, ...disabledToolbarActionButtonStyle }
                    }
                    onClick={() => void handleCreateTopLevelGroup()}
                    disabled={!can('create-albums') || !canCreateGroupNode}
                    aria-label="Add top-level group"
                  >
                    <CreateNewFolderIcon sx={{ fontSize: 18 }} />
                  </button>
                </span>
              </Tooltip>
            ) : null}
          </div>
        </div>
        {albumTreeLoading ? <p>Loading albums...</p> : null}
        {albumTreeError ? <p>Failed to load album tree: {albumTreeError}</p> : null}
        {!albumTreeLoading
          ? renderAlbumTreeRows(checkedAlbumIds, toggleAlbumChecked, {
              scrollable: true,
              attachScrollRef: true
            })
          : null}
      </section>
    );
  }

  function renderVisibilityPanel(): ReactElement | null {
    if (isSearchArea) {
      return null;
    }

    return (
      <section style={sidePanelSectionStyle}>
        <div style={sidePanelHeaderStyle}>
          <h2 style={sidePanelTitleStyle}>Review State</h2>
          <button type="button" style={compareButtonStyle} onClick={clearFilters} disabled={!hasActiveFilters}>
            Reset
          </button>
        </div>
        <div style={photoStateSummaryListStyle}>
          {photoStateFilterOptions.map((option) => (
            <label key={option} style={photoStateSummaryRowStyle} title={`Show ${option}`}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <input
                  type="checkbox"
                  checked={currentAreaPhotoStates.includes(option)}
                  onChange={() => toggleCurrentAreaPhotoState(option)}
                />
                <span>{option}</span>
              </span>
              <span style={photoStateCountBadgeStyle}>{photoStateSummaryCounts.get(option) ?? 0}</span>
            </label>
          ))}
        </div>
      </section>
    );
  }

  function renderSearchFiltersPanel(): ReactElement | null {
    if (!isSearchArea) {
      return null;
    }

    return (
      <section style={{ ...sidePanelSectionStyle, borderBottom: 'none', paddingBottom: 0, marginBottom: 0 }}>
        <div style={searchStickyHeaderStyle}>
          <div style={sidePanelHeaderStyle}>
            <button
              type="button"
              style={hasPendingSearchChanges ? primarySearchButtonStyle : disabledToolbarActionButtonStyle}
              onClick={applyPendingSearchFilters}
              disabled={!hasPendingSearchChanges}
            >
              Search
            </button>
            <button
              type="button"
              style={compareButtonStyle}
              onClick={clearSearchFilters}
              disabled={!hasActiveSearchFilters && !hasAppliedSearch}
            >
              Reset
            </button>
          </div>
        </div>
        <div style={filterSubsectionStyle}>
          <h3 style={filterSubsectionTitleStyle}>Natural Language Search</h3>
          <div style={{ display: 'flex', gap: '6px', marginTop: '8px' }}>
            <input
              type="text"
              value={nlSearchQuery}
              onChange={(e) => setNlSearchQuery(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') void handleNaturalLanguageSearch(); }}
              placeholder='e.g. "photos of Ted at Point Reyes in 2022 I kept"'
              disabled={nlSearchLoading}
              style={{ flex: 1, minWidth: 0, fontSize: '13px', padding: '4px 6px' }}
            />
            <button
              type="button"
              style={nlSearchLoading ? disabledToolbarActionButtonStyle : compareButtonStyle}
              onClick={() => void handleNaturalLanguageSearch()}
              disabled={nlSearchLoading || !nlSearchQuery.trim()}
            >
              {nlSearchLoading ? '…' : 'Go'}
            </button>
          </div>
          {nlSearchError ? (
            <p style={{ margin: '4px 0 0', color: '#b00020', fontSize: '12px' }}>{nlSearchError}</p>
          ) : null}
        </div>
        <div style={filterSubsectionStyle}>
          <h3 style={filterSubsectionTitleStyle}>Smart Album</h3>
          {isSearchFromSmartAlbum && activeSmartAlbum ? (
            <div style={{ ...searchPeopleChipRowStyle, marginTop: '8px' }}>
              <div style={smartAlbumChipStyle}>
                {isActiveSmartAlbumView && !hasPendingSearchChanges
                  ? `Smart Album: ${activeSmartAlbum.label}`
                  : `Search from Smart Album: ${activeSmartAlbum.label}`}
              </div>
              {hasPendingSearchChanges ? (
                <span style={{ color: '#7a5c00', fontSize: '12px' }}>Pending changes</span>
              ) : hasDivergedSmartAlbumSearch ? (
                <span style={{ color: '#7a5c00', fontSize: '12px' }}>Filters diverged</span>
              ) : null}
              <button
                type="button"
                style={compareButtonStyle}
                onClick={clearSearchFilters}
              >
                Exit Smart Album
              </button>
            </div>
          ) : null}
          <div style={{ ...filterRowStyle, marginTop: '8px' }}>
            <label style={{ ...filterOptionLabelStyle, display: 'grid', gap: '4px', width: '100%' }}>
              Save current Search as
              <input
                type="text"
                value={smartAlbumSaveLabel}
                onChange={(event) => setSmartAlbumSaveLabel(event.target.value)}
                placeholder="Smart Album label"
                style={{ minWidth: 0 }}
              />
            </label>
          </div>
          <div style={filterRowStyle}>
            <button
              type="button"
              style={canSaveCurrentSearchAsSmartAlbum ? compareButtonStyle : disabledToolbarActionButtonStyle}
              disabled={!canSaveCurrentSearchAsSmartAlbum}
              onClick={() => void handleSaveCurrentSearchAsSmartAlbum()}
            >
              {smartAlbumSaveBusy ? 'Saving...' : 'Save as Smart Album'}
            </button>
          </div>
          {hasUnsupportedActiveSearchFiltersForSmartAlbums ? (
            <p style={{ margin: 0, color: '#666', fontSize: '12px' }}>
              {smartAlbumUnsupportedFiltersMessage}
            </p>
          ) : null}
          {smartAlbumSaveError ? (
            <p style={{ margin: 0, color: '#b00020', fontSize: '12px' }}>{smartAlbumSaveError}</p>
          ) : null}
          {smartAlbumSaveNotice ? (
            <p style={{ margin: 0, color: '#2f6f3e', fontSize: '12px' }}>{smartAlbumSaveNotice}</p>
          ) : null}
          {smartAlbumsLoading ? (
            <p style={{ margin: 0, color: '#666', fontSize: '12px' }}>Refreshing Smart Albums...</p>
          ) : null}
          {smartAlbumsError && smartAlbums.length === 0 ? (
            <p style={{ margin: 0, color: '#666', fontSize: '12px' }}>
              Failed to refresh Smart Albums: {smartAlbumsError}
            </p>
          ) : null}
        </div>
        <div style={filterSubsectionStyle}>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <h3 style={{ ...filterSubsectionTitleStyle, margin: 0 }}>Keywords</h3>
            <button
              type="button"
              style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', fontSize: '12px', color: '#666', padding: '2px 4px' }}
              onClick={() => setSearchKeywordsSectionCollapsed((v) => {
                const next = !v;
                localStorage.setItem('tdg-search-section-keywords-collapsed', String(next));
                return next;
              })}
            >
              {searchKeywordsSectionCollapsed ? '▸ Show' : '▾ Hide'}
            </button>
          </div>
          {!searchKeywordsSectionCollapsed ? (() => {
            const includeKeywords = searchKeywordInclude
              .map((c) => keywordsById.get(c.keywordId))
              .filter((k): k is Keyword => k !== undefined);
            const excludeKeywords = searchKeywordExclude
              .map((c) => keywordsById.get(c.keywordId))
              .filter((k): k is Keyword => k !== undefined);
            const conflictIds = new Set(
              searchKeywordInclude
                .map((c) => c.keywordId)
                .filter((id) => searchKeywordExclude.some((e) => e.keywordId === id))
            );
            const includeIds = new Set(searchKeywordInclude.map((c) => c.keywordId));
            const excludeIds = new Set(searchKeywordExclude.map((c) => c.keywordId));
            const availableForInclude = keywords.filter((k) => !includeIds.has(k.id));
            const availableForExclude = keywords.filter((k) => !excludeIds.has(k.id));

            return (
              <>
                {/* Include row */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ fontSize: '12px', fontWeight: 500, color: '#2d3748' }}>Include</span>
                  <div style={{ display: 'flex', borderRadius: '4px', overflow: 'hidden', border: '1px solid #c8c8c8', marginLeft: 'auto' }}>
                    {(['all', 'any'] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => setSearchKeywordIncludeMode(mode)}
                        style={{
                          padding: '2px 8px',
                          fontSize: '12px',
                          fontWeight: searchKeywordIncludeMode === mode ? 700 : 400,
                          backgroundColor: searchKeywordIncludeMode === mode ? '#dbeafe' : '#f9f9f9',
                          color: searchKeywordIncludeMode === mode ? '#1d4ed8' : '#555',
                          border: 'none',
                          cursor: 'pointer',
                          borderRight: mode === 'all' ? '1px solid #c8c8c8' : 'none'
                        }}
                      >
                        {mode === 'all' ? 'AND' : 'OR'}
                      </button>
                    ))}
                  </div>
                </div>
                <Autocomplete<Keyword, true, false, false>
                  multiple
                  options={availableForInclude}
                  value={includeKeywords}
                  onChange={(_event, value) => {
                    setSearchKeywordInclude((prev) =>
                      value.map((k) => {
                        const existing = prev.find((c) => c.keywordId === k.id);
                        return existing ?? { keywordId: k.id, includeDescendants: true };
                      })
                    );
                  }}
                  getOptionLabel={(option) => formatKeywordPathLabel(option, keywordsById)}
                  isOptionEqualToValue={(option, value) => option.id === value.id}
                  filterSelectedOptions
                  loading={keywordsLoading}
                  sx={{
                    '& .MuiAutocomplete-endAdornment': { top: '6px' },
                    '& .MuiInputBase-input': { fontSize: '13px' },
                  }}
                  renderTags={(tagValue, getTagProps) =>
                    tagValue.map((keyword, index) => {
                      const { key, ...tagProps } = getTagProps({ index });
                      const clause = searchKeywordInclude.find((c) => c.keywordId === keyword.id);
                      const desc = clause?.includeDescendants ?? false;
                      return (
                        <Chip
                          key={key}
                          {...tagProps}
                          size="small"
                          label={
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                              {keyword.label}
                              {desc ? (
                                <span style={{ fontSize: '9px', fontWeight: 700, padding: '0 3px', borderRadius: '3px', lineHeight: '14px', background: '#dbeafe', color: '#1d4ed8' }}>
                                  +desc
                                </span>
                              ) : null}
                            </span>
                          }
                          title={`${formatKeywordPathLabel(keyword, keywordsById)}${desc ? ' — includes descendants' : ' — keyword only'}\nClick to toggle descendant matching`}
                          onClick={() => {
                            setSearchKeywordInclude((prev) =>
                              prev.map((c) =>
                                c.keywordId === keyword.id ? { ...c, includeDescendants: !c.includeDescendants } : c
                              )
                            );
                          }}
                        />
                      );
                    })
                  }
                  renderOption={(props, option) => {
                    const { key, ...rest } = props as React.HTMLAttributes<HTMLLIElement> & { key?: React.Key };
                    const pathLabels = getKeywordPathLabels(option, keywordsById);
                    const leafName = pathLabels[pathLabels.length - 1] ?? option.label;
                    const parentPath = pathLabels.slice(0, -1).join(' / ');
                    return (
                      <li key={key} {...rest}>
                        <div style={{ lineHeight: 1.35 }}>
                          {parentPath ? <div style={{ fontSize: '12px', color: '#aaa' }}>{parentPath}</div> : null}
                          <div style={{ fontSize: '13px' }}>{leafName}</div>
                        </div>
                      </li>
                    );
                  }}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      size="small"
                      placeholder={includeKeywords.length === 0 ? 'Add keywords to include' : ''}
                      error={Boolean(keywordsError)}
                    />
                  )}
                />

                {/* Exclude row */}
                <span style={{ fontSize: '12px', fontWeight: 500, color: '#2d3748', display: 'block', marginTop: '6px' }}>Exclude</span>
                <Autocomplete<Keyword, true, false, false>
                  multiple
                  options={availableForExclude}
                  value={excludeKeywords}
                  onChange={(_event, value) => {
                    setSearchKeywordExclude((prev) =>
                      value.map((k) => {
                        const existing = prev.find((c) => c.keywordId === k.id);
                        return existing ?? { keywordId: k.id, includeDescendants: true };
                      })
                    );
                  }}
                  getOptionLabel={(option) => formatKeywordPathLabel(option, keywordsById)}
                  isOptionEqualToValue={(option, value) => option.id === value.id}
                  filterSelectedOptions
                  loading={keywordsLoading}
                  sx={{
                    '& .MuiAutocomplete-endAdornment': { top: '6px' },
                    '& .MuiInputBase-input': { fontSize: '13px' },
                  }}
                  renderTags={(tagValue, getTagProps) =>
                    tagValue.map((keyword, index) => {
                      const { key, ...tagProps } = getTagProps({ index });
                      const clause = searchKeywordExclude.find((c) => c.keywordId === keyword.id);
                      const desc = clause?.includeDescendants ?? false;
                      return (
                        <Chip
                          key={key}
                          {...tagProps}
                          size="small"
                          label={
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                              {keyword.label}
                              {desc ? (
                                <span style={{ fontSize: '9px', fontWeight: 700, padding: '0 3px', borderRadius: '3px', lineHeight: '14px', background: '#fde8e8', color: '#b91c1c' }}>
                                  +desc
                                </span>
                              ) : null}
                            </span>
                          }
                          title={`${formatKeywordPathLabel(keyword, keywordsById)}${desc ? ' — excludes descendants' : ' — keyword only'}\nClick to toggle descendant matching`}
                          onClick={() => {
                            setSearchKeywordExclude((prev) =>
                              prev.map((c) =>
                                c.keywordId === keyword.id ? { ...c, includeDescendants: !c.includeDescendants } : c
                              )
                            );
                          }}
                        />
                      );
                    })
                  }
                  renderOption={(props, option) => {
                    const { key, ...rest } = props as React.HTMLAttributes<HTMLLIElement> & { key?: React.Key };
                    const pathLabels = getKeywordPathLabels(option, keywordsById);
                    const leafName = pathLabels[pathLabels.length - 1] ?? option.label;
                    const parentPath = pathLabels.slice(0, -1).join(' / ');
                    return (
                      <li key={key} {...rest}>
                        <div style={{ lineHeight: 1.35 }}>
                          {parentPath ? <div style={{ fontSize: '12px', color: '#aaa' }}>{parentPath}</div> : null}
                          <div style={{ fontSize: '13px' }}>{leafName}</div>
                        </div>
                      </li>
                    );
                  }}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      size="small"
                      placeholder={excludeKeywords.length === 0 ? 'Add keywords to exclude' : ''}
                    />
                  )}
                />

                {/* Conflict warning */}
                {conflictIds.size > 0 ? (
                  <p style={{ margin: 0, fontSize: '12px', color: '#a12622' }}>
                    A keyword is both included and excluded. Exclude takes precedence.
                  </p>
                ) : null}
                <div style={{ ...filterRowStyle, marginTop: '4px' }}>
                  <label style={filterOptionLabelStyle}>
                    <input
                      type="checkbox"
                      checked={searchHasKeywords}
                      onChange={(event) => setSearchHasKeywords(event.target.checked)}
                    />
                    Has keywords
                  </label>
                </div>
              </>
            );
          })() : null}
        </div>
        <div style={filterSubsectionStyle}>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <h3 style={{ ...filterSubsectionTitleStyle, margin: 0 }}>People</h3>
            <button
              type="button"
              style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', fontSize: '12px', color: '#666', padding: '2px 4px' }}
              onClick={() => setSearchPeopleSectionCollapsed((v) => {
                const next = !v;
                localStorage.setItem('tdg-search-section-people-collapsed', String(next));
                return next;
              })}
            >
              {searchPeopleSectionCollapsed ? '▸ Show' : '▾ Hide'}
            </button>
          </div>
          {!searchPeopleSectionCollapsed ? (() => {
            const includeIds = new Set(searchPeopleIds);
            const excludeIds = new Set(searchExcludedPeopleIds);
            const conflictIds = new Set(searchPeopleIds.filter((id) => excludeIds.has(id)));
            const availableForInclude = availableSearchPeopleOptions.filter((p) => !includeIds.has(p.id));
            const availableForExclude = availableSearchPeopleOptions.filter((p) => !excludeIds.has(p.id));

            return (
              <>
                {/* Include row */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ fontSize: '12px', fontWeight: 500, color: '#2d3748' }}>Include</span>
                  <div style={{ display: 'flex', borderRadius: '4px', overflow: 'hidden', border: '1px solid #c8c8c8', marginLeft: 'auto' }}>
                    {(['Any', 'All'] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => setSearchPeopleMatchMode(mode)}
                        style={{
                          padding: '2px 8px',
                          fontSize: '12px',
                          fontWeight: searchPeopleMatchMode === mode ? 700 : 400,
                          backgroundColor: searchPeopleMatchMode === mode ? '#dbeafe' : '#f9f9f9',
                          color: searchPeopleMatchMode === mode ? '#1d4ed8' : '#555',
                          border: 'none',
                          cursor: 'pointer',
                          borderRight: mode === 'Any' ? '1px solid #c8c8c8' : 'none'
                        }}
                      >
                        {mode === 'Any' ? 'OR' : 'AND'}
                      </button>
                    ))}
                  </div>
                </div>
                <Autocomplete<Person, true, false, false>
                  multiple
                  options={availableForInclude}
                  value={selectedSearchPeople}
                  onChange={(_event, value) => {
                    setSearchHasNoPeople(false);
                    setSearchPeopleIds(value.map((p) => p.id));
                  }}
                  getOptionLabel={(option) => option.displayName}
                  isOptionEqualToValue={(option, value) => option.id === value.id}
                  filterSelectedOptions
                  loading={searchPeopleLoading}
                  sx={{
                    '& .MuiAutocomplete-endAdornment': { top: '6px' },
                    '& .MuiInputBase-input': { fontSize: '13px' },
                  }}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      size="small"
                      placeholder={selectedSearchPeople.length === 0 ? 'Add people to include' : ''}
                      error={Boolean(searchPeopleError)}
                    />
                  )}
                />

                {/* Exclude row */}
                <span style={{ fontSize: '12px', fontWeight: 500, color: '#2d3748', display: 'block', marginTop: '6px' }}>Exclude</span>
                <Autocomplete<Person, true, false, false>
                  multiple
                  options={availableForExclude}
                  value={selectedExcludedPeople}
                  onChange={(_event, value) => {
                    setSearchExcludedPeopleIds(value.map((p) => p.id));
                  }}
                  getOptionLabel={(option) => option.displayName}
                  isOptionEqualToValue={(option, value) => option.id === value.id}
                  filterSelectedOptions
                  loading={searchPeopleLoading}
                  sx={{
                    '& .MuiAutocomplete-endAdornment': { top: '6px' },
                    '& .MuiInputBase-input': { fontSize: '13px' },
                  }}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      size="small"
                      placeholder={selectedExcludedPeople.length === 0 ? 'Add people to exclude' : ''}
                    />
                  )}
                />

                {/* Conflict warning */}
                {conflictIds.size > 0 ? (
                  <p style={{ margin: 0, fontSize: '12px', color: '#a12622' }}>
                    A person is both included and excluded. Exclude takes precedence.
                  </p>
                ) : null}

                {/* Extra filters */}
                <div style={{ ...filterRowStyle, marginTop: 0 }}>
                  <label style={filterOptionLabelStyle}>
                    <input
                      type="checkbox"
                      checked={searchHasConfirmedPeople}
                      onChange={(event) => {
                        const nextChecked = event.target.checked;
                        setSearchHasConfirmedPeople(nextChecked);
                        if (nextChecked) {
                          setSearchHasNoPeople(false);
                        }
                      }}
                    />
                    Has confirmed people
                  </label>
                </div>
                <div style={{ ...filterRowStyle, marginTop: 0 }}>
                  <label style={filterOptionLabelStyle}>
                    <input
                      type="checkbox"
                      checked={searchHasNoPeople}
                      onChange={(event) => {
                        const nextChecked = event.target.checked;
                        setSearchHasNoPeople(nextChecked);
                        if (nextChecked) {
                          setSearchHasConfirmedPeople(false);
                          setSearchPeopleIds([]);
                        }
                      }}
                    />
                    Has no confirmed people
                  </label>
                </div>
                <div style={{ ...filterRowStyle, marginTop: 0 }}>
                  <label style={filterOptionLabelStyle}>
                    <input
                      type="checkbox"
                      checked={searchHasReviewableFaces}
                      onChange={(event) => setSearchHasReviewableFaces(event.target.checked)}
                    />
                    Has reviewable faces
                  </label>
                </div>
              </>
            );
          })() : null}
        </div>
        <div style={filterSubsectionStyle}>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <h3 style={{ ...filterSubsectionTitleStyle, margin: 0 }}>Date Range</h3>
            <button
              type="button"
              style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', fontSize: '12px', color: '#666', padding: '2px 4px' }}
              onClick={() => setSearchDateRangeSectionCollapsed((v) => {
                const next = !v;
                localStorage.setItem('tdg-search-section-date-range-collapsed', String(next));
                return next;
              })}
            >
              {searchDateRangeSectionCollapsed ? '▸ Show' : '▾ Hide'}
            </button>
          </div>
          {!searchDateRangeSectionCollapsed ? <><div style={{ display: 'grid', gap: '4px', marginTop: '6px' }}>
            <label style={{ display: 'grid', gridTemplateColumns: '36px 1fr', alignItems: 'center', gap: '4px', fontSize: '12px' }}>
              From
              <input
                type="date"
                value={searchCaptureDateFrom}
                disabled={searchCaptureDateAvailability === 'undatedOnly'}
                onChange={(event) => setSearchCaptureDateFrom(event.target.value)}
              />
            </label>
            <label style={{ display: 'grid', gridTemplateColumns: '36px 1fr', alignItems: 'center', gap: '4px', fontSize: '12px' }}>
              To
              <input
                type="date"
                value={searchCaptureDateTo}
                disabled={searchCaptureDateAvailability === 'undatedOnly'}
                onChange={(event) => setSearchCaptureDateTo(event.target.value)}
              />
            </label>
            {(searchCaptureDateFrom || searchCaptureDateTo) && (
              <button
                onClick={() => {
                  setSearchCaptureDateFrom('');
                  setSearchCaptureDateTo('');
                }}
                style={{ justifySelf: 'start', fontSize: '12px', padding: '2px 6px', cursor: 'pointer', marginTop: '2px' }}
                title="Clear date range"
              >
                Clear
              </button>
            )}
          </div>
          <div style={filterRowStyle}>
            <label style={filterOptionLabelStyle}>
              Date availability
              <select
                value={searchCaptureDateAvailability}
                onChange={(event) =>
                  setSearchCaptureDateAvailability(
                    event.target.value as SearchCaptureDateAvailabilityMode
                  )
                }
                style={compactSelectStyle}
              >
                <option value="datedOnly">Normal</option>
                <option value="datedOrUndated">Include assets with no date</option>
                <option value="undatedOnly">Only assets with no date</option>
              </select>
            </label>
          </div></> : null}
        </div>
        <div style={filterSubsectionStyle}>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <h3 style={{ ...filterSubsectionTitleStyle, margin: 0 }}>Photo State</h3>
            <button
              type="button"
              style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', fontSize: '12px', color: '#666', padding: '2px 4px' }}
              onClick={() => setSearchPhotoStateSectionCollapsed((v) => {
                const next = !v;
                localStorage.setItem('tdg-search-section-photo-state-collapsed', String(next));
                return next;
              })}
            >
              {searchPhotoStateSectionCollapsed ? '▸ Show' : '▾ Hide'}
            </button>
          </div>
          {!searchPhotoStateSectionCollapsed ? <div style={filterRowStyle}>
            <div style={filterGroupStyle}>
              {photoStateFilterOptions.map((option) => (
                <label key={option} style={filterOptionLabelStyle}>
                  <input
                    type="checkbox"
                    checked={searchPhotoStates.includes(option)}
                    onChange={() => toggleSearchPhotoState(option)}
                  />
                  {option}
                </label>
              ))}
            </div>
          </div> : null}
        </div>
        <div style={filterSubsectionStyle}>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <h3 style={{ ...filterSubsectionTitleStyle, margin: 0 }}>File Name</h3>
            <button
              type="button"
              style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', fontSize: '12px', color: '#666', padding: '2px 4px' }}
              onClick={() => setSearchFileNameSectionCollapsed((v) => {
                const next = !v;
                localStorage.setItem('tdg-search-section-file-name-collapsed', String(next));
                return next;
              })}
            >
              {searchFileNameSectionCollapsed ? '▸ Show' : '▾ Hide'}
            </button>
          </div>
          {!searchFileNameSectionCollapsed ? <div style={filterRowStyle}>
            <label style={{ ...filterOptionLabelStyle, display: 'grid', gap: '4px', width: '100%' }}>
              Pattern
              <input
                type="text"
                value={searchFilenamePattern}
                onChange={(event) => setSearchFilenamePattern(event.target.value)}
                placeholder="Regex, e.g. 429|182 to match either"
                style={{ minWidth: 0 }}
              />
            </label>
          </div> : null}
        </div>
        <div style={filterSubsectionStyle}>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <h3 style={{ ...filterSubsectionTitleStyle, margin: 0 }}>
              Albums{searchAlbumIds.length > 0 ? ` (${searchAlbumIds.length})` : ''}
            </h3>
            <button
              type="button"
              style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', fontSize: '12px', color: '#666', padding: '2px 4px' }}
              onClick={() => setSearchAlbumsSectionCollapsed((v) => {
                const next = !v;
                localStorage.setItem('tdg-search-section-albums-collapsed', String(next));
                return next;
              })}
            >
              {searchAlbumsSectionCollapsed ? '▸ Show' : '▾ Hide'}
            </button>
          </div>
          {!searchAlbumsSectionCollapsed ? (
            <>
              {albumTreeLoading ? <p style={{ margin: 0, color: '#666', fontSize: '12px' }}>Loading albums...</p> : null}
              {albumTreeError ? <p style={{ margin: 0, color: '#666', fontSize: '12px' }}>Failed to load album tree: {albumTreeError}</p> : null}
              {!albumTreeLoading ? renderAlbumTreeRows(searchAlbumIds, toggleSearchAlbum) : null}
            </>
          ) : null}
        </div>
        <div style={filterSubsectionStyle}>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <h3 style={{ ...filterSubsectionTitleStyle, margin: 0 }}>
              GROUPS{searchGroupIds.length > 0 ? ` (${searchGroupIds.length} selected)` : ''}
            </h3>
            <button
              type="button"
              style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', fontSize: '12px', color: '#666', padding: '2px 4px' }}
              onClick={() => setSearchGroupsSectionCollapsed((v) => {
                const next = !v;
                localStorage.setItem('tdg-search-section-groups-collapsed', String(next));
                return next;
              })}
            >
              {searchGroupsSectionCollapsed ? '▸ Show' : '▾ Hide'}
            </button>
          </div>
          {!searchGroupsSectionCollapsed ? (
            <>
              {albumTreeLoading ? <p style={{ margin: 0, color: '#666', fontSize: '12px' }}>Loading groups...</p> : null}
              {albumTreeError ? <p style={{ margin: 0, color: '#666', fontSize: '12px' }}>Failed to load album tree: {albumTreeError}</p> : null}
              {!albumTreeLoading ? renderSearchGroupTreeRows() : null}
            </>
          ) : null}
        </div>
        <div style={filterSubsectionStyle}>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <h3 style={{ ...filterSubsectionTitleStyle, margin: 0 }}>Edit Queue</h3>
            <button
              type="button"
              style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', fontSize: '12px', color: '#666', padding: '2px 4px' }}
              onClick={() => setSearchEditQueueSectionCollapsed((v) => {
                const next = !v;
                localStorage.setItem('tdg-search-section-edit-queue-collapsed', String(next));
                return next;
              })}
            >
              {searchEditQueueSectionCollapsed ? '▸ Show' : '▾ Hide'}
            </button>
          </div>
          {!searchEditQueueSectionCollapsed ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '6px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '12px', fontWeight: 500, color: '#2d3748' }}>Match</span>
                <div style={{ display: 'flex', borderRadius: '4px', overflow: 'hidden', border: '1px solid #c8c8c8', marginLeft: 'auto' }}>
                  {(['and', 'or'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => setSearchEditQueueMatchMode(mode)}
                      style={{
                        padding: '2px 8px',
                        fontSize: '12px',
                        fontWeight: searchEditQueueMatchMode === mode ? 700 : 400,
                        backgroundColor: searchEditQueueMatchMode === mode ? '#dbeafe' : '#f9f9f9',
                        color: searchEditQueueMatchMode === mode ? '#1d4ed8' : '#555',
                        border: 'none',
                        cursor: 'pointer',
                        borderRight: mode === 'and' ? '1px solid #c8c8c8' : 'none'
                      }}
                    >
                      {mode === 'and' ? 'AND' : 'OR'}
                    </button>
                  ))}
                </div>
              </div>
              {(
                [
                  { key: 'isManuallyEditedImport', label: 'Is manually edited import', value: searchIsManuallyEditedImport, setValue: setSearchIsManuallyEditedImport },
                  { key: 'isAiEditedImport', label: 'Is AI edited import', value: searchIsAiEditedImport, setValue: setSearchIsAiEditedImport },
                  { key: 'hasManuallyEditedVersion', label: 'Has manually edited version', value: searchHasManuallyEditedVersion, setValue: setSearchHasManuallyEditedVersion },
                  { key: 'hasAiEditedVersion', label: 'Has AI edited version', value: searchHasAiEditedVersion, setValue: setSearchHasAiEditedVersion },
                  { key: 'inEditQueue', label: 'In edit queue', value: searchInEditQueue, setValue: setSearchInEditQueue },
                ] as const
              ).map((row) => (
                <div key={row.key} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '12px', color: '#1f2937', flex: '1 1 auto', minWidth: 0 }}>{row.label}</span>
                  <div style={{ display: 'flex', flexShrink: 0, borderRadius: '4px', overflow: 'hidden', border: '1px solid #c8c8c8', marginLeft: 'auto' }}>
                    {(['any', 'yes', 'no'] as const).map((state, idx) => (
                      <button
                        key={state}
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => row.setValue(state)}
                        style={{
                          padding: '2px 8px',
                          fontSize: '12px',
                          fontWeight: row.value === state ? 700 : 400,
                          backgroundColor: row.value === state ? '#dbeafe' : '#f9f9f9',
                          color: row.value === state ? '#1d4ed8' : '#555',
                          border: 'none',
                          cursor: 'pointer',
                          borderRight: idx < 2 ? '1px solid #c8c8c8' : 'none'
                        }}
                      >
                        {state === 'any' ? 'Any' : state === 'yes' ? 'Yes' : 'No'}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </div>
        <div style={filterSubsectionStyle}>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <h3 style={{ ...filterSubsectionTitleStyle, margin: 0 }}>Rating</h3>
            <button
              type="button"
              style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', fontSize: '12px', color: '#666', padding: '2px 4px' }}
              onClick={() => setSearchRatingSectionCollapsed((v) => {
                const next = !v;
                localStorage.setItem('tdg-search-section-rating-collapsed', String(next));
                return next;
              })}
            >
              {searchRatingSectionCollapsed ? '▸ Show' : '▾ Hide'}
            </button>
          </div>
          {!searchRatingSectionCollapsed ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '6px' }}>
              <span style={{ fontSize: '12px', color: '#1f2937' }}>At least</span>
              <StarRatingControl value={searchRatingMin} onChange={setSearchRatingMin} size="small" />
              {searchRatingMin > 0 ? (
                <button
                  type="button"
                  style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', fontSize: '12px', color: '#666', padding: '2px 4px' }}
                  onClick={() => setSearchRatingMin(0)}
                >
                  Clear
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
        <div style={filterSubsectionStyle}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <h3 style={{ ...filterSubsectionTitleStyle, margin: 0 }}>RAW File</h3>
            <select
              aria-label="RAW File"
              value={searchNef}
              onChange={(e) => setSearchNef(parseNefFilter(e.target.value))}
              title="Find photos by their Nikon RAW (NEF) file, whether imported or attached"
              style={{ marginLeft: 'auto', fontSize: '12px', padding: '3px 4px', minWidth: 0 }}
            >
              {nefFilterOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div style={filterSubsectionStyle}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <h3 style={{ ...filterSubsectionTitleStyle, margin: 0 }}>PhotoBridge</h3>
            <select
              aria-label="PhotoBridge"
              value={searchPhotoBridge}
              onChange={(e) => setSearchPhotoBridge(parsePhotoBridgeFilter(e.target.value))}
              title="Find photos by whether they were edited with PhotoBridge (ChatGPT)"
              style={{ marginLeft: 'auto', fontSize: '12px', padding: '3px 4px', minWidth: 0 }}
            >
              {photoBridgeFilterOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          {searchPhotoBridge !== 'any' && photoBridgeBadges.status !== 'loaded' ? (
            <div role="status" style={{ marginTop: '6px', fontSize: '12px', color: photoBridgeBadges.status === 'failed' ? '#b00020' : '#6b7280' }}>
              {photoBridgeBadges.status === 'failed'
                ? 'Couldn’t find out which photos were edited, so this search finds none. Switch to another window and back to try again.'
                : 'Finding out which photos were edited…'}
            </div>
          ) : null}
        </div>
        <div style={filterSubsectionStyle}>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <h3 style={{ ...filterSubsectionTitleStyle, margin: 0 }}>Location</h3>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '6px' }}>
            <input
              type="text"
              value={searchLocationQuery}
              onChange={(e) => setSearchLocationQuery(e.target.value)}
              placeholder="e.g. Downieville, CA"
              style={{
                flex: '1 1 auto',
                minWidth: 0,
                padding: '4px 8px',
                fontSize: '12px',
                border: '1px solid #c8c8c8',
                borderRadius: '4px'
              }}
            />
            {searchLocationQuery ? (
              <button
                type="button"
                style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '12px', color: '#666', padding: '2px 4px' }}
                onClick={() => setSearchLocationQuery('')}
              >
                Clear
              </button>
            ) : null}
          </div>
        </div>
      </section>
    );
  }

  function renderTimelineNavigationPanel(): ReactElement | null {
    if (!isTimelineGridMode) {
      return null;
    }

    return (
      <section style={sidePanelSectionStyle}>
        <div style={sidePanelHeaderStyle}>
          <h2 style={sidePanelTitleStyle}>Timeline</h2>
        </div>
	          {timelineNavigationYears.map((year) => {
	          const isExpanded = timelineNavExpandedYearKeys.includes(year.key);
          return (
            <section key={year.key} style={{ marginTop: '6px' }}>
              <div style={timelineYearHeaderStyle}>
	                <button
	                  type="button"
	                  style={compareButtonStyle}
	                  data-selected={isExpanded ? 'true' : undefined}
	                  onClick={() => toggleTimelineYearExpanded(year.key)}
	                >
                  {isExpanded ? '▾' : '▸'}
                </button>
                <strong>{year.label}</strong>
              </div>
              {isExpanded
                ? year.months.map((month) => (
	                    <button
	                      key={month.key}
	                      type="button"
	                      style={
	                        activeTimelineMonthKey === month.key
	                          ? activeTimelineMonthButtonStyle
	                          : timelineMonthButtonStyle
	                      }
	                      data-selected={activeTimelineMonthKey === month.key ? 'true' : undefined}
	                      onClick={() => handleJumpToTimelineMonth(month.key)}
	                    >
                      {month.label} ({month.assetCount})
                    </button>
                  ))
                : null}
            </section>
          );
        })}
      </section>
    );
  }

  const toolbarBrowseMode = isLibraryArea ? libraryBrowseMode : null;

  function renderLeftPanel(): ReactElement | null {
    if (!leftPanelVisible) {
      return null;
    }

    return (
      <aside style={isAlbumsMode ? leftPanelStyle : sidePanelStyle}>
        {isLibraryArea ? (
          <>
            {showVisibilityPanel ? renderVisibilityPanel() : null}
            {isTimelineGridMode ? renderTimelineNavigationPanel() : null}
            {isLibraryAlbumsMode ? renderAlbumTreePanel() : null}
          </>
        ) : null}
        {isSearchArea ? renderSearchFiltersPanel() : null}
      </aside>
    );
  }

  function renderRightPanel(): ReactElement | null {
    if (!showDetailsPanels || immersiveOpen || slideshowActive || surveyOpen) {
      return null;
    }

    return (
      <aside style={rightPanelStyle}>
        <section style={sidePanelSectionStyle}>
          <div style={sidePanelHeaderStyle}>
            <h2 style={sidePanelTitleStyle}>Inspector</h2>
            <button
              type="button"
              style={compareButtonStyle}
              onClick={() => setDetailsPanelsVisible(false)}
              title="Hide inspector"
            >
              Hide
            </button>
          </div>
          <AssetDetailPanel
            asset={selectedAsset}
          />
          <AssetDetailsPanel
            asset={selectedAssetForDetails}
            albumLabels={selectedAssetAlbumLabels}
            albumOrderingModeLabel={selectedAssetAlbumOrderingModeLabel}
            resolvedLocation={selectedAssetResolvedLocation}
            inheritedAlbumLocation={selectedAssetInheritedAlbumLocation}
            locationSuggestion={
              selectedAssetLocationSuggestion
                ? {
                    label:
                      formatLocationForDisplay(
                        selectedAssetLocationSuggestion,
                        selectedAssetResolvedLocation?.mode ?? globalLocationDisplayMode
                      ) ?? '—',
                    sourceFilename: selectedAssetLocationSuggestion.sourceFilename,
                    minutesApart: selectedAssetLocationSuggestion.minutesApart
                  }
                : null
            }
            onApplyLocationSuggestion={selectedAssetLocationSuggestion ? () => void handleApplyLocationSuggestion() : undefined}
            onDismissLocationSuggestion={selectedAssetLocationSuggestion ? handleDismissLocationSuggestion : undefined}
            onSetLocation={
              (isLibraryArea || isSearchArea) && selectedAssetIds.length === 1 && selectedAsset
                ? handleOpenSetLocationDialog
                : undefined
            }
            onEditCaptureDate={
              (isLibraryArea || isSearchArea) && selectedAssetIds.length === 1 && selectedAsset && canInAlbum('set-photo-state', focusedAlbumWriterIds)
                ? handleOpenSetCaptureDateDialog
                : undefined
            }
            onReimportAsset={can('maintenance') ? () => void handleReimportSelectedAsset() : undefined}
            onSlideDisplayReplaced={can('import') ? handleSlideDisplayReplaced : undefined}
            selectedSlides={selectedSlides}
            selectedCount={selectedAssetIds.length}
            onRebuildDerivedFiles={can('maintenance') ? () => void handleRebuildDerivedFilesForSelectedAsset() : undefined}
            onShowInAlbum={
              isSearchArea && selectedAssetIds.length === 1 && selectedAsset
                ? (selectedAsset.albumIds?.length ?? 0) > 0
                  ? handleShowSelectedAssetInAlbum
                  : null
                : undefined
            }
            assetOperationBusy={assetMaintenanceBusy !== null}
            assetOperationMessage={assetMaintenanceMessage}
            assetOperationError={assetMaintenanceError}
            peopleStatus={
              (isLibraryArea || isSearchArea) && selectedAssetIds.length === 1 && selectedAsset
                ? {
                    detectionsCount: selectedAssetPeopleStatus?.detections.length ?? 0,
                    reviewableCount:
                      selectedAssetPeopleStatus?.detections.filter((detection) =>
                        detection.matchStatus === 'unmatched' ||
                        detection.matchStatus === 'suggested' ||
                        detection.matchStatus === 'autoMatched'
                      ).length ?? 0,
                    people: selectedAssetPeopleStatus?.people ?? selectedAsset.people ?? [],
                    recognitionRanAt: selectedAssetPeopleStatus?.peopleRecognitionRanAt ?? null,
                    recognitionBusy: peopleRecognitionBusy,
                    loading: selectedAssetPeopleStatusLoading,
                    errorMessage: selectedAssetPeopleStatusError,
                    ...(canInAlbum('people-face-review', focusedAlbumWriterIds) ? {
                      onOpenReview: handleOpenAssetPeopleReviewDialog,
                    } : {}),
                    ...(isLibraryArea && canInAlbum('people-face-review', focusedAlbumWriterIds) ? {
                      onRunRecognition: handleRunPeopleRecognitionForSelectedAssets
                    } : {})
                  }
                : null
            }
            onAddManualPerson={
              (isLibraryArea || isSearchArea) && selectedAssetIds.length === 1 && selectedAsset && canInAlbum('people-face-review', focusedAlbumWriterIds)
                ? handleAddManualPersonTag
                : undefined
            }
            onRemoveManualPerson={
              (isLibraryArea || isSearchArea) && selectedAssetIds.length === 1 && selectedAsset && canInAlbum('people-face-review', focusedAlbumWriterIds)
                ? handleRemoveManualPersonTag
                : undefined
            }
            bulkPersonTag={
              isLibraryArea && selectedAssetIds.length > 1 && canInAlbum('people-face-review', focusedAlbumWriterIds)
                ? {
                    count: selectedAssetIds.length,
                    onTag: handleAddManualPersonTagToAll,
                    commonPeople: (() => {
                      const selectedAssets = assets.filter((a) => selectedAssetIds.includes(a.id));
                      if (selectedAssets.length === 0) return [];
                      const firstPeople = selectedAssets[0]?.people ?? [];
                      return firstPeople.filter((p) =>
                        selectedAssets.every((a) => (a.people ?? []).some((ap) => ap.personId === p.personId))
                      );
                    })()
                  }
                : undefined
            }
            keywordsSlot={
              <AssetKeywordsPanel
                embedded
                selectedAssetCount={selectedAssetsForKeywordEditing.length}
                displayedKeywords={displayedKeywordsForSelection}
                allKeywords={keywords}
                recentKeywords={recentKeywords}
                keywordsLoading={keywordsLoading}
                keywordsError={keywordsError}
                updateBusy={keywordUpdateBusy}
                keywordAssignmentStatus={sharedKeywordAssignmentStatus}
                onAddKeywords={can('keyword-management') ? handleAddKeywordsToSelectedAssets : undefined}
                onRemoveKeyword={can('keyword-management') ? handleRemoveKeywordFromSelectedAssets : undefined}
                onSetKeywordAssignmentStatus={can('keyword-management') ? handleSetAssetKeywordAssignmentStatus : undefined}
              />
            }
            editQueueEntry={
              selectedAsset
                ? (editQueueEntries.find((e) => e.assetId === selectedAsset.id) ?? null)
                : null
            }
            onSaveEditNote={
              selectedAsset
                ? async (note) => handleSaveEditQueueNote(selectedAsset.id, note)
                : undefined
            }
            onChangeEditMethod={
              selectedAsset
                ? async (method) => handleChangeAssetEditMethod(selectedAsset.id, method)
                : undefined
            }
            onChangeRating={
              selectedAsset
                ? async (rating) => handleChangeAssetRating(selectedAsset.id, rating)
                : undefined
            }
          />
        </section>
      </aside>
    );
  }

  return (
    <div style={pageStyle} className="tdg-app">
      <style>{controlStateStyles}</style>
      <div style={topBarsStackStyle}>
        <div style={topBarStyle}>
          {/* ── Scrollable middle section ── */}
          <div style={toolbarScrollContainerStyle}>
          {/* Title */}
          <div style={toolbarGroupStyle}>
            <strong style={toolbarTitleStyle}>Tedography</strong>
          </div>

          {/* Selection count + Clear / Done */}
          {hasSelectedAssets ? (
            <div style={toolbarGroupStyle}>
              <span style={{ fontSize: '12px', color: '#444', whiteSpace: 'nowrap' }}>
                {selectionCount} selected
              </span>
              {touchSelectionMode ? (
                <button
                  type="button"
                  style={{ ...toolbarButtonStyle, marginLeft: '4px' }}
                  onClick={() => {
                    setSelectedAssetIds(visibleAssets.map((a) => a.id));
                    setSelectedAssetId(visibleAssets[0]?.id ?? null);
                  }}
                >
                  All
                </button>
              ) : null}
              <button
                type="button"
                style={{ ...toolbarButtonStyle, marginLeft: '4px' }}
                onClick={() => clearSelection()}
              >
                Clear
              </button>
              {touchSelectionMode ? (
                <button
                  type="button"
                  style={{ ...toolbarButtonStyle, marginLeft: '4px', fontWeight: 600, color: '#1f6feb' }}
                  onClick={() => { clearSelection(); setTouchSelectionMode(false); }}
                >
                  Done
                </button>
              ) : null}
            </div>
          ) : null}

          {/* State buttons: Keep / Discard / Pending / New */}
          {(isLibraryArea || isSearchArea) ? (
            <div style={toolbarGroupStyle}>
              {reviewActions.map((state) => {
                const icon = getPhotoStateIcon(state);
                const enabled = hasSelectedAssets && canInAlbum('set-photo-state', focusedAlbumWriterIds);
                return (
                  <Tooltip
                    key={state}
                    title={
                      !can('set-photo-state')
                        ? 'Your role cannot change photo state'
                        : enabled
                          ? `Apply ${state} to the current selection`
                          : `Select one or more photos to apply ${state}`
                    }
                  >
                    <span>
                      <button
                        type="button"
                        style={
                          stateButtonsCompact
                            ? enabled
                              ? toolbarIconButtonStyle
                              : { ...toolbarIconButtonStyle, ...disabledToolbarActionButtonStyle }
                            : enabled
                              ? stateButtonIconLabelStyle
                              : { ...stateButtonIconLabelStyle, ...disabledToolbarActionButtonStyle }
                        }
                        onClick={() => {
                          if (isLoupeMode && selectedAsset) {
                            void handleSetPhotoState(selectedAsset.id, state);
                          } else {
                            void handleApplyPhotoStateToSelectedAssets(state);
                          }
                        }}
                        disabled={!enabled}
                      >
                        {icon}
                        {!stateButtonsCompact ? <span className="tdg-state-btn-label">{state}</span> : null}
                      </button>
                    </span>
                  </Tooltip>
                );
              })}
            </div>
          ) : null}

          {/* Trash: permanently deletes the record (opt-in via Display Options) */}
          {showTrashIcon && (isLibraryArea || isSearchArea) ? (
            <div style={toolbarGroupStyle}>
              <Tooltip
                title={
                  !can('trash-assets')
                    ? 'Your role cannot trash photos'
                    : hasSelectedAssets
                      ? 'Move the current selection to Trash and permanently delete their Tedography records'
                      : 'Select one or more photos to trash'
                }
              >
                <span>
                  <button
                    type="button"
                    style={
                      hasSelectedAssets && canInAlbum('trash-assets', focusedAlbumWriterIds)
                        ? toolbarIconButtonStyle
                        : { ...toolbarIconButtonStyle, ...disabledToolbarActionButtonStyle }
                    }
                    onClick={() => {
                      if (isLoupeMode && selectedAsset) {
                        void handleTrashAssets([selectedAsset.id]);
                      } else {
                        void handleTrashAssets(selectedAssetIds);
                      }
                    }}
                    disabled={!hasSelectedAssets || !canInAlbum('trash-assets', focusedAlbumWriterIds)}
                    aria-label="Trash"
                  >
                    <DeleteForeverIcon fontSize="inherit" style={{ ...toolbarIconContentStyle, color: '#cf222e' }} />
                  </button>
                </span>
              </Tooltip>
            </div>
          ) : null}

          {/* Actions: Move to Album */}
          {(isLibraryArea || isSearchArea) ? (
            <div style={toolbarGroupStyle}>
              <Tooltip title={!canInAlbum('move-photos-to-album', focusedAlbumWriterIds) ? 'Your role cannot move photos to albums' : hasSelectedAssets ? 'Move selected photos to an album' : 'Select one or more photos to move to an album'}>
                <span>
                  <button
                    type="button"
                    style={(canInAlbum('move-photos-to-album', focusedAlbumWriterIds) && hasSelectedAssets) ? toolbarIconButtonStyle : { ...toolbarIconButtonStyle, ...disabledToolbarActionButtonStyle }}
                    onClick={() => setMoveAssetsDialogOpen(true)}
                    disabled={!canInAlbum('move-photos-to-album', focusedAlbumWriterIds) || !hasSelectedAssets}
                    aria-label="Move to Album"
                  >
                    <ArrowForwardIcon fontSize="inherit" style={toolbarIconContentStyle} />
                  </button>
                </span>
              </Tooltip>
            </div>
          ) : null}

          {/* Actions: Show in Library — Search only */}
          {isSearchArea ? (
            <div style={toolbarGroupStyle}>
              <Tooltip title={hasSelectedAssets ? 'Show selected photo(s) in Library' : 'Select one or more photos to show in Library'}>
                <span>
                  <button
                    type="button"
                    style={hasSelectedAssets ? toolbarIconButtonStyle : { ...toolbarIconButtonStyle, ...disabledToolbarActionButtonStyle }}
                    onClick={handleShowInLibrary}
                    disabled={!hasSelectedAssets}
                    aria-label="Show in Library"
                  >
                    <PhotoLibraryIcon fontSize="inherit" style={toolbarIconContentStyle} />
                  </button>
                </span>
              </Tooltip>
            </div>
          ) : null}

          {/* Actions: People Recog, Keywords — hidden on touch devices */}
          <div style={toolbarGroupStyle} className="tdg-desktop-only">
            {isLibraryArea ? (
              <Tooltip title={
                !can('people-face-review') ? 'Your role cannot run people recognition' :
                !canInAlbum('people-face-review', focusedAlbumWriterIds) ? 'No write access to this album' :
                peopleRecognitionBusy ? 'Running people recognition...' :
                !hasSelectedAssets ? 'Select one or more photos to run people recognition' :
                'Run people recognition for the current selection'
              }>
                <span>
                  <button
                    type="button"
                    style={canInAlbum('people-face-review', focusedAlbumWriterIds) && hasSelectedAssets && !peopleRecognitionBusy ? toolbarIconButtonStyle : { ...toolbarIconButtonStyle, ...disabledToolbarActionButtonStyle }}
                    onClick={() => void handleRunPeopleRecognitionForSelectedAssets()}
                    disabled={!canInAlbum('people-face-review', focusedAlbumWriterIds) || !hasSelectedAssets || peopleRecognitionBusy}
                    aria-label="Run People Recognition"
                  >
                    <EmojiEmotionsIcon fontSize="inherit" style={{ ...toolbarIconContentStyle, color: '#f0a030' }} />
                  </button>
                </span>
              </Tooltip>
            ) : null}
            {can('keyword-management') ? (
              <Tooltip title="Keyword Management">
                <span>
                  <button
                    type="button"
                    style={toolbarIconButtonStyle}
                    onClick={() => setKeywordManagementDialogOpen(true)}
                    aria-label="Keyword Management"
                  >
                    <TagIcon fontSize="inherit" style={toolbarIconContentStyle} />
                  </button>
                </span>
              </Tooltip>
            ) : null}
          </div>

          {/* Actions: Import — hidden on touch devices and for roles that cannot import */}
          {can('import') ? (
            <div style={toolbarGroupStyle} className="tdg-desktop-only">
              <Tooltip title="Import assets">
                <span>
                  <button
                    type="button"
                    style={toolbarIconButtonStyle}
                    onClick={() => handleOpenImportDialog()}
                    aria-label="Import"
                  >
                    <DownloadIcon fontSize="inherit" style={{ ...toolbarIconContentStyle, color: '#0969da' }} />
                  </button>
                </span>
              </Tooltip>
              <Tooltip title="Publish to Google Photos">
                <span>
                  <button
                    type="button"
                    style={toolbarIconButtonStyle}
                    onClick={() => setPublishToGooglePhotosOpen(true)}
                    aria-label="Publish to Google Photos"
                  >
                    <CloudUploadIcon fontSize="inherit" style={{ ...toolbarIconContentStyle, color: '#0969da' }} />
                  </button>
                </span>
              </Tooltip>
            </div>
          ) : null}

          {/* Print — hidden on touch devices */}
          <div style={toolbarGroupStyle} className="tdg-desktop-only">
            <Tooltip title={!canInAlbum('print', focusedAlbumWriterIds) ? 'Your role cannot print in this album' : hasSelectedAssets ? 'Print selected photos' : 'Select one or more photos to print'}>
              <span>
                <button
                  type="button"
                  style={(canInAlbum('print', focusedAlbumWriterIds) && hasSelectedAssets) ? toolbarIconButtonStyle : { ...toolbarIconButtonStyle, ...disabledToolbarActionButtonStyle }}
                  onClick={() => setPrintDialogOpen(true)}
                  disabled={!canInAlbum('print', focusedAlbumWriterIds) || !hasSelectedAssets}
                  aria-label="Print selected photos"
                >
                  <PrintIcon fontSize="inherit" style={{ ...toolbarIconContentStyle, color: (canInAlbum('print', focusedAlbumWriterIds) && hasSelectedAssets) ? '#555' : '#bbb' }} />
                </button>
              </span>
            </Tooltip>
          </div>

          {/* Export Photos — hidden on touch devices */}
          <div style={toolbarGroupStyle} className="tdg-desktop-only">
            <Tooltip title={hasSelectedAssets ? 'Export Photos' : 'Select one or more photos to export'}>
              <span>
                <button
                  type="button"
                  style={hasSelectedAssets ? toolbarIconButtonStyle : { ...toolbarIconButtonStyle, ...disabledToolbarActionButtonStyle }}
                  onClick={() => setExportPhotosDialogOpen(true)}
                  disabled={!hasSelectedAssets}
                  aria-label="Export Photos"
                >
                  <SaveAltIcon fontSize="inherit" style={{ ...toolbarIconContentStyle, color: hasSelectedAssets ? '#555' : '#bbb' }} />
                </button>
              </span>
            </Tooltip>
          </div>


          </div>{/* end toolbarScrollContainerStyle */}

          {/* ── Always-visible tool buttons ── */}
          <div style={toolbarFixedToolsStyle}>

          {/* Add to Edit Queue + Edit Queue — maintenance feature, kept together with no divider between */}
          {can('maintenance') ? (
            <div style={(isLibraryArea || isSearchArea) ? toolbarGroupStyle : topBarSectionStyle}>
              {(isLibraryArea || isSearchArea) ? (
                <>
                  {(() => {
                    const photos = selectedForChatGpt.length;
                    const slides = selectedSlides.length;
                    const leftOut = selectedAssetIds.length - photos - slides;
                    const mixed = photos > 0 && slides > 0;
                    const usable = !mixed && !editQueueExporting && (photos > 0 || (slides > 0 && can('import')));
                    const count = photos + slides;
                    const tooltipTitle = mixed
                      ? 'Edit with ChatGPT: select either photos or slides, not both'
                      : count === 0
                        ? selectedAssetIds.length === 0
                          ? 'Edit with ChatGPT'
                          : 'ChatGPT can’t edit this kind of file'
                        : `Edit ${count === 1 ? '' : `${count} `}${slides > 0 ? 'slide' : 'photo'}${count === 1 ? '' : 's'} with ChatGPT${leftOut > 0 ? ` (${leftOut} left out)` : ''}`;
                    return (
                      <Tooltip title={tooltipTitle}>
                        <span>
                          <button
                            type="button"
                            style={{ ...toolbarIconButtonStyle, opacity: usable ? 1 : 0.35 }}
                            disabled={!usable}
                            onClick={() => {
                              if (slides > 0) setSlidesToPrepare({ slides: selectedSlides, otherCount: leftOut });
                              else void handleEditWithChatGpt(selectedForChatGpt);
                            }}
                            aria-label="Edit with ChatGPT"
                          >
                            <SmartToyOutlinedIcon fontSize="inherit" style={toolbarIconContentStyle} />
                          </button>
                        </span>
                      </Tooltip>
                    );
                  })()}
                  {(() => {
                    const addableIds = selectedAssetIds.filter((id) => !editQueueAssetIdSet.has(id));
                    const canAddToQueue = addableIds.length > 0;
                    const tooltipTitle =
                      selectedAssetIds.length === 0
                        ? 'Add to Edit Queue'
                        : addableIds.length === 0
                          ? 'All selected photos are already in the Edit Queue'
                          : addableIds.length === 1
                            ? 'Add to Edit Queue'
                            : `Add ${addableIds.length} photos to Edit Queue`;
                    return (
                      <Tooltip title={tooltipTitle}>
                        <span>
                          <button
                            type="button"
                            style={{ ...toolbarIconButtonStyle, opacity: canAddToQueue ? 1 : 0.35 }}
                            disabled={!canAddToQueue}
                            onClick={() => { setAddToEditQueueDialogMode('add'); setAddToEditQueueDialogOpen(true); }}
                            aria-label="Add to Edit Queue"
                          >
                            <span style={{ display: 'flex', alignItems: 'center', gap: '1px' }}>
                              <span style={{ fontSize: '11px', fontWeight: 700, lineHeight: 1, marginBottom: '1px' }}>+</span>
                              <PsychologyIcon fontSize="inherit" style={toolbarIconContentStyle} />
                            </span>
                          </button>
                        </span>
                      </Tooltip>
                    );
                  })()}
                </>
              ) : null}
              <div style={menuAnchorStyle} id="tdg-ai-menu-root" ref={aiMenuRootRef}>
                <Tooltip title={editQueueEntries.length > 0 ? `Edit Queue (${editQueueEntries.length})` : 'Edit Queue'}>
                  <span>
                    <button
                      type="button"
                      style={toolbarIconButtonStyle}
                      data-selected={aiMenuOpen ? 'true' : undefined}
                      onClick={() => setAiMenuOpen((prev) => !prev)}
                      aria-label="Edit Queue"
                    >
                      <PsychologyIcon fontSize="inherit" style={{ ...toolbarIconContentStyle, color: editQueueEntries.length > 0 ? '#9333ea' : undefined }} />
                      {editQueueEntries.length > 0 ? (
                        <span style={{ fontSize: '10px', lineHeight: 1, marginLeft: '2px', color: '#9333ea', fontWeight: 600 }}>
                          {editQueueEntries.length}
                        </span>
                      ) : null}
                    </button>
                  </span>
                </Tooltip>
                {aiMenuOpen ? (
                  <div
                    className="tdg-overflow-menu"
                    style={{
                      position: 'fixed',
                      top: `${aiMenuPosition.top}px`,
                      right: `${aiMenuPosition.right}px`,
                      maxHeight: `${aiMenuPosition.maxHeight}px`,
                      overflowY: 'auto'
                    }}
                  >
                    <button
                      type="button"
                      className="tdg-overflow-item"
                      onClick={() => { setEditQueueDialogOpen(true); setAiMenuOpen(false); void loadEditFolderFiles(); void refreshImportCandidateCount(); void loadEditQueue(); }}
                    >
                      Open Queue
                    </button>
                    <button
                      type="button"
                      className="tdg-overflow-item"
                      onClick={() => { void handleOpenEditHistory(); setAiMenuOpen(false); }}
                    >
                      View Edit History
                    </button>
                    <button
                      type="button"
                      className="tdg-overflow-item"
                      onClick={() => { setEditLookupDialogOpen(true); setAiMenuOpen(false); }}
                    >
                      Find in Queue &amp; History…
                    </button>
                    {can('maintenance') ? (
                      <button
                        type="button"
                        className="tdg-overflow-item"
                        onClick={() => { setEditDiagnosticsDialogOpen(true); setAiMenuOpen(false); }}
                      >
                        Check Edit Queue…
                      </button>
                    ) : null}
                    {selectedAssetIds.length === 1 && selectedAsset ? (() => {
                      const queueEntry = editQueueEntries.find((e) => e.assetId === selectedAsset.id);
                      return queueEntry ? (
                        <>
                          <button
                            type="button"
                            className="tdg-overflow-item"
                            onClick={() => { setAddToEditQueueDialogMode('edit'); setAddToEditQueueDialogOpen(true); setAiMenuOpen(false); }}
                          >
                            {SHOW_EDIT_TYPE ? 'Edit Note & Type' : 'Edit Note'}
                          </button>
                          <button
                            type="button"
                            className="tdg-overflow-item"
                            onClick={() => { void handleRemoveFromEditQueue(selectedAsset.id); setAiMenuOpen(false); }}
                          >
                            Remove from Queue
                          </button>
                        </>
                      ) : null;
                    })() : null}
                    {editQueueEntries.length > 0 ? (
                      <>
                        <div className="tdg-overflow-divider" />
                        <button
                          type="button"
                          className="tdg-overflow-item"
                          onClick={() => { void handleExportEditQueue(editQueueEntries.map((e) => e.assetId), 'export'); setAiMenuOpen(false); }}
                        >
                          Export Queue
                        </button>
                        <button
                          type="button"
                          className="tdg-overflow-item"
                          onClick={() => {
                            setAiMenuOpen(false);
                            if (window.confirm(`Clear the entire edit queue (${editQueueEntries.length} item${editQueueEntries.length !== 1 ? 's' : ''})? This cannot be undone.`)) {
                              void handleClearEditQueue();
                            }
                          }}
                        >
                          Clear Queue
                        </button>
                      </>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}

          {/* View modes: Grid, Loupe, Survey, Fullscreen — always visible */}
          {(isLibraryArea || isSearchArea) ? (
            <div style={toolbarGroupStyle}>
              <Tooltip title="Grid">
                <span>
                  <button
                    type="button"
                    style={toolbarIconButtonStyle}
                    data-selected={viewerMode === 'Grid' ? 'true' : undefined}
                    onClick={() => setViewerMode('Grid')}
                    aria-label="Grid"
                  >
                    <GridViewIcon fontSize="inherit" style={toolbarIconContentStyle} />
                  </button>
                </span>
              </Tooltip>
              <Tooltip title="Loupe">
                <span>
                  <button
                    type="button"
                    style={selectedAsset ? toolbarIconButtonStyle : { ...toolbarIconButtonStyle, ...disabledToolbarActionButtonStyle }}
                    data-selected={viewerMode === 'Loupe' ? 'true' : undefined}
                    onClick={() => setViewerMode('Loupe')}
                    disabled={!selectedAsset}
                    aria-label="Loupe"
                  >
                    <ImageSearchIcon fontSize="inherit" style={toolbarIconContentStyle} />
                  </button>
                </span>
              </Tooltip>
              <Tooltip
                title={
                  compareAssets.length >= 2
                    ? 'Survey'
                    : 'Select two or more visible photos to enter Survey'
                }
              >
                <span>
                  <button
                    type="button"
                    style={
                      compareAssets.length >= 2
                        ? toolbarIconButtonStyle
                        : { ...toolbarIconButtonStyle, ...disabledToolbarActionButtonStyle }
                    }
                    data-selected={surveyOpen ? 'true' : undefined}
                    onClick={openSurveyMode}
                    disabled={compareAssets.length < 2}
                    aria-label="Survey"
                  >
                    <DashboardCustomizeIcon fontSize="inherit" style={toolbarIconContentStyle} />
                  </button>
                </span>
              </Tooltip>
              <Tooltip
                title={
                  selectedAsset
                    ? 'Full Screen'
                    : 'Select a photo to open full screen'
                }
              >
                <span>
                  <button
                    type="button"
                    style={selectedAsset ? toolbarIconButtonStyle : { ...toolbarIconButtonStyle, ...disabledToolbarActionButtonStyle }}
                    data-selected={immersiveOpen ? 'true' : undefined}
                    onClick={openImmersive}
                    disabled={!selectedAsset}
                    aria-label="Full Screen"
                  >
                    <FullscreenIcon fontSize="inherit" style={toolbarIconContentStyle} />
                  </button>
                </span>
              </Tooltip>
            </div>
          ) : null}


          {/* View Options toolbar button */}
          <div style={menuAnchorStyle} id="tdg-layout-menu-root" ref={layoutMenuRootRef}>
            <Tooltip title="View Options">
              <span>
                <button
                  type="button"
                  style={toolbarIconButtonStyle}
                  data-selected={layoutMenuOpen ? 'true' : undefined}
                  onClick={() => setLayoutMenuOpen((prev) => !prev)}
                  aria-label="View Options"
                >
                  <TuneIcon fontSize="inherit" style={toolbarIconContentStyle} />
                </button>
              </span>
            </Tooltip>
            {layoutMenuOpen ? (
              <div
                style={{
                  ...optionsMenuStyle,
                  position: 'fixed',
                  top: `${layoutMenuPosition.top}px`,
                  right: `${layoutMenuPosition.right}px`,
                  maxHeight: `${layoutMenuPosition.maxHeight}px`,
                  overflowY: 'auto'
                }}
              >
                <span style={filterSubsectionTitleStyle}>Album Status Badges</span>
                <label style={toggleOptionLabelStyle}>
                  <input
                    type="checkbox"
                    checked={showAlbumKeywordStatusBadge}
                    onChange={(event) => setShowAlbumKeywordStatusBadge(event.target.checked)}
                  />
                  Keyword status
                </label>
                <label style={toggleOptionLabelStyle}>
                  <input
                    type="checkbox"
                    checked={showAlbumReviewStatusBadge}
                    onChange={(event) => setShowAlbumReviewStatusBadge(event.target.checked)}
                  />
                  Review status
                </label>
                <label style={toggleOptionLabelStyle}>
                  <input
                    type="checkbox"
                    checked={showAlbumPeopleStatusBadge}
                    onChange={(event) => setShowAlbumPeopleStatusBadge(event.target.checked)}
                  />
                  People status
                </label>
                <label style={toggleOptionLabelStyle}>
                  <input
                    type="checkbox"
                    checked={showAlbumDateRangeCaption}
                    onChange={(event) => setShowAlbumDateRangeCaption(event.target.checked)}
                  />
                  Date range
                </label>
                <span style={filterSubsectionTitleStyle} title="Albums and photos can override this">
                  Location Field
                </span>
                {locationDisplayModes.map((mode) => (
                  <label key={mode} style={toggleOptionLabelStyle}>
                    <input
                      type="radio"
                      name="global-location-display-mode"
                      checked={globalLocationDisplayMode === mode}
                      onChange={() => setGlobalLocationDisplayMode(mode)}
                    />
                    {locationDisplayModeLabels[mode]}
                  </label>
                ))}
                <span style={filterSubsectionTitleStyle}>Photo Badges</span>
                <label style={toggleOptionLabelStyle}>
                  <input
                    type="checkbox"
                    checked={showThumbnailPhotoStateBadges}
                    onChange={(event) => setShowThumbnailPhotoStateBadges(event.target.checked)}
                  />
                  <span style={menuBadgeChipGroupStyle}>
                    <span style={{ ...menuBadgeChipStyle, backgroundColor: '#5b6573' }} title="New">
                      <RadioButtonUncheckedIcon style={menuBadgeChipIconStyle} />
                    </span>
                    <span style={{ ...menuBadgeChipStyle, backgroundColor: '#b58813' }} title="Pending">
                      <PauseCircleOutlineIcon style={menuBadgeChipIconStyle} />
                    </span>
                    <span style={{ ...menuBadgeChipStyle, backgroundColor: '#1f8f4d' }} title="Keep">
                      <CheckIcon style={menuBadgeChipIconStyle} />
                    </span>
                    <span style={{ ...menuBadgeChipStyle, backgroundColor: '#b4232f' }} title="Discard">
                      <CloseIcon style={menuBadgeChipIconStyle} />
                    </span>
                  </span>
                  Review State
                </label>
                <label style={toggleOptionLabelStyle}>
                  <input
                    type="checkbox"
                    checked={showThumbnailKeywordBadges}
                    onChange={(event) => setShowThumbnailKeywordBadges(event.target.checked)}
                  />
                  <span style={{ ...menuBadgeChipStyle, backgroundColor: '#16a34a' }}>
                    <LabelIcon style={menuBadgeChipIconStyle} />
                  </span>
                  Keyword Status
                </label>
                <label style={toggleOptionLabelStyle}>
                  <input
                    type="checkbox"
                    checked={showThumbnailHasKeywordsBadges}
                    onChange={(event) => setShowThumbnailHasKeywordsBadges(event.target.checked)}
                  />
                  <span style={{ ...menuBadgeChipStyle, backgroundColor: '#475569' }}>
                    <TagIcon style={menuBadgeChipIconStyle} />
                  </span>
                  Has Keywords
                </label>
                <label style={toggleOptionLabelStyle}>
                  <input
                    type="checkbox"
                    checked={showThumbnailEditQueueBadges}
                    onChange={(event) => setShowThumbnailEditQueueBadges(event.target.checked)}
                  />
                  <span style={{ ...menuBadgeChipStyle, backgroundColor: '#9333ea' }}>
                    <PsychologyIcon style={menuBadgeChipIconStyle} />
                  </span>
                  Edit Queue Indicator
                </label>
                <label style={toggleOptionLabelStyle}>
                  <input
                    type="checkbox"
                    checked={showThumbnailEditedImportBadges}
                    onChange={(event) => setShowThumbnailEditedImportBadges(event.target.checked)}
                  />
                  <span style={{ ...menuBadgeChipStyle, backgroundColor: '#0d9488' }}>
                    <AutoFixHighIcon style={menuBadgeChipIconStyle} />
                  </span>
                  Edited Import
                </label>
                <label style={toggleOptionLabelStyle}>
                  <input
                    type="checkbox"
                    checked={showThumbnailHasEditedVersionBadges}
                    onChange={(event) => setShowThumbnailHasEditedVersionBadges(event.target.checked)}
                  />
                  <span style={{ ...menuBadgeChipStyle, backgroundColor: '#6366f1' }}>
                    <AutoFixHighIcon style={menuBadgeChipIconStyle} />
                  </span>
                  Has Edited Version
                </label>
                <label style={toggleOptionLabelStyle} title="Whether an edit was AI-generated or done with a traditional tool">
                  <input
                    type="checkbox"
                    checked={showThumbnailEditMethodBadges}
                    onChange={(event) => setShowThumbnailEditMethodBadges(event.target.checked)}
                  />
                  <span style={menuBadgeChipGroupStyle}>
                    <span style={{ ...menuBadgeChipStyle, backgroundColor: '#57534e' }} title="Manual">
                      <BrushIcon style={menuBadgeChipIconStyle} />
                    </span>
                    <span style={{ ...menuBadgeChipStyle, backgroundColor: '#c026d3' }} title="AI">
                      <AutoAwesomeIcon style={menuBadgeChipIconStyle} />
                    </span>
                  </span>
                  Edit Method
                </label>
                <label style={toggleOptionLabelStyle} title="Exported from the Edit Queue, or a prepared slide, and not edited yet">
                  <input
                    type="checkbox"
                    checked={showThumbnailPhotoBridgeReadyBadges}
                    onChange={(event) => setShowThumbnailPhotoBridgeReadyBadges(event.target.checked)}
                  />
                  <span style={{ ...menuBadgeChipStyle, backgroundColor: '#ea580c' }}>
                    <ScheduleIcon style={menuBadgeChipIconStyle} />
                  </span>
                  Ready for PhotoBridge
                </label>
                <label style={toggleOptionLabelStyle} title="Finished with PhotoBridge">
                  <input
                    type="checkbox"
                    checked={showThumbnailPhotoBridgeEditedBadges}
                    onChange={(event) => setShowThumbnailPhotoBridgeEditedBadges(event.target.checked)}
                  />
                  <span style={{ ...menuBadgeChipStyle, backgroundColor: '#1e3a8a' }}>
                    <PhotoFilterIcon style={menuBadgeChipIconStyle} />
                  </span>
                  Edited with PhotoBridge
                </label>
                <label style={toggleOptionLabelStyle}>
                  <input
                    type="checkbox"
                    checked={showThumbnailPeopleBadges}
                    onChange={(event) => setShowThumbnailPeopleBadges(event.target.checked)}
                  />
                  <span style={{ ...menuBadgeChipStyle, backgroundColor: '#0891b2' }}>
                    <FaceIcon style={menuBadgeChipIconStyle} />
                  </span>
                  People
                </label>
                <label style={toggleOptionLabelStyle} title="Flag suspect capture dates and manually placed photos">
                  <input
                    type="checkbox"
                    checked={showThumbnailOrderingBadges}
                    onChange={(event) => setShowThumbnailOrderingBadges(event.target.checked)}
                  />
                  <span style={menuBadgeChipGroupStyle}>
                    <span style={{ ...menuBadgeChipStyle, backgroundColor: '#b45309' }} title="Suspect capture date">
                      <WarningAmberIcon style={menuBadgeChipIconStyle} />
                    </span>
                    <span style={{ ...menuBadgeChipStyle, backgroundColor: '#1f6feb' }} title="Manually placed">
                      <SwapVertIcon style={menuBadgeChipIconStyle} />
                    </span>
                  </span>
                  Ordering
                </label>
                <label style={toggleOptionLabelStyle}>
                  <input
                    type="checkbox"
                    checked={showThumbnailRatingBadges}
                    onChange={(event) => setShowThumbnailRatingBadges(event.target.checked)}
                  />
                  <span style={{ ...menuBadgeChipStyle, backgroundColor: '#f59e0b' }}>
                    <StarIcon style={menuBadgeChipIconStyle} />
                  </span>
                  Ratings
                </label>
                <span style={filterSubsectionTitleStyle}>Panel Visibility</span>
                <label style={toggleOptionLabelStyle}>
                  <input
                    type="checkbox"
                    checked={leftPanelVisible}
                    onChange={(event) => setLeftPanelVisible(event.target.checked)}
                  />
                  Show album panel
                </label>
                {(isLibraryArea || isSearchArea) ? (
                  <label style={toggleOptionLabelStyle}>
                    <input
                      type="checkbox"
                      checked={detailsPanelsVisible}
                      onChange={(event) => setDetailsPanelsVisible(event.target.checked)}
                    />
                    Show inspector
                  </label>
                ) : null}
                <span style={filterSubsectionTitleStyle}>Display Panels</span>
                <label style={toggleOptionLabelStyle}>
                  <input
                    type="checkbox"
                    checked={peopleReviewSimplifiedView}
                    onChange={(event) => setPeopleReviewSimplifiedView(event.target.checked)}
                  />
                  People Review: simplified view
                </label>
                <label style={toggleOptionLabelStyle}>
                  <input
                    type="checkbox"
                    checked={showVisibilityPanel}
                    onChange={(event) => setShowVisibilityPanel(event.target.checked)}
                  />
                  Show review state panel
                </label>
                <label style={toggleOptionLabelStyle}>
                  <input
                    type="checkbox"
                    checked={showFilmstrip}
                    onChange={(event) => setShowFilmstrip(event.target.checked)}
                  />
                  Show filmstrip
                </label>
                <label style={toggleOptionLabelStyle}>
                  <input
                    type="checkbox"
                    checked={showGridFilenames}
                    onChange={(event) => setShowGridFilenames(event.target.checked)}
                  />
                  Show filenames under thumbnails
                </label>
                <label style={toggleOptionLabelStyle}>
                  <input
                    type="checkbox"
                    checked={showImmersiveFilename}
                    onChange={(event) => setShowImmersiveFilename(event.target.checked)}
                  />
                  Show filename in Full Screen
                </label>
                <span style={filterSubsectionTitleStyle}>Album Layout</span>
                <label style={toggleOptionLabelStyle}>
                  <input
                    type="radio"
                    name="album-results-presentation"
                    checked={albumResultsPresentation === 'Merged'}
                    onChange={() => handleSetAlbumResultsPresentation('Merged')}
                  />
                  Merged
                </label>
                <label style={toggleOptionLabelStyle}>
                  <input
                    type="radio"
                    name="album-results-presentation"
                    checked={albumResultsPresentation === 'GroupedByAlbum'}
                    onChange={() => handleSetAlbumResultsPresentation('GroupedByAlbum')}
                  />
                  Grouped
                </label>
                <span style={filterSubsectionTitleStyle}>Album Tree Sort</span>
                <label style={toggleOptionLabelStyle}>
                  <input
                    type="radio"
                    name="album-tree-sort-mode"
                    checked={albumTreeSortMode === 'Custom'}
                    onChange={() => setAlbumTreeSortMode('Custom')}
                  />
                  Custom
                </label>
                <label style={toggleOptionLabelStyle}>
                  <input
                    type="radio"
                    name="album-tree-sort-mode"
                    checked={albumTreeSortMode === 'Name'}
                    onChange={() => setAlbumTreeSortMode('Name')}
                  />
                  Name
                </label>
                <label style={toggleOptionLabelStyle}>
                  <input
                    type="radio"
                    name="album-tree-sort-mode"
                    checked={albumTreeSortMode === 'Month/Name'}
                    onChange={() => setAlbumTreeSortMode('Month/Name')}
                  />
                  Month/Name
                </label>
              </div>
            ) : null}
          </div>

          {/* Help */}
          <Tooltip title="Help">
            <span>
              <button
                type="button"
                style={toolbarIconButtonStyle}
                data-selected={helpDialogOpen ? 'true' : undefined}
                onClick={() => setHelpDialogOpen(true)}
                aria-label="Help"
              >
                <HelpOutlineIcon fontSize="inherit" style={toolbarIconContentStyle} />
              </button>
            </span>
          </Tooltip>

          {/* Overflow -- less-frequent actions */}
          <div style={menuAnchorStyle} id="tdg-toolbar-overflow-root" ref={toolbarOverflowRootRef}>
            <Tooltip title="More">
              <span>
                <button
                  type="button"
                  style={toolbarIconButtonStyle}
                  data-selected={toolbarOverflowOpen ? 'true' : undefined}
                  onClick={() => setToolbarOverflowOpen((previous) => !previous)}
                  aria-label="More"
                >
                  <MoreHorizIcon fontSize="inherit" style={toolbarIconContentStyle} />
                </button>
              </span>
            </Tooltip>
            {toolbarOverflowOpen ? (
              <div
                className="tdg-overflow-menu"
                style={{
                  position: 'fixed',
                  top: `${toolbarOverflowMenuPosition.top}px`,
                  right: `${toolbarOverflowMenuPosition.right}px`,
                  maxHeight: `${toolbarOverflowMenuPosition.maxHeight}px`,
                  overflowY: 'auto'
                }}
              >
                {/* State buttons — always available in overflow for narrow screens */}
                {(isLibraryArea || isSearchArea) ? (
                  <>
                    <div className="tdg-overflow-section">Photo State</div>
                    {reviewActions.map((state) => {
                      const icon = getPhotoStateIcon(state);
                      const enabled = hasSelectedAssets && canInAlbum('set-photo-state', focusedAlbumWriterIds);
                      return (
                        <button
                          key={state}
                          type="button"
                          className="tdg-overflow-item"
                          onClick={() => {
                            if (isLoupeMode && selectedAsset) {
                              void handleSetPhotoState(selectedAsset.id, state);
                            } else {
                              void handleApplyPhotoStateToSelectedAssets(state);
                            }
                            setToolbarOverflowOpen(false);
                          }}
                          disabled={!enabled}
                          title={
                            !can('set-photo-state')
                              ? 'Your role cannot change photo state'
                              : enabled
                                ? `Apply ${state} to the current selection`
                                : `Select one or more photos to apply ${state}`
                          }
                        >
                          <span style={{ marginRight: '6px', display: 'inline-flex', alignItems: 'center' }}>{icon}</span>
                          {state}
                        </button>
                      );
                    })}
                    <div className="tdg-overflow-divider" />
                  </>
                ) : null}

                {/* Display */}
                <div className="tdg-overflow-section">Display</div>
                <button
                  type="button"
                  className="tdg-overflow-item"
                  onClick={() => {
                    setToolbarOverflowOpen(false);
                    setStateButtonsCompact((prev) => {
                      const next = !prev;
                      localStorage.setItem('tdg-state-buttons-compact', String(next));
                      return next;
                    });
                  }}
                >
                  {stateButtonsCompact ? 'Show State Labels' : 'Show Icons Only'}
                </button>
                <button
                  type="button"
                  className="tdg-overflow-item"
                  onClick={() => {
                    setToolbarOverflowOpen(false);
                    setShowTrashIcon((prev) => {
                      const next = !prev;
                      localStorage.setItem('tdg-show-trash-icon', String(next));
                      return next;
                    });
                  }}
                  title="The Trash icon permanently deletes a photo's Tedography record (the original file is moved to a Trash folder on disk, but not the DB record)."
                >
                  {showTrashIcon ? 'Hide Trash Icon' : 'Show Trash Icon'}
                </button>

                {showsThumbnailSizeControl ? (
                  <div style={menuAnchorStyle} id="tdg-thumbnail-size-root" ref={thumbnailSizeRootRef}>
                    <button
                      type="button"
                      className="tdg-overflow-item"
                      data-selected={thumbnailSizeMenuOpen ? 'true' : undefined}
                      onClick={() => setThumbnailSizeMenuOpen((previous) => !previous)}
                      aria-label="Thumbnail Size"
                    >
                      Thumbnail Size
                      <span style={{ marginLeft: 'auto', color: '#9ca3af', fontSize: '12px' }}>›</span>
                    </button>
                    {thumbnailSizeMenuOpen ? (
                      <div
                        className="tdg-overflow-menu"
                        style={{
                          position: 'fixed',
                          top: `${thumbnailSizeMenuPosition.top}px`,
                          right: `${thumbnailSizeMenuPosition.right}px`
                        }}
                      >
                        {timelineZoomLevels.map((level, index) => (
                          <button
                            key={level.label}
                            type="button"
                            className="tdg-overflow-item"
                            data-selected={timelineZoomLevel === index ? 'true' : undefined}
                            onClick={() => {
                              handleSetTimelineZoomLevel(index);
                              setThumbnailSizeMenuOpen(false);
                            }}
                            title={`Thumbnail size ${level.label}`}
                          >
                            {timelineZoomLevel === index ? '✓ ' : '   '}{level.label}
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {/* Browse Mode */}
                {isLibraryArea && toolbarBrowseMode ? (
                  <>
                    <div className="tdg-overflow-divider" />
                    <div className="tdg-overflow-section">Browse Mode</div>
                    <button
                      type="button"
                      className="tdg-overflow-item"
                      data-selected={toolbarBrowseMode === 'Flat' ? 'true' : undefined}
                      onClick={() => { handleSetLibraryBrowseMode('Flat'); setToolbarOverflowOpen(false); }}
                      title="Flat presentation"
                    >
                      {toolbarBrowseMode === 'Flat' ? '✓ ' : '   '}Flat
                    </button>
                    <button
                      type="button"
                      className="tdg-overflow-item"
                      data-selected={toolbarBrowseMode === 'Timeline' ? 'true' : undefined}
                      onClick={() => { handleSetLibraryBrowseMode('Timeline'); setToolbarOverflowOpen(false); }}
                      title="Timeline presentation"
                    >
                      {toolbarBrowseMode === 'Timeline' ? '✓ ' : '   '}Time
                    </button>
                    <button
                      type="button"
                      className="tdg-overflow-item"
                      data-selected={toolbarBrowseMode === 'Albums' ? 'true' : undefined}
                      onClick={() => { handleSetLibraryBrowseMode('Albums'); setToolbarOverflowOpen(false); }}
                      title="Albums presentation"
                    >
                      {toolbarBrowseMode === 'Albums' ? '✓ ' : '   '}Albums
                    </button>
                  </>
                ) : null}

                {/* Albums */}
                {(hasSelectedAssets || focusedAlbumForMembershipAction) ? (
                  <>
                    <div className="tdg-overflow-divider" />
                    <div className="tdg-overflow-section">Albums</div>
                    <button
                      type="button"
                      className="tdg-overflow-item"
                      onClick={() => { void handleAddSelectedToAlbum(); setToolbarOverflowOpen(false); }}
                      disabled={!canInAlbum('move-photos-to-album', focusedAlbumWriterIds) || !hasSelectedAssets}
                      title={
                        !canInAlbum('move-photos-to-album', focusedAlbumWriterIds)
                          ? 'Your role cannot add photos to albums'
                          : hasSelectedAssets
                            ? 'Add current selection to a manual album'
                            : 'Select one or more photos to add them to a manual album'
                      }
                    >
                      + Add to Album
                    </button>
                    {focusedAlbumForMembershipAction ? (
                      <button
                        type="button"
                        className="tdg-overflow-item"
                        onClick={() => { void handleRemoveSelectedFromFocusedAlbum(); setToolbarOverflowOpen(false); }}
                        disabled={!canInAlbum('remove-from-album', focusedAlbumWriterIds) || selectedAssetsInFocusedAlbum.length === 0}
                        title={
                          !canInAlbum('remove-from-album', focusedAlbumWriterIds)
                            ? 'Your role cannot remove photos from albums'
                            : selectedAssetIdsForAlbumAction.length === 0
                              ? `Select one or more photos to remove them from "${focusedAlbumForMembershipAction?.label ?? 'the focused album'}"`
                              : selectedAssetsInFocusedAlbum.length > 0
                                ? `Remove selected assets from "${focusedAlbumForMembershipAction?.label ?? 'the focused album'}"`
                                : `None of the selected assets are in "${focusedAlbumForMembershipAction?.label ?? 'the focused album'}"`
                        }
                      >
                        {`Remove from "${focusedAlbumForMembershipAction?.label ?? 'Album'}"`}
                      </button>
                    ) : null}
                  </>
                ) : null}

                {/* Actions */}
                {(isLibraryArea || isSearchArea) ? (
                  <>
                    <div className="tdg-overflow-divider" />
                    <div className="tdg-overflow-section">Actions</div>
                    <button
                      type="button"
                      className="tdg-overflow-item"
                      onClick={() => { startSlideshow(); setToolbarOverflowOpen(false); }}
                      disabled={visibleAssets.length === 0}
                      title={
                        visibleAssets.length > 0
                          ? hasSelectedAssets
                            ? 'Start slideshow from selected photos'
                            : 'Start slideshow from all visible photos'
                          : 'No photos to show'
                      }
                    >
                      Slideshow
                    </button>
                    <button
                      type="button"
                      className="tdg-overflow-item"
                      onClick={() => {
                        window.open('/present', 'tedography-presentation', 'width=1280,height=800');
                        setToolbarOverflowOpen(false);
                      }}
                      title="Open presentation window (drag to TV display, then go full-screen)"
                    >
                      Present
                    </button>
                    {frameEnabled && can('import') ? (
                      <button
                        type="button"
                        className="tdg-overflow-item"
                        onClick={() => { setSendToFrameOpen(true); setToolbarOverflowOpen(false); }}
                        title="Send these photos to the Tedography Frame app as a show, or play an earlier show"
                      >
                        Send to Frame…
                      </button>
                    ) : null}
                    {frameEnabled && can('import') ? (
                      <button
                        type="button"
                        className="tdg-overflow-item"
                        onClick={() => { setAddToShowOpen(true); setToolbarOverflowOpen(false); }}
                        disabled={compareAssets.length === 0}
                        title="Add the selected photos to a show in the Tedography Frame app"
                      >
                        Add to Show…
                      </button>
                    ) : null}
                    {frameEnabled && can('import') ? (
                      <button
                        type="button"
                        className="tdg-overflow-item"
                        onClick={() => { setToolbarOverflowOpen(false); void navigate('/frame-shows'); }}
                        title="Play, edit, rename or delete the shows in the Tedography Frame app"
                      >
                        Frame Shows
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className="tdg-overflow-item"
                      onClick={() => { handleOpenScopedPeopleDialog(); setToolbarOverflowOpen(false); }}
                      disabled={!currentScopedPeopleScope}
                      title={
                        currentScopedPeopleScope
                          ? `Open scoped people tools for ${currentScopedPeopleScope.scopeSourceLabel.toLowerCase()}`
                          : isLibraryArea
                            ? 'Select one or more assets to use scoped people tools'
                            : 'Adjust Search until there are results to use scoped people tools'
                      }
                    >
                      People Scope
                    </button>
                    <button
                      type="button"
                      className="tdg-overflow-item"
                      onClick={() => { handleOpenSetCaptureDateDialog(); setToolbarOverflowOpen(false); }}
                      disabled={!hasSelectedAssets}
                      title={
                        hasSelectedAssets
                          ? 'Set or clear capture date/time for the current selection'
                          : 'Select one or more photos to set capture date/time'
                      }
                    >
                      Set Capture Date…
                    </button>
                    <button
                      type="button"
                      className="tdg-overflow-item"
                      onClick={() => { handleOpenSetLocationDialog(); setToolbarOverflowOpen(false); }}
                      disabled={!hasSelectedAssets}
                      title={
                        hasSelectedAssets
                          ? 'Set or clear location for the current selection'
                          : 'Select one or more photos to set location'
                      }
                    >
                      Set Location…
                    </button>
                    <button
                      type="button"
                      className="tdg-overflow-item"
                      onClick={() => { void handleSetCaptureDateMarkedWrong(true); setToolbarOverflowOpen(false); }}
                      disabled={!hasSelectedAssets}
                      title="Flag the selection's capture dates as inaccurate (e.g. wrong camera clock) without changing them"
                    >
                      Mark Capture Date Wrong
                    </button>
                    <button
                      type="button"
                      className="tdg-overflow-item"
                      onClick={() => { void handleSetCaptureDateMarkedWrong(false); setToolbarOverflowOpen(false); }}
                      disabled={!hasSelectedAssets}
                      title="Clear the capture-date-wrong flag on the selection"
                    >
                      Mark Capture Date Correct
                    </button>

                  </>
                ) : null}


                {/* Order in Album */}
                {isLibraryArea && isAlbumsMode ? (
                  <>
                    <div className="tdg-overflow-divider" />
                    <div style={menuAnchorStyle} id="tdg-order-in-album-root" ref={orderInAlbumRootRef}>
                      <button
                        type="button"
                        className="tdg-overflow-item"
                        data-selected={orderInAlbumMenuOpen ? 'true' : undefined}
                        onClick={() => setOrderInAlbumMenuOpen((previous) => !previous)}
                        aria-label="Order in Album"
                      >
                        Order in Album
                        <span style={{ marginLeft: 'auto', color: '#9ca3af', fontSize: '12px' }}>›</span>
                      </button>
                      {orderInAlbumMenuOpen ? (
                        <div
                          className="tdg-overflow-menu"
                          style={{
                            position: 'fixed',
                            top: `${orderInAlbumMenuPosition.top}px`,
                            right: `${orderInAlbumMenuPosition.right}px`
                          }}
                        >
                          <button
                            type="button"
                            className="tdg-overflow-item"
                            onClick={() => {
                              void handleSetSelectedAssetAlbumOrderingMode(true);
                              setOrderInAlbumMenuOpen(false);
                              setToolbarOverflowOpen(false);
                            }}
                            disabled={!canSetOrderingModeForCurrentAlbumSelection}
                            title="Pin the selected photos at their current positions; they keep that order until you move them"
                          >
                            Use Manual Order
                          </button>
                          <button
                            type="button"
                            className="tdg-overflow-item"
                            onClick={() => {
                              void handleSetSelectedAssetAlbumOrderingMode(false);
                              setOrderInAlbumMenuOpen(false);
                              setToolbarOverflowOpen(false);
                            }}
                            disabled={!canSetOrderingModeForCurrentAlbumSelection}
                            title="Return the selected photos to capture-time ordering"
                          >
                            Use Capture Time
                          </button>
                          <button
                            type="button"
                            className="tdg-overflow-item"
                            onClick={() => {
                              void handleArrangeSelectionByFilename();
                              setOrderInAlbumMenuOpen(false);
                              setToolbarOverflowOpen(false);
                            }}
                            disabled={!singleCheckedAlbumId || selectedAssetIdsInCurrentAlbum.length < 2}
                            title="Reorder the selected photos by filename sequence (numeric-aware; (n) download suffixes group as separate rolls) and keep them where the selection starts"
                          >
                            Arrange by Filename
                          </button>
                          <div className="tdg-overflow-icon-row">
                            <Tooltip title={canMoveCurrentAlbumSelectionToTop ? 'Move to start of album' : 'Select one photo to reorder'}>
                              <span>
                                <button
                                  type="button"
                                  className="tdg-overflow-icon-btn"
                                  onClick={() => { void handleMoveSelectedAssetWithinAlbum('top'); setOrderInAlbumMenuOpen(false); setToolbarOverflowOpen(false); }}
                                  disabled={!canMoveCurrentAlbumSelectionToTop}
                                  aria-label="Move to top"
                                >
                                  <VerticalAlignTopIcon style={{ fontSize: '16px' }} />
                                </button>
                              </span>
                            </Tooltip>
                            <Tooltip title={canMoveCurrentAlbumSelectionUp ? 'Move up' : 'Select one photo to reorder'}>
                              <span>
                                <button
                                  type="button"
                                  className="tdg-overflow-icon-btn"
                                  onClick={() => { void handleMoveSelectedAssetWithinAlbum('up'); setOrderInAlbumMenuOpen(false); setToolbarOverflowOpen(false); }}
                                  disabled={!canMoveCurrentAlbumSelectionUp}
                                  aria-label="Move up"
                                >
                                  <ArrowUpwardIcon style={{ fontSize: '16px' }} />
                                </button>
                              </span>
                            </Tooltip>
                            <Tooltip title={canMoveCurrentAlbumSelectionDown ? 'Move down' : 'Select one photo to reorder'}>
                              <span>
                                <button
                                  type="button"
                                  className="tdg-overflow-icon-btn"
                                  onClick={() => { void handleMoveSelectedAssetWithinAlbum('down'); setOrderInAlbumMenuOpen(false); setToolbarOverflowOpen(false); }}
                                  disabled={!canMoveCurrentAlbumSelectionDown}
                                  aria-label="Move down"
                                >
                                  <ArrowDownwardIcon style={{ fontSize: '16px' }} />
                                </button>
                              </span>
                            </Tooltip>
                            <Tooltip title={canMoveCurrentAlbumSelectionToBottom ? 'Move to end of album' : 'Select one photo to reorder'}>
                              <span>
                                <button
                                  type="button"
                                  className="tdg-overflow-icon-btn"
                                  onClick={() => { void handleMoveSelectedAssetWithinAlbum('bottom'); setOrderInAlbumMenuOpen(false); setToolbarOverflowOpen(false); }}
                                  disabled={!canMoveCurrentAlbumSelectionToBottom}
                                  aria-label="Move to bottom"
                                >
                                  <VerticalAlignBottomIcon style={{ fontSize: '16px' }} />
                                </button>
                              </span>
                            </Tooltip>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  </>
                ) : null}

                {/* Tools */}
                <div className="tdg-overflow-divider" />
                <div className="tdg-overflow-section">Tools</div>
                {user?.roleId === 'admin' ? (
                  <Link
                    to="/admin/users"
                    className="tdg-overflow-item"
                    onClick={() => setToolbarOverflowOpen(false)}
                  >
                    Users
                  </Link>
                ) : null}
                <Link
                  to="/people/dev"
                  className="tdg-overflow-item"
                  onClick={() => setToolbarOverflowOpen(false)}
                >
                  People Dev
                </Link>
                {can('maintenance') ? (
                  <button
                    type="button"
                    className="tdg-overflow-item"
                    onClick={() => {
                      setToolbarOverflowOpen(false);
                      setMaintenanceDialogOpen(true);
                    }}
                    title="Open maintenance tools"
                  >
                    Maintenance
                  </button>
                ) : null}

              </div>
            ) : null}
          </div>
          </div>{/* end toolbarFixedToolsStyle */}

          {/* ── Grow spacer — pushes Library/Search/People to the far right ── */}
          <div style={toolbarSpacerStyle} />

          {/* ── Far-right: area navigation + user menu ── */}
          <div style={toolbarTrailingContainerStyle}>
          <div style={topBarSectionStyle}>
            <button
              type="button"
              style={toolbarButtonStyle}
              data-selected={primaryArea === 'Library' ? 'true' : undefined}
              onClick={() => setPrimaryArea('Library')}
            >
              Library
            </button>
            <button
              type="button"
              style={toolbarButtonStyle}
              data-selected={primaryArea === 'Search' ? 'true' : undefined}
              onClick={() => setPrimaryArea('Search')}
            >
              Search
            </button>
            <Link to="/people" style={toolbarLinkButtonStyle}>
              People
            </Link>
          </div>

          {/* User menu */}
          {user ? (
            <UserMenu
              user={user}
              onChangePinClick={() => setChangePinOpen(true)}
              onLogout={() => { void logout(); }}
            />
          ) : null}
          </div>{/* end toolbarTrailingContainerStyle */}
        </div>{/* end topBarStyle */}
      </div>


      <div style={shellViewportStyle}>
        <div
          style={
            leftPanelVisible
              ? showDetailsPanels && !immersiveOpen && !slideshowActive && !surveyOpen
                ? shellLayoutStyle
                : shellLayoutNoRightStyle
              : showDetailsPanels && !immersiveOpen && !slideshowActive && !surveyOpen
                ? shellLayoutNoLeftStyle
                : shellLayoutMainOnlyStyle
          }
        >
          {renderLeftPanel()}

        <main
          ref={mainColumnRef}
          style={isLoupeMode ? loupeMainColumnStyle : isSearchArea ? searchMainColumnStyle : mainColumnStyle}
        >
          {!isLoupeMode ? (
            activeContextSummary ? (
              renderActiveContextSummary()
            ) : (
              <p style={{ color: '#666', fontSize: '12px', margin: '0 0 8px 0' }}>
                {mainPaneDescription}
              </p>
            )
          ) : null}

      {assetsLoading ? <p>Loading assets...</p> : null}
      {assetsError ? <p>Failed to load assets: {assetsError}</p> : null}
      {updateError ? <p>{updateError}</p> : null}
      {albumMembershipNotice ? (
        <p
          style={{
            color: albumMembershipNotice.kind === 'error' ? '#b00020' : '#136f2d',
            fontSize: '12px',
            margin: '0 0 8px 0'
          }}
        >
          {albumMembershipNotice.message}
        </p>
      ) : null}
      {peopleRecognitionNotice ? (
        <div
          style={{
            color: peopleRecognitionNotice.kind === 'error' ? '#b00020' : '#136f2d',
            fontSize: '12px',
            margin: '0 0 8px 0',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            flexWrap: 'wrap'
          }}
        >
          <span>{peopleRecognitionNotice.message}</span>
          {peopleRecognitionNotice.reviewAssetId ? (
            <Link
              to={`/people/review?assetId=${encodeURIComponent(peopleRecognitionNotice.reviewAssetId)}`}
              style={{ ...compareButtonStyle, textDecoration: 'none', padding: '4px 8px' }}
            >
              Review Faces
            </Link>
          ) : null}
        </div>
      ) : null}
      {!assetsLoading && !assetsError ? (
        hasNoAssets ? (
          <section style={emptyStateStyle}>
            <h2 style={emptyStateHeadingStyle}>No media assets yet</h2>
            <p style={emptyStateTextStyle}>
              Import photos to start reviewing and organizing your archive.
            </p>
            <button
              type="button"
              style={compareButtonStyle}
              onClick={() => handleOpenImportDialog()}
            >
              Import Assets
            </button>
          </section>
        ) : isSearchArea && !hasAppliedSearch ? (
          <section style={emptyStateStyle}>
            <h2 style={emptyStateHeadingStyle}>Ready to search</h2>
            <p style={emptyStateTextStyle}>Set search criteria and click Search.</p>
          </section>
        ) : hasFilteredAssets ? (
          <>
            <div style={isSearchArea && !isLoupeMode ? stickySearchAssetChromeStyle : stickyAssetChromeStyle}>
              {isSearchArea && !isLoupeMode ? (
                <div style={stickySearchSummaryBlockStyle}>
                  {activeContextSummary ? (
                    <div style={contextSummaryTitleRowStyle}>
                      <strong style={{ fontSize: '13px' }}>{activeContextSummary.title}</strong>
                      <span
                        style={
                          activeContextSummary.kind === 'smart-album'
                            ? smartAlbumContextSummaryBadgeStyle
                            : contextSummaryBadgeStyle
                        }
                      >
                        {activeContextSummary.badge}
                      </span>
                      <span style={{ color: '#666', fontSize: '13px' }}>
                        {visibleAssets.length} results
                      </span>
                    </div>
                  ) : (
                    <p style={{ color: '#666', fontSize: '13px', margin: 0 }}>
                      {visibleAssets.length} results
                    </p>
                  )}
                  {hasPendingSearchChanges ? (
                    <p style={{ color: '#7a5c00', fontSize: '12px', margin: '6px 0 0 0' }}>
                      Search criteria changed. Click Search to update results.
                    </p>
                  ) : null}
                  {isSearchFromSmartAlbum && activeSmartAlbum ? (
                    <div style={{ ...searchPeopleChipRowStyle, marginTop: '8px' }}>
                      <div style={smartAlbumChipStyle}>
                        {isActiveSmartAlbumView && !hasPendingSearchChanges
                          ? `Smart Album: ${activeSmartAlbum.label}`
                          : `Search from Smart Album: ${activeSmartAlbum.label}`}
                      </div>
                      {hasPendingSearchChanges ? (
                        <span style={{ color: '#7a5c00', fontSize: '12px' }}>Pending changes</span>
                      ) : hasDivergedSmartAlbumSearch ? (
                        <span style={{ color: '#7a5c00', fontSize: '12px' }}>Filters diverged</span>
                      ) : null}
                      <button
                        type="button"
                        style={compareButtonStyle}
                        onClick={clearSearchFilters}
                      >
                        Exit Smart Album
                      </button>
                    </div>
                  ) : null}
                  {appliedKeywordQueryActive && appliedKeywordQuery ? (
                    <div style={{ ...searchPeopleChipRowStyle, marginTop: '8px' }}>
                      <div style={selectionChipStyle}>
                        {(() => {
                          const clauseLabel = (c: KeywordQueryClause) => {
                            const label = keywordsById.get(c.keywordId)?.label ?? c.keywordId;
                            return c.includeDescendants ? `${label}+` : label;
                          };
                          const incLabels = appliedKeywordQuery.include.map(clauseLabel).join(', ');
                          const excLabels = appliedKeywordQuery.exclude.map(clauseLabel).join(', ');
                          const incText = incLabels
                            ? `${appliedKeywordQuery.includeMode === 'all' ? 'All of' : 'Any of'}: ${incLabels}`
                            : null;
                          const excText = excLabels ? `Excluding: ${excLabels}` : null;
                          return [incText, excText].filter(Boolean).join(' · ');
                        })()}
                      </div>
                      <button
                        type="button"
                        style={compareButtonStyle}
                        onClick={() => {
                          setSearchKeywordInclude([]);
                          setSearchKeywordExclude([]);
                        }}
                      >
                        Clear Keywords
                      </button>
                    </div>
                  ) : null}
                </div>
              ) : null}
              {!immersiveOpen ? (
                <AssetQuickBar
                  asset={selectedAsset}
                  currentIndex={isLoupeMode ? loupeSelectedAssetIndex : selectedAssetIndex}
                  totalCount={isLoupeMode ? loupeAssets.length : visibleAssets.length}
                  compact={isLoupeMode}
                />
              ) : null}
              {showFilmstrip ? (
                <AssetFilmstrip
                  assets={isLoupeMode ? loupeAssets : visibleAssets}
                  activeAssetId={selectedAssetId}
                  onSelectAsset={handleFilmstripSelectAsset}
                  onAssetContextMenu={handleFilmstripContextMenu}
                />
              ) : null}
            </div>
            {isLoupeMode && selectedAsset ? (
              <LoupeViewer
                asset={selectedAsset}
                onOpenImmersive={openImmersiveForAsset}
                onOpenContextMenu={(x, y) => setAssetContextMenu({ x, y })}
              />
            ) : null}
            {!isLoupeMode && isTimelineGridMode ? (
              <div style={timelineLayoutStyle}>
                {timelineMonthGroups.map((group) => (
                  <section
                    key={group.key}
                    style={groupSectionStyle}
                    ref={(element) => {
                      timelineSectionRefs.current[group.key] = element;
                    }}
                  >
                    <h3 style={timelineGroupHeaderStyle}>
                      {group.label}
                      <span style={groupMetaStyle}>
                        · {group.assets.length} {group.assets.length === 1 ? 'asset' : 'assets'}
                      </span>
                    </h3>
                    <div style={browseGridStyle}>
                      {group.assets.map((asset) => (
                        <AssetCard
                          key={asset.id}
                          asset={asset}
                          isSelected={selectedAssetIds.includes(asset.id)}
                          isActive={selectedAssetId === asset.id}
                          isUpdating={updatingAssetIds[asset.id] === true}
                          showPhotoStateBadge={showThumbnailPhotoStateBadges}
                          showKeywordAssignmentBadge={showThumbnailKeywordBadges}
                          showHasKeywordsBadge={showThumbnailHasKeywordsBadges}
                          showAiQueueBadge={showThumbnailEditQueueBadges}
                          showEditedImportBadge={showThumbnailEditedImportBadges}
                          showHasEditedVersionBadge={showThumbnailHasEditedVersionBadges}
                          editMethodBadges={getEditMethodBadgesForAsset(asset)}
                          showPhotoBridgeReadyBadge={showThumbnailPhotoBridgeReadyBadges && photoBridgeBadges.ready.has(asset.id)}
                          showPhotoBridgeEditedBadge={showThumbnailPhotoBridgeEditedBadges && photoBridgeBadges.edited.has(asset.id)}
                          showRatingBadge={showThumbnailRatingBadges}
                          showPeopleBadge={showThumbnailPeopleBadges}
                          showFilename={showGridFilenames}
                          orderingBadge={getOrderingBadgeForAsset(asset)}
                          aiQueueEntry={editQueueEntriesByAssetId.get(asset.id) ?? null}
                          touchSelectionMode={touchSelectionMode}
                          onCardClick={handleCardClick}
                          onCardDoubleClick={openImmersiveForAsset}
                          onLongPress={handleLongPress}
                          onCardContextMenu={handleAssetCardContextMenu}
                        />
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            ) : !isLoupeMode && isGroupedAlbumsPresentation ? (
              <>
                {checkedAlbumSections.map((section) => (
                  <section key={section.albumId} style={groupSectionStyle}>
                    <h3 style={groupHeaderStyle}>
                      {section.albumLabel}
                      <span style={groupMetaStyle}>
                        · {section.assets.length} {section.assets.length === 1 ? 'asset' : 'assets'}
                      </span>
                    </h3>
                    <div style={browseGridStyle}>
                      {section.assets.map((asset) => (
                        <AssetCard
                          key={`${section.albumId}-${asset.id}`}
                          asset={asset}
                          isSelected={selectedAssetIds.includes(asset.id)}
                          isActive={selectedAssetId === asset.id}
                          isUpdating={updatingAssetIds[asset.id] === true}
                          showPhotoStateBadge={showThumbnailPhotoStateBadges}
                          showKeywordAssignmentBadge={showThumbnailKeywordBadges}
                          showHasKeywordsBadge={showThumbnailHasKeywordsBadges}
                          showAiQueueBadge={showThumbnailEditQueueBadges}
                          showEditedImportBadge={showThumbnailEditedImportBadges}
                          showHasEditedVersionBadge={showThumbnailHasEditedVersionBadges}
                          editMethodBadges={getEditMethodBadgesForAsset(asset)}
                          showPhotoBridgeReadyBadge={showThumbnailPhotoBridgeReadyBadges && photoBridgeBadges.ready.has(asset.id)}
                          showPhotoBridgeEditedBadge={showThumbnailPhotoBridgeEditedBadges && photoBridgeBadges.edited.has(asset.id)}
                          showRatingBadge={showThumbnailRatingBadges}
                          showPeopleBadge={showThumbnailPeopleBadges}
                          showFilename={showGridFilenames}
                          orderingBadge={getOrderingBadgeForAsset(asset)}
                          aiQueueEntry={editQueueEntriesByAssetId.get(asset.id) ?? null}
                          touchSelectionMode={touchSelectionMode}
                          onCardClick={handleCardClick}
                          onCardDoubleClick={openImmersiveForAsset}
                          onLongPress={handleLongPress}
                          onCardContextMenu={handleAssetCardContextMenu}
                          manualOrderDragEnabled={
                            canDragReorderInCurrentAlbum && currentAlbumAssetIdSet.has(asset.id)
                          }
                          isManualOrderDragSource={
                            manualOrderDragAssetId !== null &&
                            (manualOrderDragAssetId === asset.id ||
                              (selectedAssetIdsInCurrentAlbum.length > 1 &&
                                selectedAssetIdsInCurrentAlbum.includes(manualOrderDragAssetId) &&
                                selectedAssetIdsInCurrentAlbum.includes(asset.id)))
                          }
                          manualOrderDropEdge={
                            manualOrderDropTarget?.assetId === asset.id ? manualOrderDropTarget.edge : null
                          }
                          onManualOrderDragStart={handleManualOrderCardDragStart}
                          onManualOrderDragOver={handleManualOrderCardDragOver}
                          onManualOrderDrop={handleManualOrderCardDrop}
                          onManualOrderDragEnd={handleManualOrderCardDragEnd}
                        />
                      ))}
                    </div>
                  </section>
                  ))}
                </>
            ) : !isLoupeMode ? (
              <div style={browseGridStyle}>
                {visibleAssets.map((asset) => (
                  <AssetCard
                    key={asset.id}
                    asset={asset}
                    isSelected={selectedAssetIds.includes(asset.id)}
                    isActive={selectedAssetId === asset.id}
                    isUpdating={updatingAssetIds[asset.id] === true}
                    showPhotoStateBadge={showThumbnailPhotoStateBadges}
                    showKeywordAssignmentBadge={showThumbnailKeywordBadges}
                    showHasKeywordsBadge={showThumbnailHasKeywordsBadges}
                    showAiQueueBadge={showThumbnailEditQueueBadges}
                    showEditedImportBadge={showThumbnailEditedImportBadges}
                    showHasEditedVersionBadge={showThumbnailHasEditedVersionBadges}
                    editMethodBadges={getEditMethodBadgesForAsset(asset)}
                    showPhotoBridgeReadyBadge={showThumbnailPhotoBridgeReadyBadges && photoBridgeBadges.ready.has(asset.id)}
                    showPhotoBridgeEditedBadge={showThumbnailPhotoBridgeEditedBadges && photoBridgeBadges.edited.has(asset.id)}
                    showRatingBadge={showThumbnailRatingBadges}
                    showPeopleBadge={showThumbnailPeopleBadges}
                          showFilename={showGridFilenames}
                          orderingBadge={getOrderingBadgeForAsset(asset)}
                    aiQueueEntry={editQueueEntriesByAssetId.get(asset.id) ?? null}
                    touchSelectionMode={touchSelectionMode}
                    onCardClick={handleCardClick}
                    onCardDoubleClick={openImmersiveForAsset}
                    onLongPress={handleLongPress}
                    onCardContextMenu={handleAssetCardContextMenu}
                    manualOrderDragEnabled={
                      canDragReorderInCurrentAlbum && currentAlbumAssetIdSet.has(asset.id)
                    }
                    isManualOrderDragSource={
                      manualOrderDragAssetId !== null &&
                      (manualOrderDragAssetId === asset.id ||
                        (selectedAssetIdsInCurrentAlbum.length > 1 &&
                          selectedAssetIdsInCurrentAlbum.includes(manualOrderDragAssetId) &&
                          selectedAssetIdsInCurrentAlbum.includes(asset.id)))
                    }
                    manualOrderDropEdge={
                      manualOrderDropTarget?.assetId === asset.id ? manualOrderDropTarget.edge : null
                    }
                    onManualOrderDragStart={handleManualOrderCardDragStart}
                    onManualOrderDragOver={handleManualOrderCardDragOver}
                    onManualOrderDrop={handleManualOrderCardDrop}
                    onManualOrderDragEnd={handleManualOrderCardDragEnd}
                  />
                ))}
              </div>
            ) : null}
          </>
        ) : (
          <>
            {isLibraryAlbumsMode && !hasCheckedAlbums ? (
              <p>Check one or more albums to browse their photos.</p>
            ) : isLibraryAlbumsMode && !hasAssetsInCheckedAlbumsInAreaScope ? (
              <p>The checked albums contain no selected photos yet.</p>
            ) : isLibraryAlbumsMode && !hasAssetsInCheckedAlbumsAfterFilters ? (
              <p>No photos in the checked albums match the current filters.</p>
            ) : isSearchArea ? (
              <>
                <p>
                  {isActiveSmartAlbumView && activeSmartAlbum
                    ? `No photos found for Smart Album "${activeSmartAlbum.label}".`
                    : hasDivergedSmartAlbumSearch && activeSmartAlbum
                    ? `No photos found for Search from Smart Album "${activeSmartAlbum.label}".`
                    : 'No photos match the current search filters.'}
                </p>
                {hasPendingSearchChanges ? (
                  <p style={{ color: '#7a5c00', fontSize: '12px', margin: '0 0 8px 0' }}>
                    Search criteria changed. Click Search to update results.
                  </p>
                ) : null}
              </>
            ) : primaryArea === 'Library' && !hasAreaScopedAssets ? (
              <p>No selected photos in the library yet.</p>
            ) : (
              <p>No visible assets match the current filters.</p>
            )}
            {!isSearchArea && hasActiveFilters ? (
              <div style={actionsStyle}>
                <button type="button" style={compareButtonStyle} onClick={clearFilters}>
                  Clear Filters
                </button>
              </div>
            ) : null}
            {isSearchArea && (hasActiveSearchFilters || hasAppliedSearch) ? (
              <div style={actionsStyle}>
                <button type="button" style={compareButtonStyle} onClick={clearSearchFilters}>
                  Clear Filters
                </button>
              </div>
            ) : null}
            {isLibraryAlbumsMode ? (
              <div style={actionsStyle}>
                <button
                  type="button"
                  style={compareButtonStyle}
                  onClick={() => setLibraryBrowseMode('Flat')}
                >
                  Switch to Flat
                </button>
                <button
                  type="button"
                  style={compareButtonStyle}
                  onClick={() => setLibraryBrowseMode('Timeline')}
                >
                  Switch to Timeline
                </button>
              </div>
            ) : null}
          </>
        )
      ) : null}
        </main>
        {renderRightPanel()}
        </div>
      </div>

      {slideshowActive && selectedAsset ? (
        <SlideshowViewer
          asset={selectedAsset}
          index={slideshowEffectiveIndex}
          total={slideshowAssets.length}
          isPlaying={slideshowPlaying}
          isLooping={slideshowLoop}
          isShuffled={slideshowShuffle}
          intervalMs={slideshowIntervalMs}
          keywordLabels={(selectedAsset.keywordIds ?? [])
            .map((id) => keywordsById.get(id)?.label ?? null)
            .filter((label): label is string => label !== null)}
          locationText={
            resolveAssetLocation(selectedAsset, albumNodesById, singleCheckedAlbumId, globalLocationDisplayMode).text
          }
          onExit={stopSlideshow}
          onFirst={handleSlideshowFirst}
          onPrevious={() => handleSlideshowRelative(-1)}
          onNext={() => handleSlideshowRelative(1)}
          onLast={handleSlideshowLast}
          onTogglePlayPause={toggleSlideshowPlayPause}
          onToggleLoop={handleToggleSlideshowLoop}
          onToggleShuffle={handleToggleSlideshowShuffle}
          onSetIntervalMs={setSlideshowIntervalMs}
          onActiveImageLoad={handleImmersiveActiveImageLoad}
        />
      ) : null}

      {immersiveOpen && selectedAsset ? (
        <ImmersiveViewer
          asset={selectedAsset}
          index={immersiveSelectedAssetIndex}
          total={immersiveAssets.length}
          hasPrevious={immersiveSelectedAssetIndex > 0}
          hasNext={
            immersiveSelectedAssetIndex >= 0 &&
            immersiveSelectedAssetIndex < immersiveAssets.length - 1
          }
          showFilename={showImmersiveFilename}
          onClose={closeImmersive}
          onPrevious={() => handleSelectRelativeInList(immersiveAssets, -1)}
          onNext={() => handleSelectRelativeInList(immersiveAssets, 1)}
          onActiveImageLoad={handleImmersiveActiveImageLoad}
          onOpenContextMenu={handleImmersiveContextMenu}
        />
      ) : null}

      {isCropping && cropAssetId !== null && cropBaselineMtime !== null ? (
        <CropWatcher
          assetId={cropAssetId}
          baselineMtime={cropBaselineMtime}
          onReimport={() => {
            setIsCropping(false);
            void handleReimportSelectedAsset();
          }}
          onCancel={() => setIsCropping(false)}
        />
      ) : null}

      {surveyOpen && surveyFocusedAsset ? (
        <SurveyMode
          assets={compareAssets}
          focusedAsset={surveyFocusedAsset}
          focusedIndex={surveyFocusedIndex}
          isUpdating={updatingAssetIds[surveyFocusedAsset.id] === true}
          canSetPhotoState={canInAlbum('set-photo-state', focusedAlbumWriterIds)}
          onClose={() => setSurveyOpen(false)}
          onFocusAsset={setSelectedAssetId}
          onOpenImmersiveAsset={openImmersiveForAsset}
          onSetPhotoState={handleSetPhotoState}
        />
      ) : null}

      {renderAlbumTreeContextMenu()}
      {renderAssetContextMenu()}

      <MoveAlbumTreeNodeDialog
        open={moveDialogNode !== null}
        nodes={albumTreeNodes}
        nodeToMove={moveDialogNode}
        onClose={() => setMoveDialogNodeId(null)}
        onMove={handleMoveTreeNode}
      />
      <CreateTopLevelGroupDialog
        open={createTopLevelGroupDialogOpen}
        nodes={albumTreeNodes}
        onClose={() => setCreateTopLevelGroupDialogOpen(false)}
        onCreate={handleCreateTopLevelGroupWithPosition}
      />
      <MoveAssetsToAlbumDialog
        open={moveAssetsDialogOpen}
        albums={albumTreeNodes}
        selectedAssetCount={selectedAssetsForAlbumMembershipAction.length}
        onClose={() => setMoveAssetsDialogOpen(false)}
        onMove={handleMoveSelectedAssetsToAlbum}
      />
      <SetCaptureDateDialog
        open={setCaptureDateDialogOpen}
        selectedAssetCount={selectedAssetIds.length}
        initialCaptureDateTime={selectedAssetIds.length === 1 ? selectedAssetForDetails?.captureDateTime ?? null : null}
        onClose={() => setSetCaptureDateDialogOpen(false)}
        onSave={handleUpdateSelectedAssetsCaptureDateTime}
      />
      <SetLocationDialog
        open={setLocationDialogOpen}
        selectedAssetCount={selectedAssetIds.length}
        existingLocationLabel={
          selectedAssetIds.length === 1 ? (selectedAssetResolvedLocation?.text ?? null) : null
        }
        currentLocation={selectedAssetIds.length === 1 ? selectedAssetForDetails : null}
        currentDisplayMode={
          selectedAssetIds.length === 1 ? (selectedAssetForDetails?.locationDisplayMode ?? null) : null
        }
        currentCustomLabel={
          selectedAssetIds.length === 1 ? (selectedAssetForDetails?.customLocationLabel ?? null) : null
        }
        {...(() => {
          // What "Default" means here: the album choice for this photo (or, for a
          // multi-selection, the album being viewed), else the global one.
          const albumIds =
            selectedAssetIds.length === 1
              ? (selectedAssetForDetails?.albumIds ?? [])
              : singleCheckedAlbumId
                ? [singleCheckedAlbumId]
                : [];
          const mode = resolveInheritedLocationDisplayMode(
            { albumIds },
            albumNodesById,
            singleCheckedAlbumId,
            globalLocationDisplayMode
          );
          // Same precedence as the resolver: the album being viewed first.
          const candidateAlbumIds =
            singleCheckedAlbumId && albumIds.includes(singleCheckedAlbumId)
              ? [singleCheckedAlbumId, ...albumIds]
              : albumIds;
          const sourceAlbum = candidateAlbumIds
            .map((albumId) => albumNodesById.get(albumId))
            .find((album) => album?.locationDisplayMode != null);
          return {
            inheritedDisplayMode: mode,
            inheritedDisplaySource: sourceAlbum ? `album "${sourceAlbum.label}"` : 'global'
          };
        })()}
        onClose={() => setSetLocationDialogOpen(false)}
        onSave={handleSaveLocation}
      />
      {(() => {
        const isEdit = addToEditQueueDialogMode === 'edit';
        const addableIds = selectedAssetIds.filter((id) => !editQueueAssetIdSet.has(id));
        const targetCount = isEdit ? 1 : addableIds.length;
        const singleId = isEdit
          ? selectedAsset?.id ?? null
          : addableIds.length === 1
            ? addableIds[0] ?? null
            : null;
        const singleFilename = singleId
          ? visibleAssets.find((a) => a.id === singleId)?.filename ?? ''
          : '';
        const existingEntry =
          isEdit && selectedAsset
            ? editQueueEntries.find((e) => e.assetId === selectedAsset.id) ?? null
            : null;
        return (
          <AddToEditQueueDialog
            open={addToEditQueueDialogOpen}
            mode={addToEditQueueDialogMode}
            assetCount={targetCount}
            assetFilename={singleFilename}
            alreadyQueuedCount={isEdit ? 0 : selectedAssetIds.length - addableIds.length}
            existingNote={existingEntry?.note ?? ''}
            existingEditType={existingEntry?.editType ?? EditType.Unspecified}
            onClose={() => setAddToEditQueueDialogOpen(false)}
            onConfirm={(note, editType) => void handleAddToEditQueue(note, editType)}
          />
        );
      })()}
      {slidesToPrepare ? (
        <PrepareSlidesDialog slides={slidesToPrepare.slides} otherCount={slidesToPrepare.otherCount} onClose={() => setSlidesToPrepare(null)} />
      ) : null}
      <EditQueueDialog
        open={editQueueDialogOpen}
        entries={editQueueEntries}
        loading={editQueueLoading}
        refreshing={editQueueRefreshing}
        error={editQueueError}
        exporting={editQueueExporting}
        importResults={editQueueImportResults}
        importError={editQueueImportError}
        importing={editQueueImporting}
        clearFolderNotice={editQueueClearFolderNotice}
        clearFolderError={editQueueClearFolderError}
        editFolderFiles={editFolderFiles}
        editFolderInfo={editFolderInfo}
        editFolderFilesLoading={editFolderFilesLoading}
        editFolderFilesError={editFolderFilesError}
        importCandidateCount={editQueueImportCandidateCount}
        exportResults={editQueueExportResults}
        classifyCandidates={editQueueClassifyCandidates}
        classifyCommitting={editQueueClassifyCommitting}
        onClose={() => {
          setEditQueueDialogOpen(false);
          handleCancelClassifyImport();
        }}
        onRefresh={() => void refreshEditQueueDialog()}
        onRemove={(assetId) => void handleRemoveFromEditQueue(assetId)}
        onExport={(assetIds) => void handleExportEditQueue(assetIds, 'export')}
        onEditWithChatGpt={(assetIds) => void handleEditWithChatGpt(assetIds)}
        autoImportAttention={autoImportAttention}
        onImport={() => void handleImportEditedFiles()}
        onClearQueue={() => void handleClearEditQueue()}
        onClearFolder={(filenames) => void handleClearEditFolder(filenames)}
        onDeleteEditFolderFile={(filename) => void handleDeleteEditFolderFile(filename)}
        onSaveNote={(assetId, note) => handleSaveEditQueueNote(assetId, note)}
        onSaveEditType={(assetId, editType) => void handleSaveEditQueueEditType(assetId, editType)}
        onNavigate={(assetId, albumId) => handleNavigateToEditQueueAsset(assetId, albumId)}
        onCancelClassify={handleCancelClassifyImport}
        onConfirmClassify={(files) => void handleConfirmClassifyImport(files)}
      />
      <ExportQueueResultDialog
        open={editQueueExportDialogOpen}
        exporting={editQueueExporting}
        notice={editQueueExportNotice}
        error={editQueueExportError}
        results={editQueueExportResults}
        exportPath={editFolderInfo?.folders.exportPath ?? null}
        forChatGpt={editQueueExportForChatGpt}
        onExportAnyway={(assetIds) => void handleExportEditQueue(assetIds, 'export', assetIds)}
        onClose={() => {
          setEditQueueExportDialogOpen(false);
          setEditQueueExportNotice(null);
          setEditQueueExportError(null);
          setEditQueueExportResults(null);
        }}
      />
      <AutoImportNotice text={autoImportNotice} onClose={() => setAutoImportNotice(null)} />
      <EditDiagnosticsDialog
        open={editDiagnosticsDialogOpen}
        onClose={() => setEditDiagnosticsDialogOpen(false)}
      />
      <EditLookupDialog
        open={editLookupDialogOpen}
        onClose={() => setEditLookupDialogOpen(false)}
        onNavigate={(assetId, albumId) => handleNavigateToEditQueueAsset(assetId, albumId)}
      />
      <EditHistoryDialog
        open={editHistoryDialogOpen}
        entries={editHistoryEntries}
        archives={editHistoryArchives}
        loading={editHistoryLoading}
        error={editHistoryError}
        onClose={() => setEditHistoryDialogOpen(false)}
        onArchive={(entryIds, name) => handleCreateEditHistoryArchive(entryIds, name)}
        onAppendToArchive={(entryIds, archiveId) => handleAppendToEditHistoryArchive(entryIds, archiveId)}
        onOpenArchives={() => handleOpenEditHistoryArchives()}
        onNavigate={(assetId, albumId) => handleNavigateToEditQueueAsset(assetId, albumId)}
        onSaveNote={(entryId, note) => handleSaveEditHistoryNote(entryId, note)}
      />
      <EditHistoryArchivesDialog
        open={editHistoryArchivesDialogOpen}
        archives={editHistoryArchives}
        loading={editHistoryArchivesLoading}
        error={editHistoryArchivesError}
        onClose={() => setEditHistoryArchivesDialogOpen(false)}
        onView={(archiveId, archiveName) => void handleViewEditHistoryArchive(archiveId, archiveName)}
        onRename={(archiveId, newName) => handleRenameEditHistoryArchive(archiveId, newName)}
        onDelete={(archiveId) => handleDeleteEditHistoryArchive(archiveId)}
      />
      <EditHistoryArchiveViewDialog
        open={editHistoryArchiveViewDialogOpen}
        archiveName={editHistoryArchiveViewName}
        entries={editHistoryArchiveViewEntries}
        loading={editHistoryArchiveViewLoading}
        error={editHistoryArchiveViewError}
        onClose={() => setEditHistoryArchiveViewDialogOpen(false)}
        onNavigate={(assetId, albumId) => handleNavigateToEditQueueAsset(assetId, albumId)}
      />
      <PublishToGooglePhotosDialog
        open={publishToGooglePhotosOpen}
        selectedAssetIds={selectedAssetIds}
        visibleAssetIds={visibleAssets.map((a) => a.id)}
        onClose={() => setPublishToGooglePhotosOpen(false)}
      />
      <PrintDialog
        open={printDialogOpen}
        assets={visibleAssets.filter((a) => selectedAssetIds.includes(a.id))}
        onClose={() => setPrintDialogOpen(false)}
      />
      <ExportPhotosDialog
        open={exportPhotosDialogOpen}
        assetIds={selectedAssetIds}
        assetsById={assetsById}
        onClose={() => setExportPhotosDialogOpen(false)}
      />
      {sendToFrameOpen ? (
        <SendToFrameDialog
          assets={slideshowAssets}
          isSelection={selectedAssetIds.length > 1}
          suggestedName={
            (isLibraryArea ? singleCheckedAlbumSection?.albumLabel ?? activeSmartAlbum?.label : undefined) ?? ''
          }
          placeFor={framePlaceFor}
          onClose={() => setSendToFrameOpen(false)}
        />
      ) : null}
      {addToShowOpen ? (
        <AddToShowDialog assets={compareAssets} placeFor={framePlaceFor} onClose={() => setAddToShowOpen(false)} />
      ) : null}

      <ImportAssetsDialog
        open={importDialogOpen}
        initialAlbumDestination={importDialogInitialAlbumDestination}
        onClose={() => {
          setImportDialogOpen(false);
          setImportDialogInitialAlbumDestination(null);
        }}
        onImportCompleted={() => {
          void loadAssets({ showLoading: false, preserveCachedFirstPage: false });
          void loadAlbumTreeNodes({ showLoading: false });
          void loadAlbumAssetCounts();
          void loadAlbumCaptureDateRanges();
        }}
        onOpenManifestImport={() => setSuppliedDisplayImportOpen(true)}
        onOpenAttachNef={() => setAttachNefOpen(true)}
      />
      {assetIdsToMove ? (
        <MoveFilesDialog
          assetIds={assetIdsToMove}
          onClose={() => setAssetIdsToMove(null)}
          onMoved={async () => {
            await loadAssets({ showLoading: false });
            if (selectedAssetId) setSelectedAssetDetails(await loadAssetDetails(selectedAssetId));
          }}
        />
      ) : null}
      <AttachNefDialog
        open={attachNefOpen}
        onClose={() => setAttachNefOpen(false)}
        onAttached={() => void loadAssets({ showLoading: false, preserveCachedFirstPage: false })}
      />
      <SuppliedDisplayImportDialog
        open={suppliedDisplayImportOpen}
        onClose={() => setSuppliedDisplayImportOpen(false)}
        onImportCompleted={() => {
          void loadAssets({ showLoading: false, preserveCachedFirstPage: false });
          void loadAlbumAssetCounts();
          void loadAlbumCaptureDateRanges();
        }}
      />
      <ManageAlbumWritersDialog
        album={manageWritersAlbum}
        users={users}
        onClose={() => setManageWritersAlbum(null)}
        onAlbumUpdated={(updated) => {
          setAlbumTreeNodes((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
          setManageWritersAlbum(updated);
        }}
      />
      <AlbumDefaultLocationDialog
        open={defaultLocationAlbum !== null}
        albumLabel={defaultLocationAlbum?.label ?? ''}
        existingLocationLabel={
          defaultLocationAlbum
            ? formatAlbumDefaultLocation(
                defaultLocationAlbum,
                defaultLocationAlbum.locationDisplayMode ?? globalLocationDisplayMode
              )
            : null
        }
        onClose={() => setDefaultLocationAlbum(null)}
        onSave={handleSaveAlbumDefaultLocation}
      />
      <AlbumLocationDisplayDialog
        open={locationDisplayAlbum !== null}
        albumLabel={locationDisplayAlbum?.label ?? ''}
        currentMode={locationDisplayAlbum?.locationDisplayMode ?? null}
        globalMode={globalLocationDisplayMode}
        onClose={() => setLocationDisplayAlbum(null)}
        onSave={handleSaveAlbumLocationDisplay}
      />
      {fillMissingLocationsAlbum ? (
        <FillMissingLocationsDialog
          open={fillMissingLocationsAlbum !== null}
          albumId={fillMissingLocationsAlbum.id}
          albumLabel={fillMissingLocationsAlbum.label}
          locationDisplayMode={fillMissingLocationsAlbum.locationDisplayMode ?? globalLocationDisplayMode}
          onClose={() => setFillMissingLocationsAlbum(null)}
          onApplied={() => void loadAssets({ showLoading: false, preserveCachedFirstPage: false })}
        />
      ) : null}
      {changePinOpen ? (
        <ChangePinDialog onClose={() => setChangePinOpen(false)} />
      ) : null}
      <KeywordManagementDialog
        open={keywordManagementDialogOpen}
        onClose={() => setKeywordManagementDialogOpen(false)}
        onKeywordsChanged={() => {
          void loadKeywords({ showLoading: false });
        }}
      />
      <HelpDialog open={helpDialogOpen} onClose={() => setHelpDialogOpen(false)} />
      <MaintenanceDialog
        open={maintenanceDialogOpen}
        onClose={() => setMaintenanceDialogOpen(false)}
        onMaintenanceCompleted={() => {
          void loadAssets({ showLoading: false });
          void loadAlbumTreeNodes({ showLoading: false });
          void loadAlbumAssetCounts();
          void loadAlbumCaptureDateRanges();
        }}
        albumTreeNodes={albumTreeNodes}
        onOpenSmartAlbum={(smartAlbum) => {
          applySmartAlbumToSearch(smartAlbum);
          setMaintenanceDialogOpen(false);
        }}
        onSmartAlbumsChanged={() => {
          void loadSmartAlbums({ showLoading: false });
        }}
      />
      <AssetPeopleReviewDialog
        open={assetPeopleReviewDialogOpen}
        asset={isLibraryArea && selectedAssetIds.length === 1 ? selectedAssetForDetails : null}
        initialState={selectedAssetPeopleStatus}
        onClose={() => setAssetPeopleReviewDialogOpen(false)}
        onUpdated={() =>
          selectedAssetId && isLibraryArea && selectedAssetIds.length === 1
            ? loadSelectedAssetPeopleStatus(selectedAssetId)
            : undefined
        }
      />
      <ScopedPeopleMaintenanceDialog
        open={scopedPeopleDialogOpen}
        scopeType={currentScopedPeopleScope?.scopeType ?? 'No scope'}
        scopeLabel={currentScopedPeopleScope?.scopeLabel ?? 'No scoped people source'}
        scopeSourceLabel={currentScopedPeopleScope?.scopeSourceLabel ?? 'No scope'}
        assetCount={currentScopedPeopleScope?.assetIds.length ?? 0}
        summary={scopedPeopleSummary}
        summaryLoading={scopedPeopleSummaryLoading}
        busyAction={scopedPeopleBusyAction}
        errorMessage={scopedPeopleError}
        noticeMessage={scopedPeopleNotice}
        onClose={() => setScopedPeopleDialogOpen(false)}
        onRunRecognition={() => void runPeopleRecognitionForAssetScope(false)}
        onReprocessRecognition={() => void runPeopleRecognitionForAssetScope(true)}
        onOpenReview={handleOpenScopedPeopleReview}
      />
      {runSummary ? (
        <PeopleRecognitionRunSummaryDialog
          open
          summary={runSummary}
          isRefreshing={runSummaryRefreshing}
          onClose={dismissRunSummary}
          onReview={handleRunSummaryReview}
          onConfirmSuggestedMatches={() => { void handleRunSummaryConfirmSuggested(); }}
          isConfirmingSuggested={runSummaryConfirmingSuggested}
          onShowNoFaceAssets={handleRunSummaryShowNoFaceAssets}
          onShowFailedAssets={handleRunSummaryShowFailedAssets}
        />
      ) : null}
    </div>
  );
}

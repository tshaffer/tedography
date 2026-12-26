import type { HelpTopic } from '../types.js';
import { gettingStarted } from './gettingStarted.js';
import { importingPhotos } from './importingPhotos.js';
import { reviewingPhotos } from './reviewingPhotos.js';
import { supportedFileFormats } from './supportedFileFormats.js';
import { viewingAndBrowsing } from './viewingAndBrowsing.js';
import { albumManagement } from './albumManagement.js';
import { keywords } from './keywords.js';
import { smartAlbums } from './smartAlbums.js';
import { location } from './location.js';
import { searching } from './searching.js';
import { photoAdjustments } from './photoAdjustments.js';
import { editQueue } from './editQueue.js';
import { editingScannedSlides } from './editingScannedSlides.js';
import { photoBridge } from './photoBridge.js';
import { externalEditingTopics } from './externalEditing.generated.js';
import { sharingAndPrinting } from './sharingAndPrinting.js';
import { people } from './people.js';
import { peopleReviewAndMaintenance } from './peopleReviewAndMaintenance.js';
import { maintenance } from './maintenance.js';
import { movingFiles } from './movingFiles.js';
import { usersAndPermissions } from './usersAndPermissions.js';
import { runningOnTheNetwork } from './runningOnTheNetwork.js';

export const helpTopics: HelpTopic[] = [
  gettingStarted,
  importingPhotos,
  supportedFileFormats,
  reviewingPhotos,
  viewingAndBrowsing,
  albumManagement,
  movingFiles,
  keywords,
  smartAlbums,
  location,
  searching,
  photoAdjustments,
  editQueue,
  editingScannedSlides,
  photoBridge,
  ...externalEditingTopics,
  sharingAndPrinting,
  people,
  peopleReviewAndMaintenance,
  maintenance,
  usersAndPermissions,
  runningOnTheNetwork,
];

/** Fixed display order for help categories in the browsable index. */
export const helpCategoryOrder: string[] = [
  'Basics',
  'Organizing',
  'Search',
  'Editing',
  'External Editing',
  'Sharing',
  'People',
  'Admin',
];

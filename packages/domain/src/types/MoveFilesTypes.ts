/** Moving photos' files to another folder of their storage root. */
export interface MoveFilesRequest {
  rootId: string;
  assetIds: string[];
  // Relative to the storage root. Created if it doesn't exist.
  folder: string;
  // Move a photo's edited copies, and a copy's original, along with it.
  includeEditedCopies: boolean;
}

export type MoveFilesStatus =
  | 'ready' // will move
  | 'moved'
  | 'alreadyThere'
  | 'nameTaken' // a different file there has the name
  | 'identical' // the same file is already there
  | 'editing' // exported for editing and not finished
  | 'slide'
  | 'heldBack' // its original or edited copy can't move
  | 'missing'
  | 'error';

export interface MoveFilesItem {
  assetId: string;
  filename: string;
  // The folder it is in (after a move, the folder it came from).
  from: string;
  status: MoveFilesStatus;
  message: string;
  // Everything that moves with it, including the photo itself.
  files: string[];
  // Not selected: added because it is an edited copy or an original of a selected photo.
  added: boolean;
}

export interface MoveFilesResponse {
  // As it is spelled on disk.
  folder: string;
  folderExists: boolean;
  items: MoveFilesItem[];
}

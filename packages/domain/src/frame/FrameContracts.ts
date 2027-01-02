// Sending a show to the Tedography Frame app (see Docs/FRAME_APP_DESIGN.md).

/** The times per photo the dialog and the app offer. */
export const FRAME_SECONDS_PER_PHOTO = [1, 3, 5, 10, 15, 30] as const;

export interface FrameStatusResponse {
  // TEDOGRAPHY_FRAME_LIBRARY is set.
  enabled: boolean;
}

export interface FrameShowPhotoInput {
  assetId: string;
  // Finished caption text, sent even when captions are off so they can be turned on later.
  date?: string;
  place?: string;
}

export interface FrameSendRequest {
  name: string;
  secondsPerPhoto: number;
  shuffle: boolean;
  // Whether captions are showing when the show starts.
  captions: boolean;
  // Point to the photos on their drive instead of copying them.
  links: boolean;
  // In playing order.
  photos: FrameShowPhotoInput[];
}

export interface FrameSendJob {
  id: string;
  name: string;
  status: 'working' | 'sent' | 'failed';
  // Photos copied or linked so far, out of those being sent.
  done: number;
  total: number;
  skippedVideos: number;
  // Why it failed; or, when sent, why the app didn't open.
  problem: string | null;
}

/** A show in the Tedography Frame app's library. */
export interface FrameShowSummary {
  id: string;
  name: string;
  photoCount: number;
  createdAt: string | null;
  secondsPerPhoto: number;
  shuffle: boolean;
  captions: boolean;
  // Links to the photos instead of copies.
  links: boolean;
}

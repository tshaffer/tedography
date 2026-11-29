import mongoose, { type Model, Schema } from 'mongoose';

export interface EditCheckDismissalDocument {
  // The dismissKey of a "Check Edit Queue" finding.
  key: string;
  dismissedAt: string;
}

// Findings the user has asked the check to stop showing. Keys hold file paths,
// so they are stored untrimmed.
const editCheckDismissalSchema = new Schema<EditCheckDismissalDocument>(
  {
    key: { type: String, required: true, unique: true, index: true },
    dismissedAt: { type: String, required: true },
  },
  {
    collection: 'editCheckDismissals',
    versionKey: false,
    strict: true,
  }
);

export const EditCheckDismissalModel: Model<EditCheckDismissalDocument> =
  (mongoose.models.EditCheckDismissal as Model<EditCheckDismissalDocument> | undefined) ??
  mongoose.model<EditCheckDismissalDocument>('EditCheckDismissal', editCheckDismissalSchema);

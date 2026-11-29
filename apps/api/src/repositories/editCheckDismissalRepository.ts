import { EditCheckDismissalModel } from '../models/editCheckDismissalModel.js';

export async function listDismissedKeys(): Promise<Set<string>> {
  const records = await EditCheckDismissalModel.find({}, { _id: 0, key: 1 }).lean<{ key: string }[]>();
  return new Set(records.map((r) => r.key));
}

export async function addDismissals(keys: string[], now = new Date()): Promise<void> {
  await EditCheckDismissalModel.bulkWrite(
    keys.map((key) => ({
      updateOne: {
        filter: { key },
        update: { $setOnInsert: { key, dismissedAt: now.toISOString() } },
        upsert: true,
      },
    }))
  );
}

export async function removeDismissals(keys: string[]): Promise<void> {
  await EditCheckDismissalModel.deleteMany({ key: { $in: keys } });
}

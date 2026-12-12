/**
 * One supplied-display import at a time, across the manifest import route and
 * SlideScan display replacements: two overlapping runs could race on the same
 * entries (both see "new" and create an asset, or both replace a display).
 */
let running = false;

export class SuppliedDisplayImportBusyError extends Error {
  constructor() {
    super('Another manifest import is running; try again when it finishes');
  }
}

export async function withSuppliedDisplayImportLock<T>(fn: () => Promise<T>): Promise<T> {
  if (running) throw new SuppliedDisplayImportBusyError();
  running = true;
  try {
    return await fn();
  } finally {
    running = false;
  }
}

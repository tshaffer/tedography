import path from 'node:path';
import {
  SUPPLIED_DISPLAY_MANIFEST_KIND,
  SUPPLIED_DISPLAY_MANIFEST_VERSION,
  type SuppliedDisplayManifest,
  type SuppliedDisplayManifestEntry
} from '@tedography/domain';
import { normalizeRelativePath } from '../storagePathUtils.js';
import { isInSuppliedDisplayFolder } from './displayFiles.js';

export class SuppliedDisplayManifestError extends Error {}

const SHA256_PATTERN = /^[a-f0-9]{64}$/;
// A date ("1982-06-15") or a date-time without a time zone ("1982-06-15T10:00:00").
const HISTORICAL_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2})?)?$/;

/** A manifest entry after its own fields have been checked; per-entry problems are kept, not thrown. */
export interface ParsedManifestEntry {
  index: number;
  originalRelativePath: string;
  originalSha256: string;
  displayPath: string;
  displaySha256: string;
  externalId: string | null;
  historicalDate: Date | null;
  problem: string | null;
}

export interface ParsedSuppliedDisplayManifest {
  storageRootId: string;
  cameraRole: 'scanner' | null;
  entries: ParsedManifestEntry[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseHistoricalDate(value: unknown): { date: Date | null; problem: string | null } {
  if (value === undefined || value === null) {
    return { date: null, problem: null };
  }
  const raw = isRecord(value) ? value.value : undefined;
  if (typeof raw !== 'string' || !HISTORICAL_DATE_PATTERN.test(raw.trim())) {
    return { date: null, problem: 'historicalDate.value must look like 1982-06-15 or 1982-06-15T10:00:00' };
  }
  const trimmed = raw.trim();
  // Interpret a bare date or date-time as UTC so the stored value doesn't drift with the server's zone.
  const date = new Date(trimmed.length === 10 ? `${trimmed}T00:00:00Z` : `${trimmed}Z`);
  if (Number.isNaN(date.getTime())) {
    return { date: null, problem: 'historicalDate.value is not a real date' };
  }
  return { date, problem: null };
}

function parseEntry(raw: unknown, index: number): ParsedManifestEntry {
  const entry: ParsedManifestEntry = {
    index,
    originalRelativePath: '',
    originalSha256: '',
    displayPath: '',
    displaySha256: '',
    externalId: null,
    historicalDate: null,
    problem: null
  };

  if (!isRecord(raw)) {
    entry.problem = 'Entry is not an object';
    return entry;
  }
  const fields = raw as Partial<Record<keyof SuppliedDisplayManifestEntry, unknown>>;

  const problems: string[] = [];
  if (typeof fields.originalRelativePath !== 'string' || fields.originalRelativePath.trim() === '') {
    problems.push('originalRelativePath is required');
  } else if (path.isAbsolute(fields.originalRelativePath)) {
    entry.originalRelativePath = fields.originalRelativePath;
    problems.push('originalRelativePath must be relative to the storage root');
  } else {
    entry.originalRelativePath = fields.originalRelativePath;
    try {
      entry.originalRelativePath = normalizeRelativePath(fields.originalRelativePath);
      if (entry.originalRelativePath === '') problems.push('originalRelativePath is required');
      if (isInSuppliedDisplayFolder(entry.originalRelativePath)) {
        problems.push('originalRelativePath points inside a supplied-display folder');
      }
    } catch (error) {
      problems.push(`originalRelativePath is invalid: ${(error as Error).message}`);
    }
  }

  if (typeof fields.originalSha256 !== 'string' || !SHA256_PATTERN.test(fields.originalSha256.trim().toLowerCase())) {
    problems.push('originalSha256 must be a 64-character hex SHA-256');
  } else {
    entry.originalSha256 = fields.originalSha256.trim().toLowerCase();
  }

  if (typeof fields.displayPath !== 'string' || fields.displayPath.trim() === '') {
    problems.push('displayPath is required');
  } else {
    entry.displayPath = fields.displayPath.trim();
  }

  if (typeof fields.displaySha256 !== 'string' || !SHA256_PATTERN.test(fields.displaySha256.trim().toLowerCase())) {
    problems.push('displaySha256 must be a 64-character hex SHA-256');
  } else {
    entry.displaySha256 = fields.displaySha256.trim().toLowerCase();
  }

  if (fields.externalId !== undefined && fields.externalId !== null) {
    if (typeof fields.externalId !== 'string' || fields.externalId.trim() === '') {
      problems.push('externalId must be a non-empty string when present');
    } else {
      entry.externalId = fields.externalId.trim();
    }
  }

  const historical = parseHistoricalDate(fields.historicalDate);
  entry.historicalDate = historical.date;
  if (historical.problem) problems.push(historical.problem);

  entry.problem = problems.length > 0 ? problems.join('; ') : null;
  return entry;
}

/**
 * Parses and checks a manifest. Problems with the manifest as a whole throw;
 * problems with one entry are recorded on that entry so the rest can proceed.
 * Entries that name the same original, the same display file, or the same
 * display content are all marked, since none of them can be trusted.
 */
export function parseSuppliedDisplayManifest(text: string): ParsedSuppliedDisplayManifest {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch (error) {
    throw new SuppliedDisplayManifestError(`Manifest is not valid JSON: ${(error as Error).message}`);
  }

  if (!isRecord(raw)) {
    throw new SuppliedDisplayManifestError('Manifest must be a JSON object');
  }
  const manifest = raw as Partial<Record<keyof SuppliedDisplayManifest, unknown>>;

  if (manifest.kind !== SUPPLIED_DISPLAY_MANIFEST_KIND) {
    throw new SuppliedDisplayManifestError(`Manifest kind must be "${SUPPLIED_DISPLAY_MANIFEST_KIND}"`);
  }
  if (manifest.manifestVersion !== SUPPLIED_DISPLAY_MANIFEST_VERSION) {
    throw new SuppliedDisplayManifestError(
      `Unsupported manifestVersion ${String(manifest.manifestVersion)}; this Tedography reads version ${SUPPLIED_DISPLAY_MANIFEST_VERSION}`
    );
  }
  if (typeof manifest.storageRootId !== 'string' || manifest.storageRootId.trim() === '') {
    throw new SuppliedDisplayManifestError('Manifest storageRootId is required');
  }
  if (manifest.cameraRole !== undefined && manifest.cameraRole !== null && manifest.cameraRole !== 'scanner') {
    throw new SuppliedDisplayManifestError('Manifest cameraRole must be "scanner" when present');
  }
  if (!Array.isArray(manifest.entries)) {
    throw new SuppliedDisplayManifestError('Manifest entries must be an array');
  }

  const entries = manifest.entries.map((entry, index) => parseEntry(entry, index));

  const markDuplicates = (keyOf: (entry: ParsedManifestEntry) => string, label: string): void => {
    const groups = new Map<string, ParsedManifestEntry[]>();
    for (const entry of entries) {
      const key = keyOf(entry);
      if (!key) continue;
      groups.set(key, [...(groups.get(key) ?? []), entry]);
    }
    for (const group of groups.values()) {
      if (group.length < 2) continue;
      const others = group.map((entry) => entry.index);
      for (const entry of group) {
        const note = `${label} appears in more than one entry (entries ${others.join(', ')})`;
        entry.problem = entry.problem ? `${entry.problem}; ${note}` : note;
      }
    }
  };
  markDuplicates((entry) => entry.originalRelativePath.toLowerCase(), 'The same original');
  markDuplicates((entry) => entry.displayPath, 'The same display file');
  markDuplicates((entry) => entry.displaySha256, 'The same display content');

  return {
    storageRootId: manifest.storageRootId.trim(),
    cameraRole: manifest.cameraRole === 'scanner' ? 'scanner' : null,
    entries
  };
}

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { EditDiagnosticCheck, EditDiagnosticsReport } from '@tedography/domain';
import { diagnosticHeadline, formatDiagnosticsReport, groupDiagnosticChecks } from './editDiagnosticsText';

const check = (id: string, status: EditDiagnosticCheck['status']): EditDiagnosticCheck => ({
  id,
  title: `Title ${id}`,
  status,
  summary: `Summary ${id}.`,
  items: [],
});

const report = (checks: EditDiagnosticCheck[]): EditDiagnosticsReport => ({
  generatedAt: '2026-01-01T12:00:00.000Z',
  totals: { queued: 1, workingFileLinks: 2, historyEntries: 1, filesScanned: 3 },
  checks,
});

describe('edit queue check report', () => {
  it('lists the most urgent checks first and omits empty groups', () => {
    const groups = groupDiagnosticChecks(report([check('a', 'passed'), check('b', 'attention')]));
    assert.deepEqual(groups.map((g) => g.status), ['attention', 'passed']);
  });

  it('does not claim a clean result when something was skipped', () => {
    assert.equal(diagnosticHeadline(report([check('a', 'passed')])), 'No problems found.');
    assert.match(diagnosticHeadline(report([check('a', 'skipped')])), /could not be checked/);
    assert.equal(diagnosticHeadline(report([check('a', 'attention')])), '1 check needs attention.');
  });

  it('includes every item and its advice in the copied text', () => {
    const detailed: EditDiagnosticCheck = {
      ...check('a', 'attention'),
      items: [{ name: 'IMG_1.jpg', detail: 'Missing.' }],
      advice: 'Restore it.',
    };
    const text = formatDiagnosticsReport(report([detailed]));
    assert.match(text, /== Needs attention ==\nTitle a: Summary a\.\n {2}- IMG_1\.jpg: Missing\.\n {2}What to do: Restore it\./);
    assert.match(text, /1 queued · 2 working-file records · 1 history entry · 3 photo files scanned/);
  });
});

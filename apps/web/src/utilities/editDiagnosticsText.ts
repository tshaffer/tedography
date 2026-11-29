import type { EditDiagnosticCheck, EditDiagnosticStatus, EditDiagnosticsReport } from '@tedography/domain';

// Presentation of a "Check Edit Queue" report, shared by the dialog and Copy Report.

export const DIAGNOSTIC_STATUS_ORDER: EditDiagnosticStatus[] = ['attention', 'info', 'skipped', 'passed'];

export const DIAGNOSTIC_STATUS_LABELS: Record<EditDiagnosticStatus, string> = {
  attention: 'Needs attention',
  info: 'For your information',
  skipped: 'Not checked',
  passed: 'Passed',
};

export interface DiagnosticGroup {
  status: EditDiagnosticStatus;
  label: string;
  checks: EditDiagnosticCheck[];
}

/** The report's checks by status, most urgent first; empty groups are left out. */
export function groupDiagnosticChecks(report: EditDiagnosticsReport): DiagnosticGroup[] {
  return DIAGNOSTIC_STATUS_ORDER.map((status) => ({
    status,
    label: DIAGNOSTIC_STATUS_LABELS[status],
    checks: report.checks.filter((c) => c.status === status),
  })).filter((group) => group.checks.length > 0);
}

export function diagnosticHeadline(report: EditDiagnosticsReport): string {
  const attention = report.checks.filter((c) => c.status === 'attention').length;
  if (attention > 0) {
    return `${attention} ${attention === 1 ? 'check needs' : 'checks need'} attention.`;
  }
  return report.checks.some((c) => c.status === 'skipped')
    ? 'No problems found, but some things could not be checked.'
    : 'No problems found.';
}

export function describeDiagnosticTotals(report: EditDiagnosticsReport): string {
  const { queued, workingFileLinks, historyEntries, filesScanned } = report.totals;
  return [
    `${queued} queued`,
    `${workingFileLinks} working-file ${workingFileLinks === 1 ? 'record' : 'records'}`,
    `${historyEntries} history ${historyEntries === 1 ? 'entry' : 'entries'}`,
    `${filesScanned} photo ${filesScanned === 1 ? 'file' : 'files'} scanned`,
  ].join(' · ');
}

/** The whole report as plain text, for pasting elsewhere. */
export function formatDiagnosticsReport(report: EditDiagnosticsReport): string {
  const lines = [
    'Tedography Edit Queue check',
    new Date(report.generatedAt).toLocaleString(),
    describeDiagnosticTotals(report),
    diagnosticHeadline(report),
  ];
  for (const group of groupDiagnosticChecks(report)) {
    lines.push('', `== ${group.label} ==`);
    for (const check of group.checks) {
      lines.push(`${check.title}: ${check.summary}`);
      for (const item of check.items) {
        lines.push(`  - ${item.name}: ${item.detail}`);
      }
      if (check.advice) {
        lines.push(`  What to do: ${check.advice}`);
      }
    }
  }
  return `${lines.join('\n')}\n`;
}

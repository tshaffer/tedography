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

/** The checks without dismissed findings; a check with nothing else left is dropped. */
export function visibleDiagnosticChecks(report: EditDiagnosticsReport): EditDiagnosticCheck[] {
  return report.checks.flatMap((check) => {
    const items = check.items.filter((item) => !item.dismissed);
    return check.items.length > 0 && items.length === 0 ? [] : [{ ...check, items }];
  });
}

export interface DismissedFinding {
  key: string;
  checkTitle: string;
  name: string;
  detail: string;
}

export function dismissedFindings(report: EditDiagnosticsReport): DismissedFinding[] {
  return report.checks.flatMap((check) =>
    check.items.flatMap((item) =>
      item.dismissed && item.dismissKey
        ? [{ key: item.dismissKey, checkTitle: check.title, name: item.name, detail: item.detail }]
        : []
    )
  );
}

/** The report as it stands once the findings with these keys are dismissed or restored. */
export function withDismissals(
  report: EditDiagnosticsReport,
  keys: string[],
  dismissed: boolean
): EditDiagnosticsReport {
  const changed = new Set(keys);
  return {
    ...report,
    checks: report.checks.map((check) => ({
      ...check,
      items: check.items.map((item) =>
        item.dismissKey && changed.has(item.dismissKey) ? { ...item, dismissed } : item
      ),
    })),
  };
}

/** The visible checks by status, most urgent first; empty groups are left out. */
export function groupDiagnosticChecks(report: EditDiagnosticsReport): DiagnosticGroup[] {
  const checks = visibleDiagnosticChecks(report);
  return DIAGNOSTIC_STATUS_ORDER.map((status) => ({
    status,
    label: DIAGNOSTIC_STATUS_LABELS[status],
    checks: checks.filter((c) => c.status === status),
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
  const hidden = dismissedFindings(report).length;
  if (hidden > 0) {
    lines.push('', `${hidden} dismissed ${hidden === 1 ? 'finding is' : 'findings are'} not listed.`);
  }
  return `${lines.join('\n')}\n`;
}

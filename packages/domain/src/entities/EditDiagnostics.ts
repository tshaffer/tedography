// The result of "Check Edit Queue": a read-only comparison of the Edit Queue,
// Edit History, export name records, manifest.json and the files on disk.

// attention — something is broken, or an import could fail.
// info      — unusual but possibly intentional.
// passed    — checked and found in order.
// skipped   — could not be checked (for example, a drive isn't mounted).
export type EditDiagnosticStatus = 'attention' | 'info' | 'passed' | 'skipped';

export interface EditDiagnosticItem {
  // What the finding is about: usually a filename.
  name: string;
  detail: string;
  // Present when the user may hide this finding for good. It identifies the
  // finding, so it changes if the situation does and the finding shows again.
  dismissKey?: string;
  // The user has dismissed this finding.
  dismissed?: boolean;
}

export interface EditDiagnosticCheck {
  id: string;
  title: string;
  status: EditDiagnosticStatus;
  summary: string;
  // What to do about it, when there is anything to do.
  advice?: string;
  items: EditDiagnosticItem[];
}

export interface EditDiagnosticsReport {
  generatedAt: string;
  totals: {
    queued: number;
    workingFileLinks: number;
    historyEntries: number;
    // Photo and video files looked at under the edit folders.
    filesScanned: number;
  };
  checks: EditDiagnosticCheck[];
}

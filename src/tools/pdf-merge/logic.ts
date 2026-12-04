// Merge and interleave: the page plans are mergePlan / interleavePlan in ../pdf-organizer/logic.
export const MAX_FILES = 50;
/** Same cap as the viewer's per-file limit, applied to the combined document. */
export const MAX_TOTAL_PAGES = 2000;

/** True for files that look like PDFs by name or type (some systems send no type). */
export function isPdfName(name: string, type = ''): boolean {
  return /\.pdf$/i.test(name) || type === 'application/pdf';
}

/** loadPdf errors that mean "this file needs a password". */
export const isPasswordError = (message: string) => /encrypt|password/i.test(message);

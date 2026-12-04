// Local downloads only: Blob + object URL, never a network request.
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  // eslint-disable-next-line no-restricted-syntax -- object URL of a local Blob, not a network address
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadText(text: string, filename: string, type = 'text/plain'): void {
  downloadBlob(new Blob([text], { type: `${type};charset=utf-8` }), filename);
}

/** RFC 4180 CSV. Text that a spreadsheet would run as a formula (=, +, -, @, tab, CR first) gets a leading '; numbers stay as they are. */
export function toCsv(rows: (string | number)[][]): string {
  return rows.map((r) => r.map((c) => {
    let s = String(c);
    if (/^[=+\-@\t\r]/.test(s) && !/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s)) s = `'${s}`;
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }).join(',')).join('\r\n');
}

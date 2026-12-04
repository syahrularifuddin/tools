// Dropped files skip the picker's accept filter, so a ZIP, XLSX or other binary file can arrive here.
/** A message when decoded file text is really a binary file, else ''. */
export function binaryMessage(text: string): string {
  if (text.startsWith('PK\x03\x04')) return 'This looks like a ZIP or Excel file. Save it as CSV first.';
  if (text.slice(0, 4096).includes('\0')) return 'This looks like a binary file, not text. Open a CSV, TSV or JSON file.';
  return '';
}

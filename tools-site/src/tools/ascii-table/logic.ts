export type AsciiRow = { dec: number; hex: string; oct: string; bin: string; char: string; name: string };

const CONTROLS: [string, string][] = [
  ['NUL', 'Null'], ['SOH', 'Start of heading'], ['STX', 'Start of text'], ['ETX', 'End of text'],
  ['EOT', 'End of transmission'], ['ENQ', 'Enquiry'], ['ACK', 'Acknowledge'], ['BEL', 'Bell (alert)'],
  ['BS', 'Backspace'], ['HT', 'Horizontal tab'], ['LF', 'Line feed (new line)'], ['VT', 'Vertical tab'],
  ['FF', 'Form feed'], ['CR', 'Carriage return'], ['SO', 'Shift out'], ['SI', 'Shift in'],
  ['DLE', 'Data link escape'], ['DC1', 'Device control 1 (XON)'], ['DC2', 'Device control 2'], ['DC3', 'Device control 3 (XOFF)'],
  ['DC4', 'Device control 4'], ['NAK', 'Negative acknowledge'], ['SYN', 'Synchronous idle'], ['ETB', 'End of transmission block'],
  ['CAN', 'Cancel'], ['EM', 'End of medium'], ['SUB', 'Substitute'], ['ESC', 'Escape'],
  ['FS', 'File separator'], ['GS', 'Group separator'], ['RS', 'Record separator'], ['US', 'Unit separator'],
];

const PUNCT: Record<string, string> = {
  ' ': 'Space', '!': 'Exclamation mark', '"': 'Quotation mark', '#': 'Number sign (hash)', $: 'Dollar sign',
  '%': 'Percent sign', '&': 'Ampersand', "'": 'Apostrophe', '(': 'Left parenthesis', ')': 'Right parenthesis',
  '*': 'Asterisk', '+': 'Plus sign', ',': 'Comma', '-': 'Hyphen-minus', '.': 'Full stop (period)', '/': 'Solidus (slash)',
  ':': 'Colon', ';': 'Semicolon', '<': 'Less-than sign', '=': 'Equals sign', '>': 'Greater-than sign', '?': 'Question mark',
  '@': 'Commercial at', '[': 'Left square bracket', '\\': 'Reverse solidus (backslash)', ']': 'Right square bracket',
  '^': 'Circumflex accent (caret)', _: 'Low line (underscore)', '`': 'Grave accent (backtick)', '{': 'Left curly bracket',
  '|': 'Vertical line (pipe)', '}': 'Right curly bracket', '~': 'Tilde',
};

function describe(n: number): { char: string; name: string } {
  if (n < 32) return { char: CONTROLS[n][0], name: CONTROLS[n][1] };
  if (n === 127) return { char: 'DEL', name: 'Delete' };
  const c = String.fromCharCode(n);
  if (c >= '0' && c <= '9') return { char: c, name: `Digit ${c}` };
  if (c >= 'A' && c <= 'Z') return { char: c, name: `Latin capital letter ${c}` };
  if (c >= 'a' && c <= 'z') return { char: c, name: `Latin small letter ${c}` };
  return { char: c === ' ' ? 'SP' : c, name: PUNCT[c] };
}

export const rows: AsciiRow[] = Array.from({ length: 128 }, (_, n) => ({
  dec: n,
  hex: n.toString(16).toUpperCase().padStart(2, '0'),
  oct: n.toString(8).padStart(3, '0'),
  bin: n.toString(2).padStart(7, '0'),
  ...describe(n),
}));

/** Search by decimal, hex (41 or 0x41), the character itself, its abbreviation or words in the description. */
export function search(q: string): AsciiRow[] {
  const t = q.trim();
  if (!t) return rows;
  const low = t.toLowerCase();
  const hex = /^(?:0x|\\x)?([0-9a-f]{1,2})$/i.exec(t)?.[1];
  return rows.filter((r) =>
    String(r.dec) === t
    || (hex !== undefined && parseInt(hex, 16) === r.dec)
    || (t.length === 1 && String.fromCharCode(r.dec) === t)
    || r.char.toLowerCase() === low
    || (t.length > 1 && r.name.toLowerCase().includes(low)));
}

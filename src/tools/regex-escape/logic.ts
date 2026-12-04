// Escape text so a regular expression matches it literally.
// Only syntax characters are escaped (plus line terminators), so the result is also valid with
// the u and v flags, where unnecessary escapes such as \- are syntax errors.

const LINE: Record<string, string> = { '\n': '\\n', '\r': '\\r', ' ': '\\u2028', ' ': '\\u2029' };

export function escapeRegex(text: string, slash = false): string {
  return text
    .replace(slash ? /[\^$\\.*+?()[\]{}|/]/g : /[\^$\\.*+?()[\]{}|]/g, '\\$&')
    .replace(/[\n\r\u2028\u2029]/g, (c) => LINE[c]);
}

const anchor = (p: string, whole: boolean) => (whole ? `^${p}$` : p);

export const escapedPattern = (text: string, whole = false): string => anchor(escapeRegex(text), whole);

/** `/…/` literal for JavaScript source. */
export const regexLiteral = (text: string, whole = false): string => `/${anchor(escapeRegex(text, true), whole) || '(?:)'}/`;

/** Quoted string to pass to `new RegExp(…)` in JavaScript (or JSON). */
export const regexString = (text: string, whole = false): string => JSON.stringify(escapedPattern(text, whole));

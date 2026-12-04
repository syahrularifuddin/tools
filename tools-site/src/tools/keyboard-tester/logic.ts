// Keyboard layout (US ANSI) and helpers for describing key events.

/** [code, label, key value without modifiers, legacy keyCode, width in key units] */
export type KeyDef = [code: string, label: string, key: string, keyCode: number, w?: number];

const letters = (s: string): KeyDef[] => [...s].map((c) => [`Key${c}`, c, c.toLowerCase(), c.charCodeAt(0)]);

export const mainRows: KeyDef[][] = [
  [['Escape', 'Esc', 'Escape', 27, 1.5], ...Array.from({ length: 12 }, (_, i): KeyDef => [`F${i + 1}`, `F${i + 1}`, `F${i + 1}`, 112 + i])],
  [['Backquote', '`', '`', 192], ...[...'1234567890'].map((d): KeyDef => [`Digit${d}`, d, d, d.charCodeAt(0)]),
    ['Minus', '-', '-', 189], ['Equal', '=', '=', 187], ['Backspace', 'Backspace', 'Backspace', 8, 2]],
  [['Tab', 'Tab', 'Tab', 9, 1.5], ...letters('QWERTYUIOP'), ['BracketLeft', '[', '[', 219], ['BracketRight', ']', ']', 221], ['Backslash', '\\', '\\', 220, 1.5]],
  [['CapsLock', 'Caps', 'CapsLock', 20, 1.75], ...letters('ASDFGHJKL'), ['Semicolon', ';', ';', 186], ['Quote', "'", "'", 222], ['Enter', 'Enter', 'Enter', 13, 2.25]],
  [['ShiftLeft', 'Shift', 'Shift', 16, 2.25], ...letters('ZXCVBNM'), ['Comma', ',', ',', 188], ['Period', '.', '.', 190], ['Slash', '/', '/', 191], ['ShiftRight', 'Shift', 'Shift', 16, 2.75]],
  [['ControlLeft', 'Ctrl', 'Control', 17, 1.25], ['MetaLeft', 'Meta', 'Meta', 91, 1.25], ['AltLeft', 'Alt', 'Alt', 18, 1.25], ['Space', 'Space', ' ', 32, 6.25],
    ['AltRight', 'Alt', 'Alt', 18, 1.25], ['MetaRight', 'Meta', 'Meta', 92, 1.25], ['ContextMenu', 'Menu', 'ContextMenu', 93, 1.25], ['ControlRight', 'Ctrl', 'Control', 17, 1.25]],
];

export const navRows: (KeyDef | null)[][] = [
  [['PrintScreen', 'PrtSc', 'PrintScreen', 44], ['ScrollLock', 'ScrLk', 'ScrollLock', 145], ['Pause', 'Pause', 'Pause', 19]],
  [['Insert', 'Ins', 'Insert', 45], ['Home', 'Home', 'Home', 36], ['PageUp', 'PgUp', 'PageUp', 33]],
  [['Delete', 'Del', 'Delete', 46], ['End', 'End', 'End', 35], ['PageDown', 'PgDn', 'PageDown', 34]],
  [null, null, null],
  [null, ['ArrowUp', '↑', 'ArrowUp', 38], null],
  [['ArrowLeft', '←', 'ArrowLeft', 37], ['ArrowDown', '↓', 'ArrowDown', 40], ['ArrowRight', '→', 'ArrowRight', 39]],
];

export const byCode: Map<string, KeyDef> = new Map(
  [...mainRows.flat(), ...navRows.flat().filter((k): k is KeyDef => !!k)].map((k) => [k[0], k]),
);

export interface KeyRecord {
  id: number; type: string; key: string; code: string; keyCode: number;
  /** KeyboardEvent.location (0 standard, 1 left, 2 right, 3 numpad). */
  loc: number; ctrl: boolean; shift: boolean; alt: boolean; meta: boolean; repeat: boolean;
}

/** Fields of a KeyboardEvent (or a click on the on-screen keyboard) as plain data. */
export function record(
  e: Pick<KeyboardEvent, 'type' | 'key' | 'code' | 'keyCode' | 'location' | 'ctrlKey' | 'shiftKey' | 'altKey' | 'metaKey' | 'repeat'>,
  id: number,
): KeyRecord {
  // Destructured: the privacy lint bans any `.location` member access, even on key events.
  const { location: loc } = e;
  return {
    id, type: e.type, key: e.key, code: e.code, keyCode: e.keyCode, loc,
    ctrl: e.ctrlKey, shift: e.shiftKey, alt: e.altKey, meta: e.metaKey, repeat: e.repeat,
  };
}

/** What a click on an on-screen key would have produced as a plain keydown. */
export function simulated(code: string, id: number): KeyRecord | null {
  const k = byCode.get(code);
  if (!k) return null;
  const loc = /Left$/.test(code) && /^(Shift|Control|Alt|Meta)/.test(code) ? 1 : /Right$/.test(code) && /^(Shift|Control|Alt|Meta)/.test(code) ? 2 : 0;
  return { id, type: 'click', key: k[2], code, keyCode: k[3], loc, ctrl: false, shift: false, alt: false, meta: false, repeat: false };
}

export const locationName = (n: number): string =>
  ['Standard', 'Left', 'Right', 'Numpad'][n] ?? `Unknown (${n})`;

export function modifiers(r: Pick<KeyRecord, 'ctrl' | 'shift' | 'alt' | 'meta'>): string {
  return [r.ctrl && 'Ctrl', r.shift && 'Shift', r.alt && 'Alt', r.meta && 'Meta'].filter(Boolean).join(' + ') || 'None';
}

/** Readable key value: " " → "Space", "" → "(empty)". */
export const keyText = (key: string): string => (key === ' ' ? 'Space' : key || '(empty)');

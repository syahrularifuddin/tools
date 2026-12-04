import { describe, expect, it } from 'vitest';
import { byCode, keyText, locationName, mainRows, modifiers, record, simulated } from './logic';

describe('layout', () => {
  it('has unique codes and full rows', () => {
    const codes = mainRows.flat().map((k) => k[0]);
    expect(new Set(codes).size).toBe(codes.length);
    expect(mainRows[1].length).toBe(14);
    expect(byCode.size).toBeGreaterThan(80);
  });
  it('maps codes to the classic keyCodes', () => {
    expect(byCode.get('KeyA')?.[3]).toBe(65);
    expect(byCode.get('Digit0')?.[3]).toBe(48);
    expect(byCode.get('F12')?.[3]).toBe(123);
    expect(byCode.get('Enter')?.[3]).toBe(13);
    expect(byCode.get('Backslash')?.[2]).toBe('\\');
    expect(byCode.get('ArrowLeft')?.[3]).toBe(37);
  });
});

describe('records', () => {
  it('copies a keyboard event', () => {
    const r = record({ type: 'keydown', key: 'A', code: 'KeyA', keyCode: 65, location: 0, ctrlKey: false, shiftKey: true, altKey: false, metaKey: false, repeat: true }, 7);
    expect(r).toEqual({ id: 7, type: 'keydown', key: 'A', code: 'KeyA', keyCode: 65, loc: 0, ctrl: false, shift: true, alt: false, meta: false, repeat: true });
    expect(modifiers(r)).toBe('Shift');
  });
  it('simulates on-screen clicks with sides', () => {
    expect(simulated('KeyA', 1)).toMatchObject({ key: 'a', keyCode: 65, loc: 0 });
    expect(simulated('ShiftRight', 2)).toMatchObject({ key: 'Shift', loc: 2 });
    expect(simulated('ControlLeft', 3)?.loc).toBe(1);
    expect(simulated('Nope', 4)).toBeNull();
  });
  it('formats', () => {
    expect(locationName(3)).toBe('Numpad');
    expect(locationName(9)).toBe('Unknown (9)');
    expect(modifiers({ ctrl: true, shift: false, alt: true, meta: true })).toBe('Ctrl + Alt + Meta');
    expect(modifiers({ ctrl: false, shift: false, alt: false, meta: false })).toBe('None');
    expect(keyText(' ')).toBe('Space');
    expect(keyText('')).toBe('(empty)');
  });
});

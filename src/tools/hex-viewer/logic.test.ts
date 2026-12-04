import { describe, expect, it } from 'vitest';
import { MAX_SCROLL_PX, decodeValues, parseOffset, rowAt, scrollFor, scrollHeight } from './logic';

const b = (...x: number[]) => new Uint8Array(x);
const get = (bytes: Uint8Array, label: string) => decodeValues(bytes).find((d) => d.label === label)!;

describe('decodeValues', () => {
  it('integers LE/BE', () => {
    const v = b(0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07, 0x08);
    expect(get(v, 'uint8')).toEqual({ label: 'uint8', le: '1', be: '1' });
    expect(get(v, 'uint16')).toMatchObject({ le: '513', be: '258' });
    expect(get(v, 'uint32')).toMatchObject({ le: '67305985', be: '16909060' });
    expect(get(v, 'uint64')).toMatchObject({ le: '578437695752307201', be: '72623859790382856' });
  });

  it('signed values and extremes', () => {
    const ff = b(0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff);
    expect(get(ff, 'int8').le).toBe('-1');
    expect(get(ff, 'uint8').le).toBe('255');
    expect(get(ff, 'int16').be).toBe('-1');
    expect(get(ff, 'uint16').le).toBe('65535');
    expect(get(ff, 'int32').le).toBe('-1');
    expect(get(ff, 'uint32').le).toBe('4294967295');
    expect(get(ff, 'int64').le).toBe('-1');
    expect(get(ff, 'uint64').le).toBe('18446744073709551615');
    expect(get(b(0x80, 0x00), 'int16')).toMatchObject({ le: '128', be: '-32768' });
  });

  it('floats', () => {
    expect(get(b(0x00, 0x00, 0x80, 0x3f), 'float32')).toMatchObject({ le: '1', be: '4.600603e-41' });
    expect(get(b(0xcd, 0xcc, 0x8c, 0x3f), 'float32').le).toBe('1.1');
    expect(get(b(0x40, 0x09, 0x21, 0xfb, 0x54, 0x44, 0x2d, 0x18), 'float64').be).toBe('3.141592653589793');
    expect(get(b(0x00, 0x00, 0x80, 0x7f), 'float32').le).toBe('Infinity');
    expect(get(b(0x00, 0x00, 0xc0, 0x7f), 'float32').le).toBe('NaN');
  });

  it('too few bytes gives dashes, and offsets into a larger buffer work', () => {
    expect(get(b(0x01), 'uint16')).toMatchObject({ le: '—', be: '—' });
    expect(get(b(), 'uint8').le).toBe('—');
    const big = b(9, 9, 0x34, 0x12);
    expect(get(big.subarray(2), 'uint16').le).toBe('4660');
  });
});

describe('parseOffset', () => {
  it('decimal and hex', () => {
    expect(parseOffset('31')).toBe(31);
    expect(parseOffset('0x1F')).toBe(31);
    expect(parseOffset('1f')).toBe(31);
    expect(parseOffset('20h')).toBe(32);
    expect(parseOffset(' 1_000 ')).toBe(1000);
    expect(parseOffset('')).toBeNull();
    expect(parseOffset('-5')).toBeNull();
    expect(parseOffset('xyz')).toBeNull();
  });
});

describe('virtual scrolling', () => {
  const small = { rows: 100, rowH: 24, viewRows: 20 };
  const huge = { rows: 3_276_800, rowH: 24, viewRows: 20 }; // 50 MiB at 16 bytes per row
  const viewH = 480;

  it('exact mapping when it fits', () => {
    expect(scrollHeight(small)).toBe(2400);
    expect(rowAt(small, 0, viewH)).toBe(0);
    expect(rowAt(small, 241, viewH)).toBe(10);
    expect(rowAt(small, 99999, viewH)).toBe(80);
    expect(scrollFor(small, 10, viewH)).toBe(240);
    expect(scrollFor(small, 500, viewH)).toBe(1920);
  });

  it('scaled mapping for a 50 MB file reaches both ends and round-trips', () => {
    expect(scrollHeight(huge)).toBe(MAX_SCROLL_PX);
    expect(rowAt(huge, 0, viewH)).toBe(0);
    expect(rowAt(huge, MAX_SCROLL_PX - viewH, viewH)).toBe(huge.rows - 20);
    for (const r of [1, 12345, 1_000_000, huge.rows - 21]) expect(rowAt(huge, scrollFor(huge, r, viewH), viewH)).toBe(r);
  });

  it('empty file', () => {
    const none = { rows: 0, rowH: 24, viewRows: 20 };
    expect(rowAt(none, 0, viewH)).toBe(0);
    expect(scrollFor(none, 5, viewH)).toBe(0);
  });
});

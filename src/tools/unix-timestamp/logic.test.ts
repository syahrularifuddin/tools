import { describe, expect, it } from 'vitest';
import { snapshot } from './logic';

describe('unix timestamp snapshot', () => {
  it('formats a fixed instant', () => {
    expect(snapshot(1700000000123, 'Asia/Jakarta')).toEqual({
      s: '1700000000', ms: '1700000000123', isoUtc: '2023-11-14T22:13:20.123Z', isoLocal: '2023-11-15T05:13:20.123+07:00',
    });
  });
  it('floors seconds before 1970', () => {
    expect(snapshot(-1500, 'UTC').s).toBe('-2');
    expect(snapshot(0, 'UTC').isoLocal).toBe('1970-01-01T00:00:00.000+00:00');
  });
});

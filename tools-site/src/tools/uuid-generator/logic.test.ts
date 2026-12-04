import { describe, expect, it } from 'vitest';
import { formatUuid, parseUuid, uuidV4, uuidV7, uuidV7Batch, validateCount } from './logic';

const RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

describe('v4', () => {
  it('sets version and variant bits', () => {
    expect(uuidV4(new Uint8Array(16).fill(0xff))).toBe('ffffffff-ffff-4fff-bfff-ffffffffffff');
    expect(uuidV4(new Uint8Array(16))).toBe('00000000-0000-4000-8000-000000000000');
    for (let i = 0; i < 50; i++) expect(uuidV4()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });
});

describe('v7', () => {
  it('matches the RFC 9562 example layout', () => {
    // Example A.6: 017F22E2-79B0-7CC3-98C4-DC0C0C07398F, ts 0x017F22E279B0, rand_a 0xCC3, rand_b 0x18C4DC0C0C07398F
    const r = (0xcc3n << 62n) | 0x18c4dc0c0c07398fn;
    expect(uuidV7(0x017f22e279b0, r)).toBe('017f22e2-79b0-7cc3-98c4-dc0c0c07398f');
  });
  it('puts the timestamp first and sorts in creation order', () => {
    const now = Date.UTC(2026, 0, 1);
    const ids = uuidV7Batch(1000, now);
    expect(new Set(ids).size).toBe(1000);
    expect([...ids].sort()).toEqual(ids);
    for (const id of ids) expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(parseUuid(ids[0])!.time!.getTime()).toBe(now);
  });
  it('stays ordered with extreme random values', () => {
    const ids = uuidV7Batch(50, 1000, (n) => new Uint8Array(n).fill(0xff));
    expect([...ids].sort()).toEqual(ids);
    expect(new Set(ids).size).toBe(50);
  });
});

describe('parseUuid', () => {
  it('reads the RFC 9562 examples (all 2022-02-22 19:22:22 UTC)', () => {
    const when = '2022-02-22T19:22:22.000Z';
    const v1 = parseUuid('C232AB00-9414-11EC-B3C8-9F6BDECED846')!;
    expect([v1.version, v1.variant, v1.time!.toISOString()]).toEqual([1, 'RFC 9562', when]);
    const v6 = parseUuid('1EC9414C-232A-6B00-B3C8-9F6BDECED846')!;
    expect([v6.version, v6.time!.toISOString()]).toEqual([6, when]);
    const v7 = parseUuid('{urn:uuid:017F22E2-79B0-7CC3-98C4-DC0C0C07398F}'.replace('{urn:uuid:', 'urn:uuid:').replace('}', ''))!;
    expect([v7.version, v7.kind, v7.time!.toISOString()]).toEqual([7, 'Unix time, sortable', when]);
    expect(parseUuid('919108f7-52d1-4320-9bac-f847db4148a8')!.kind).toBe('random');
  });
  it('accepts braces and no hyphens, rejects junk', () => {
    expect(parseUuid('{919108F752D143209BACF847DB4148A8}')!.canonical).toBe('919108f7-52d1-4320-9bac-f847db4148a8');
    expect(parseUuid('919108f7-52d1-4320-9bac-f847db4148a')).toBeNull();
    expect(parseUuid('919108f7-52d14320-9bac-f847db4148a8')).toBeNull();
    expect(parseUuid('hello')).toBeNull();
    expect(parseUuid('')).toBeNull();
  });
  it('knows nil, max and other variants', () => {
    expect(parseUuid('00000000-0000-0000-0000-000000000000')!.kind).toBe('Nil UUID');
    expect(parseUuid('ffffffff-ffff-ffff-ffff-ffffffffffff')!.kind).toBe('Max UUID');
    expect(parseUuid('919108f7-52d1-4320-cbac-f847db4148a8')!.variant).toBe('Microsoft (old)');
  });
});

describe('format', () => {
  it('upper case and no hyphens', () => {
    expect(formatUuid('017f22e2-79b0-7cc3-98c4-dc0c0c07398f', true, false)).toBe('017F22E279B07CC398C4DC0C0C07398F');
    expect(uuidV4()).toMatch(RE);
  });
  it('validates count', () => {
    expect(validateCount(5)).toBeNull();
    expect(validateCount(0)).toMatch(/1 to 1000/);
    expect(validateCount(1001)).toMatch(/1 to 1000/);
    expect(validateCount(NaN)).toMatch(/1 to 1000/);
  });
});

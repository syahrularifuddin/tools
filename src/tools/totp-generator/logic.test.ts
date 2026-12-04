import { describe, expect, it } from 'vitest';
import { base32Decode, base32Encode, counterAt, hotp, otpauthUri, totp, validatePeriod } from './logic';

const te = (s: string) => new TextEncoder().encode(s);

describe('Base32 (RFC 4648 §10)', () => {
  const v: [string, string][] = [['', ''], ['f', 'MY======'], ['fo', 'MZXQ===='], ['foo', 'MZXW6==='], ['foob', 'MZXW6YQ='], ['fooba', 'MZXW6YTB'], ['foobar', 'MZXW6YTBOI======']];
  it.each(v)('"%s"', (plain, enc) => {
    expect(base32Encode(te(plain))).toBe(enc);
    if (plain) expect(new TextDecoder().decode(base32Decode(enc.toLowerCase()))).toBe(plain);
  });
  it('tolerates spaces and missing padding, rejects junk', () => {
    expect(new TextDecoder().decode(base32Decode('mzxw 6ytb oi'))).toBe('foobar');
    expect(base32Encode(te('foobar'), false)).toBe('MZXW6YTBOI');
    expect(() => base32Decode('MZXW1')).toThrow(/A–Z/);
    expect(() => base32Decode('  ')).toThrow(/Enter a secret/);
    expect(() => base32Decode('A')).toThrow(/too short/); // 0 bytes: Web Crypto rejects an empty HMAC key
  });
});

describe('HOTP (RFC 4226 Appendix D)', () => {
  it('matches the 10 test values', async () => {
    const want = ['755224', '287082', '359152', '969429', '338314', '254676', '287922', '162583', '399871', '520489'];
    const key = te('12345678901234567890');
    for (let i = 0; i < 10; i++) expect(await hotp(key, i)).toBe(want[i]);
  });
});

describe('TOTP (RFC 6238 Appendix B)', () => {
  const keys = {
    'SHA-1': te('12345678901234567890'),
    'SHA-256': te('12345678901234567890123456789012'),
    'SHA-512': te('1234567890123456789012345678901234567890123456789012345678901234'),
  } as const;
  const rows: [number, string, string, string][] = [
    [59, '94287082', '46119246', '90693936'],
    [1111111109, '07081804', '68084774', '25091201'],
    [1111111111, '14050471', '67062674', '99943326'],
    [1234567890, '89005924', '91819424', '93441116'],
    [2000000000, '69279037', '90698825', '38618901'],
    [20000000000, '65353130', '77737706', '47863826'],
  ];
  it.each(rows)('T = %i', async (t, s1, s256, s512) => {
    expect(await totp(keys['SHA-1'], t, 8, 30, 'SHA-1')).toBe(s1);
    expect(await totp(keys['SHA-256'], t, 8, 30, 'SHA-256')).toBe(s256);
    expect(await totp(keys['SHA-512'], t, 8, 30, 'SHA-512')).toBe(s512);
  });
  it('works from the Base32 form of the RFC key', async () => {
    const b32 = base32Encode(keys['SHA-1'], false);
    expect(b32).toBe('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ');
    expect(await totp(base32Decode(b32), 59, 6)).toBe('287082');
  });
  it('counts periods', () => {
    expect(counterAt(59)).toBe(1);
    expect(counterAt(60)).toBe(2);
    expect(counterAt(59, 60)).toBe(0);
  });
});

describe('otpauth URI', () => {
  it('builds the key URI', () => {
    expect(otpauthUri({ issuer: 'Halo Tools', account: 'ana@example.com', secret: 'jbsw y3dp', algo: 'SHA-1', digits: 6, period: 30 }))
      .toBe('otpauth://totp/Halo%20Tools:ana%40example.com?secret=JBSWY3DP&issuer=Halo%20Tools&algorithm=SHA1&digits=6&period=30');
    expect(otpauthUri({ issuer: '', account: 'me', secret: 'AA', algo: 'SHA-256', digits: 8, period: 60 }))
      .toBe('otpauth://totp/me?secret=AA&algorithm=SHA256&digits=8&period=60');
  });
  it('validates the period', () => {
    expect(validatePeriod(30)).toBeNull();
    expect(validatePeriod(0)).toMatch(/1 to 3600/);
    expect(validatePeriod(NaN)).toMatch(/1 to 3600/);
  });
});

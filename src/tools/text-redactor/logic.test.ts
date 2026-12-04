import { describe, expect, it } from 'vitest';
import { counts, findMatches, ibanValid, KINDS, luhn, parseCustom, redact, type Kind } from './logic';

const all = KINDS;
const run = (text: string, enabled: Kind[] = all, custom: string[] = [], style: 'redacted' | 'block' | 'label' = 'label') =>
  redact(text, findMatches(text, enabled, custom), style);

describe('checksums', () => {
  it('luhn', () => {
    expect(luhn('4111 1111 1111 1111')).toBe(true); // Visa test number
    expect(luhn('5500-0000-0000-0004')).toBe(true);
    expect(luhn('4111 1111 1111 1112')).toBe(false);
    expect(luhn('')).toBe(false);
  });
  it('iban mod 97', () => {
    expect(ibanValid('GB82 WEST 1234 5698 7654 32')).toBe(true);
    expect(ibanValid('DE89370400440532013000')).toBe(true);
    expect(ibanValid('DE89370400440532013001')).toBe(false);
  });
});

describe('detectors', () => {
  it('email with the default style', () => {
    expect(run('Mail ana@example.com now', all, [], 'redacted')).toBe('Mail [REDACTED] now');
  });
  it('a long run with no @ stays linear', () => {
    const t = performance.now();
    findMatches('a.'.repeat(20000), ['email']);
    expect(performance.now() - t).toBeLessThan(200);
  });
  it('unicode email and surrounding text', () => {
    expect(run('Kirim ke budi.s@contoh.co.id ya')).toBe('Kirim ke [EMAIL] ya');
  });
  it('URL; a URL containing an email is redacted whole', () => {
    expect(run('See https://example.com/a?b=1.')).toBe('See [URL].');
    expect(run('Go to https://ana@example.com/x now')).toBe('Go to [URL] now');
    expect(run('Go to https://ana@example.com/x now', ['email'])).toBe('Go to https://[EMAIL]/x now');
  });
  it('cards need a valid Luhn checksum', () => {
    expect(run('Card 4111 1111 1111 1111 ok')).toBe('Card [CARD] ok');
    expect(run('Card 4111 1111 1111 1112 ok', ['card'])).toBe('Card 4111 1111 1111 1112 ok');
  });
  it('IBAN, also before a capitalised word', () => {
    expect(run('Pay GB82 WEST 1234 5698 7654 32 today')).toBe('Pay [IBAN] today');
    expect(run('IBAN DE89 3704 0044 0532 0130 00 THEN', ['iban'])).toBe('IBAN [IBAN] THEN');
  });
  it('IPv4 and IPv6, not versions or times', () => {
    expect(run('host 192.168.1.10 up')).toBe('host [IP] up');
    expect(run('v1.2.3 at 12:30:45')).toBe('v1.2.3 at 12:30:45');
    expect(run('addr 2001:db8::1 and ::1')).toBe('addr [IP] and [IP]');
    expect(run('full 2001:0db8:85a3:0000:0000:8a2e:0370:7334.')).toBe('full [IP].');
    expect(run('ip 256.1.1.1', ['ip'])).toBe('ip 256.1.1.1');
  });
  it('phones, not dates or short numbers', () => {
    expect(run('Call +62 812-3456-7890 today')).toBe('Call [PHONE] today');
    expect(run('Call (021) 555 1234')).toBe('Call [PHONE]');
    expect(run('On 2024-01-15 10:30 and 15/01/2024')).toBe('On 2024-01-15 10:30 and 15/01/2024');
    expect(run('Order 1234 costs 99.50')).toBe('Order 1234 costs 99.50');
  });
  it('custom words: whole words, case-insensitive, regex-safe', () => {
    expect(run('Project Falcon and falconry', ['custom'], ['falcon'])).toBe('Project [CUSTOM] and falconry');
    expect(run('Price is $5 (a+b)', ['custom'], ['$5', '(a+b)'])).toBe('Price is [CUSTOM] [CUSTOM]');
    expect(parseCustom('a, b\nb,, c ')).toEqual(['a', 'b', 'c']);
  });
  it('block style keeps the visible length', () => {
    expect(run('to ana@x.io', ['email'], [], 'block')).toBe('to ████████');
  });
  it('disabled detectors and empty input', () => {
    expect(run('ana@example.com', ['url'])).toBe('ana@example.com');
    expect(findMatches('', all)).toEqual([]);
    expect(counts(findMatches('a@b.co, c@d.co and 10.0.0.1', all))).toMatchObject({ email: 2, ip: 1, phone: 0 });
  });
});

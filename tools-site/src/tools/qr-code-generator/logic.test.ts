import { describe, expect, it } from 'vitest';
import { wifiPayload, vcardPayload, emailPayload, phonePayload, smsPayload, normalizeUrl, matrixPath, toSvg, contrast, escapeWifi } from './logic';

describe('qr payloads', () => {
  it('wifi with escaping', () => {
    expect(wifiPayload({ ssid: 'Home;Net', password: 'p:a"ss\\', security: 'WPA', hidden: false })).toBe('WIFI:T:WPA;S:Home\\;Net;P:p\\:a\\"ss\\\\;;');
    expect(wifiPayload({ ssid: 'Cafe', password: 'x', security: 'nopass', hidden: true })).toBe('WIFI:T:nopass;S:Cafe;H:true;;');
    expect(escapeWifi('a,b')).toBe('a\\,b');
  });
  it('vcard', () => {
    const v = vcardPayload({ first: 'Ana', last: 'Putri', org: 'Acme, Inc', title: '', phone: '+62 812', email: 'a@b.co', url: '', address: '', note: 'line1\nline2' });
    expect(v.split('\r\n')).toEqual(['BEGIN:VCARD', 'VERSION:3.0', 'N:Putri;Ana;;;', 'FN:Ana Putri', 'ORG:Acme\\, Inc', 'TEL;TYPE=CELL:+62 812', 'EMAIL:a@b.co', 'NOTE:line1\\nline2', 'END:VCARD']);
  });
  it('email, phone, sms', () => {
    expect(emailPayload('a@b.co', 'Hi there', 'x&y')).toBe('mailto:a@b.co?subject=Hi%20there&body=x%26y');
    expect(emailPayload('a@b.co', '', '')).toBe('mailto:a@b.co');
    expect(phonePayload('+62 (812) 555-01')).toBe('tel:+6281255501');
    expect(smsPayload('+1 555', 'hey')).toBe('SMSTO:+1555:hey');
  });
  it('normalizes urls', () => {
    expect(normalizeUrl('example.com')).toBe('https://example.com');
    expect(normalizeUrl('http://x.y')).toBe('http://x.y');
    expect(normalizeUrl('  ')).toBe('');
  });
});

describe('svg rendering', () => {
  it('merges runs', () => {
    expect(matrixPath([[true, true, false, true]], 0)).toBe('M0 0h2v1h-2zM3 0h1v1h-1z');
    expect(matrixPath([[true]], 2)).toBe('M2 2h1v1h-1z');
  });
  it('wraps in an svg with margin', () => {
    const s = toSvg([[true]], { margin: 1, fg: '#111111', bg: '#ffffff' });
    expect(s).toContain('viewBox="0 0 3 3"');
    expect(s).toContain('fill="#111111"');
  });
  it('contrast ratio', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrast('#777777', '#777777')).toBeCloseTo(1, 5);
    expect(contrast('zz', '#fff')).toBeNaN();
  });
});

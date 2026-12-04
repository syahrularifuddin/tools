import { describe, expect, it } from 'vitest';
import { classify, parseWifi, parseVcard, scanScale } from './logic';
import { wifiPayload, vcardPayload } from '../qr-code-generator/logic';

const field = (text: string, name: string) => classify(text).fields.find((f) => f.name === name)?.value;

describe('classify', () => {
  it('links get an href only for http(s)', () => {
    const p = classify('https://example.com/a?b=1');
    expect(p.kind).toBe('url');
    expect(p.href).toBe('https://example.com/a?b=1');
    expect(field('https://example.com/a', 'Site')).toBe('example.com');
    expect(classify('javascript:alert(1)').href).toBeUndefined();
    expect(classify('javascript:alert(1)').kind).toBe('text');
    expect(classify('https://exa mple.com').kind).toBe('text');
  });

  it('plain text', () => {
    expect(classify('Hello world')).toEqual({ kind: 'text', label: 'Text', fields: [], href: undefined });
  });

  it('email, phone, sms, geo', () => {
    expect(field('mailto:a@b.co?subject=Hi%20there&body=x%26y', 'Subject')).toBe('Hi there');
    expect(field('mailto:a@b.co?subject=Hi%20there&body=x%26y', 'Message')).toBe('x&y');
    expect(field('tel:+6281255501', 'Number')).toBe('+6281255501');
    expect(field('SMSTO:+1555:hey there', 'Message')).toBe('hey there');
    expect(field('sms:+1555?body=hi', 'Message')).toBe('hi');
    expect(classify('geo:-6.2,106.8').fields).toEqual([{ name: 'Latitude', value: '-6.2' }, { name: 'Longitude', value: '106.8' }]);
  });
});

describe('wifi', () => {
  it('round-trips the generator, including escapes', () => {
    const text = wifiPayload({ ssid: 'Home;Net', password: 'p:a"ss\\', security: 'WPA', hidden: true });
    expect(parseWifi(text)).toEqual({ T: 'WPA', S: 'Home;Net', P: 'p:a"ss\\', H: 'true' });
    expect(field(text, 'Hidden')).toBe('Yes');
  });
  it('open network, any field order', () => {
    expect(field('WIFI:S:Cafe;T:nopass;;', 'Security')).toBe('None (open)');
    expect(field('WIFI:S:Cafe;T:nopass;;', 'Network')).toBe('Cafe');
    expect(classify('WIFI:S:Cafe;T:nopass;;').fields.some((f) => f.name === 'Password')).toBe(false);
  });
});

describe('vcard', () => {
  it('round-trips the generator', () => {
    const v = vcardPayload({ first: 'Ana', last: 'Putri', org: 'Acme, Inc', title: '', phone: '+62 812', email: 'a@b.co', url: '', address: 'Jl. Merdeka 1, Jakarta', note: 'line1\nline2' });
    expect(parseVcard(v)).toEqual([
      { name: 'Name', value: 'Ana Putri' },
      { name: 'Organisation', value: 'Acme, Inc' },
      { name: 'Phone', value: '+62 812' },
      { name: 'Email', value: 'a@b.co' },
      { name: 'Address', value: 'Jl. Merdeka 1, Jakarta' },
      { name: 'Note', value: 'line1\nline2' },
    ]);
    expect(classify(v).label).toBe('Contact (vCard)');
  });
  it('uses N when FN is missing and unfolds lines', () => {
    expect(parseVcard('BEGIN:VCARD\nVERSION:2.1\nN:Doe;John\nTEL;CELL:12\n 34\nEND:VCARD')).toEqual([
      { name: 'Name', value: 'John Doe' }, { name: 'Phone', value: '1234' },
    ]);
  });
});

describe('scanScale', () => {
  it('keeps camera frames at 800 px and still images at 1600 px, never upscaling', () => {
    expect(1920 * scanScale(1920, 1080, false)).toBe(800);
    expect(4000 * scanScale(3000, 4000, true)).toBe(1600);
    expect(scanScale(640, 480, false)).toBe(1);
  });
});

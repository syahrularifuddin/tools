import { describe, it, expect } from 'vitest';
import { buildUtm, validateUtm, type Utm } from './logic';

const base: Utm = { url: 'https://example.com/sale', source: 'newsletter', medium: 'email', campaign: 'spring_sale', term: '', content: '', id: '' };

describe('buildUtm', () => {
  it('adds the tags in a fixed order and skips empty ones', () => {
    expect(buildUtm(base)).toBe('https://example.com/sale?utm_source=newsletter&utm_medium=email&utm_campaign=spring_sale');
    expect(buildUtm({ ...base, term: 'running shoes', content: 'hero', id: 'c-42' }))
      .toBe('https://example.com/sale?utm_source=newsletter&utm_medium=email&utm_campaign=spring_sale&utm_id=c-42&utm_term=running%20shoes&utm_content=hero');
  });
  it('keeps other parameters and the fragment, and replaces old utm tags', () => {
    expect(buildUtm({ ...base, url: 'https://example.com/p?id=7&utm_source=old&UTM_MEDIUM=x#buy' }))
      .toBe('https://example.com/p?id=7&utm_source=newsletter&utm_medium=email&utm_campaign=spring_sale#buy');
  });
  it('adds https:// to a bare address', () => {
    expect(buildUtm({ ...base, url: 'example.com' })).toMatch(/^https:\/\/example\.com\?utm_source=/);
  });
  it('encodes special characters and emoji, optionally lowercases', () => {
    expect(buildUtm({ ...base, source: 'Insta & Co 😀' })).toContain('utm_source=Insta%20%26%20Co%20%F0%9F%98%80');
    expect(buildUtm({ ...base, source: ' Instagram ', medium: 'Social' }, true)).toContain('utm_source=instagram&utm_medium=social');
  });
});

describe('validateUtm', () => {
  it('requires url, source, medium and campaign', () => {
    expect(validateUtm(base)).toEqual({});
    expect(Object.keys(validateUtm({ ...base, url: ' ', source: '', medium: '', campaign: '' }))).toEqual(['url', 'source', 'medium', 'campaign']);
    expect(validateUtm({ ...base, url: 'example.com/a b' }).url).toMatch(/spaces/);
  });
});

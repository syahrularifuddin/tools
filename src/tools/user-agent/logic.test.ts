import { describe, expect, it } from 'vitest';
import { label, parseUA } from './logic';

const UA = {
  chromeWin: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  firefoxWin: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:121.0) Gecko/20100101 Firefox/121.0',
  safariMac: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.1 Safari/605.1.15',
  iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_1_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.1.2 Mobile/15E148 Safari/604.1',
  ipadChrome: 'Mozilla/5.0 (iPad; CPU OS 17_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/120.0.6099.119 Mobile/15E148 Safari/604.1',
  edge: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 Edg/120.0.2210.91',
  samsung: 'Mozilla/5.0 (Linux; Android 13; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/23.0 Chrome/115.0.0.0 Mobile Safari/537.36',
  androidReduced: 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36',
  androidTablet: 'Mozilla/5.0 (Linux; Android 12; SM-X700 Build/SP1A.210812.016) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36',
  webview: 'Mozilla/5.0 (Linux; Android 13; Pixel 7; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120.0.6099.43 Mobile Safari/537.36',
  opera: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36 OPR/105.0.0.0',
  crOS: 'Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  ubuntu: 'Mozilla/5.0 (X11; Ubuntu; Linux x86_64; rv:121.0) Gecko/20100101 Firefox/121.0',
  ie11: 'Mozilla/5.0 (Windows NT 6.1; WOW64; Trident/7.0; rv:11.0) like Gecko',
  googlebot: 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
  curl: 'curl/8.4.0',
};

describe('parseUA', () => {
  it('Chrome on Windows', () => {
    const r = parseUA(UA.chromeWin);
    expect([label(r.browser), label(r.engine), r.os.name, r.os.version, r.device]).toEqual(['Chrome 120', 'Blink 120', 'Windows', '10 or 11', 'Desktop']);
    expect(r.notes.join(' ')).toMatch(/Windows 11/);
  });
  it('Firefox on Windows and Ubuntu', () => {
    expect(parseUA(UA.firefoxWin)).toMatchObject({ browser: { name: 'Firefox', version: '121.0' }, engine: { name: 'Gecko', version: '121.0' } });
    expect(parseUA(UA.ubuntu).os.name).toBe('Linux (Ubuntu)');
  });
  it('Safari on macOS and iPhone', () => {
    const mac = parseUA(UA.safariMac);
    expect([label(mac.browser, true), mac.os.name, mac.os.version, mac.engine.name]).toEqual(['Safari 17.1', 'macOS', '10.15.7', 'WebKit']);
    const ip = parseUA(UA.iphone);
    expect([ip.os.name, ip.os.version, ip.device, ip.model]).toEqual(['iOS', '17.1.2', 'Mobile', 'iPhone']);
  });
  it('Chrome on iPad uses WebKit', () => {
    const r = parseUA(UA.ipadChrome);
    expect([r.browser.name, r.os.name, r.os.version, r.engine.name, r.device]).toEqual(['Chrome', 'iPadOS', '17.1', 'WebKit', 'Tablet']);
  });
  it('Chromium derivatives win over Chrome', () => {
    expect(label(parseUA(UA.edge).browser)).toBe('Microsoft Edge 120');
    expect(label(parseUA(UA.opera).browser)).toBe('Opera 105');
    expect(label(parseUA(UA.samsung).browser)).toBe('Samsung Internet 23');
    expect(parseUA(UA.webview).browser.name).toBe('Android WebView');
  });
  it('Android models, reduced UA and tablets', () => {
    expect(parseUA(UA.samsung)).toMatchObject({ os: { name: 'Android', version: '13' }, model: 'SM-S918B', device: 'Mobile' });
    const red = parseUA(UA.androidReduced);
    expect(red.model).toBe('');
    expect(red.notes.join(' ')).toMatch(/hides the device model/);
    expect(parseUA(UA.androidTablet)).toMatchObject({ device: 'Tablet', model: 'SM-X700' });
    expect(parseUA(UA.webview).model).toBe('Pixel 7');
  });
  it('ChromeOS and IE 11', () => {
    expect(parseUA(UA.crOS).os).toEqual({ name: 'ChromeOS', version: '14541.0.0' });
    expect(parseUA(UA.ie11)).toMatchObject({ browser: { name: 'Internet Explorer', version: '11.0' }, engine: { name: 'Trident' }, os: { version: '7' } });
  });
  it('bots and tools', () => {
    expect(parseUA(UA.googlebot)).toMatchObject({ bot: 'Googlebot 2.1', device: 'Bot' });
    expect(parseUA(UA.curl)).toMatchObject({ bot: 'curl 8.4.0', device: 'Bot', browser: { name: '' } });
  });
  it('empty and junk input', () => {
    expect(parseUA('   ')).toMatchObject({ device: 'Unknown', bot: '' });
    const j = parseUA('hello world');
    expect([label(j.browser), label(j.os), j.device]).toEqual(['Unknown', 'Unknown', 'Unknown']);
  });
});

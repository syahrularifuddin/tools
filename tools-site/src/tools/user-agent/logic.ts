// A small user-agent parser written for this site. User agents are free text, so this covers the
// browsers, systems and bots people actually see, and says when the string cannot tell (e.g. Windows 10 vs 11).

export interface Part { name: string; version: string }
export interface ParsedUA {
  browser: Part; engine: Part; os: Part;
  device: 'Desktop' | 'Mobile' | 'Tablet' | 'Bot' | 'Unknown';
  model: string;
  bot: string;
  notes: string[];
}

const ver = (ua: string, re: RegExp) => ua.match(re)?.[1] ?? '';
const dots = (v: string) => v.replace(/_/g, '.');

const BROWSERS: [RegExp, string][] = [
  [/\bEdg(?:e|A|iOS)?\/([\d.]+)/, 'Microsoft Edge'],
  [/\bOPR\/([\d.]+)/, 'Opera'],
  [/\bOPiOS\/([\d.]+)/, 'Opera'],
  [/\bOpera\/.*Version\/([\d.]+)/, 'Opera'],
  [/\bSamsungBrowser\/([\d.]+)/, 'Samsung Internet'],
  [/\bYaBrowser\/([\d.]+)/, 'Yandex Browser'],
  [/\bVivaldi\/([\d.]+)/, 'Vivaldi'],
  [/\bUCBrowser\/([\d.]+)/, 'UC Browser'],
  [/\bDuckDuckGo\/([\d.]+)/, 'DuckDuckGo'],
  [/\bFxiOS\/([\d.]+)/, 'Firefox'],
  [/\bCriOS\/([\d.]+)/, 'Chrome'],
  [/\bFirefox\/([\d.]+)/, 'Firefox'],
  [/\bHeadlessChrome\/([\d.]+)/, 'Headless Chrome'],
  [/\bChromium\/([\d.]+)/, 'Chromium'],
  [/\bChrome\/([\d.]+)/, 'Chrome'],
  [/\bVersion\/([\d.]+).*\bSafari\//, 'Safari'],
  [/\bMSIE ([\d.]+)/, 'Internet Explorer'],
  [/\bTrident\/.*\brv:([\d.]+)/, 'Internet Explorer'],
];

const TOOLS = /^(curl|Wget|python-requests|python-urllib|HTTPie|PostmanRuntime|insomnia|Go-http-client|okhttp|axios|node-fetch|undici|Java|libwww-perl|Dart)\/([\w.-]+)/i;
const BOT = /([A-Za-z][\w.-]*?(?:bot|spider|crawler|crawl|slurp|externalhit|preview))(?:\/([\d.]+))?/i;

const WINDOWS: Record<string, string> = {
  '10.0': '10 or 11', '6.3': '8.1', '6.2': '8', '6.1': '7', '6.0': 'Vista', '5.2': 'XP x64', '5.1': 'XP', '5.0': '2000',
};

export function parseUA(input: string): ParsedUA {
  const ua = input.trim().replace(/\s+/g, ' ');
  const notes: string[] = [];
  const r: ParsedUA = {
    browser: { name: '', version: '' }, engine: { name: '', version: '' }, os: { name: '', version: '' },
    device: 'Unknown', model: '', bot: '', notes,
  };
  if (!ua) return r;

  const tool = ua.match(TOOLS);
  const bot = tool ? null : ua.match(BOT);
  if (tool) { r.bot = `${tool[1]} ${tool[2]}`; r.device = 'Bot'; notes.push('This is a command-line tool or HTTP library, not a browser.'); }
  else if (bot) { r.bot = bot[2] ? `${bot[1]} ${bot[2]}` : bot[1]; r.device = 'Bot'; }

  for (const [re, name] of BROWSERS) {
    const m = ua.match(re);
    if (m) { r.browser = { name, version: m[1] }; break; }
  }
  if (r.browser.name === 'Chrome' && /; wv\)/.test(ua)) r.browser.name = 'Android WebView';

  // Operating system
  const ios = ua.match(/\((iPhone|iPad|iPod)\b.*?OS (\d+[_\d]*)/);
  if (ios) {
    r.os = { name: ios[1] === 'iPad' ? 'iPadOS' : 'iOS', version: dots(ios[2]) };
    r.model = ios[1];
  } else if (/Windows Phone/.test(ua)) {
    r.os = { name: 'Windows Phone', version: ver(ua, /Windows Phone(?: OS)? ([\d.]+)/) };
  } else if (/Windows NT/.test(ua)) {
    const nt = ver(ua, /Windows NT ([\d.]+)/);
    r.os = { name: 'Windows', version: WINDOWS[nt] ?? `NT ${nt}` };
    if (nt === '10.0') notes.push('Windows 11 still reports "Windows NT 10.0", so the string cannot tell 10 and 11 apart.');
  } else if (/Android/.test(ua)) {
    r.os = { name: 'Android', version: ver(ua, /Android ([\d.]+)/) };
    const model = ua.match(/Android [\d.]+; (?:[a-z]{2}[-_][a-z]{2}; )?([^;)]+?)(?: Build\/[^;)]*)?[;)]/i)?.[1]?.trim() ?? '';
    r.model = model === 'K' ? '' : model;
    if (model === 'K') notes.push('Chrome on Android hides the device model ("K") and may freeze the Android version.');
  } else if (/CrOS/.test(ua)) {
    r.os = { name: 'ChromeOS', version: ver(ua, /CrOS \S+ ([\d.]+)/) };
  } else if (/Mac OS X|Macintosh/.test(ua)) {
    const v = dots(ver(ua, /Mac OS X (\d+[_.\d]*)/));
    r.os = { name: 'macOS', version: v };
    if (v === '10.15.7') notes.push('Browsers freeze the macOS version at 10.15.7, so the real version may be newer.');
  } else if (/Linux|X11/.test(ua)) {
    const distro = ua.match(/\b(Ubuntu|Fedora|Debian|Arch|Mint|openSUSE|Manjaro)\b/)?.[1];
    r.os = { name: distro ? `Linux (${distro})` : 'Linux', version: '' };
  } else if (/FreeBSD|OpenBSD/.test(ua)) {
    r.os = { name: ua.match(/FreeBSD|OpenBSD/)![0], version: '' };
  }

  // Engine
  const onIOS = r.os.name === 'iOS' || r.os.name === 'iPadOS';
  if (/Trident\//.test(ua)) r.engine = { name: 'Trident', version: ver(ua, /Trident\/([\d.]+)/) };
  else if (/\bEdge\/[\d.]+/.test(ua)) r.engine = { name: 'EdgeHTML', version: ver(ua, /Edge\/([\d.]+)/) };
  else if (onIOS && /AppleWebKit/.test(ua)) {
    r.engine = { name: 'WebKit', version: ver(ua, /AppleWebKit\/([\d.]+)/) };
    if (r.browser.name && r.browser.name !== 'Safari') notes.push(`On ${r.os.name}, ${r.browser.name} uses Apple's WebKit engine.`);
  } else if (/Gecko\/\d/.test(ua) && /Firefox\//.test(ua)) r.engine = { name: 'Gecko', version: ver(ua, /rv:([\d.]+)/) };
  else if (/Presto\//.test(ua)) r.engine = { name: 'Presto', version: ver(ua, /Presto\/([\d.]+)/) };
  else if (/Chrome\/|Chromium\//.test(ua)) r.engine = { name: 'Blink', version: ver(ua, /Chrom(?:e|ium)\/([\d.]+)/) };
  else if (/AppleWebKit/.test(ua)) r.engine = { name: 'WebKit', version: ver(ua, /AppleWebKit\/([\d.]+)/) };

  // Device class
  if (r.device !== 'Bot') {
    if (/iPad|Tablet/.test(ua) || (/Android/.test(ua) && !/Mobile/.test(ua))) r.device = 'Tablet';
    else if (/Mobi|iPhone|iPod|Windows Phone/.test(ua)) r.device = 'Mobile';
    else if (r.os.name || r.browser.name) r.device = 'Desktop';
  }
  if (r.os.name === 'macOS' && r.browser.name === 'Safari') notes.push('iPads ask for desktop sites by default and then send this same Mac user agent.');
  return r;
}

/** "Chrome 120.0.0.0" → "Chrome 120" style label; empty parts become "Unknown". */
export function label(p: Part, full = false): string {
  if (!p.name) return 'Unknown';
  const v = full ? p.version : p.version.split('.')[0];
  return v ? `${p.name} ${v}` : p.name;
}

// Pure formatting for the browser-info tool. The component gathers a Snapshot from browser APIs.

export interface Snapshot {
  userAgent: string;
  languages: string[];
  timeZone: string;
  /** Date#getTimezoneOffset(): minutes *behind* UTC (Jakarta = -420). */
  tzOffsetMin: number;
  screenW: number; screenH: number; availW: number; availH: number;
  dpr: number; viewportW: number; viewportH: number; colorDepth: number; orientation: string;
  touchPoints: number; pointer: 'fine' | 'coarse' | 'none'; hover: boolean;
  dark: boolean; reducedMotion: boolean; moreContrast: boolean;
  cores: number | null; memoryGB: number | null; cookies: boolean; online: boolean;
  features: Record<string, boolean>;
}

export interface Row { label: string; value: string }
export interface Section { title: string; rows: Row[] }

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

/** 1920×1080 → "16:9"; awkward sizes like 1366×768 → "≈ 16:9" when within 1 %, else "1.78:1". */
export function aspect(w: number, h: number): string {
  if (!(w > 0 && h > 0)) return '—';
  const named = [[16, 9], [16, 10], [4, 3], [3, 2], [21, 9], [5, 4], [9, 16], [10, 16], [9, 19.5], [9, 20], [3, 4]];
  const exact = named.find(([x, y]) => Math.abs(w * y - h * x) < 1e-9);
  if (exact) return `${exact[0]}:${exact[1]}`;
  const g = gcd(Math.round(w), Math.round(h));
  const a = Math.round(w) / g, b = Math.round(h) / g;
  if (a <= 32 && b <= 32) return `${a}:${b}`;
  for (const [x, y] of named) {
    if (Math.abs(w / h - x / y) / (x / y) < 0.01) return `≈ ${x}:${y}`;
  }
  return `${(w / h).toFixed(2)}:1`;
}

/** -420 → "UTC+07:00", 330 → "UTC−05:30". */
export function utcOffset(tzOffsetMin: number): string {
  const m = -tzOffsetMin;
  const sign = m >= 0 ? '+' : '−';
  const a = Math.abs(m);
  return `UTC${sign}${String(Math.floor(a / 60)).padStart(2, '0')}:${String(a % 60).padStart(2, '0')}`;
}

const px = (w: number, h: number) => `${Math.round(w)} × ${Math.round(h)} px`;
const yes = (b: boolean) => (b ? 'Yes' : 'No');

export function sections(s: Snapshot): Section[] {
  return [
    { title: 'Screen and window', rows: [
      { label: 'Screen size', value: `${px(s.screenW, s.screenH)} (${aspect(s.screenW, s.screenH)})` },
      { label: 'Available screen', value: px(s.availW, s.availH) },
      { label: 'Viewport', value: px(s.viewportW, s.viewportH) },
      { label: 'Device pixel ratio', value: `${+s.dpr.toFixed(3)}×` },
      { label: 'Physical pixels', value: px(s.screenW * s.dpr, s.screenH * s.dpr) },
      { label: 'Colour depth', value: `${s.colorDepth}-bit` },
      { label: 'Orientation', value: s.orientation || 'Unknown' },
    ] },
    { title: 'Language and time', rows: [
      { label: 'Languages', value: s.languages.join(', ') || 'Unknown' },
      { label: 'Time zone', value: s.timeZone || 'Unknown' },
      { label: 'UTC offset', value: utcOffset(s.tzOffsetMin) },
    ] },
    { title: 'Device and input', rows: [
      { label: 'CPU threads', value: s.cores ? String(s.cores) : 'Not reported' },
      { label: 'Memory', value: s.memoryGB ? `${s.memoryGB} GB or more` : 'Not reported' },
      { label: 'Touch points', value: String(s.touchPoints) },
      { label: 'Main pointer', value: s.pointer === 'none' ? 'None' : s.pointer === 'coarse' ? 'Coarse (finger)' : 'Fine (mouse or pen)' },
      { label: 'Can hover', value: yes(s.hover) },
      { label: 'Online', value: yes(s.online) },
      { label: 'Cookies enabled', value: yes(s.cookies) },
    ] },
    { title: 'Preferences', rows: [
      { label: 'Colour scheme', value: s.dark ? 'Dark' : 'Light' },
      { label: 'Reduced motion', value: yes(s.reducedMotion) },
      { label: 'More contrast', value: yes(s.moreContrast) },
    ] },
  ];
}

/** Plain-text report for copying. */
export function toText(s: Snapshot): string {
  const parts = sections(s).map((sec) => [`## ${sec.title}`, ...sec.rows.map((r) => `${r.label}: ${r.value}`)].join('\n'));
  const feats = Object.entries(s.features).map(([k, v]) => `${k}: ${yes(v)}`).join('\n');
  return [`User agent: ${s.userAgent}`, ...parts, `## Features\n${feats}`].join('\n\n');
}

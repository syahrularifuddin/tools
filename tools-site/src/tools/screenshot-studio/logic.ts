// Geometry for screenshot frames: window title bars, a phone and a laptop drawn around the image,
// then padding for the background. Pure; units are output pixels. The screenshot is never scaled:
// the frame is sized around it.

export type Chrome = 'none' | 'macos' | 'windows' | 'browser' | 'phone' | 'laptop';
export interface R { x: number; y: number; w: number; h: number; r: number }

export interface Device {
  W: number; H: number;
  /** where the screenshot goes */
  screen: R;
  /** the window or device body (shadow and fill) */
  body: R;
  /** title bar height for windows, 0 otherwise */
  bar: number;
  /** laptop base under the lid */
  base: R | null;
  /** size unit for chrome details (dots, text, buttons) */
  u: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Chrome size unit: 1 % of the screenshot width, kept between 4 and 80 px. */
export const unit = (w: number) => clamp(w / 100, 4, 80);

const BAR: Partial<Record<Chrome, number>> = { macos: 2.8, windows: 3, browser: 4.2 };

/**
 * Frame around a w × h screenshot. `corner` (0–40) rounds windows and the plain image:
 * radius = corner × unit / 4.
 */
export function deviceLayout(kind: Chrome, w: number, h: number, corner = 12): Device {
  const u = unit(w);
  const r = Math.round(clamp(Number.isFinite(corner) ? corner : 0, 0, 40) * u / 4);
  if (kind === 'phone') {
    const s = Math.min(w, h);
    const b = Math.max(3, Math.round(s * 0.04)), btn = Math.max(1, Math.round(b * 0.4)), sr = Math.round(s * 0.13);
    return {
      W: w + 2 * b + 2 * btn, H: h + 2 * b, bar: 0, base: null, u,
      body: { x: btn, y: 0, w: w + 2 * b, h: h + 2 * b, r: sr + b },
      screen: { x: btn + b, y: b, w, h, r: sr },
    };
  }
  if (kind === 'laptop') {
    const b = Math.max(3, Math.round(w * 0.025)), chin = Math.round(b * 1.8);
    const lidW = w + 2 * b, lidH = b + h + chin;
    const baseW = Math.round(lidW * 1.16), baseH = Math.max(3, Math.round(lidW * 0.035));
    const lidX = Math.round((baseW - lidW) / 2);
    return {
      W: baseW, H: lidH + baseH, bar: 0, u,
      body: { x: lidX, y: 0, w: lidW, h: lidH, r: Math.round(b * 0.8) },
      screen: { x: lidX + b, y: b, w, h, r: 0 },
      base: { x: 0, y: lidH, w: baseW, h: baseH, r: Math.round(baseH / 2) },
    };
  }
  const bar = BAR[kind] ? Math.round(BAR[kind] * u) : 0;
  return {
    W: w, H: h + bar, bar, base: null, u,
    body: { x: 0, y: 0, w, h: h + bar, r },
    screen: { x: 0, y: bar, w, h, r: bar ? 0 : r },
  };
}

/** Padding around the device: a percentage (0–40) of its long side. */
export function scene(d: Pick<Device, 'W' | 'H'>, padPct: number) {
  const pad = Math.round(Math.max(d.W, d.H) * clamp(Number.isFinite(padPct) ? padPct : 0, 0, 40) / 100);
  return { pad, W: d.W + 2 * pad, H: d.H + 2 * pad };
}

/** Soft shadow for a strength 0–100: blur and downward offset scale with the device's long side. */
export function shadowFor(d: Pick<Device, 'W' | 'H'>, strength: number) {
  const blur = Math.round(Math.max(d.W, d.H) * 0.06 * clamp(Number.isFinite(strength) ? strength : 0, 0, 100) / 100);
  return { blur, offsetY: Math.round(blur * 0.35) };
}

/** Centres of the three window buttons in a title bar (left dots for macOS/browser, right glyph cells for Windows). */
export function barButtons(kind: Chrome, W: number, bar: number, u: number): { x: number; y: number }[] {
  const y = bar / 2;
  if (kind === 'windows') { const cell = 4.4 * u; return [3, 2, 1].map((i) => ({ x: W - cell * (i - 0.5), y })); }
  return [0, 1, 2].map((i) => ({ x: 1.6 * u + i * 2 * u, y }));
}

/** Tool options (toolState defaults) for a chrome. */
export const defaults = (chrome: Chrome) => ({
  chrome: chrome as string, theme: 'light', title: chrome === 'browser' ? 'example.com' : '', corner: 12,
  padding: 8, shadow: 60, bg: 'gradient', look: 'ocean', bg1: '#1d4ed8', bg2: '#0891b2', angle: 135,
});
export type State = ReturnType<typeof defaults>;

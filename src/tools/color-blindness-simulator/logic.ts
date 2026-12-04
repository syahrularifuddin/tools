// Colour vision deficiency simulation (Machado, Oliveira & Fernandes 2009), applied in linear RGB.
// The "-opia" types use severity 1.0, the "-anomaly" types severity 0.6; achromatopsia keeps luminance only.
import { matrix, toLinear, fromLinear, type Img, type RGB } from '../image-effects/ops';
import { rgbToOklab } from '../color-tools/logic';

export type Cvd = 'protanopia' | 'deuteranopia' | 'tritanopia' | 'protanomaly' | 'deuteranomaly' | 'tritanomaly' | 'achromatopsia';

const Y = [0.2126, 0.7152, 0.0722];
export const MATRICES: Record<Cvd, number[]> = {
  protanopia: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998],
  deuteranopia: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881],
  tritanopia: [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039],
  protanomaly: [0.38545, 0.769005, -0.154455, 0.100526, 0.829802, 0.069673, -0.007442, -0.02219, 1.029632],
  deuteranomaly: [0.547494, 0.607765, -0.155259, 0.181692, 0.781742, 0.036566, -0.01041, 0.027275, 0.983136],
  tritanomaly: [1.104996, -0.046633, -0.058363, -0.032137, 0.971635, 0.060503, 0.001336, 0.317922, 0.680742],
  achromatopsia: [...Y, ...Y, ...Y],
};

export const TYPES: { value: Cvd; label: string; note: string }[] = [
  { value: 'deuteranopia', label: 'Deuteranopia', note: 'No green cones; red–green confusion. About 1 % of men.' },
  { value: 'deuteranomaly', label: 'Deuteranomaly', note: 'Weak green cones; the most common type, about 5 % of men.' },
  { value: 'protanopia', label: 'Protanopia', note: 'No red cones; reds look dark. About 1 % of men.' },
  { value: 'protanomaly', label: 'Protanomaly', note: 'Weak red cones. About 1 % of men.' },
  { value: 'tritanopia', label: 'Tritanopia', note: 'No blue cones; blue–yellow confusion. Rare.' },
  { value: 'tritanomaly', label: 'Tritanomaly', note: 'Weak blue cones. Rare.' },
  { value: 'achromatopsia', label: 'Achromatopsia', note: 'No colour at all, only lightness. Very rare.' },
];

export const simulateImage = (a: Img, type: Cvd): Img => matrix(a, MATRICES[type] ?? MATRICES.deuteranopia, true);

export function simulateColor([r, g, b]: RGB, type: Cvd): RGB {
  const m = MATRICES[type], l = [toLinear(r), toLinear(g), toLinear(b)];
  return [0, 1, 2].map((i) => fromLinear(m[i * 3] * l[0] + m[i * 3 + 1] * l[1] + m[i * 3 + 2] * l[2])) as RGB;
}

const dist = ([r1, g1, b1]: RGB, [r2, g2, b2]: RGB) => {
  const p = rgbToOklab({ r: r1, g: g1, b: b1 }), q = rgbToOklab({ r: r2, g: g2, b: b2 });
  return Math.hypot(p.l - q.l, p.a - q.a, p.b - q.b);
};

/**
 * Index pairs that are distinct for normal vision but close once simulated (Oklab distance
 * below `limit`; 0.02 is about the smallest visible step, 0.06 is "hard to tell apart" here).
 */
export function confusable(colors: RGB[], type: Cvd, limit = 0.06): [number, number][] {
  const sim = colors.map((c) => simulateColor(c, type)), out: [number, number][] = [];
  for (let i = 0; i < colors.length; i++) for (let j = i + 1; j < colors.length; j++) {
    if (dist(colors[i], colors[j]) >= limit && dist(sim[i], sim[j]) < limit) out.push([i, j]);
  }
  return out;
}

/** Hex/rgb/named colours from free text: commas, spaces or new lines between them. */
export function splitColors(text: string): string[] {
  return text.split(/[\s,;]+(?![^(]*\))/).map((t) => t.trim()).filter(Boolean).slice(0, 24);
}

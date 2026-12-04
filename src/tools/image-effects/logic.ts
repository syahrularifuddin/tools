// Effect ids → pixel ops. Pure (runs in the worker and in tests).
import * as op from './ops';
import { specOf, type Params } from './effects';
import { simulateImage, type Cvd } from '../color-blindness-simulator/logic';

export * from './effects';

/** '#1e2a78' → [30, 42, 120]; black for anything else. */
export function hexRgb(hex: string): op.RGB {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  const n = m ? parseInt(m[1], 16) : 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Film looks: short chains of the basic ops. */
const LOOK: Record<string, (a: op.Img) => op.Img> = {
  vintage: (a) => op.grain(op.vignette(op.contrast(op.mix(a, op.sepia(a), 0.55), -0.1), 0.35, 0.45), 0.06, 7),
  faded: (a) => op.brightness(op.saturation(op.contrast(a, -0.3), -0.35), 0.06),
  noir: (a) => op.vignette(op.contrast(op.grayscale(a), 0.35), 0.3, 0.5),
  warm: (a) => op.saturation(op.temperature(a, 0.45), 0.1),
  cool: (a) => op.temperature(op.tint(a, -0.1), -0.45),
  vivid: (a) => op.contrast(op.saturation(a, 0.5), 0.15),
  lomo: (a) => op.vignette(op.contrast(op.saturation(a, 0.35), 0.3), 0.65, 0.3),
  dramatic: (a) => op.tones(op.contrast(op.saturation(a, -0.25), 0.4), 0.3, -0.3),
};

/**
 * Apply effect `id` with its options. `k` is the preview scale (preview px / image px): sizes
 * given in pixels are multiplied by it so the preview matches the full-size result.
 */
export function applyEffect(a: op.Img, id: string, p: Params, k = 1): op.Img {
  const n = (key: string) => {
    const spec = specOf(id).params.find((x) => x.key === key);
    const v = Number(p[key] ?? spec?.def);
    const lo = spec?.min ?? -Infinity, hi = spec?.max ?? Infinity;
    const c = Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : Number(spec?.def ?? 0);
    return spec?.px ? Math.max(1, c * k) : c;
  };
  switch (id) {
    case 'filter': return (LOOK[String(p.look)] ?? LOOK.vintage)(a);
    case 'grayscale': return op.grayscale(a);
    case 'sepia': return op.sepia(a);
    case 'invert': return op.invert(a);
    case 'duotone': return op.duotone(a, hexRgb(String(p.dark)), hexRgb(String(p.light)));
    case 'posterize': return op.posterize(a, n('levels'));
    case 'threshold': return op.threshold(a, n('level'));
    case 'emboss': return op.emboss(a, n('depth'));
    case 'edges': return op.sobel(a, p.style === 'dark');
    case 'sketch': return op.sketch(a, n('radius'));
    case 'halftone': return op.halftone(a, n('cell'), p.ink === 'colour');
    case 'pixelart': return op.posterize(op.pixelate(a, n('size')), n('levels'));
    case 'colorize': return op.colorize(a, n('hue'), n('sat') / 100);
    case 'vignette': return op.vignette(a, n('amount') / 100, n('size') / 100);
    case 'grain': return op.grain(a, n('amount') / 100, 1);
    case 'blur': return op.blur(a, n('radius'));
    case 'sharpen': return op.sharpen(a, n('amount') / 100, n('radius'));
    case 'gamma': return op.gamma(a, n('gamma'));
    case 'hue': return op.hueRotate(a, n('deg'));
    case 'solarize': return op.solarize(a, n('level'));
    case 'cvd': return simulateImage(a, String(p.type) as Cvd);
    default: return op.clone(a);
  }
}

/** The effect blended with the original: strength 0–100 %. */
export function runEffect(a: op.Img, id: string, p: Params, k: number, strength: number): op.Img {
  const t = Math.min(1, Math.max(0, (Number.isFinite(strength) ? strength : 100) / 100));
  return t === 0 ? op.clone(a) : op.mix(a, applyEffect(a, id, p, k), t);
}

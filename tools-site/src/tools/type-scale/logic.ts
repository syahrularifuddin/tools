// Modular type scale, optionally fluid: each step is a clamp() from a small-screen scale to a
// large-screen one. Static scale maths come from golden-ratio; clamp() maths from clamp-generator.
import { typeScale, validateScale, scaleCss, RATIOS, type Step } from '../golden-ratio/logic';
import { makeClamp } from '../clamp-generator/logic';

export { typeScale, validateScale, scaleCss, RATIOS, type Step };

export interface Fluid { base: number; ratio: number; minVw: number; maxVw: number }
export interface FluidStep { step: number; small: number; large: number; css: string }

export function validateFluid(f: Fluid): string | null {
  if (!Number.isFinite(f.base) || f.base <= 0) return 'Small-screen base size must be greater than 0';
  if (!Number.isFinite(f.ratio) || f.ratio <= 1) return 'Small-screen ratio must be greater than 1';
  if (![f.minVw, f.maxVw].every(Number.isFinite) || f.minVw < 0 || f.maxVw <= f.minVw) return 'Max viewport must be greater than the min viewport';
  return null;
}

const r4 = (n: number) => String(Number(n.toFixed(4)) + 0);
export const stepName = (i: number) => (i < 0 ? `--step--${-i}` : `--step-${i}`);

/** Each step goes from small-scale size at minVw to large-scale size at maxVw. */
export function fluidScale(large: Step[], f: Fluid, root: number): FluidStep[] {
  return large.map(({ step, px }) => {
    const small = f.base * f.ratio ** step;
    const css = Math.abs(small - px) < 1e-9
      ? `${r4(px / root)}rem`
      : makeClamp({ minSize: small, maxSize: px, minVw: f.minVw, maxVw: f.maxVw, root }).css;
    return { step, small, large: px, css };
  });
}

export function fluidCss(steps: FluidStep[]): string {
  return `:root {\n${steps.map((s) => `  ${stepName(s.step)}: ${s.css}; /* ${r4(s.small)}px → ${r4(s.large)}px */`).join('\n')}\n}`;
}

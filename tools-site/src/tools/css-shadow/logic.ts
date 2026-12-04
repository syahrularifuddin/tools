import { css, num, type Rgba } from '../color-tools/logic';

export type ShadowKind = 'box' | 'text';
/** One shadow layer. `spread` and `inset` only apply to box-shadow. */
export interface Shadow { x: number; y: number; blur: number; spread: number; color: Rgba | null; inset: boolean }

export const MAX_LAYERS = 8;
const LIMIT = 1000;

export function validate(layers: Shadow[], kind: ShadowKind): string | null {
  if (!layers.length) return 'Add at least one shadow layer.';
  for (const [i, l] of layers.entries()) {
    const n = `Layer ${i + 1}`;
    const vals = kind === 'box' ? [l.x, l.y, l.blur, l.spread] : [l.x, l.y, l.blur];
    if (!vals.every(Number.isFinite)) return `${n}: fill in every offset and size.`;
    if (vals.some((v) => Math.abs(v) > LIMIT)) return `${n}: keep values between -${LIMIT} and ${LIMIT} px.`;
    if (l.blur < 0) return `${n}: blur can't be negative.`;
    if (!l.color) return `${n} needs a valid colour.`;
  }
  return null;
}

export const px = (v: number) => (v === 0 ? '0' : `${num(v)}px`);

const layerCss = (l: Shadow, kind: ShadowKind) => kind === 'box'
  ? `${l.inset ? 'inset ' : ''}${px(l.x)} ${px(l.y)} ${px(l.blur)} ${px(l.spread)} ${css(l.color!)}`
  : `${px(l.x)} ${px(l.y)} ${px(l.blur)} ${css(l.color!)}`;

/** The value for `box-shadow` or `text-shadow`. Call only when validate() returned null. */
export const shadowValue = (layers: Shadow[], kind: ShadowKind) => layers.map((l) => layerCss(l, kind)).join(', ');

/** The declaration, one layer per line when there are several. */
export function shadowCode(layers: Shadow[], kind: ShadowKind): string {
  const prop = kind === 'box' ? 'box-shadow' : 'text-shadow';
  const parts = layers.map((l) => layerCss(l, kind));
  return parts.length > 1 ? `${prop}:\n  ${parts.join(',\n  ')};` : `${prop}: ${parts[0]};`;
}

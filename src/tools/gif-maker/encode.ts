// GIF encoding with gifenc. Imported only by the worker (and tests), so the page never loads it up front.
import { GIFEncoder, applyPalette, quantize } from 'gifenc';
import { gifDelay, samplePixels } from './logic';

export interface EncodeReq { frames: Uint8ClampedArray[]; w: number; h: number; delay: number; repeat: number; colors: number; shared: boolean }

export function encodeGif(r: EncodeReq): Uint8Array {
  const enc = GIFEncoder();
  const global = r.shared ? quantize(samplePixels(r.frames, 1_000_000), r.colors) : null;
  r.frames.forEach((px, i) => {
    const palette = global ?? quantize(px, r.colors);
    // A shared palette is written once as the global table; later frames reuse it.
    enc.writeFrame(applyPalette(px, palette), r.w, r.h, { palette: global && i > 0 ? undefined : palette, delay: gifDelay(r.delay), repeat: r.repeat });
  });
  enc.finish();
  return enc.bytes();
}

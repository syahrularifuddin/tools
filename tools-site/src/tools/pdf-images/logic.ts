// Pixel conversion for images that pdf.js hands over as raw data, and naming. Pure: no DOM.

/** pdf.js ImageKind values. */
export const KIND = { GRAY_1BPP: 1, RGB_24BPP: 2, RGBA_32BPP: 3 } as const;

/**
 * Raw pdf.js image data -> RGBA bytes (width × height × 4).
 * 1 bpp rows are padded to whole bytes; a 0 bit is black and a 1 bit white (pdf.js has already applied
 * the Decode array). With `mask`, set bits are see-through and clear bits black: an image mask is a
 * stencil the PDF paints with the current colour, which is not stored in the image itself.
 * Returns null when the data is too short for the size or the kind is unknown.
 */
export function toRGBA(data: Uint8Array | Uint8ClampedArray, width: number, height: number, kind: number, mask = false): Uint8ClampedArray | null {
  if (!(width > 0 && height > 0) || !Number.isInteger(width) || !Number.isInteger(height)) return null;
  const out = new Uint8ClampedArray(width * height * 4);
  if (kind === KIND.RGBA_32BPP) {
    if (data.length < out.length) return null;
    out.set(data.subarray(0, out.length));
  } else if (kind === KIND.RGB_24BPP) {
    if (data.length < width * height * 3) return null;
    for (let i = 0, j = 0; i < out.length; i += 4, j += 3) {
      out[i] = data[j]; out[i + 1] = data[j + 1]; out[i + 2] = data[j + 2]; out[i + 3] = 255;
    }
  } else if (kind === KIND.GRAY_1BPP) {
    const row = (width + 7) >> 3;
    if (data.length < row * height) return null;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const bit = (data[y * row + (x >> 3)] >> (7 - (x & 7))) & 1;
        const i = (y * width + x) * 4;
        if (mask) { out[i + 3] = bit ? 0 : 255; continue; }
        const v = bit ? 255 : 0;
        out[i] = v; out[i + 1] = v; out[i + 2] = v; out[i + 3] = 255;
      }
    }
  } else return null;
  return out;
}

/** "report.pdf", page 2 of 12, image 3 -> "report-p02-img3.png". */
export function imageName(pdfName: string, page: number, pages: number, index: number): string {
  const base = pdfName.replace(/\.pdf$/i, '') || 'document';
  return `${base}-p${String(page).padStart(String(Math.max(1, pages)).length, '0')}-img${index}.png`;
}

/** Images smaller than this (either side, in px) are usually spacers or patterns; they are listed separately. */
export const TINY = 8;
export const isTiny = (w: number, h: number) => w < TINY || h < TINY;

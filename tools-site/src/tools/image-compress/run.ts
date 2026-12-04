// Browser side of the compressor, loaded on first use: decode, encode at a quality or search for a target size.
import { canvasToBlob } from '../../lib/files';
import { openImage, render, resolveOutput, type Done } from '../image-convert/image';
import { LOSSY, MIME, outName, sameFormat, type OutFormat } from '../image-convert/logic';
import { searchQuality } from './logic';

export interface CompressOptions { format: OutFormat | 'same'; quality: number; mode: string; target: number | null; keepSmaller: boolean }

export async function compress(f: File, o: CompressOptions): Promise<Done> {
  const src = await openImage(f);
  try {
    const { fmt, background } = await resolveOutput(src, { format: o.format, quality: o.quality });
    const canvas = render(src, { width: src.width, height: src.height, background });
    const notes: string[] = [];
    let blob: Blob;
    try {
      if (o.mode === 'target' && LOSSY[fmt] && o.target) {
        const r = await searchQuality(async (q) => { const b = await canvasToBlob(canvas, MIME[fmt], q); return { size: b.size, value: b }; }, o.target);
        blob = r.probe.value;
        notes.push(r.reached ? `quality ${Math.round(r.quality * 100)} %` : `smallest possible (quality ${Math.round(r.quality * 100)} %)`);
      } else blob = await canvasToBlob(canvas, MIME[fmt], LOSSY[fmt] ? o.quality : undefined);
    } finally { canvas.width = 0; }
    // Same format but bigger than the original: hand back the original bytes instead.
    if (o.keepSmaller && blob.size >= f.size && fmt === sameFormat(src.format) && src.format !== 'avif') {
      blob = new Blob([f], { type: MIME[fmt] });
      notes.length = 0; notes.push('original kept, it was already smaller');
    }
    return { blob, name: outName(f.name, fmt, '-compressed'), width: src.width, height: src.height, notes };
  } finally { src.close(); }
}

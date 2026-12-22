// Names the AI labels in a file's metadata. Image data is never searched, so pixels can't cause a match.
import { detectFormat } from '../image-convert/logic';
import { jpegEnd, jpegSegments, pngChunks, riffChunks } from '../image-metadata/logic';

const LABELS: [string, RegExp][] = [
  ['Content Credentials (C2PA)', /jumb[^]*c2pa|dcterms:provenance/],
  ['AI source tag', /(?:trained|composite)\w*AlgorithmicMedia|digitalsourcetype\/algorithmicMedia|Made with Google AI|TC260|\bAIGC\b/i],
  // A1111/Forge write "Steps: 20, Sampler: …"; ComfyUI writes a node graph with class_type.
  ['Prompt and settings', /Steps: \d+, Sampler: |"class_type"\s*:|invokeai_metadata|sd-metadata/],
];
const IMAGE_DATA = new Set(['IDAT', 'fdAT', 'iCCP', 'VP8 ', 'VP8L', 'ALPH', 'ANMF', 'ICCP']);

export function aiLabels(b: Uint8Array): string[] {
  const format = detectFormat(b);
  let parts: Uint8Array[] = [];
  if (format === 'jpeg') {
    const { segs, sos } = jpegSegments(b);
    parts = segs.filter((s) => s.marker >= 0xe0).map((s) => s.data);
    if (sos >= 0) parts.push(b.subarray(jpegEnd(b, sos)));
  } else if (format === 'png' || format === 'webp') {
    parts = (format === 'png' ? pngChunks(b) : riffChunks(b)).filter((c) => !IMAGE_DATA.has(c.type)).map((c) => c.data);
  }
  const dec = new TextDecoder('latin1');
  // EXIF user comments are often UTF-16: dropping the zero bytes makes them searchable as ASCII.
  const text = parts.map((p) => dec.decode(p)).join('\n').replace(/\0/g, '');
  return LABELS.filter(([, re]) => re.test(text)).map(([name]) => name);
}

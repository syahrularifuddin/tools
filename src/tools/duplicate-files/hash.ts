// File hashing shared by the B16 file tools. Web Crypto (native, off the main thread) for files up to
// SUBTLE_MAX; above that the file is streamed in 4 MB slices through the incremental hashers from
// file-hash (loaded with import() only then, to keep page JS small), so memory stays flat.

export type HashAlgo = 'SHA-1' | 'SHA-256';
const SUBTLE_MAX = 128 << 20;
const CHUNK = 4 << 20;

const toHex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');

/** Hex digests of `file` for each algorithm. `onProgress` gets 0..1 while streaming big files. */
export async function hashFile(file: Blob, algos: HashAlgo[] = ['SHA-256'], onProgress?: (p: number) => void): Promise<Record<HashAlgo, string>> {
  const out = {} as Record<HashAlgo, string>;
  if (file.size <= SUBTLE_MAX) {
    const buf = await file.arrayBuffer();
    for (const a of algos) out[a] = toHex(new Uint8Array(await crypto.subtle.digest(a, buf)));
    onProgress?.(1);
    return out;
  }
  const { Sha1, Sha256 } = await import('../file-hash/hashers');
  const hs = algos.map((a) => (a === 'SHA-1' ? new Sha1() : new Sha256()));
  for (let i = 0; i < file.size; i += CHUNK) {
    const part = new Uint8Array(await file.slice(i, i + CHUNK).arrayBuffer());
    for (const h of hs) h.update(part);
    onProgress?.(Math.min(1, (i + CHUNK) / file.size));
  }
  algos.forEach((a, i) => (out[a] = toHex(hs[i].digest())));
  return out;
}

export const sha256 = async (file: Blob, onProgress?: (p: number) => void) => (await hashFile(file, ['SHA-256'], onProgress))['SHA-256'];

// File hashing shared by the B16 file tools. Web Crypto (native, off the main thread) for files up to
// SUBTLE_MAX; above that the file-hash tool's worker streams it in 4 MB slices through the incremental
// hashers, so memory stays flat and the page stays responsive.

export type HashAlgo = 'SHA-1' | 'SHA-256';
const SUBTLE_MAX = 128 << 20;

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
  for (const [k, a] of algos.entries()) out[a] = await inWorker(file, a, (p) => onProgress?.((k + p) / algos.length));
  return out;
}

function inWorker(file: Blob, algo: HashAlgo, onProgress: (p: number) => void): Promise<string> {
  return new Promise((resolve, reject) => {
    const w = new Worker(new URL('../file-hash/worker.ts', import.meta.url), { type: 'module' });
    w.onmessage = (e: MessageEvent<{ progress?: number; hex?: string; error?: string }>) => {
      const m = e.data;
      if (m.progress !== undefined) { onProgress(m.progress); return; }
      w.terminate();
      if (m.hex) resolve(m.hex); else reject(new Error(m.error || 'Could not read the file.'));
    };
    w.onerror = () => { w.terminate(); reject(new Error('Could not read the file.')); };
    w.postMessage({ file, algo });
  });
}

export const sha256 = async (file: Blob, onProgress?: (p: number) => void) => (await hashFile(file, ['SHA-256'], onProgress))['SHA-256'];

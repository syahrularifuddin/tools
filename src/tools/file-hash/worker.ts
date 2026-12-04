// Hashes a File in 4 MB slices so memory stays flat for any size; posts progress as it goes.
import { createHasher } from './hashers';
import type { Algo } from './logic';
import { toBase64, toHex } from '../secret-generator/logic';

const CHUNK = 4 << 20;
const scope = self as unknown as { onmessage: ((e: MessageEvent<{ file: File; algo: Algo }>) => void) | null; postMessage(m: unknown): void };

scope.onmessage = async (e) => {
  const { file, algo } = e.data;
  try {
    const h = createHasher(algo);
    for (let i = 0; i < file.size; i += CHUNK) {
      h.update(new Uint8Array(await file.slice(i, i + CHUNK).arrayBuffer()));
      scope.postMessage({ progress: Math.min(1, (i + CHUNK) / file.size) });
    }
    const d = h.digest();
    scope.postMessage({ hex: toHex(d), base64: toBase64(d) });
  } catch {
    scope.postMessage({ error: 'Could not read the file. It may have been moved or changed.' });
  }
};

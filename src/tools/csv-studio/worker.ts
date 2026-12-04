// Reads and parses big inputs off the main thread, posting progress while it works.
import { load, MAX_FILE, InputError, type Source } from './logic';
import { binaryMessage } from './binary';

export interface LoadReq { file?: File; text?: string; source: Source; delimiter: string; quote: string; header: boolean }

const scope = self as unknown as { onmessage: ((e: MessageEvent<LoadReq>) => void) | null; postMessage(m: unknown): void };
scope.onmessage = async (e) => {
  try {
    const { file } = e.data;
    if (file && file.size > MAX_FILE) throw new InputError(`This file is ${Math.round(file.size / 1e6)} MB; the limit is ${MAX_FILE / 1024 / 1024} MB.`);
    scope.postMessage({ progress: 0 });
    const text = file ? await file.text() : (e.data.text ?? '');
    const bin = file ? binaryMessage(text) : '';
    if (bin) throw new InputError(bin);
    const r = load(text, e.data, (f) => scope.postMessage({ progress: f }));
    scope.postMessage({ ok: true, value: r });
  } catch (err) {
    scope.postMessage({ ok: false, error: err instanceof Error ? err.message : String(err) });
  }
};

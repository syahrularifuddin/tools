// File encryption uses the same container as Encrypt Text (see ../encrypt-text/logic.ts), saved as raw bytes.
import { CryptError, MAX_FILE, decryptBytes, encryptBytes } from '../encrypt-text/logic';
import { fmtSize as fmtBytes } from '../file-hash/logic';

/** "report.pdf" -> "report.pdf.enc" */
export const encryptedName = (name: string) => `${name}.enc`;
/** "report.pdf.enc" -> "report.pdf"; anything else gets ".decrypted" so it never overwrites the source. */
export const decryptedName = (name: string) => (/\.enc$/i.test(name) && name.length > 4 ? name.slice(0, -4) : `${name}.decrypted`);

export function checkSize(size: number): string | null {
  return size > MAX_FILE ? `This file is ${fmtBytes(size)}. Files up to ${fmtBytes(MAX_FILE)} can be encrypted here, because the browser does it in one piece in memory.` : null;
}

export async function processFile(data: Uint8Array, name: string, password: string, decrypt: boolean): Promise<{ name: string; data: Uint8Array }> {
  if (decrypt) return { name: decryptedName(name), data: await decryptBytes(data, password) };
  return { name: encryptedName(name), data: await encryptBytes(data, password) };
}

export { CryptError };

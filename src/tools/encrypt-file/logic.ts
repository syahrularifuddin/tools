// File encryption uses the same container as Encrypt Text (see ../encrypt-text/logic.ts), saved as raw bytes.
import { CryptError, HEADER, MAX_FILE, TAG, decryptBytes, encryptBytes } from '../encrypt-text/logic';
import { fmtSize as fmtBytes } from '../file-hash/logic';

/** "report.pdf" -> "report.pdf.enc" */
export const encryptedName = (name: string) => `${name}.enc`;
/** "report.pdf.enc" -> "report.pdf"; anything else gets ".decrypted" so it never overwrites the source. */
export const decryptedName = (name: string) => (/\.enc$/i.test(name) && name.length > 4 ? name.slice(0, -4) : `${name}.decrypted`);

/** An encrypted file is the plain limit plus the header and tag, so decrypting allows that much more. */
export function checkSize(size: number, decrypt = false): string | null {
  const max = MAX_FILE + (decrypt ? HEADER + TAG : 0);
  return size > max ? `This file is ${fmtBytes(size)}. Files up to ${fmtBytes(MAX_FILE)} can be ${decrypt ? 'decrypted' : 'encrypted'} here, because the browser does it in one piece in memory.` : null;
}

export async function processFile(data: Uint8Array, name: string, password: string, decrypt: boolean): Promise<{ name: string; data: Uint8Array }> {
  if (decrypt) return { name: decryptedName(name), data: await decryptBytes(data, password) };
  return { name: encryptedName(name), data: await encryptBytes(data, password) };
}

export { CryptError };

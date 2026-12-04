// pdf-lib side of the security tools.
import type { PDFDocument } from '@cantoo/pdf-lib';
import type { Permissions } from './logic';

/**
 * Encrypt with AES-256. `user` opens the file (empty: it opens without a password and only the permissions apply);
 * `owner` lifts the permissions. Save with object streams (savePdf) so strings inside them are encrypted with the stream.
 */
export function encryptDoc(doc: PDFDocument, user: string, owner: string, permissions: Permissions): void {
  doc.encrypt({ userPassword: user || undefined, ownerPassword: owner, permissions, algorithm: 'AES-256' });
}

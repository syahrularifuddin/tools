// Password and permission helpers for the PDF security tools. Pure, except randomOwnerPassword (crypto via lib/random).
import { randBelow } from '../../lib/random';

/** pdf-lib's UserPermissions. pdf-lib treats a missing key as "not allowed", so we always send all of them. */
export interface Permissions {
  printing: false | 'lowResolution' | 'highResolution';
  modifying: boolean;
  copying: boolean;
  annotating: boolean;
  fillingForms: boolean;
  contentAccessibility: boolean;
  documentAssembly: boolean;
}

/** The permission options as tool state (strings/booleans, so Reset and links work). */
export interface PermState { print: string; copy: boolean; modify: boolean; annotate: boolean; forms: boolean; assemble: boolean; access: boolean }

export const ALL_ALLOWED: PermState = { print: 'high', copy: true, modify: true, annotate: true, forms: true, assemble: true, access: true };

export function permissions(s: PermState): Permissions {
  return {
    printing: s.print === 'high' ? 'highResolution' : s.print === 'low' ? 'lowResolution' : false,
    modifying: s.modify, copying: s.copy, annotating: s.annotate, fillingForms: s.forms,
    contentAccessibility: s.access, documentAssembly: s.assemble,
  };
}

/** pdf.js PermissionFlag values (the /P bits). */
export const FLAG = { PRINT: 4, MODIFY: 8, COPY: 16, ANNOTATE: 32, FORMS: 256, ACCESS: 512, ASSEMBLE: 1024, PRINT_HIGH: 2048 } as const;

/** pdf.js `doc.getPermissions()` (allowed flags, or null when nothing is restricted) as our permission state. */
export function stateFromFlags(flags: Iterable<number> | null | undefined): PermState {
  if (!flags) return { ...ALL_ALLOWED };
  const f = new Set(flags);
  return {
    print: f.has(FLAG.PRINT) ? (f.has(FLAG.PRINT_HIGH) ? 'high' : 'low') : 'none',
    copy: f.has(FLAG.COPY), modify: f.has(FLAG.MODIFY), annotate: f.has(FLAG.ANNOTATE), forms: f.has(FLAG.FORMS),
    assemble: f.has(FLAG.ASSEMBLE), access: f.has(FLAG.ACCESS),
  };
}

/** Plain-language list of what is not allowed; empty when everything is. */
export function restrictions(s: PermState): string[] {
  const out: string[] = [];
  if (s.print === 'none') out.push('printing');
  else if (s.print === 'low') out.push('high-quality printing');
  if (!s.copy) out.push('copying text and images');
  if (!s.modify) out.push('editing');
  if (!s.annotate) out.push('comments');
  if (!s.forms) out.push('filling forms');
  if (!s.assemble) out.push('changing pages');
  if (!s.access) out.push('screen reader access');
  return out;
}

/** AES-256 (revision 6) passwords are UTF-8, at most 127 bytes. */
export const MAX_PASSWORD_BYTES = 127;

export function passwordError(pw: string, confirm: string): string {
  if (!pw) return 'Enter a password.';
  if (new TextEncoder().encode(pw).length > MAX_PASSWORD_BYTES) return 'Use a shorter password (at most 127 bytes).';
  if (confirm !== pw) return 'The passwords do not match.';
  return '';
}

/** Rough strength from length and character variety; for a hint only. */
export function strength(pw: string): 'weak' | 'fair' | 'strong' | '' {
  if (!pw) return '';
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(pw)).length;
  const bits = pw.length * Math.log2([0, 26, 52, 62, 94][kinds]);
  return bits >= 70 ? 'strong' : bits >= 45 ? 'fair' : 'weak';
}

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
/** 32 random characters (about 185 bits): an owner password nobody knows, so the chosen permissions hold. */
export const randomOwnerPassword = () => Array.from({ length: 32 }, () => ALPHABET[randBelow(ALPHABET.length)]).join('');

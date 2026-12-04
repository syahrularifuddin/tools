import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'file-hash',
  name: 'File Checksum Calculator',
  description: 'MD5, SHA-1, SHA-256, SHA-384 or SHA-512 of any file, and a check against the expected value.',
  category: 'files',
  keywords: ['checksum', 'hash', 'sha256', 'md5', 'sha1', 'sha512', 'verify', 'download', 'integrity', 'sha256sum'],
  aliases: ['file hash', 'cek checksum', 'hash file', 'verify download'],
  icon: 'file-digit',
  related: ['hash-generator', 'encrypt-file', 'decrypt-file'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The file is read in 4 MB pieces in a background worker and fed to an incremental hash, so even multi-gigabyte files never sit in memory at once. The hash code is our own implementation of MD5 (RFC 1321) and SHA-1/SHA-2 (FIPS 180-4), tested against standard test vectors and against Node's OpenSSL hashes.</p>
<p>Paste the checksum from the download page into "Expected checksum" to compare. Upper or lower case and lines like <code>abc…  file.iso</code> or <code>SHA256 (file.iso) = abc…</code> are accepted. If its length belongs to a different algorithm (32 hex characters for MD5, 40 for SHA-1, 64 for SHA-256, 96 for SHA-384, 128 for SHA-512), the tool offers to switch.</p>
<p>MD5 and SHA-1 still catch accidental corruption, but they can be forged on purpose; use SHA-256 or stronger when you need to know a file is authentic. The file never leaves your device.</p>`;

export const e2e: ToolExtras['e2e'] = {
  upload: { File: 'sample.txt' },
  fill: { 'Expected checksum': '60ED1149A44435A430B04CF9CC3A2142C51BF0D3653CC1475B85531AAD55F096' },
  expect: ['60ed1149a44435a430b04cf9cc3a2142c51bf0d3653cc1475b85531aad55f096', 'Match'],
};

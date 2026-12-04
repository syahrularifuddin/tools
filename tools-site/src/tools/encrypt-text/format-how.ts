// The container format, shared by the four encryption pages' "How it's calculated".
export const FORMAT_HOW = `
<p>Your password is stretched into a 256-bit key with PBKDF2-HMAC-SHA256, 600,000 rounds and a random 16-byte salt (the password is first normalised to Unicode NFC and encoded as UTF-8). The data is then encrypted with AES-256-GCM and a random 12-byte IV, using your browser's Web Crypto API. GCM adds a 16-byte tag, so a wrong password or any changed byte is detected instead of producing garbage.</p>
<p><strong>Format, version 1</strong> (integers big-endian):</p>
<ul>
<li>bytes 0–3: <code>HALO</code> (<code>48 41 4C 4F</code>)</li>
<li>byte 4: format version, <code>01</code></li>
<li>bytes 5–8: PBKDF2 iterations, <code>00 09 27 C0</code> = 600,000</li>
<li>bytes 9–24: salt (16 bytes)</li>
<li>bytes 25–36: IV (12 bytes)</li>
<li>bytes 37 to the end: ciphertext, then the 16-byte GCM tag</li>
</ul>
<p>Bytes 0–36 are passed to GCM as additional authenticated data, so the header cannot be altered either. Encrypted text is this whole container in standard Base64, which always begins <code>SEFMTwEACSfA</code>; an encrypted file is the raw container, saved with <code>.enc</code> added to its name. Any tool can decrypt it with this description: PBKDF2-SHA256 → AES-256-GCM, AAD = the first 37 bytes.</p>
<p>There is no password recovery. Nothing is sent anywhere, and passwords and contents are never saved or put in links.</p>`;

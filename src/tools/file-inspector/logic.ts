// File type detection from the first bytes ("magic numbers"), plus a classic hex dump.
// Pure functions: callers pass the first HEAD_BYTES of the file.

export const HEAD_BYTES = 4096;

export interface FileType { label: string; mime: string; exts: string[] }

const enc = (s: string) => [...s].map((c) => c.charCodeAt(0));
/** True when `b` holds `sig` at `at`. `sig` is hex bytes ("89 50 4E 47"; "??" matches any byte) or `{ text }`. */
function has(b: Uint8Array, sig: string | { text: string }, at = 0): boolean {
  const bytes = typeof sig === 'string' ? sig.split(' ').map((h) => (h === '??' ? -1 : parseInt(h, 16))) : enc(sig.text);
  if (b.length < at + bytes.length) return false;
  return bytes.every((x, i) => x < 0 || b[at + i] === x);
}
const ascii = (b: Uint8Array, from: number, to: number) => String.fromCharCode(...b.subarray(from, to));

const T = (label: string, mime: string, ...exts: string[]): FileType => ({ label, mime, exts });

// Order matters: more specific signatures first.
const SIGNATURES: [test: (b: Uint8Array) => boolean, type: FileType | ((b: Uint8Array) => FileType)][] = [
  [(b) => has(b, '89 50 4E 47 0D 0A 1A 0A'), T('PNG image', 'image/png', 'png', 'apng')],
  [(b) => has(b, 'FF D8 FF'), T('JPEG image', 'image/jpeg', 'jpg', 'jpeg', 'jfif', 'jpe')],
  [(b) => has(b, { text: 'GIF87a' }) || has(b, { text: 'GIF89a' }), T('GIF image', 'image/gif', 'gif')],
  [(b) => has(b, { text: 'RIFF' }) && has(b, { text: 'WEBP' }, 8), T('WebP image', 'image/webp', 'webp')],
  [(b) => has(b, { text: 'RIFF' }) && has(b, { text: 'WAVE' }, 8), T('WAV audio', 'audio/wav', 'wav')],
  [(b) => has(b, { text: 'RIFF' }) && has(b, { text: 'AVI ' }, 8), T('AVI video', 'video/x-msvideo', 'avi')],
  [(b) => has(b, '38 42 50 53'), T('Photoshop document', 'image/vnd.adobe.photoshop', 'psd')],
  [(b) => has(b, '49 49 2A 00') || has(b, '4D 4D 00 2A'), T('TIFF image', 'image/tiff', 'tif', 'tiff', 'dng', 'nef', 'cr2', 'arw')],
  [(b) => has(b, '00 00 01 00') && b.length > 5 && b[4] > 0, T('Windows icon', 'image/x-icon', 'ico')],
  [(b) => has(b, { text: 'icns' }), T('macOS icon', 'image/icns', 'icns')],
  [(b) => has(b, { text: '%PDF-' }), T('PDF document', 'application/pdf', 'pdf')],
  [(b) => has(b, { text: '{\\rtf' }), T('Rich Text document', 'application/rtf', 'rtf')],
  [(b) => has(b, { text: '%!PS' }), T('PostScript document', 'application/postscript', 'ps', 'eps')],
  [(b) => has(b, '50 4B 03 04') || has(b, '50 4B 05 06') || has(b, '50 4B 07 08'), zipKind],
  [(b) => has(b, '1F 8B'), T('Gzip archive', 'application/gzip', 'gz', 'tgz')],
  [(b) => has(b, { text: 'BZh' }), T('Bzip2 archive', 'application/x-bzip2', 'bz2')],
  [(b) => has(b, 'FD 37 7A 58 5A 00'), T('XZ archive', 'application/x-xz', 'xz')],
  [(b) => has(b, '37 7A BC AF 27 1C'), T('7-Zip archive', 'application/x-7z-compressed', '7z')],
  [(b) => has(b, { text: 'Rar!' }), T('RAR archive', 'application/vnd.rar', 'rar')],
  [(b) => has(b, '28 B5 2F FD'), T('Zstandard archive', 'application/zstd', 'zst')],
  [(b) => has(b, { text: 'ustar' }, 257), T('TAR archive', 'application/x-tar', 'tar')],
  [(b) => has(b, 'D0 CF 11 E0 A1 B1 1A E1'), T('Microsoft Office 97–2003 file (DOC, XLS, PPT, MSI)', 'application/x-ole-storage', 'doc', 'xls', 'ppt', 'msi', 'msg')],
  [(b) => has(b, { text: 'ftyp' }, 4), ftypKind],
  [(b) => has(b, '1A 45 DF A3'), (b) => (ascii(b, 0, 64).includes('webm') ? T('WebM video', 'video/webm', 'webm') : T('Matroska video', 'video/x-matroska', 'mkv', 'mka'))],
  [(b) => has(b, { text: 'OggS' }), T('Ogg media', 'audio/ogg', 'ogg', 'oga', 'ogv', 'opus')],
  [(b) => has(b, { text: 'fLaC' }), T('FLAC audio', 'audio/flac', 'flac')],
  [(b) => has(b, { text: 'ID3' }) || (b.length > 1 && b[0] === 0xff && (b[1] & 0xe6) === 0xe2), T('MP3 audio', 'audio/mpeg', 'mp3')],
  [(b) => has(b, { text: 'MThd' }), T('MIDI audio', 'audio/midi', 'mid', 'midi')],
  [(b) => has(b, { text: 'wOFF' }), T('WOFF font', 'font/woff', 'woff')],
  [(b) => has(b, { text: 'wOF2' }), T('WOFF2 font', 'font/woff2', 'woff2')],
  [(b) => has(b, '00 01 00 00 00'), T('TrueType font', 'font/ttf', 'ttf')],
  [(b) => has(b, { text: 'OTTO' }), T('OpenType font', 'font/otf', 'otf')],
  [(b) => has(b, { text: 'SQLite format 3' }), T('SQLite database', 'application/vnd.sqlite3', 'sqlite', 'sqlite3', 'db')],
  [(b) => has(b, '00 61 73 6D'), T('WebAssembly module', 'application/wasm', 'wasm')],
  [(b) => has(b, '7F 45 4C 46'), T('ELF executable (Linux)', 'application/x-elf', 'so', 'o', 'elf', 'bin', '')],
  [(b) => has(b, { text: 'MZ' }), T('Windows executable', 'application/vnd.microsoft.portable-executable', 'exe', 'dll', 'sys', 'scr', 'com')],
  [(b) => has(b, 'CA FE BA BE'), T('Mach-O universal binary or Java class', 'application/octet-stream', 'class', 'dylib', '')],
  [(b) => has(b, 'CF FA ED FE') || has(b, 'CE FA ED FE') || has(b, 'FE ED FA CF') || has(b, 'FE ED FA CE'), T('Mach-O executable (macOS)', 'application/x-mach-binary', 'dylib', 'o', '')],
  [(b) => has(b, '00 00 00 0C 6A 50 20 20'), T('JPEG 2000 image', 'image/jp2', 'jp2', 'j2k')],
  [(b) => has(b, { text: 'BM' }) && b.length >= 14 && b[6] === 0 && b[7] === 0 && b[8] === 0 && b[9] === 0, T('BMP image', 'image/bmp', 'bmp', 'dib')],
];

/** The OOXML/ODF/EPUB/JAR family are all ZIPs; the first local file names tell them apart. */
function zipKind(b: Uint8Array): FileType {
  const head = ascii(b, 0, b.length);
  if (head.includes('mimetypeapplication/epub+zip')) return T('EPUB e-book', 'application/epub+zip', 'epub');
  const odf = /mimetypeapplication\/vnd\.oasis\.opendocument\.(text|spreadsheet|presentation)/.exec(head);
  if (odf) return { text: T('OpenDocument text', 'application/vnd.oasis.opendocument.text', 'odt'), spreadsheet: T('OpenDocument spreadsheet', 'application/vnd.oasis.opendocument.spreadsheet', 'ods'), presentation: T('OpenDocument presentation', 'application/vnd.oasis.opendocument.presentation', 'odp') }[odf[1] as 'text'];
  if (head.includes('word/')) return T('Word document (DOCX)', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'docx', 'docm', 'dotx');
  if (head.includes('xl/')) return T('Excel workbook (XLSX)', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'xlsx', 'xlsm', 'xltx');
  if (head.includes('ppt/')) return T('PowerPoint presentation (PPTX)', 'application/vnd.openxmlformats-officedocument.presentationml.presentation', 'pptx', 'pptm', 'potx');
  if (head.includes('AndroidManifest.xml') || head.includes('classes.dex')) return T('Android app (APK)', 'application/vnd.android.package-archive', 'apk');
  if (head.includes('META-INF/')) return T('Java archive (JAR)', 'application/java-archive', 'jar', 'war', 'ear');
  return T('ZIP archive', 'application/zip', 'zip');
}

/** ISO base media (MP4 family): the major brand at offset 8 says which. */
function ftypKind(b: Uint8Array): FileType {
  const brand = ascii(b, 8, 12);
  if (/^(heic|heix|hevc|heim|heis|mif1|msf1)$/.test(brand)) return T('HEIC/HEIF image', 'image/heic', 'heic', 'heif');
  if (/^avi[fs]$/.test(brand)) return T('AVIF image', 'image/avif', 'avif');
  if (brand === 'qt  ') return T('QuickTime video', 'video/quicktime', 'mov', 'qt');
  if (/^M4[ABP] $/.test(brand)) return T('MPEG-4 audio', 'audio/mp4', 'm4a', 'm4b', 'm4p', 'aac');
  if (brand.startsWith('3g')) return T('3GP video', 'video/3gpp', '3gp', '3g2');
  if (brand === 'crx ') return T('Canon raw image', 'image/x-canon-cr3', 'cr3');
  return T('MP4 video', 'video/mp4', 'mp4', 'm4v', 'mp4v');
}

/** Valid UTF-8 without NUL bytes (allowing a sequence cut off at the end of the sample). */
export function looksLikeText(b: Uint8Array): boolean {
  if (!b.length) return false;
  try {
    const s = new TextDecoder('utf-8', { fatal: true }).decode(b.subarray(0, b.length));
    return !s.includes('\0');
  } catch {
    // The sample may end mid-character: retry without the last 3 bytes.
    if (b.length > 4) try { return !new TextDecoder('utf-8', { fatal: true }).decode(b.subarray(0, b.length - 3)).includes('\0'); } catch { /* binary */ }
    return false;
  }
}

function textKind(b: Uint8Array): FileType | null {
  if (has(b, 'FF FE') || has(b, 'FE FF')) return T('UTF-16 text', 'text/plain', 'txt', 'csv', 'xml', 'reg');
  const bom = has(b, 'EF BB BF');
  if (!looksLikeText(bom ? b.subarray(3) : b)) return null;
  const s = new TextDecoder().decode(bom ? b.subarray(3) : b).trimStart();
  const low = s.slice(0, 512).toLowerCase();
  if (low.startsWith('<?xml')) return low.includes('<svg') ? T('SVG image', 'image/svg+xml', 'svg') : T('XML document', 'application/xml', 'xml', 'plist', 'rss', 'xsd', 'xsl', 'kml', 'gpx');
  if (low.startsWith('<svg')) return T('SVG image', 'image/svg+xml', 'svg');
  if (low.startsWith('<!doctype html') || low.startsWith('<html')) return T('HTML document', 'text/html', 'html', 'htm');
  if (low.startsWith('#!')) return T('Script (shebang)', 'text/x-script', 'sh', 'bash', 'py', 'pl', 'rb', 'js', '');
  if (/^[[{]/.test(s)) { try { JSON.parse(s); return T('JSON data', 'application/json', 'json', 'geojson', 'webmanifest'); } catch { /* cut off or not JSON */ } }
  return T(bom ? 'Text (UTF-8 with BOM)' : 'Plain text', 'text/plain', 'txt', 'csv', 'tsv', 'md', 'log', 'json', 'yaml', 'yml', 'ini', 'cfg', 'conf', 'js', 'ts', 'css', 'sql', 'py', 'java', 'c', 'h', 'cpp', 'go', 'rs', 'rb', 'php', 'sh', 'srt', 'vtt', 'toml', 'env', 'xml', 'html', 'svg');
}

/** Detect the type from the first bytes. Null when the bytes don't match any known signature and aren't text. */
export function detectType(head: Uint8Array): FileType | null {
  for (const [test, type] of SIGNATURES) if (test(head)) return typeof type === 'function' ? type(head) : type;
  return textKind(head);
}

/** Whether the file name's extension fits the detected type. Null when there is nothing to compare. */
export function extensionMatches(type: FileType | null, ext: string): boolean | null {
  if (!type) return null;
  return type.exts.includes(ext.toLowerCase());
}

const printable = (x: number) => (x >= 0x20 && x < 0x7f ? String.fromCharCode(x) : '.');

/** Classic hex dump: "00000000  54 68 65 20 …  |The …|", 16 bytes per line. */
export function hexDump(b: Uint8Array, offset = 0): string {
  const lines: string[] = [];
  for (let i = 0; i < b.length; i += 16) {
    const row = b.subarray(i, i + 16);
    const hex = [...row].map((x) => x.toString(16).padStart(2, '0'));
    const cols = Array.from({ length: 16 }, (_, k) => hex[k] ?? '  ');
    lines.push(`${(offset + i).toString(16).padStart(8, '0')}  ${cols.slice(0, 8).join(' ')}  ${cols.slice(8).join(' ')}  |${[...row].map(printable).join('')}|`);
  }
  return lines.join('\n');
}

export { printable };

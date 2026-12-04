// Unix permission bits: 4000 setuid, 2000 setgid, 1000 sticky, then rwx for owner, group, others.

export const SETUID = 0o4000, SETGID = 0o2000, STICKY = 0o1000;

/** 1–4 octal digits ("7" means 007, as chmod reads it). */
export function parseOctal(s: string): number | null {
  const t = s.trim();
  return /^[0-7]{1,4}$/.test(t) ? parseInt(t, 8) : null;
}

export const toOctal = (m: number): string => m.toString(8).padStart(m > 0o777 ? 4 : 3, '0');

/** ls -l style, e.g. rwsr-xr-x. Special bits show as s/S (setuid, setgid) and t/T (sticky); capital = no execute. */
export function toSymbolic(m: number): string {
  const special = [SETUID, SETGID, STICKY];
  return [6, 3, 0].map((shift, i) => {
    const b = (m >> shift) & 7;
    const x = b & 1;
    const sp = m & special[i];
    const xc = sp ? (i === 2 ? (x ? 't' : 'T') : (x ? 's' : 'S')) : (x ? 'x' : '-');
    return (b & 4 ? 'r' : '-') + (b & 2 ? 'w' : '-') + xc;
  }).join('');
}

/** Accepts the 9-character form, or 10 with a leading file-type character (-, d, l…). */
export function parseSymbolic(s: string): number | null {
  let t = s.trim();
  if (t.length === 10 && /^[-dlcbps]/.test(t)) t = t.slice(1);
  if (!/^[r-][w-][xsS-][r-][w-][xsS-][r-][w-][xtT-]$/.test(t)) return null;
  let m = 0;
  for (let i = 0; i < 9; i++) {
    const c = t[i];
    if (c !== '-' && c !== 'S' && c !== 'T') m |= 1 << (8 - i);
  }
  if (/[sS]/.test(t[2])) m |= SETUID;
  if (/[sS]/.test(t[5])) m |= SETGID;
  if (/[tT]/.test(t[8])) m |= STICKY;
  return m;
}

/** chmod's u=…,g=…,o=… form. */
export function toUgo(m: number): string {
  const part = (who: string, shift: number, sp: number, spChar: string) => {
    const b = (m >> shift) & 7;
    return `${who}=${b & 4 ? 'r' : ''}${b & 2 ? 'w' : ''}${b & 1 ? 'x' : ''}${m & sp ? spChar : ''}`;
  };
  return [part('u', 6, SETUID, 's'), part('g', 3, SETGID, 's'), part('o', 0, STICKY, 't')].join(',');
}

/** Default modes for new files (base 666) and directories (base 777) under a umask. */
export const applyUmask = (umask: number) => ({ file: 0o666 & ~umask, dir: 0o777 & ~umask });

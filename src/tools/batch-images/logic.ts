// File naming for the batch pipeline. Pure.

export interface NameVars { name: string; index: number; count: number; width: number; height: number }

/**
 * Fill a rename pattern: {name} original name without extension, {n} 1-based number padded to the
 * batch size (01…12), {w} and {h} output size. Characters that file systems reject are replaced.
 */
export function applyPattern(pattern: string, v: NameVars): string {
  const base = v.name.replace(/\.[^./\\]+$/, '') || v.name;
  const n = String(v.index + 1).padStart(String(Math.max(1, v.count)).length, '0');
  const out = pattern
    .replace(/\{name\}/gi, base)
    .replace(/\{n\}/gi, n)
    .replace(/\{w\}/gi, String(v.width))
    .replace(/\{h\}/gi, String(v.height))
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, '-')
    .replace(/^[\s.]+|[\s.]+$/g, '')
    .slice(0, 180);
  return out || `image-${n}`;
}

/** Whether a pattern can produce different names for different files. */
export const isUnique = (pattern: string) => /\{(name|n)\}/i.test(pattern);

// Duplicate detection: group by size first (cheap), then by content hash only within those groups. Pure.

/** Indices of items that share a size with at least one other item, grouped, biggest size first. */
export function sizeGroups(sizes: number[]): number[][] {
  const by = new Map<number, number[]>();
  sizes.forEach((s, i) => by.set(s, [...(by.get(s) ?? []), i]));
  return [...by.entries()].filter(([, g]) => g.length > 1).sort((x, y) => y[0] - x[0]).map(([, g]) => g);
}

/** Split size groups by hash (hashes[i] for each index). Groups of one are dropped. */
export function hashGroups(groups: number[][], hashes: (string | undefined)[]): number[][] {
  const out: number[][] = [];
  for (const g of groups) {
    const by = new Map<string, number[]>();
    for (const i of g) { const h = hashes[i]; if (h !== undefined) by.set(h, [...(by.get(h) ?? []), i]); }
    for (const d of by.values()) if (d.length > 1) out.push(d);
  }
  return out;
}

/** Bytes that could be freed by keeping one copy from each group. */
export const wastedBytes = (groups: number[][], sizes: number[]) => groups.reduce((t, g) => t + (g.length - 1) * sizes[g[0]], 0);

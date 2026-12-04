// Tool list for end-to-end tests, read from src/tools/*/meta.ts.
import fs from 'node:fs';
import path from 'node:path';
import type { ToolExtras, ToolMeta } from '../src/lib/types';

export interface TestTool { meta: ToolMeta; e2e?: ToolExtras['e2e'] }

const dir = path.resolve(import.meta.dirname, '../src/tools');
const only = process.env.SLUGS?.split(',').filter(Boolean);
export const slugs = fs.readdirSync(dir).filter((d) => fs.existsSync(path.join(dir, d, 'meta.ts')) && (!only || only.includes(d))).sort();

export async function loadTool(slug: string): Promise<TestTool> {
  const m = await import(`../src/tools/${slug}/meta.ts`);
  return { meta: m.default, e2e: m.e2e };
}

export const pages = only ? [] : ['/', '/c/finance/', '/c/converters/', '/favorites/', '/recent/', '/settings/', '/privacy/', '/about/', '/styleguide/', '/does-not-exist/'];

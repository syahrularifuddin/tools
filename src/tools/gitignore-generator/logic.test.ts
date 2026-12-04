import { describe, expect, it } from 'vitest';
import templates from './data';
import { combine, filterTemplates, toggle } from './logic';

describe('templates', () => {
  it('has ~40+ unique, non-empty templates', () => {
    expect(templates.length).toBeGreaterThanOrEqual(40);
    expect(new Set(templates.map((t) => t.id)).size).toBe(templates.length);
    for (const t of templates) expect(t.body.split('\n').every((l) => l.trim() !== '')).toBe(true);
  });
  it('keeps escapes literal (Emacs autosave)', () => {
    expect(templates.find((t) => t.id === 'emacs')?.body).toContain('\\#*\\#');
  });
});

describe('combine', () => {
  it('writes sections in pick order with a header', () => {
    const out = combine(templates, ['macos', 'node'], { dedupe: true, extra: '' });
    expect(out.startsWith('# .gitignore for macOS, Node.js\n\n# macOS\n.DS_Store')).toBe(true);
    expect(out.indexOf('# Node.js')).toBeGreaterThan(out.indexOf('.DS_Store'));
    expect(out.endsWith('\n')).toBe(true);
  });
  it('removes duplicate patterns only when asked', () => {
    const on = combine(templates, ['node', 'vite'], { dedupe: true, extra: '' });
    const off = combine(templates, ['node', 'vite'], { dedupe: false, extra: '' });
    expect(on.match(/^dist\/$/gm)?.length).toBe(1);
    expect(off.match(/^dist\/$/gm)?.length).toBe(2);
  });
  it('drops a section that dedupe empties', () => {
    const out = combine(templates, ['astro', 'vite'].concat('astro'), { dedupe: true, extra: 'dist/' });
    expect(out).not.toContain('# Custom');
  });
  it('appends custom lines and ignores blanks', () => {
    const out = combine(templates, [], { dedupe: true, extra: '\n*.secret\r\n\n  \n' });
    expect(out).toBe('# .gitignore for custom rules\n\n# Custom\n*.secret\n');
  });
  it('returns nothing for nothing, and skips unknown ids', () => {
    expect(combine(templates, [], { dedupe: true, extra: '' })).toBe('');
    expect(combine(templates, ['nope'], { dedupe: true, extra: '' })).toBe('');
  });
});

describe('helpers', () => {
  it('filters by name, id or group', () => {
    expect(filterTemplates(templates, 'py').map((t) => t.id)).toContain('python');
    expect(filterTemplates(templates, 'editors').length).toBe(5);
    expect(filterTemplates(templates, '  ').length).toBe(templates.length);
  });
  it('toggles keeping order', () => {
    expect(toggle(['a', 'b'], 'a')).toEqual(['b']);
    expect(toggle(['a'], 'c')).toEqual(['a', 'c']);
  });
});

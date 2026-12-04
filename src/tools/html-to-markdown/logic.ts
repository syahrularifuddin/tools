// HTML -> Markdown with turndown (loaded on first use), plus GFM tables, strikethrough and tighter list markers.

export interface Opts {
  heading: 'atx' | 'setext';
  bullet: '-' | '*' | '+';
  code: 'fenced' | 'indented';
  em: '_' | '*';
  strong: '**' | '__';
}

export const MAX_CHARS = 5_000_000;

type Service = InstanceType<typeof import('turndown').default>;
let mod: Promise<typeof import('turndown')> | null = null;

const cell = (s: string) => ` ${s.trim().replace(/\s*\n+\s*/g, ' ').replace(/\|/g, '\\|')} |`;

function addRules(t: Service): void {
  t.remove(['script', 'style', 'noscript', 'template', 'head', 'title', 'meta', 'link']);
  t.addRule('strike', { filter: ['del', 's', 'strike'], replacement: (c) => (c.trim() ? `~~${c}~~` : c) });
  // "- item" instead of turndown's "-   item".
  t.addRule('listItem', {
    filter: 'li',
    replacement: (content, node, options) => {
      const parent = node.parentNode as HTMLElement;
      let prefix = `${options.bulletListMarker} `;
      if (parent.nodeName === 'OL') {
        const start = Number(parent.getAttribute('start')) || 1;
        prefix = `${start + Array.prototype.indexOf.call(parent.children, node)}. `;
      }
      const para = /\n$/.test(content);
      const body = content.replace(/^\n+|\n+$/g, '') + (para ? '\n' : '');
      return prefix + body.replace(/\n/g, `\n${' '.repeat(prefix.length)}`) + (node.nextSibling ? '\n' : '');
    },
  });
  t.addRule('tableCell', { filter: ['th', 'td'], replacement: (c) => cell(c) });
  t.addRule('tableRow', {
    filter: 'tr',
    replacement: (content, node) => {
      let table: Node | null = node.parentNode;
      while (table && table.nodeName !== 'TABLE') table = table.parentNode;
      const row = `|${content.replace(/\n/g, ' ')}\n`;
      if (!table || (table as HTMLElement).querySelector('tr') !== node) return row;
      const n = Array.prototype.filter.call(node.childNodes, (c: Node) => c.nodeName === 'TH' || c.nodeName === 'TD').length;
      return `${row}|${' --- |'.repeat(n)}\n`;
    },
  });
  t.addRule('tableSection', { filter: ['thead', 'tbody', 'tfoot'], replacement: (c) => c });
  t.addRule('table', {
    filter: 'table',
    replacement: (content) => `\n\n${content.split('\n').map((l) => l.trim()).filter(Boolean).join('\n')}\n\n`,
  });
  t.addRule('caption', { filter: 'caption', replacement: () => '' });
}

export async function htmlToMarkdown(html: string, o: Opts): Promise<string> {
  mod ??= import('turndown');
  const { default: Turndown } = await mod;
  const t = new Turndown({
    headingStyle: o.heading, bulletListMarker: o.bullet, codeBlockStyle: o.code,
    emDelimiter: o.em, strongDelimiter: o.strong, fence: '```', hr: '---',
  });
  addRules(t);
  return t.turndown(html).trim();
}

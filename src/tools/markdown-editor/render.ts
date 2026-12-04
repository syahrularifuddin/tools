// Markdown -> safe HTML. marked and DOMPurify load on first use; every HTML string goes through DOMPurify.
// Shared by the Markdown tools (import from here, don't copy).
import type { Config, DOMPurify } from 'dompurify';

const CONFIG: Config = {
  USE_PROFILES: { html: true },
  FORBID_TAGS: ['style', 'form', 'button', 'textarea', 'select', 'iframe', 'object', 'embed', 'link', 'meta', 'base', 'audio', 'video', 'source', 'track', 'picture'],
  FORBID_ATTR: ['style', 'class', 'id', 'srcset', 'ping', 'background', 'poster', 'formaction', 'action', 'xlink:href'],
};

/** Only in-memory images may load: the page must never fetch a remote resource. */
const LOCAL = /^(data:image\/|blob:)/i;

function addHooks(purify: DOMPurify): void {
  purify.addHook('afterSanitizeAttributes', (node) => {
    if (node.nodeType !== 1) return;
    const el = node as Element;
    if (el.tagName === 'A') {
      // nofollow: speculation rules never prefetch these, so a pasted link can't load anything early.
      if (el.hasAttribute('href')) el.setAttribute('rel', 'noreferrer noopener nofollow');
      return;
    }
    if (el.tagName === 'INPUT') {
      // Only GFM task-list checkboxes, read-only.
      const done = el.hasAttribute('checked');
      el.setAttribute('type', el.getAttribute('type') === 'checkbox' ? 'checkbox' : 'hidden');
      el.setAttribute('disabled', '');
      el.setAttribute('aria-label', done ? 'Done' : 'Not done');
    }
    for (const name of ['src', 'href']) {
      const v = el.getAttribute(name);
      if (v !== null && !LOCAL.test(v.trim())) el.removeAttribute(name);
    }
    if (el.tagName === 'IMG' && !el.hasAttribute('src')) {
      el.setAttribute('alt', `[image not loaded: ${el.getAttribute('alt') || 'remote image'}]`);
    }
  });
}

type Lib = { parse: (md: string) => string; purify: DOMPurify };
let lib: Promise<Lib> | null = null;

function load(): Promise<Lib> {
  lib ??= Promise.all([import('marked'), import('dompurify')]).then(([m, d]) => {
    const purify = d.default;
    addHooks(purify);
    return { parse: (md: string) => m.marked.parse(md, { gfm: true, async: false }), purify };
  });
  lib.catch(() => (lib = null)); // a failed load can be retried
  return lib;
}

export async function renderMarkdown(md: string): Promise<string> {
  const { parse, purify } = await load();
  return purify.sanitize(parse(md), CONFIG);
}

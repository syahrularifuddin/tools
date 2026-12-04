// DOMPurify (loaded on first use) with a private instance and hooks for the playground preview.
import type { Config, DOMPurify } from 'dompurify';
import { LOCAL_URL, cleanAttr, stripHandlers, type Removed } from './logic';

const CONFIG: Config = {
  USE_PROFILES: { html: true, svg: true, svgFilters: true },
  FORBID_TAGS: ['script', 'style', 'form', 'iframe', 'frame', 'object', 'embed', 'link', 'meta', 'base', 'portal',
    'audio', 'video', 'source', 'track', 'picture', 'image', 'feImage', 'set', 'animate', 'animateMotion', 'animateTransform', 'use'],
  FORBID_ATTR: ['srcset', 'ping', 'background', 'poster', 'formaction', 'action', 'xlink:href', 'lowsrc', 'dynsrc'],
};

let purify: Promise<DOMPurify> | null = null;
let current: Removed = { elements: [], attributes: [] };
let cssBlocked = 0;

function load(): Promise<DOMPurify> {
  purify ??= import('dompurify').then((d) => {
    const p = d.default(window); // own instance: hooks don't touch other tools' sanitiser
    p.addHook('afterSanitizeAttributes', (node) => {
      if (node.nodeType !== 1) return;
      const el = node as Element;
      for (const name of ['src', 'href', 'data']) {
        const v = el.getAttribute(name);
        if (v !== null && !LOCAL_URL.test(v)) { el.removeAttribute(name); current.attributes.push(name); }
      }
      for (const { name, value } of [...el.attributes]) {
        const r = cleanAttr(name, value);
        if (!r.blocked) continue;
        if (r.value === null) { el.removeAttribute(name); current.attributes.push(name); }
        else { el.setAttribute('style', r.value); cssBlocked += r.blocked; }
      }
    });
    return p;
  });
  purify.catch(() => (purify = null));
  return purify;
}

export interface Clean { html: string; removed: Removed; cssBlocked: number }

export async function sanitizeHtml(html: string): Promise<Clean> {
  const p = await load();
  const pre = stripHandlers(html);
  current = { elements: [], attributes: [...pre.removed] };
  cssBlocked = 0;
  const out = p.sanitize(pre.html, CONFIG);
  for (const r of p.removed as { element?: Element; attribute?: Attr }[]) {
    if (r.attribute) current.attributes.push(r.attribute.name);
    else if (r.element && r.element.nodeName !== 'BODY' && r.element.nodeName !== 'HEAD' && r.element.nodeName !== 'HTML' && r.element.nodeName !== 'TITLE')
      current.elements.push(r.element.nodeName.toLowerCase());
  }
  return { html: out, removed: current, cssBlocked };
}

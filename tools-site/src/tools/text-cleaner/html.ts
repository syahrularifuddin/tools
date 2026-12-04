// HTML → plain text with the browser's own parser. A DOMParser document is inert: scripts don't
// run and images, styles and frames are never fetched, so pasted markup can't reach the network.

const BLOCK = 'address,article,aside,blockquote,dd,div,dl,dt,figcaption,figure,footer,h1,h2,h3,h4,h5,h6,header,hr,li,main,nav,ol,p,pre,section,table,tr,ul';
const NBSP = String.fromCharCode(160);

export function htmlToText(html: string): string {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const body = doc.body;
  if (!body) return '';
  body.querySelectorAll('script,style,noscript,template,svg,math').forEach((e) => e.remove());
  // Source line breaks and indentation are not visible text, except inside <pre>.
  const walker = doc.createTreeWalker(body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!n.parentElement?.closest('pre,textarea')) n.nodeValue = (n.nodeValue ?? '').replace(/\s+/g, ' ');
  }
  body.querySelectorAll('br').forEach((e) => e.replaceWith('\n'));
  body.querySelectorAll('td,th').forEach((e) => e.after('\t'));
  body.querySelectorAll(BLOCK).forEach((e) => { e.before('\n'); e.after('\n'); });
  return (body.textContent ?? '')
    .replaceAll(NBSP, ' ')
    .split('\n').map((l) => l.trim()).join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

// Shell behaviour shared by every page. Kept small: no framework, loads once per page.
import { getSettings, setSettings, getList, setList, read, write } from './storage';

const $ = <T extends HTMLElement>(sel: string) => document.querySelector<T>(sel);
const html = document.documentElement;

/* Theme */
function applyTheme() {
  const pref = getSettings().theme;
  const dark = pref === 'dark' || (pref === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  html.dataset.theme = dark ? 'dark' : 'light';
}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
$('#theme-toggle')?.addEventListener('click', () => {
  setSettings({ theme: html.dataset.theme === 'dark' ? 'light' : 'dark' });
  applyTheme();
});
window.addEventListener('ht:settings', applyTheme);

/* Mobile drawer */
const sidebar = $('#sidebar');
const backdrop = $('#drawer-backdrop');
const opener = $('#drawer-open');
const wide = matchMedia('(min-width: 64rem)');
// Below lg the closed drawer is off-screen: inert keeps its links out of the Tab order.
const syncInert = () => { if (sidebar) sidebar.inert = !wide.matches && !sidebar.hasAttribute('data-open'); };
syncInert();
wide.addEventListener('change', () => { if (wide.matches && sidebar?.hasAttribute('data-open')) drawer(false); syncInert(); });
function drawer(open: boolean) {
  if (!sidebar || !backdrop) return;
  sidebar.toggleAttribute('data-open', open);
  syncInert();
  backdrop.hidden = !open;
  opener?.setAttribute('aria-expanded', String(open));
  // While open, everything else is inert, so focus stays in the drawer.
  for (const el of [$('#main')?.parentElement, $('body > a')]) el?.toggleAttribute('inert', open);
  if (open) sidebar.querySelector<HTMLElement>('a')?.focus();
  else opener?.focus();
}
opener?.addEventListener('click', () => drawer(true));
$('#drawer-close')?.addEventListener('click', () => drawer(false));
backdrop?.addEventListener('click', () => drawer(false));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && sidebar?.hasAttribute('data-open')) drawer(false); });

/* Desktop sidebar collapse */
$('#sidebar-collapse')?.addEventListener('click', (e) => {
  const collapsed = html.dataset.sidebar !== 'collapsed';
  if (collapsed) html.dataset.sidebar = 'collapsed'; else delete html.dataset.sidebar;
  write('sidebar', collapsed ? 'collapsed' : 'open');
  const b = e.currentTarget as HTMLElement;
  b.setAttribute('aria-expanded', String(!collapsed));
  b.setAttribute('aria-label', collapsed ? 'Expand sidebar' : 'Collapse sidebar');
});

/* Command palette: Svelte island, loaded on first use */
let palette: Promise<{ show: (q?: string) => void }> | null = null;
function openPalette(q = '') {
  palette ??= import('./palette-loader').then((m) => m.load());
  palette.then((p) => p.show(q));
}
document.querySelectorAll('[data-palette-open]').forEach((b) => b.addEventListener('click', () => openPalette()));
document.addEventListener('keydown', (e) => {
  const t = e.target as HTMLElement;
  const typing = t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName);
  if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) { e.preventDefault(); openPalette(); }
  else if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); openPalette(); }
});
window.addEventListener('ht:palette', (e) => openPalette((e as CustomEvent<string>).detail ?? ''));

/* Toasts */
const toastEl = $('#toast');
let toastTimer = 0;
window.addEventListener('ht:toast', (e) => {
  if (!toastEl) return;
  toastEl.innerHTML = '';
  const div = document.createElement('div');
  div.className = 'px-4 py-2.5 rounded-full bg-fg text-bg text-sm shadow-pop';
  div.textContent = (e as CustomEvent<string>).detail;
  toastEl.append(div);
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => { toastEl.innerHTML = ''; }, 2400);
});

/* Tool pages: recents, favourite star, toolbar */
const slug = document.body.dataset.tool;
if (slug) {
  setList('recent', [slug, ...getList('recent').filter((s) => s !== slug)].slice(0, 12));

  const star = $<HTMLButtonElement>('#fav-toggle');
  const paintStar = () => {
    const on = getList('fav').includes(slug);
    star?.setAttribute('aria-pressed', String(on));
    if (star) star.title = on ? 'Remove from favourites' : 'Add to favourites';
  };
  star?.addEventListener('click', () => {
    const favs = getList('fav');
    const on = favs.includes(slug);
    setList('fav', on ? favs.filter((s) => s !== slug) : [slug, ...favs]);
    paintStar();
    window.dispatchEvent(new CustomEvent('ht:toast', { detail: on ? 'Removed from favourites' : 'Added to favourites' }));
  });
  paintStar();

  $('#tool-reset')?.addEventListener('click', () => window.dispatchEvent(new Event('ht:reset')));
  $('#tool-link')?.addEventListener('click', () => window.dispatchEvent(new Event('ht:copylink')));
  const remember = $<HTMLInputElement>('#tool-remember');
  if (remember) {
    remember.checked = read<Record<string, boolean>>('remember', {})[slug] === true;
    remember.addEventListener('change', () => {
      const all = read<Record<string, boolean>>('remember', {});
      if (remember.checked) all[slug] = true; else delete all[slug];
      write('remember', all);
      window.dispatchEvent(new CustomEvent('ht:remember', { detail: remember.checked }));
    });
  }
}

/* Offline support: precaching service worker (production only) */
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => {}); });
}

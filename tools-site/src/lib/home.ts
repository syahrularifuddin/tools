// Home, Favourites, Recent and 404: search, sort, filter and the local lists.
// With 500+ tools the pages can't carry a full card for each one, so the search index
// (names, descriptions, search terms) is loaded with import() the first time it is needed.
import { getList } from './storage';
import { go } from './nav';
import type { Entry } from './search-index';

let indexP: Promise<{ index: Entry[]; search: (q: string, items: Entry[], n: number) => Entry[] }> | null = null;
const loadIndex = () =>
  (indexP ??= Promise.all([import('./search-index'), import('./fuzzy')]).then(([a, b]) => ({ index: a.index, search: b.search })));

/** A result card, built from an index entry (text only: icons stay in the prerendered cards). */
function card(e: Entry): HTMLLIElement {
  const li = document.createElement('li');
  li.className = 'tool-card';
  li.dataset.slug = e.slug;
  const a = document.createElement('a');
  // eslint-disable-next-line no-restricted-syntax -- same-origin path built from a registry slug
  a.href = `/${e.slug}/`;
  a.className = 'group block h-full p-4 rounded-lg border border-line bg-surface transition-[border-color,box-shadow] duration-150 hover:border-primary/40 hover:shadow-card';
  const name = document.createElement('span');
  name.className = 'block font-semibold text-[15px] leading-snug group-hover:text-primary';
  name.textContent = e.name;
  const desc = document.createElement('span');
  desc.className = 'block mt-0.5 text-[13px] text-fg-2 leading-snug line-clamp-2';
  desc.textContent = e.description;
  const cat = document.createElement('span');
  cat.className = 'block mt-1.5 text-xs text-fg-3';
  cat.textContent = e.category;
  a.append(name, desc, cat);
  li.append(a);
  return li;
}

/* Favourites and recents */
const lists = [...document.querySelectorAll<HTMLElement>('[data-fill]')];
const wanted = lists.map((ul) => getList(ul.dataset.fill as 'fav' | 'recent').slice(0, Number(ul.dataset.max ?? 999)));
lists.forEach((ul, i) => {
  const n = wanted[i].length;
  const sec = ul.closest('section');
  if (sec && !sec.hasAttribute('data-always')) sec.hidden = n === 0;
  document.querySelector<HTMLElement>(`[data-empty="${ul.dataset.fill}"]`)?.toggleAttribute('hidden', n > 0);
});
if (wanted.some((w) => w.length)) {
  loadIndex().then(({ index }) => {
    const bySlug = new Map(index.map((e) => [e.slug, e]));
    lists.forEach((ul, i) => ul.replaceChildren(...wanted[i].flatMap((s) => { const e = bySlug.get(s); return e ? [card(e)] : []; })));
  });
}

/* Search */
const q = document.querySelector<HTMLInputElement>('#home-q');
const results = document.querySelector<HTMLElement>('#results');
const browse = document.querySelector<HTMLElement>('#browse');
const resultsList = document.querySelector<HTMLElement>('#results-list');
const count = document.querySelector<HTMLElement>('#results-count');
let first = '';
let seq = 0;
async function runSearch() {
  if (!q || !results || !browse || !resultsList || !count) return;
  const v = q.value.trim();
  results.hidden = !v;
  browse.hidden = !!v;
  if (!v) return;
  const mine = ++seq;
  const { index, search } = await loadIndex();
  if (mine !== seq) return; // a newer keystroke won
  const found = search(v, index, 60);
  first = found[0]?.slug ?? '';
  resultsList.replaceChildren(...found.map(card));
  count.textContent = found.length ? `${found.length} ${found.length === 1 ? 'tool' : 'tools'} for “${v}”` : `No tools match “${v}”`;
}
q?.addEventListener('focus', () => void loadIndex(), { once: true });
q?.addEventListener('input', runSearch);
q?.addEventListener('keydown', (e) => { if (e.key === 'Enter' && first) go(`/${first}/`); });
if (q?.value) void runSearch();

/* Sort the compact lists within each category group */
const sort = document.querySelector<HTMLSelectElement>('#sort');
// The prerendered order is the default ranking; remember it so "Recommended" can restore it.
const rankOf = new Map<Element, number>();
for (const ul of document.querySelectorAll('.cat-group ul')) [...ul.children].forEach((li, i) => rankOf.set(li, i));
sort?.addEventListener('change', () => {
  const recent = getList('recent');
  const pos = (s: string) => { const i = recent.indexOf(s); return i < 0 ? 1e9 : i; };
  for (const ul of document.querySelectorAll<HTMLElement>('.cat-group ul')) {
    const lis = [...ul.children] as HTMLLIElement[];
    const rank = (el: HTMLLIElement) => rankOf.get(el) ?? 0;
    const slugOf = (el: HTMLLIElement) => el.querySelector('a')?.getAttribute('href')?.slice(1, -1) ?? '';
    lis.sort((a, b) =>
      sort.value === 'az' ? (a.textContent ?? '').localeCompare(b.textContent ?? '')
      : sort.value === 'recent' ? pos(slugOf(a)) - pos(slugOf(b)) || rank(a) - rank(b)
      : rank(a) - rank(b));
    ul.replaceChildren(...lis);
  }
});

/* Category filter chips */
const chips = [...document.querySelectorAll<HTMLButtonElement>('[data-filter]')];
for (const chip of chips) chip.addEventListener('click', () => {
  for (const c of chips) c.setAttribute('aria-pressed', String(c === chip));
  const f = chip.dataset.filter;
  for (const g of document.querySelectorAll<HTMLElement>('.cat-group')) g.hidden = !!f && g.dataset.group !== f;
});

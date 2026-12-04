// Home, Favourites and Recent pages: search, sort, filter and the local lists.
// All cards are in the HTML once; this script clones and reorders them.
import { getList } from './storage';
import { search } from './fuzzy';
import { go } from './nav';

const cards = [...document.querySelectorAll<HTMLLIElement>('.cat-group .tool-card, .all-cards .tool-card')];
const items = cards.map((el) => ({
  el, slug: el.dataset.slug!, name: el.dataset.name!, description: el.dataset.desc!, terms: el.dataset.terms!,
  category: el.dataset.catname!, rank: Number(el.dataset.rank ?? 0),
}));
const bySlug = new Map(items.map((i) => [i.slug, i]));

function fill(list: HTMLElement, slugs: string[]) {
  list.replaceChildren(...slugs.map((s) => bySlug.get(s)?.el.cloneNode(true)).filter((n): n is Node => !!n));
  return list.childElementCount;
}

for (const ul of document.querySelectorAll<HTMLElement>('[data-fill]')) {
  const key = ul.dataset.fill as 'fav' | 'recent';
  const n = fill(ul, getList(key).slice(0, Number(ul.dataset.max ?? 99)));
  const sec = ul.closest('section');
  if (sec) sec.hidden = n === 0 && !sec.hasAttribute('data-always');
  document.querySelector<HTMLElement>(`[data-empty="${key}"]`)?.toggleAttribute('hidden', n > 0);
}

/* Search */
const q = document.querySelector<HTMLInputElement>('#home-q');
const results = document.querySelector<HTMLElement>('#results');
const browse = document.querySelector<HTMLElement>('#browse');
const resultsList = document.querySelector<HTMLElement>('#results-list');
const count = document.querySelector<HTMLElement>('#results-count');
let first = '';
function runSearch() {
  if (!q || !results || !browse || !resultsList || !count) return;
  const v = q.value.trim();
  results.hidden = !v;
  browse.hidden = !!v;
  if (!v) return;
  const found = search(v, items, 90);
  first = found[0]?.slug ?? '';
  fill(resultsList, found.map((f) => f.slug));
  count.textContent = found.length ? `${found.length} ${found.length === 1 ? 'tool' : 'tools'} for “${v}”` : `No tools match “${v}”`;
}
q?.addEventListener('input', runSearch);
q?.addEventListener('keydown', (e) => { if (e.key === 'Enter' && first) go(`/${first}/`); });
if (q?.value) runSearch();

/* Sort within each category group */
const sort = document.querySelector<HTMLSelectElement>('#sort');
sort?.addEventListener('change', () => {
  const recent = getList('recent');
  const pos = (s: string) => { const i = recent.indexOf(s); return i < 0 ? 1e9 : i; };
  for (const ul of document.querySelectorAll<HTMLElement>('.cat-group ul')) {
    const lis = [...ul.children] as HTMLLIElement[];
    const it = lis.map((el) => bySlug.get(el.dataset.slug!)!);
    it.sort((a, b) =>
      sort.value === 'az' ? a.name.localeCompare(b.name)
      : sort.value === 'recent' ? pos(a.slug) - pos(b.slug) || a.rank - b.rank
      : a.rank - b.rank);
    ul.replaceChildren(...it.map((i) => i.el));
  }
});

/* Category filter chips */
const chips = [...document.querySelectorAll<HTMLButtonElement>('[data-filter]')];
for (const chip of chips) chip.addEventListener('click', () => {
  for (const c of chips) c.setAttribute('aria-pressed', String(c === chip));
  const f = chip.dataset.filter;
  for (const g of document.querySelectorAll<HTMLElement>('.cat-group')) g.hidden = !!f && g.dataset.group !== f;
});

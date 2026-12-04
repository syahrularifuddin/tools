import { getSettings, setSettings, read, write, allKeys, eraseAll, type Settings } from './storage';
import { downloadText } from './download';
import { resetLocaleCache } from './num';
import { fmtMoney } from './money';
import { toast } from './clipboard';

const form = document.querySelector<HTMLFormElement>('#settings')!;
form.addEventListener('submit', (e) => e.preventDefault());
/** Tool slugs: lowercase letters, digits and hyphens. Anything else in an imported file is dropped. */
const SLUG = /^[a-z0-9-]{1,64}$/;
const fields = ['theme', 'locale', 'units', 'currency', 'currencySymbol'] as const;

function paint() {
  const s = getSettings();
  for (const f of fields) (form.elements.namedItem(f) as HTMLInputElement).value = s[f];
  resetLocaleCache();
  document.querySelector('#s-preview')!.textContent = `Preview: ${fmtMoney(1234567.891)} · ${new Intl.NumberFormat(s.locale === 'auto' ? undefined : s.locale).format(1234567.891)}`;
  const rem = Object.keys(read<Record<string, boolean>>('remember', {})).filter((k) => SLUG.test(k));
  const ul = document.querySelector('#s-remembered')!;
  ul.replaceChildren(...(rem.length ? rem : ['']).map((slug) => {
    const li = document.createElement('li');
    if (!slug) { li.className = 'text-fg-3'; li.textContent = 'No tool is remembering inputs.'; return li; }
    const a = document.createElement('a');
    // eslint-disable-next-line no-restricted-syntax -- slug matched SLUG above: a same-origin path
    a.href = `/${slug}/`; a.className = 'link'; a.textContent = slug;
    li.append(a); return li;
  }));
}

form.addEventListener('change', (e) => {
  const el = e.target as HTMLInputElement;
  if (!fields.includes(el.name as (typeof fields)[number])) return;
  setSettings({ [el.name]: el.value } as Partial<Settings>);
  window.dispatchEvent(new Event('ht:settings'));
  paint();
  toast('Saved');
});

document.querySelector('#s-export')!.addEventListener('click', () => {
  const data: Record<string, unknown> = { app: 'halo-tools', version: 1 }; // format id kept from the old name so earlier backups still import
  for (const k of allKeys()) data[k] = read(k, null);
  downloadText(JSON.stringify(data, null, 2), 'tools-settings.json', 'application/json');
});

document.querySelector<HTMLInputElement>('#s-import')!.addEventListener('change', async (e) => {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  try {
    const data = JSON.parse(await file.text()) as Record<string, unknown>;
    if (data.app !== 'halo-tools') throw new Error('not a settings backup from this site');
    for (const [k, v] of Object.entries(data)) {
      if (k === 'app' || k === 'version' || !/^(settings|fav|recent|remember|holidays|sidebar|in:[a-z0-9-]+)$/.test(k)) continue;
      if ((k === 'fav' || k === 'recent') && !(Array.isArray(v) && v.every((x) => typeof x === 'string' && SLUG.test(x)))) continue;
      if (k === 'remember') { if (v && typeof v === 'object') write(k, Object.fromEntries(Object.entries(v).filter(([s, on]) => SLUG.test(s) && on === true))); continue; }
      write(k, v);
    }
    window.dispatchEvent(new Event('ht:settings'));
    paint();
    toast('Imported');
  } catch (err) {
    toast(`Import failed: ${err instanceof Error ? err.message : 'invalid file'}`);
  }
});

const erase = document.querySelector<HTMLButtonElement>('#s-erase')!;
let armed = 0;
erase.addEventListener('click', async () => {
  if (!armed) {
    erase.textContent = 'Click again to erase everything';
    armed = window.setTimeout(() => { armed = 0; erase.textContent = 'Erase all data on this device'; }, 4000);
    return;
  }
  clearTimeout(armed); armed = 0;
  eraseAll();
  try { sessionStorage.clear(); } catch { /* blocked */ }
  if ('caches' in window) for (const k of await caches.keys()) await caches.delete(k);
  for (const r of (await navigator.serviceWorker?.getRegistrations?.()) ?? []) await r.unregister();
  erase.textContent = 'Erase all data on this device';
  window.dispatchEvent(new Event('ht:settings'));
  paint();
  toast('Everything erased from this device');
});

paint();

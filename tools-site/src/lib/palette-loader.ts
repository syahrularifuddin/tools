import { mount } from 'svelte';
import Palette from '../components/Palette.svelte';

export function load(): { open: (q?: string) => void } {
  const host = document.createElement('div');
  document.body.append(host);
  const api = { open: (_q?: string) => {} };
  mount(Palette, { target: host, props: { api } });
  return api;
}

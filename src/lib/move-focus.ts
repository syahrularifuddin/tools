import { tick } from 'svelte';

/** After a Move up/down press: once the list has re-rendered, keep focus on the pressed arrow,
 *  or move it to the opposite arrow when the pressed one became disabled (item reached the top or bottom).
 *  The two arrows must be adjacent siblings, up before down. */
export async function keepMoveFocus(e: Event, up: boolean) {
  const btn = e.currentTarget as HTMLButtonElement;
  await tick();
  const to = btn.disabled ? (up ? btn.nextElementSibling : btn.previousElementSibling) : btn;
  (to as HTMLElement | null)?.focus();
}

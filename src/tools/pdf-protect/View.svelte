<script lang="ts">
  import PdfOpen from '../pdf-viewer/PdfOpen.svelte';
  import Output from '../pdf-organizer/Output.svelte';
  import TextField from '../../components/TextField.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { destroy, errorMessage, type Opened, type PdfDoc } from '../pdf-viewer/pdfjs';
  import { loadPdf, savePdf, pdfBlob } from '../pdf-organizer/pages';
  import { stem, type OutPdf } from '../pdf-organizer/logic';
  import { readInfo, parsePdfDate } from '../pdf-inspector/logic';
  import { setInfoText } from '../pdf-inspector/pdf';
  import { ALL_ALLOWED, passwordError, permissions, randomOwnerPassword, restrictions, stateFromFlags, strength, type PermState } from './logic';
  import { encryptDoc } from './pdf';

  let { slug, mode = 'protect', initial = [] }: { slug: string; mode?: string; initial?: File[] } = $props();
  const restrict = mode === 'restrict';
  const start: PermState = restrict ? { print: 'high', copy: false, modify: false, annotate: false, forms: true, assemble: false, access: true } : ALL_ALLOWED;
  const s = toolState(slug, { separate: false, ...start }, () => { clear(); out = null; });

  // Passwords live only here, in memory: never in tool state, links or storage. Cleared on Reset and after saving.
  let pw = $state('');
  let confirm = $state('');
  let owner = $state('');
  function clear() { pw = ''; confirm = ''; owner = ''; }

  let src = $state.raw<Opened | null>(null);
  let doc = $state.raw<PdfDoc | null>(null);
  let encrypted = $state(false);
  let info = $state.raw<Record<string, unknown> | null>(null);
  let kept = $state.raw<PermState>(ALL_ALLOWED);
  let out = $state.raw<{ files: OutPdf[]; note: string } | null>(null);
  let busy = $state(false);
  let error = $state('');

  const ACTION: Record<string, string> = { protect: 'Protect', unlock: 'Remove password', 'change-password': 'Change password', restrict: 'Apply restrictions' };
  const action = ACTION[mode] ?? ACTION.protect;
  const needsPw = mode !== 'unlock';
  const pwLabel = mode === 'change-password' ? 'New password' : restrict ? 'Owner password' : 'Password';
  const pwError = $derived(needsPw ? passwordError(pw, confirm) : '');
  const ownerError = $derived(mode !== 'unlock' && !restrict && s.separate ? passwordError(owner, owner) || (owner === pw ? 'Use a different owner password, or turn this off.' : '') : '');
  const perms = $derived<PermState>({ print: s.print, copy: s.copy, modify: s.modify, annotate: s.annotate, forms: s.forms, assemble: s.assemble, access: s.access });
  const blocked = $derived(mode === 'unlock' ? (src && !encrypted ? 'This PDF has no password or restrictions, so there is nothing to remove.' : '') : '');
  const ready = $derived(!!src && !busy && !pwError && !ownerError && !blocked);
  const rating = $derived(strength(pw));

  function onclear() {
    destroy(doc); doc = null; src = null; out = null; error = ''; info = null; encrypted = false;
  }
  async function onopen(o: Opened) {
    await destroy(doc);
    doc = o.doc; src = o; out = null; error = '';
    try {
      info = (await o.doc.getMetadata()).info as Record<string, unknown>;
      encrypted = typeof info.EncryptFilterName === 'string';
      kept = stateFromFlags(await o.doc.getPermissions());
    } catch (e) { error = errorMessage(e); }
  }

  async function run() {
    if (!src || !ready) return;
    const o = src;
    busy = true; error = ''; out = null;
    try {
      const pdf = await loadPdf(o.bytes, o.password);
      // pdf-lib can misread text in the information dictionary of encrypted files; pdf.js read it correctly.
      if (encrypted) {
        const r = readInfo(info);
        await setInfoText(pdf, r);
        const c = parsePdfDate(r.CreationDate), m = parsePdfDate(r.ModDate);
        if (c) pdf.setCreationDate(c);
        if (m) pdf.setModificationDate(m);
      }
      let note: string, suffix: string;
      if (mode === 'unlock') {
        note = o.password ? 'The copy opens without a password and has no restrictions.' : 'This PDF had no open password; its restrictions are removed and it opens without a password.';
        suffix = 'unlocked';
      } else {
        const p = mode === 'change-password' ? kept : perms;
        const ownerPw = restrict ? pw : s.separate ? owner : randomOwnerPassword();
        encryptDoc(pdf, restrict ? '' : pw, ownerPw, permissions(p));
        const limits = restrictions(p);
        const lim = limits.length ? ` Viewers are asked to block ${limits.join(', ')}.` : '';
        note = restrict
          ? `Restrictions saved with AES-256; the file opens without a password.${lim}`
          : `Protected with AES-256: it opens only with the ${mode === 'change-password' ? 'new ' : ''}password.${lim} Keep the password safe; it cannot be recovered.`;
        suffix = mode === 'change-password' ? 'new-password' : restrict ? 'restricted' : 'protected';
      }
      const bytes = await savePdf(pdf);
      if (src === o) { out = { files: [{ name: `${stem(o.file.name)}-${suffix}.pdf`, blob: pdfBlob(bytes), pages: pdf.getPageCount() }], note }; clear(); }
    } catch (e) {
      error = errorMessage(e);
    } finally { busy = false; }
  }
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <PdfOpen {initial} {onopen} {onclear} hint={mode === 'unlock' || mode === 'change-password' ? 'A protected PDF. You will be asked for its password.' : ''} />
    {#if needsPw}
      <TextField label={pwLabel} type="password" bind:value={pw}
        hint={restrict ? 'Needed later to change or lift the restrictions. Anyone can still open the file.' : rating ? `Strength: ${rating}. Longer is stronger.` : ''} />
      <TextField label="Confirm {pwLabel.toLowerCase()}" type="password" bind:value={confirm} error={pw && confirm ? pwError : ''} />
    {/if}
    {#if mode === 'protect' || mode === 'change-password'}
      <Toggle label="Set a separate owner password" bind:checked={s.separate}
        hint="Off: a random owner password nobody knows is used, so the permissions below can't be lifted." />
      {#if s.separate}
        <TextField label="Owner password" type="password" bind:value={owner} error={owner ? ownerError : ''} hint="Opens the file with every permission, regardless of the settings." />
      {/if}
    {/if}
    {#if mode === 'protect' || restrict}
      <fieldset class="grid gap-1">
        <legend class="label">Permissions</legend>
        <Segmented label="Printing" bind:value={s.print}
          options={[{ value: 'high', label: 'Allowed' }, { value: 'low', label: 'Low quality' }, { value: 'none', label: 'Not allowed' }]} />
        <div class="grid sm:grid-cols-2 gap-x-4">
          <Toggle label="Copy text and images" bind:checked={s.copy} />
          <Toggle label="Edit content" bind:checked={s.modify} />
          <Toggle label="Add comments" bind:checked={s.annotate} />
          <Toggle label="Fill in forms" bind:checked={s.forms} />
          <Toggle label="Insert, delete, rotate pages" bind:checked={s.assemble} />
          <Toggle label="Screen reader access" bind:checked={s.access} />
        </div>
      </fieldset>
    {:else if mode === 'change-password' && src}
      <p class="hint">Permissions are kept as they were: {restrictions(kept).length ? `${restrictions(kept).join(', ')} not allowed` : 'everything allowed'}.</p>
    {/if}
    {#if mode !== 'unlock'}
      <div class="rounded-lg border border-line bg-subtle p-3 text-sm text-fg-2" role="note">
        {restrict ? 'Restrictions are requests that PDF viewers honour; they are not enforced. Some apps ignore them, and the content is not encrypted against reading.' : 'The open password encrypts the content with AES-256. Permissions are honoured by viewers, not enforced.'}
      </div>
    {/if}
    {#if blocked}<p class="text-sm text-fg-2" role="status">{blocked}</p>{/if}
    <button type="button" class="btn btn-primary justify-self-start" disabled={!ready} onclick={run}>{action}</button>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if busy}
      <div class="card p-5 text-sm text-fg-2" role="status">Encrypting…</div>
    {:else if error}
      <div class="card p-5 text-fg-2" role="alert">{error}</div>
    {:else if out && src}
      <Output files={out.files} from={{ pages: doc?.numPages ?? 0, size: src.file.size }} note={out.note} />
    {:else}
      <div class="card p-5 grid gap-2 text-sm text-fg-2">
        <p class="font-medium text-fg">{src ? `Ready. Press ${action}.` : 'Choose a PDF to start.'}</p>
        <p>Passwords are used only in this tab. They are never stored, sent or put in links, and they are cleared after saving.</p>
      </div>
    {/if}
  </div>
</div>

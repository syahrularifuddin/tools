<script lang="ts">
  import Toggle from '../../components/Toggle.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import Batch from '../image-convert/Lazy.svelte';
  import type { Done } from '../image-convert/image';

  let { slug, focus = '' }: { slug: string; focus?: string } = $props();
  const s = toolState(slug, { keepIcc: true, keepOrientation: true });

  const process = $derived.by(() => {
    const o = { keepIcc: s.keepIcc, keepOrientation: s.keepOrientation };
    return async (f: File): Promise<Done> => {
      const [{ stripMetadata }, { aiLabels }, { readHeader, MIME, EXT, sameFormat }, { baseName, extOf }, bytes] = await Promise.all([
        import('./logic'), import('./ai'), import('../image-convert/logic'), import('../../lib/files'), f.arrayBuffer().then((b) => new Uint8Array(b))]);
      const h = readHeader(bytes.subarray(0, 512 * 1024));
      if (!h) throw new Error('Not an image file this tool can read.');
      const r = stripMetadata(bytes, o);
      if (!r) {
        const d = await (await import('../image-convert/image')).processFile(f, (w, hh) => ({ width: w, height: hh }), { format: 'png', quality: 1, suffix: '-clean' });
        return { ...d, notes: [`${h.format.toUpperCase()} can't be cleaned in place, so it was redrawn as PNG with no metadata`] };
      }
      const name = `${baseName(f.name)}-clean.${extOf(f.name) || EXT[sameFormat(h.format)]}`;
      const notes = r.removed.length ? [`Removed: ${r.removed.join('; ')}`] : ['No metadata found; the file is unchanged'];
      const ai = aiLabels(bytes);
      if (ai.length) notes.unshift(`AI labels removed: ${ai.join(', ')}`);
      else if (focus === 'ai') notes.unshift('No known AI label found in this file');
      if (r.kept.length) notes.push(`Kept: ${r.kept.join(', ').toLowerCase()}`);
      return { blob: new Blob([r.bytes as Uint8Array<ArrayBuffer>], { type: MIME[h.format] }), name, width: h.width ?? undefined, height: h.height ?? undefined, notes };
    };
  });
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start">
  <Batch {process} multiple label="Photos" zipName="clean-images.zip"
    empty={focus === 'ai'
      ? 'Choose images to remove Content Credentials (C2PA), "Made with AI" tags and saved prompts. The picture itself is not re-compressed, so quality is unchanged.'
      : focus === 'privacy'
      ? 'Choose photos to strip GPS location, camera details and dates before you share them. The pictures themselves are not re-compressed.'
      : 'Choose JPEG, PNG or WebP files. Metadata blocks are cut out and the image data is copied byte for byte, so quality is unchanged.'} />

  <div class="card p-5 grid gap-3">
    {#if focus === 'ai'}
      <p class="text-sm text-fg-2">AI labels removed: C2PA, the AI source tag and saved prompts. Watermarks inside the pixels, such as SynthID, and visible logos <strong class="text-fg">stay</strong>, so a network may still label the image.</p>
    {/if}
    <p class="text-sm text-fg-2">Removed: EXIF (camera, lens, dates, <strong class="text-fg">GPS location</strong>, serial numbers), XMP, IPTC, comments, text chunks and data hidden after the image.</p>
    <Toggle label="Keep the colour profile" bind:checked={s.keepIcc} hint="Wide-gamut photos (Display P3, Adobe RGB) need it to show the right colours. It says nothing about you." />
    <Toggle label="Keep the rotation" bind:checked={s.keepOrientation} hint="A tiny EXIF block with only the orientation, so phone photos stay upright." />
    <p class="hint">JPEG, PNG and WebP are cleaned losslessly. Other formats (GIF, BMP, AVIF, HEIC) are redrawn as PNG.</p>
  </div>
</div>

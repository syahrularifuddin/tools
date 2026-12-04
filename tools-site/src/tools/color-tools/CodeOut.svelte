<script lang="ts">
  // Generated code with a heading and a copy button (CSS, JSON, HTML snippets).
  import CopyButton from '../../components/CopyButton.svelte';
  let { title = 'CSS', code }: { title?: string; code: string } = $props();
</script>

<section class="card min-w-0">
  <div class="flex items-center justify-between gap-2 border-b border-line px-4 py-2">
    <h2 class="text-sm font-semibold">{title}</h2>
    <CopyButton text={code} small label="Copy {title}" />
  </div>
  <pre tabindex="0" role="region" aria-label={title} class="m-0 max-h-80 overflow-auto p-4 font-mono text-[13px] leading-relaxed whitespace-pre-wrap break-all"><code>{code}</code></pre>
</section>

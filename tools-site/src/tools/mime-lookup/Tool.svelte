<script lang="ts">
  import RefSearch from '../http-status/RefSearch.svelte';
  import { mimeHeadline } from './logic';
  let { slug }: { slug: string } = $props();
  const groups = ['application', 'audio', 'font', 'image', 'model', 'text', 'video'].map((g) => ({ value: g, label: g }));
</script>

<RefSearch {slug} load={() => import('./data').then((m) => m.default)} {groups} headline={mimeHeadline}
  searchLabel="Extension, file name or MIME type" placeholder=".webp, report.docx, image/png…" unit="types" />

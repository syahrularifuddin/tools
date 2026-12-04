<script lang="ts">
  import RefSearch from './RefSearch.svelte';
  import { statusHeadline } from './logic';
  let { slug }: { slug: string } = $props();
  const groups = ['1xx', '2xx', '3xx', '4xx', '5xx'].map((g) => ({ value: g, label: g }));
</script>

<RefSearch {slug} load={() => import('./data').then((m) => m.default)} {groups} headline={statusHeadline}
  searchLabel="Code or words" placeholder="404, redirect, rate limit…" unit="codes" />

<script lang="ts">
  import RefSearch from '../http-status/RefSearch.svelte';
  import { groups, headerQuery } from './logic';
  let { slug }: { slug: string } = $props();
</script>

<RefSearch {slug} load={() => import('./data').then((m) => m.default)} {groups} query={headerQuery}
  searchLabel="Header name or topic" placeholder="Cache-Control, cors, cookie…" unit="headers" />

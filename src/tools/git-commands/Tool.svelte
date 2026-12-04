<script lang="ts">
  import RefSearch from '../http-status/RefSearch.svelte';
  import { groups } from './logic';
  let { slug }: { slug: string } = $props();
</script>

<RefSearch {slug} load={() => import('./data').then((m) => m.default)} {groups}
  searchLabel="What do you want to do?" placeholder="undo last commit, rename branch, stash…" unit="recipes" />

<script lang="ts">
  import Shell from '../image-convert/Shell.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { defaults, type Chrome } from './logic';

  let { slug, chrome = 'macos' }: { slug: string; chrome?: Chrome } = $props();
  const s = toolState(slug, defaults(chrome));
  const empty = chrome === 'phone' ? 'Choose a phone screenshot to put it in a generic phone frame on a background.'
    : chrome === 'laptop' ? 'Choose a screenshot to show it on a generic laptop, on a background.'
    : chrome === 'browser' ? 'Choose a screenshot of a web page to wrap it in a browser window with your address in the bar.'
    : 'Choose one or more screenshots to frame them: window title bar, rounded corners, shadow and a gradient background. Same style for every file.';
</script>

<Shell label="Screenshots" multiple hint="PNG, JPEG, WebP or any image your browser opens." {empty}
  load={() => import('./View.svelte')} view={{ s, empty }} />

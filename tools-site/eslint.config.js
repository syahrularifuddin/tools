// Lint: TypeScript + Svelte, plus the privacy contract. App code under src/ must never
// talk to the network or evaluate strings as code. The service worker (generated into
// dist/ by scripts/postbuild.mjs) is the only code that calls fetch, for same-origin files.
import tseslint from 'typescript-eslint';
import svelte from 'eslint-plugin-svelte';
import svelteParser from 'svelte-eslint-parser';

const why = 'Privacy contract: app code makes no network requests (see DECISIONS.md, docs/TOOL_CONTRACT.md).';

const privacy = {
  'no-eval': 'error',
  'no-implied-eval': 'error',
  'no-new-func': 'error',
  'no-restricted-globals': ['error',
    ...['fetch', 'XMLHttpRequest', 'WebSocket', 'WebSocketStream', 'EventSource', 'RTCPeerConnection', 'webkitRTCPeerConnection',
      'RTCDataChannel', 'WebTransport', 'importScripts', 'eval', 'Function', 'open', 'location',
      'top', 'parent', 'opener', 'frames', 'atob']
      .map((name) => ({ name, message: why }))],
  'no-restricted-properties': ['error',
    ...['window', 'self', 'globalThis', 'document', 'navigator'].flatMap((object) => [
      { object, property: 'fetch', message: why },
      { object, property: 'open', message: why },
      { object, property: 'sendBeacon', message: why },
      { object, property: 'location', message: 'Use lib/nav.ts go() for same-origin navigation.' },
    ]),
    { object: 'location', property: 'assign', message: 'Use lib/nav.ts go().' },
    { object: 'location', property: 'replace', message: 'Use lib/nav.ts go().' },
    { object: 'location', property: 'href', message: 'Use lib/nav.ts go().' },
  ],
  'no-restricted-syntax': ['error',
    { selector: "CallExpression[callee.property.name=/^(sendBeacon|requestSubmit|submit)$/]", message: why },
    { selector: "NewExpression[callee.name=/^(Function|WebSocket|EventSource|XMLHttpRequest|RTCPeerConnection|SharedWorker)$/]", message: why },
    { selector: "ImportExpression > Literal[value=/^https?:/]", message: 'No remote imports.' },
    { selector: "ImportDeclaration > Literal[value=/^https?:/]", message: 'No remote imports.' },
    // Evasions found in the privacy audit: computed access to globals, `x.location`, `x.open()`,
    // and assigning URLs to link/image/form properties (lib/download.ts is the vetted exception).
    { selector: "MemberExpression[computed=true][object.name=/^(window|globalThis|self|document|navigator|top|parent|opener|frames)$/]", message: why },
    { selector: "MemberExpression[property.name='location']", message: 'Use lib/url.ts (read) or lib/nav.ts go() (navigate).' },
    { selector: "CallExpression[callee.property.name='open']", message: why },
    { selector: "AssignmentExpression > MemberExpression.left[property.name=/^(href|ping|srcset|action|formAction)$/]", message: why },
    { selector: "AssignmentExpression > MemberExpression.left[property.name='src']", message: why },
    { selector: "CallExpression[callee.property.name='setAttribute'] > Literal:first-child[value=/^(href|src|srcset|ping|action|formaction|data|poster)$/i]", message: why },
    { selector: "CallExpression[callee.property.name='setAttribute'] > :first-child:not(Literal)", message: 'setAttribute needs a literal attribute name here.' },
    // Aliasing a global object hides later property access from the rules above.
    { selector: "VariableDeclarator > Identifier.init[name=/^(window|globalThis|self|document|top|parent|opener|frames)$/]", message: why },
    { selector: "AssignmentExpression > Identifier.right[name=/^(window|globalThis|self|document|top|parent|opener|frames)$/]", message: why },
    { selector: "NewExpression[callee.name='Image']", message: why },
    { selector: "SvelteElement[name.name=/^(iframe|embed|object|frame|portal)$/]", message: 'No embeds or iframes.' },
    { selector: "SvelteAttribute[key.name=/^(action|formaction|ping)$/]", message: 'No form actions or ping attributes.' },
    { selector: "SvelteAttribute[key.name=/^(src|href|poster|srcset|data)$/] > SvelteLiteral[value=/^(https?:)?\\/\\//]", message: 'No remote resources.' },
    // Computed URLs on elements that fetch: only for links (<a href>), which the CSP and nav rules cover.
    { selector: "SvelteElement[name.name=/^(img|script|link|audio|video|source|track|input|use|image)$/] SvelteAttribute[key.name=/^(src|href|srcset|poster|xlink:href)$/] > SvelteMustacheTag", message: 'No computed resource URLs; use a data:/blob: URL built in lib/download.ts or a static asset.' },
  ],
};

// Svelte features that pull a runtime module into the shared `core` chunk (astro.config.mjs isCore),
// so one tool using them makes every page download it.
const core = 'pulls a Svelte runtime module into the shared core chunk for every page';
const coreRuntime = [
  { selector: 'SvelteAwaitBlock', message: `No {#await}: it ${core}. Set $state from an async function instead.` },
  { selector: 'SvelteDirective[kind="Action"]', message: `No use: actions: an action ${core}. Use bind:this + $effect instead.` },
  { selector: "MemberExpression[object.name='$state'][property.name='snapshot']", message: `No $state.snapshot: it ${core}. Copy the values you need.` },
];

export default [
  { ignores: ['dist/', '.astro/', 'node_modules/', 'src/generated/', 'test-results/', 'playwright-report/'] },
  ...tseslint.configs.recommended,
  ...svelte.configs['flat/recommended'],
  {
    files: ['**/*.svelte', '**/*.svelte.ts'],
    languageOptions: { parser: svelteParser, parserOptions: { parser: tseslint.parser, extraFileExtensions: ['.svelte'] } },
  },
  {
    files: ['src/**/*.{ts,js,svelte}'],
    rules: {
      ...privacy,
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      'svelte/no-at-html-tags': 'off', // only used for our own bundled SVG strings
      'svelte/require-each-key': 'error',
      'svelte/no-navigation-without-resolve': 'off',
      'svelte/prefer-svelte-reactivity': 'off', // local Maps inside $derived are fine
    },
  },
  {
    // Repeats the privacy selectors: a later no-restricted-syntax replaces earlier ones, it doesn't merge.
    files: ['src/tools/**/*.svelte', 'src/components/**/*.svelte'],
    rules: { 'no-restricted-syntax': [...privacy['no-restricted-syntax'], ...coreRuntime] },
  },
  {
    files: ['src/**/*.test.ts'],
    rules: { 'no-restricted-globals': 'off', 'no-restricted-syntax': 'off' },
  },
];

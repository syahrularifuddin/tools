// Lint: TypeScript + Svelte, plus the privacy contract. App code under src/ must never
// talk to the network or evaluate strings as code. The service worker (generated into
// dist/ by scripts/postbuild.mjs) is the only code that calls fetch, for same-origin files.
import tseslint from 'typescript-eslint';
import svelte from 'eslint-plugin-svelte';
import svelteParser from 'svelte-eslint-parser';

const why = 'Privacy contract: app code makes no network requests (see DECISIONS.md, docs/TOOL_CONTRACT.md).';

const store = 'Storage goes through lib/storage.ts (inputs are saved only when the user opts in).';
const storageApis = ['localStorage', 'sessionStorage', 'indexedDB', 'caches'];
const netGlobals = ['fetch', 'XMLHttpRequest', 'WebSocket', 'WebSocketStream', 'EventSource', 'RTCPeerConnection', 'webkitRTCPeerConnection',
  'RTCDataChannel', 'WebTransport', 'importScripts', 'eval', 'Function', 'open', 'location',
  'top', 'parent', 'opener', 'frames', 'atob'].map((name) => ({ name, message: why }));
// Elements that fetch their URL attributes (svelte:element can be any of them).
const RES = '/^(img|script|link|audio|video|source|track|input|use|image|feImage|svelte:element)$/';
const URL_ATTR = '/^(src|href|srcset|poster|data|xlink:href)$/';

const privacy = {
  'no-eval': 'error',
  'no-implied-eval': 'error',
  'no-new-func': 'error',
  'no-restricted-globals': ['error', ...netGlobals, ...storageApis.map((name) => ({ name, message: store }))],
  'no-restricted-properties': ['error',
    ...['window', 'self', 'globalThis', 'document', 'navigator'].flatMap((object) => [
      { object, property: 'fetch', message: why },
      { object, property: 'open', message: why },
      { object, property: 'sendBeacon', message: why },
      { object, property: 'location', message: 'Use lib/nav.ts go() for same-origin navigation.' },
      ...storageApis.map((property) => ({ object, property, message: store })),
    ]),
    { object: 'document', property: 'cookie', message: store },
    { object: 'document', property: 'write', message: why },
    { object: 'document', property: 'writeln', message: why },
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
    { selector: "NewExpression[callee.name=/^(Image|Audio)$/]", message: why },
    { selector: "CallExpression[callee.property.name='setAttributeNS'] > Literal:nth-child(2)[value=/^(xlink:)?(href|src|srcset|ping|action|formaction|data|poster)$/i]", message: why },
    { selector: "CallExpression[callee.property.name='setAttributeNS'] > :nth-child(2):not(Literal)", message: 'setAttributeNS needs a literal attribute name here.' },
    { selector: "CallExpression[callee.object.name='Object'][callee.property.name='assign'] > ObjectExpression > Property[key.name=/^(href|src|srcset|ping|action|formAction|data|poster)$/]", message: why },
    // Markup from strings: only sanitised or bundled HTML, at vetted (disabled-per-line) sites. Clearing with '' is fine.
    { selector: "AssignmentExpression[right.value!=''] > MemberExpression.left[property.name=/^(innerHTML|outerHTML)$/]", message: 'No HTML from strings: build DOM nodes, or sanitise and disable this line with a reason.' },
    { selector: "CallExpression[callee.property.name=/^(insertAdjacentHTML|setHTMLUnsafe|createContextualFragment)$/]", message: 'No HTML from strings: build DOM nodes, or sanitise and disable this line with a reason.' },
    // {@html}: bundled icon strings only (iName, or cond ? iA : iB). Anything else needs a vetted per-line disable.
    { selector: "SvelteMustacheTag[kind='raw']:not([expression.name=/^i[A-Z]/]):not([expression.type='ConditionalExpression'][expression.consequent.name=/^i[A-Z]/][expression.alternate.name=/^i[A-Z]/])", message: '{@html} only for bundled icons; other markup must be sanitised and the line disabled with a reason.' },
    { selector: "SvelteElement[name.name=/^(iframe|embed|object|frame|portal)$/]", message: 'No embeds or iframes.' },
    { selector: "SvelteAttribute[key.name=/^(action|formaction|ping)$/]", message: 'No form actions or ping attributes.' },
    { selector: "SvelteAttribute[key.name=/^(src|href|poster|srcset|data)$/] > SvelteLiteral[value=/^(https?:)?\\/\\//]", message: 'No remote resources.' },
    // Computed URLs on elements that fetch: only for links (<a href>), which the CSP and nav rules cover.
    { selector: `SvelteElement[name.name=${RES}] SvelteAttribute[key.name=${URL_ATTR}] > SvelteMustacheTag`, message: 'No computed resource URLs; use a data:/blob: URL built in lib/download.ts or a static asset.' },
    { selector: `SvelteElement[name.name=${RES}] SvelteShorthandAttribute[key.name=${URL_ATTR}]`, message: 'No computed resource URLs; use a data:/blob: URL built in lib/download.ts or a static asset.' },
    { selector: `SvelteElement[name.name=${RES}] SvelteSpreadAttribute`, message: 'No spread attributes on elements that load URLs.' },
    // CSS url() in markup loads a resource: only data: URLs, and those come from lib code, not templates.
    { selector: "SvelteAttribute[key.name='style'] SvelteLiteral[value=/url\\(/i]", message: 'No url() in inline styles.' },
    { selector: "SvelteStyleDirective SvelteLiteral[value=/url\\(/i]", message: 'No url() in inline styles.' },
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
      'svelte/no-at-html-tags': 'off', // replaced by the narrower {@html} selector in privacy
      'svelte/require-each-key': 'error',
      'svelte/no-navigation-without-resolve': 'off',
      'svelte/prefer-svelte-reactivity': 'off', // local Maps inside $derived are fine
    },
  },
  {
    // The storage modules: the network globals stay forbidden, the storage APIs are allowed.
    files: ['src/lib/storage.ts', 'src/lib/theme-inline.js', 'src/lib/settings-page.ts'],
    rules: { 'no-restricted-globals': ['error', ...netGlobals] },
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

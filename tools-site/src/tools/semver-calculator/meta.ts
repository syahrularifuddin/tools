import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'semver-calculator',
  name: 'Semver Calculator',
  description: 'Compare versions, bump major/minor/patch/pre-release and test npm ranges like ^1.2.3 or ~1.4.',
  category: 'developer',
  keywords: ['semver', 'semantic versioning', 'version', 'compare', 'bump', 'npm', 'range', 'caret', 'tilde', 'satisfies'],
  aliases: ['version calculator', 'npm range checker', 'semver checker'],
  icon: 'git-compare-arrows',
  related: ['semver-parser', 'conventional-commit', 'git-commands'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Versions follow Semantic Versioning 2.0.0: <code>MAJOR.MINOR.PATCH</code>, an optional pre-release after <code>-</code> and optional build metadata after <code>+</code>. Precedence compares MAJOR, MINOR and PATCH as numbers; a pre-release ranks below its release (<code>1.0.0-rc.1 &lt; 1.0.0</code>); pre-release parts are compared one at a time, numbers by value and below any text, and a shorter list ranks lower when the rest is equal. Build metadata never affects order.</p>
<p>Bumps behave like <code>npm version</code>: <code>major</code> on <code>1.0.0-1</code> just drops the pre-release, <code>prerelease</code> increases the last number (<code>beta.0 → beta.1</code>) and <code>premajor</code>, <code>preminor</code> and <code>prepatch</code> start a new <code>-id.0</code> series.</p>
<p>Ranges use npm syntax: <code>^1.2.3</code> means <code>&gt;=1.2.3 &lt;2.0.0-0</code> (for 0.x the next non-zero part is the limit), <code>~1.2.3</code> means <code>&gt;=1.2.3 &lt;1.3.0-0</code>, <code>1.x</code> and <code>*</code> are wildcards, <code>1.2.3 - 2.3.4</code> is inclusive, spaces mean AND and <code>||</code> means OR. A pre-release version only matches if the range names a pre-release of the same MAJOR.MINOR.PATCH.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Version A': '1.0.0-alpha', 'Version B': '1.0.0-alpha.1' },
  expect: '1.0.0-alpha < 1.0.0-alpha.1',
};

import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'semver-parser',
  name: 'Semver Parser',
  description: 'Validate a semantic version and split it into major, minor, patch, pre-release and build parts.',
  category: 'developer',
  keywords: ['semver', 'semantic versioning', 'version', 'parse', 'validate', 'pre-release', 'build metadata'],
  aliases: ['semver validator', 'version parser'],
  icon: 'tag',
  engine: 'semver-calculator',
  props: { tab: 'parse' },
  related: ['semver-calculator', 'conventional-commit'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The version is checked against the SemVer 2.0.0 grammar: three whole numbers without leading zeros (<code>1.4.2</code>), then optionally <code>-</code> and dot-separated pre-release identifiers (letters, digits, hyphens; numeric ones without leading zeros), then optionally <code>+</code> and dot-separated build metadata. A leading <code>v</code>, as in git tags, is accepted and dropped.</p>
<p>If the version is not valid, the first rule it breaks is named, such as a missing PATCH number or <code>01</code>.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { Version: '2.4.1-rc.3+build.7' },
  expect: ['2.4.1-rc.3+build.7', 'build.7', 'rc.3'],
};

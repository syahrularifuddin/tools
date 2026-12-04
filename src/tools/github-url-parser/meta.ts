import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'github-url-parser',
  name: 'GitHub URL Parser',
  description: 'Read owner, repo, branch and path from a GitHub link, and get its clone, raw, blame and ZIP addresses.',
  category: 'developer',
  keywords: ['github', 'git', 'repo', 'repository', 'clone', 'raw', 'branch', 'blame', 'zip', 'url'],
  aliases: ['github link parser', 'raw github url', 'github clone url'],
  icon: 'git-branch',
  related: ['url-parser', 'query-string-parser', 'url-cleaner'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The link is split into path segments. On <code>github.com</code> the first two are the owner and the repository; the third says what the page is (<code>tree</code> = folder, <code>blob</code> = file, <code>blame</code>, <code>commit</code>, <code>pull</code>, <code>issues</code>, <code>releases/tag</code>), followed by the branch, tag or commit and then the path. Raw links from <code>raw.githubusercontent.com</code>, SSH clone addresses (<code>git@github.com:owner/repo.git</code>) and the short <code>owner/repo</code> form work too.</p>
<p>The other addresses follow GitHub's URL patterns, for example <code>archive/&lt;ref&gt;.zip</code> for a download of any branch, tag or commit. A branch name that contains <code>/</code> can't be told apart from a folder by the link alone, so the first segment after <code>tree</code> or <code>blob</code> is taken as the branch.</p>
<p>Everything is built as text in this page. Nothing is opened, checked or requested.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'GitHub URL': 'github.com/octo-org/hello-world/tree/dev/src' },
  expect: ['octo-org/hello-world', 'archive/dev.zip'],
};

import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'thread-splitter',
  name: 'Thread Splitter',
  description: 'Split long text into numbered posts that fit X, Threads, Bluesky or Mastodon, breaking at sentences.',
  category: 'social',
  keywords: ['thread', 'tweetstorm', 'split', 'x', 'twitter', 'threads', 'bluesky', 'mastodon', 'posts', 'numbered'],
  aliases: ['thread maker', 'tweet splitter', 'pecah utas'],
  icon: 'list-ordered',
  related: ['social-character-counter', 'caption-formatter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The text is cut into sentences (with the browser's own sentence rules), keeping paragraph and line breaks. Sentences are packed into each post while the post, including its <code>1/5</code> number, stays within the limit. A sentence that is too long on its own is split between words, and a single word longer than a post is cut between characters, never inside an emoji.</p>
<p>Room for the number is reserved at its widest: if a thread grows to ten posts or more, the split is redone with space for two-digit numbers. Text that fits in one post is left whole and unnumbered.</p>
<p>Length is counted the way each platform does: X weighs emoji and CJK characters as 2 and every link as 23; Mastodon counts links as 23; Threads and Bluesky count characters as you see them (graphemes).</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { Text: 'This is the first part of a long announcement, and it keeps going with more and more words so that it is well over one hundred and fifty characters. The second part also runs long enough that the two together cannot fit into a single post on X, so the tool has to split them into two numbered posts.' },
  expect: 'numbered posts. 2/2',
};

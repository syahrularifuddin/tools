import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'social-character-counter',
  name: 'Social Media Character Counter',
  description: 'Check a post against X, Threads, Bluesky, Instagram, LinkedIn, YouTube and TikTok limits at once.',
  category: 'social',
  keywords: ['character count', 'tweet length', 'x', 'twitter', 'threads', 'bluesky', 'instagram', 'linkedin', 'youtube', 'tiktok', 'limit'],
  aliases: ['tweet counter', 'hitung karakter', 'caption length'],
  icon: 'message-square-text',
  related: ['thread-splitter', 'caption-formatter', 'hashtag-formatter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p><strong>X</strong> uses weighted counting: letters from Latin, Greek, Cyrillic and similar scripts count 1, while Chinese, Japanese, Korean characters and every emoji count 2, so 280 is the limit in "weight". Every link counts as 23 however long it is, because X shortens it. Text is normalised to NFC first, so an accented letter typed as two code points still counts once.</p>
<p><strong>Mastodon</strong> also counts each link as 23 (500 is the default server limit; some servers allow more). <strong>Bluesky</strong> counts graphemes: what you see as one character, including a family emoji built from several code points, counts 1. The other platforms are counted the same way here; their own counters can differ by a character or two on unusual emoji.</p>
<p>Limits used: X 280, Threads 500, Bluesky 300, Mastodon 500, Instagram caption 2,200 (30 hashtags), LinkedIn post 3,000, TikTok caption 4,000, YouTube title 100 and description 5,000.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { 'Post text': 'Read this https://example.com/a/very/long/link/that/goes/on' }, expect: '33 / 280' };

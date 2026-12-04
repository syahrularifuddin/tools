import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'random-name',
  name: 'Random Name Generator',
  description: 'Made-up names with matching test emails and usernames, ready to copy as text or CSV.',
  category: 'random',
  keywords: ['random', 'name', 'fake', 'test data', 'dummy', 'email', 'username', 'placeholder'],
  aliases: ['nama acak', 'fake name generator', 'dummy data'],
  icon: 'contact',
  featured: false,
  related: ['random-picker', 'random-number', 'random-color'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>A first name and a last name are each picked at random from small built-in lists covering many cultures, including Indonesian names. Because they are combined at random, the results are made-up people, not real ones.</p>
<p>Emails use <code>first.last@example.com</code>: <code>example.com</code> is reserved for documentation and tests (RFC 2606), so no message can reach a real inbox. Usernames are the first name, the last name's initial and two random digits. Accents are removed for both.</p>
<p>Picks use your browser's cryptographic generator (<code>crypto.getRandomValues</code>). Use these for test data and mock-ups only.</p>`;

export const e2e: ToolExtras['e2e'] = {
  expect: ['10 names', '@example.com'],
};

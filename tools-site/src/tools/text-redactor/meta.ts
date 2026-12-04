import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'text-redactor',
  name: 'Text Redactor',
  description: 'Hide emails, phone numbers, card numbers, IBANs, IPs, links and chosen words before you share text.',
  category: 'security',
  keywords: ['redact', 'anonymize', 'anonymise', 'pii', 'mask', 'censor', 'privacy', 'gdpr', 'email', 'phone'],
  aliases: ['sensor teks', 'hide personal data', 'data masking'],
  icon: 'eye-off',
  related: ['find-replace', 'extract-text'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each kind of data is found with a pattern, then checked where a checksum exists: card numbers must pass the Luhn check and IBANs the ISO 13616 mod-97 check, so ordinary long numbers are left alone. IPv4 octets must be 0–255; IPv6 needs eight groups or <code>::</code>, so times like 12:30:45 are not matched. Phone numbers need 8–15 digits and dates are skipped.</p>
<p>Detectors run in the order emails, links, cards, IBANs, IPs, phones, custom words. A later match that partly overlaps an earlier one is skipped; one that fully contains it (a link with an email inside) replaces it, so the whole thing is hidden.</p>
<p>Block style uses one █ per visible character, which keeps the layout but reveals the length. The text never leaves this page.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Text: 'Mail ana@example.com now' }, expect: ['Mail [REDACTED] now', 'Emails 1'] };

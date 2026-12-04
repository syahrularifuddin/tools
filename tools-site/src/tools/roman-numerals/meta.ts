import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'roman-numerals',
  name: 'Roman Numeral Converter',
  description: 'Convert numbers 1–3999 to Roman numerals and back, with strict checks and a breakdown.',
  category: 'converters',
  keywords: ['roman', 'numerals', 'mcmxciv', 'latin numbers', 'year in roman numerals'],
  aliases: ['roman numerals', 'number to roman', 'roman to number', 'angka romawi'],
  icon: 'landmark',
  related: ['number-base-converter', 'unit-converter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>A number is written one decimal place at a time, largest first: thousands (M), hundreds (C, D, M), tens (X, L, C) and ones (I, V, X). So 1994 is 1000 + 900 + 90 + 4 = <code>M CM XC IV</code> = MCMXCIV.</p>
<p>Reading a numeral uses the standard rules strictly:</p>
<ul>
<li>I, X, C and M repeat at most three times in a row (4 is IV, not IIII).</li>
<li>V, L and D never repeat (10 is X, not VV) and are never subtracted.</li>
<li>Only six subtractive pairs exist: IV, IX, XL, XC, CD, CM (99 is XCIX, not IC).</li>
<li>Symbols run from largest to smallest apart from those pairs.</li>
</ul>
<p>The range is 1 to 3999 (MMMCMXCIX). There is no zero, and larger numbers need an overline (vinculum), which this tool does not use.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Number: '3999' }, expect: 'MMMCMXCIX' };

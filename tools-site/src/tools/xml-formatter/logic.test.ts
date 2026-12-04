import { describe, expect, it } from 'vitest';
import { minifyXml, parseXml, prettyXml } from './logic';

const nodes = (t: string) => { const r = parseXml(t); if (!r.ok) throw new Error(`${r.message} @${r.line}:${r.col}`); return r.nodes; };
const pretty = (t: string, comments = true, indent = '  ') => prettyXml(nodes(t), { indent, comments });
const mini = (t: string, comments = false) => minifyXml(nodes(t), { comments });
const err = (t: string) => { const r = parseXml(t); if (r.ok) throw new Error('expected an error'); return `${r.line}:${r.col} ${r.message}`; };

const SAMPLE = '<?xml version="1.0"?><catalog><book id="1"><title>Local First</title><price>9.50</price></book><book id="2"><title>Offline</title><price>12</price></book></catalog>';

describe('prettyXml', () => {
  it('indents element-only content and keeps text inline (known answer)', () => {
    expect(pretty(SAMPLE)).toBe(`<?xml version="1.0"?>
<catalog>
  <book id="1">
    <title>Local First</title>
    <price>9.50</price>
  </book>
  <book id="2">
    <title>Offline</title>
    <price>12</price>
  </book>
</catalog>
`);
  });
  it('keeps mixed content, CDATA, entities and xml:space="preserve" exactly', () => {
    expect(pretty('<r><p>Hello <b>big</b>   world &amp; you</p><c><![CDATA[ <x> ]]></c><pre xml:space="preserve">\n  <i>a</i>\n</pre></r>')).toBe(
      '<r>\n  <p>Hello <b>big</b>   world &amp; you</p>\n  <c><![CDATA[ <x> ]]></c>\n  <pre xml:space="preserve">\n  <i>a</i>\n</pre>\n</r>\n');
  });
  it('handles comments, DOCTYPE, self-closing tags, namespaces, tabs and Unicode', () => {
    expect(pretty('<!DOCTYPE note><!-- top --><n:note xmlns:n="urn:x"><to/><kota>Jakarta ☀</kota><!-- c --></n:note>', true, '\t')).toBe(
      '<!DOCTYPE note>\n<!-- top -->\n<n:note xmlns:n="urn:x">\n\t<to/>\n\t<kota>Jakarta ☀</kota>\n\t<!-- c -->\n</n:note>\n');
    expect(pretty('<a><!-- c --><b/></a>', false)).toBe('<a>\n  <b/>\n</a>\n');
    expect(pretty('<a>\n   </a>')).toBe('<a></a>\n');
  });
  it('round-trips: minify(pretty(x)) equals minify(x)', () => {
    expect(mini(pretty(SAMPLE))).toBe(mini(SAMPLE));
  });
  it('formats deep nesting', () => {
    const deep = '<a>'.repeat(300) + '</a>'.repeat(300);
    expect(pretty(deep).split('\n')).toHaveLength(600);
  });
});

describe('minifyXml', () => {
  it('removes whitespace between elements and comments', () => {
    expect(mini('<?xml version="1.0"?>\n<a>\n  <!-- c -->\n  <b x="1">  text  </b>\n  <c/>\n</a>\n')).toBe('<?xml version="1.0"?><a><b x="1">  text  </b><c/></a>');
    expect(mini('<a> <!-- keep --> <b/> </a>', true)).toBe('<a><!-- keep --><b/></a>');
  });
  it('leaves mixed content alone', () => expect(mini('<p>a <b>b</b> c</p>')).toBe('<p>a <b>b</b> c</p>'));
});

describe('well-formedness errors', () => {
  const cases: [string, string][] = [
    ['<a><b></a>', '1:7 Expected </b> (opened at line 1, column 4) but found </a>'],
    ['<a>\n<b>\n</a>', '3:1 Expected </b> (opened at line 2, column 1) but found </a>'],
    ['<a>', '1:4 <a> opened at line 1, column 1 is never closed'],
    ['</a>', '1:1 Closing tag </a> has no matching opening tag'],
    ['<a/><b/>', '1:5 Second root element <b>; a document has exactly one root'],
    ['<a/>text', '1:5 Text after the root element; a document has exactly one root'],
    ['<a x=1/>', '1:6 Attribute values need quotes: x="…"'],
    ['<a x="1" x="2"/>', '1:10 Attribute "x" appears twice in <a>'],
    ['<a x="1"y="2"/>', '1:9 Expected a space before the next attribute in <a>'],
    ['<a x="<"/>', "1:7 '<' is not allowed in an attribute value; write &lt;"],
    ['<a>Tom & Jerry</a>', '1:8 A bare & must be written as &amp;'],
    ['<a>&nbsp;</a>', '1:4 Unknown entity &nbsp; (XML only predefines &amp; &lt; &gt; &quot; &apos;; use a number such as &#160; instead)'],
    ['<a>&#0;</a>', '1:4 &#0; is not an allowed character in XML'],
    ['<a>1 < 2</a>', '1:7 No space is allowed after <'],
    ['<a><!-- a -- b --></a>', "1:11 '--' is not allowed inside a comment"],
    ['<a><!-- x </a>', '1:4 Unclosed comment: missing -->'],
    ['<a/>\n<?xml version="1.0"?>', '2:1 The <?xml ...?> declaration must be at the very start of the document'],
    ['', '1:1 The input is empty'],
    ['<![CDATA[x]]>', '1:1 CDATA sections are only allowed inside an element'],
    ['<a>]]></a>', "1:4 ']]>' is not allowed in text"],
  ];
  for (const [t, e] of cases) it(JSON.stringify(t), () => expect(err(t)).toBe(e));
  it('allows declared entities when the DOCTYPE has an internal subset', () => {
    expect(parseXml('<!DOCTYPE a [<!ENTITY me "Ana">]><a>&me; &#x2603; &#9731;</a>').ok).toBe(true);
  });
  it('counts stats', () => {
    const r = parseXml(SAMPLE);
    expect(r.ok && r.stats).toEqual({ elements: 7, attributes: 2, depth: 3, root: 'catalog' });
  });
  it('rejects nesting beyond the limit', () => expect(err('<a>'.repeat(2100))).toMatch(/Nesting deeper/));
});

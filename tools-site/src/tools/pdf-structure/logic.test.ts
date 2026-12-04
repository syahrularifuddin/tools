import { describe, expect, it } from 'vitest';
import {
  ptToMm, ptToIn, paperName, groupSizes, pageList, num, headerVersion, effectiveVersion, isLinearized,
  standardsFromXmp, parseFontName, isStandard14, describeCs, printSummary, scanColorOps, sizeBreakdown,
} from './logic';

const bytes = (s: string) => new TextEncoder().encode(s);

describe('units and paper sizes', () => {
  it('converts points', () => {
    expect(num(ptToMm(595.28), 1)).toBe('210');
    expect(num(ptToMm(841.89), 1)).toBe('297');
    expect(ptToIn(612)).toBe(8.5);
    expect(ptToIn(792)).toBe(11);
  });
  it('names paper sizes with orientation and tolerance', () => {
    expect(paperName(595, 842)).toBe('A4 portrait');
    expect(paperName(595.28, 841.89)).toBe('A4 portrait');
    expect(paperName(842, 595)).toBe('A4 landscape');
    expect(paperName(612, 792)).toBe('Letter portrait');
    expect(paperName(1008, 612)).toBe('Legal landscape');
    expect(paperName(2384, 3370)).toBe('A0 portrait');
    expect(paperName(500, 500)).toBe('Square');
    expect(paperName(600, 842)).toBeNull(); // 5 pt off: outside ±2
    expect(paperName(0, 842)).toBeNull();
    expect(paperName(NaN, 1)).toBeNull();
  });
  it('groups identical sizes and lists pages compactly', () => {
    const g = groupSizes([
      { page: 1, width: 595, height: 842, rotation: 0 }, { page: 2, width: 595.1, height: 842, rotation: 0 },
      { page: 3, width: 842, height: 595, rotation: 90 }, { page: 4, width: 595, height: 842, rotation: 0 },
    ]);
    expect(g.map((x) => x.pages)).toEqual([[1, 2, 4], [3]]);
    expect(pageList([1, 2, 3, 5, 7, 8])).toBe('1–3, 5, 7–8');
    expect(pageList([4])).toBe('4');
    expect(pageList([])).toBe('');
  });
});

describe('versions', () => {
  it('reads the header', () => {
    expect(headerVersion(bytes('%PDF-1.7\n%âãÏÓ'))).toBe('1.7');
    expect(headerVersion(bytes('garbage\n%PDF-2.0\n'))).toBe('2.0');
    expect(headerVersion(bytes('hello'))).toBeNull();
    expect(headerVersion(new Uint8Array())).toBeNull();
  });
  it('catalog /Version only wins when newer', () => {
    expect(effectiveVersion('1.4', '1.7')).toBe('1.7');
    expect(effectiveVersion('1.7', '1.4')).toBe('1.7');
    expect(effectiveVersion('1.5', null)).toBe('1.5');
    expect(effectiveVersion(null, '1.6')).toBe('1.6');
    expect(effectiveVersion('1.5', 'junk')).toBe('1.5');
  });
  it('detects linearization', () => {
    expect(isLinearized(bytes('%PDF-1.5\n1 0 obj << /Linearized 1 /L 1234 >>'))).toBe(true);
    expect(isLinearized(bytes('%PDF-1.5\n1 0 obj << /Type /Catalog >>'))).toBe(false);
  });
  it('finds PDF/A, PDF/X and PDF/UA claims', () => {
    expect(standardsFromXmp('<pdfaid:part>2</pdfaid:part><pdfaid:conformance>B</pdfaid:conformance>')).toEqual(['PDF/A-2b']);
    expect(standardsFromXmp('<rdf:Description pdfaid:part="1" pdfaid:conformance="A"/>')).toEqual(['PDF/A-1a']);
    expect(standardsFromXmp('<pdfxid:GTS_PDFXVersion>PDF/X-4</pdfxid:GTS_PDFXVersion>')).toEqual(['PDF/X-4']);
    expect(standardsFromXmp('', 'PDF/X-1a:2001')).toEqual(['PDF/X-1a:2001']);
    expect(standardsFromXmp('<pdfuaid:part>1</pdfuaid:part>')).toEqual(['PDF/UA-1']);
    expect(standardsFromXmp('<x:xmpmeta/>')).toEqual([]);
  });
});

describe('fonts', () => {
  it('splits the subset prefix and decodes name escapes', () => {
    expect(parseFontName('ABCDEF+Helvetica-Bold')).toEqual({ name: 'Helvetica-Bold', subset: true });
    expect(parseFontName('/Helvetica')).toEqual({ name: 'Helvetica', subset: false });
    expect(parseFontName('Abcdef+Arial')).toEqual({ name: 'Abcdef+Arial', subset: false });
    expect(parseFontName('QWERTY+Open#20Sans')).toEqual({ name: 'Open Sans', subset: true });
    expect(parseFontName('')).toEqual({ name: '(unnamed)', subset: false });
  });
  it('knows the standard 14', () => {
    expect(isStandard14('Helvetica')).toBe(true);
    expect(isStandard14('Times-Roman')).toBe(true);
    expect(isStandard14('Arial')).toBe(false);
  });
});

describe('colour spaces', () => {
  it('classifies families', () => {
    expect(describeCs({ family: 'DeviceRGB' })).toEqual({ label: 'DeviceRGB', model: 'rgb' });
    expect(describeCs({ family: 'CMYK' })).toEqual({ label: 'DeviceCMYK', model: 'cmyk' });
    expect(describeCs({ family: 'ICCBased', n: 4 })).toEqual({ label: 'ICCBased (CMYK)', model: 'cmyk' });
    expect(describeCs({ family: 'ICCBased', n: 1 })).toEqual({ label: 'ICCBased (Gray)', model: 'gray' });
    expect(describeCs({ family: 'ICCBased', n: 2 }).model).toBe('other');
    expect(describeCs({ family: 'Indexed', base: { family: 'DeviceRGB' } })).toEqual({ label: 'Indexed (DeviceRGB)', model: 'rgb' });
    expect(describeCs({ family: 'Separation', colorant: 'PANTONE 185 C' })).toEqual({ label: 'Separation (PANTONE 185 C)', model: 'spot' });
    expect(describeCs({ family: 'Separation', colorant: 'All' }).model).toBe('other');
    expect(describeCs({ family: 'DeviceN', colorants: ['Cyan', 'Gold'] }).label).toBe('DeviceN (Cyan, Gold)');
    expect(describeCs({ family: 'Lab' }).model).toBe('lab');
    expect(describeCs({ family: 'CalGray' }).model).toBe('gray');
    expect(describeCs({ family: 'Pattern' }).model).toBe('pattern');
    expect(describeCs({ family: '' }).label).toBe('Unknown');
  });
  it('summarises for print', () => {
    expect(printSummary(new Set(['cmyk', 'gray']))).toMatch(/^Print-ready/);
    expect(printSummary(new Set(['cmyk', 'spot']))).toMatch(/spot/);
    expect(printSummary(new Set(['rgb']))).toMatch(/^RGB/);
    expect(printSummary(new Set(['rgb', 'cmyk']))).toMatch(/^Mixed/);
    expect(printSummary(new Set(['gray']))).toBe('Greyscale only.');
    expect(printSummary(new Set())).toMatch(/No colour/);
  });
  it('scans content-stream operators', () => {
    const r = scanColorOps('q 0.1 0.1 0.1 rg BT /F1 24 Tf (red rg 1 k) Tj ET 0 0 0 1 K /CS0 cs 1 scn /DeviceGray CS 0.5 G Q');
    expect([...r.device].sort()).toEqual(['DeviceCMYK', 'DeviceGray', 'DeviceRGB']);
    expect([...r.named]).toEqual(['CS0']);
    // Text inside strings and inline images must not count.
    expect(scanColorOps('BT (0 g) Tj ET').device.size).toBe(0);
    expect(scanColorOps('BI /W 1 /H 1 /CS /RGB ID x k y EI').device.size).toBe(0);
    expect(scanColorOps('[1 2]g').device.has('DeviceGray')).toBe(false); // not a real operator form
    expect(scanColorOps('0 g\n1 G').device.has('DeviceGray')).toBe(true);
    expect(scanColorOps('').device.size).toBe(0);
  });
});

describe('size breakdown', () => {
  it('adds overhead and sums to 100', () => {
    const rows = sizeBreakdown([{ label: 'Images', bytes: 600 }, { label: 'Fonts', bytes: 300 }, { label: 'Other', bytes: 0 }], 1000);
    expect(rows).toEqual([
      { label: 'Images', bytes: 600, percent: 60 },
      { label: 'Fonts', bytes: 300, percent: 30 },
      { label: 'Structure and cross-reference overhead', bytes: 100, percent: 10 },
    ]);
  });
  it('rounds thirds so the total is exactly 100', () => {
    const rows = sizeBreakdown([{ label: 'A', bytes: 1 }, { label: 'B', bytes: 1 }, { label: 'C', bytes: 1 }], 3);
    expect(rows.map((r) => r.percent)).toEqual([33.4, 33.3, 33.3]);
    expect(rows.reduce((a, r) => a + r.percent * 10, 0)).toBe(1000);
  });
  it('scales estimates that exceed the file down', () => {
    const rows = sizeBreakdown([{ label: 'A', bytes: 1500 }, { label: 'B', bytes: 500 }], 1000);
    expect(rows.map((r) => [r.bytes, r.percent])).toEqual([[750, 75], [250, 25]]);
  });
  it('handles empty and bad input', () => {
    expect(sizeBreakdown([], 0)).toEqual([]);
    expect(sizeBreakdown([{ label: 'A', bytes: NaN }], 10)).toEqual([{ label: 'Structure and cross-reference overhead', bytes: 10, percent: 100 }]);
  });
});

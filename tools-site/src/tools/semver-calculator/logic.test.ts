import { describe, expect, it } from 'vitest';
import { parse, compare, diff, inc, format, parseRange, satisfies, maxSatisfying, showRange, explainInvalid, validPreid, type Release } from './logic';

const P = (s: string) => {
  const v = parse(s);
  if (!v) throw new Error(`bad test version ${s}`);
  return v;
};

describe('parse', () => {
  it('reads all parts', () => {
    expect(parse('1.2.3-rc.1+build.5')).toEqual({ major: 1, minor: 2, patch: 3, pre: ['rc', 1], build: ['build', '5'] });
    expect(parse(' v2.0.0 ')).toMatchObject({ major: 2, pre: [] });
    expect(parse('1.0.0-0A.is.legal')?.pre).toEqual(['0A', 'is', 'legal']);
  });
  it('rejects invalid versions', () => {
    for (const s of ['01.0.0', '1.0', '1.0.0-', '1.0.0+', '1.0.0-01', '1.0.0-a..b', '1.0.0-a_b', '', 'x.y.z', '1.2.3.4', '9007199254740993.0.0'])
      expect(parse(s), s).toBeNull();
    expect(explainInvalid('01.0.0')).toMatch(/leading zeros/);
    expect(explainInvalid('1.0')).toMatch(/three numbers/);
    expect(explainInvalid('1.0.0-')).toMatch(/pre-release identifier/);
  });
});

describe('precedence (SemVer 2.0.0 §11)', () => {
  it('orders the spec example', () => {
    const order = ['1.0.0-alpha', '1.0.0-alpha.1', '1.0.0-alpha.beta', '1.0.0-beta', '1.0.0-beta.2', '1.0.0-beta.11', '1.0.0-rc.1', '1.0.0', '1.0.1', '1.1.0', '2.0.0'];
    for (let i = 0; i < order.length - 1; i++) {
      expect(compare(P(order[i]), P(order[i + 1])), `${order[i]} < ${order[i + 1]}`).toBe(-1);
      expect(compare(P(order[i + 1]), P(order[i]))).toBe(1);
    }
    expect(compare(P('1.10.0'), P('1.9.0'))).toBe(1);
  });
  it('ignores build metadata', () => {
    expect(compare(P('1.0.0+a'), P('1.0.0+b'))).toBe(0);
    expect(diff(P('1.0.0+a'), P('1.0.0+b'))).toBe('build metadata only');
  });
  it('names the difference', () => {
    expect(diff(P('1.2.3'), P('2.0.0'))).toBe('major');
    expect(diff(P('1.2.3'), P('1.2.4-rc.1'))).toBe('prepatch');
    expect(diff(P('1.2.3-a'), P('1.2.3-b'))).toBe('prerelease');
  });
});

describe('inc (npm version)', () => {
  const cases: [string, Release, string, string][] = [
    ['1.2.3', 'major', '', '2.0.0'], ['1.2.3', 'minor', '', '1.3.0'], ['1.2.3', 'patch', '', '1.2.4'],
    ['1.0.0-1', 'major', '', '1.0.0'], ['1.2.0-1', 'minor', '', '1.2.0'], ['1.2.3-1', 'patch', '', '1.2.3'], ['1.2.1-1', 'major', '', '2.0.0'],
    ['1.2.3', 'premajor', '', '2.0.0-0'], ['1.2.3', 'preminor', 'beta', '1.3.0-beta.0'], ['1.2.3', 'prepatch', 'alpha', '1.2.4-alpha.0'],
    ['1.2.3', 'prerelease', 'beta', '1.2.4-beta.0'], ['1.2.4-beta.0', 'prerelease', 'beta', '1.2.4-beta.1'],
    ['1.2.4-beta.1', 'prerelease', 'rc', '1.2.4-rc.0'], ['1.2.3-alpha', 'prerelease', '', '1.2.3-alpha.0'],
    ['1.2.3-alpha.9.x', 'prerelease', '', '1.2.3-alpha.10.x'], ['1.2.3+build', 'patch', '', '1.2.4'],
  ];
  for (const [v, r, id, want] of cases) it(`${v} ${r} ${id}`, () => expect(format(inc(P(v), r, id))).toBe(want));
  it('validates the pre-release id', () => {
    expect(validPreid('beta')).toBe(true);
    expect(validPreid('be ta')).toBe(false);
    expect(validPreid('01')).toBe(false);
  });
});

describe('ranges', () => {
  const R = (s: string) => {
    const r = parseRange(s);
    if (!r) throw new Error(`bad range ${s}`);
    return r;
  };
  it('desugars like npm', () => {
    expect(showRange(R('^1.2.3'))).toBe('>=1.2.3 <2.0.0-0');
    expect(showRange(R('^0.2.3'))).toBe('>=0.2.3 <0.3.0-0');
    expect(showRange(R('^0.0.3'))).toBe('>=0.0.3 <0.0.4-0');
    expect(showRange(R('^0.0.x'))).toBe('>=0.0.0 <0.1.0-0');
    expect(showRange(R('~1.2'))).toBe('>=1.2.0 <1.3.0-0');
    expect(showRange(R('~1'))).toBe('>=1.0.0 <2.0.0-0');
    expect(showRange(R('1.x'))).toBe('>=1.0.0 <2.0.0-0');
    expect(showRange(R('1.2.3 - 2.3'))).toBe('>=1.2.3 <2.4.0-0');
    expect(showRange(R('1.2 - 2.3.4'))).toBe('>=1.2.0 <=2.3.4');
    expect(showRange(R('>1.2'))).toBe('>=1.3.0');
    expect(showRange(R('<=1.2'))).toBe('<1.3.0-0');
    expect(showRange(R('>= 1.2.7 < 1.3.0'))).toBe('>=1.2.7 <1.3.0');
    expect(showRange(R('*'))).toBe('* (any version)');
    expect(showRange(R('1.2.3 || ^3'))).toBe('1.2.3 || >=3.0.0 <4.0.0-0');
  });
  it('checks satisfaction', () => {
    const yes: [string, string][] = [['1.9.9', '^1.2.3'], ['0.2.9', '^0.2.3'], ['1.2.9', '~1.2'], ['1.7.0', '1.x'], ['1.2.8', '>=1.2.7 <1.3.0'],
      ['2.3.4', '1.2.3 - 2.3.4'], ['3.1.0', '1.2.3 || ^3'], ['1.2.3-beta.4', '>=1.2.3-beta.2 <1.3.0'], ['5.0.0', '*'], ['0.0.3', '^0.0.3']];
    const no: [string, string][] = [['2.0.0', '^1.2.3'], ['0.3.0', '^0.2.3'], ['1.3.0', '~1.2'], ['1.3.0', '>=1.2.7 <1.3.0'], ['2.3.5', '1.2.3 - 2.3.4'],
      ['1.2.3-beta.4', '^1.0.0'], ['1.2.4-beta.4', '>=1.2.3-beta.2 <1.3.0'], ['2.0.0-0', '^1.2.3'], ['1.0.0', '>*'], ['0.0.4', '^0.0.3']];
    for (const [v, r] of yes) expect(satisfies(P(v), R(r)), `${v} in ${r}`).toBe(true);
    for (const [v, r] of no) expect(satisfies(P(v), R(r)), `${v} not in ${r}`).toBe(false);
  });
  it('finds the max satisfying version', () => {
    const vs = ['1.2.3', '1.4.0', '1.9.1-rc.1', '2.0.0'].map(P);
    expect(format(maxSatisfying(vs, R('^1.2.0'))!)).toBe('1.4.0');
    expect(maxSatisfying(vs, R('^3'))).toBeNull();
  });
  it('rejects junk', () => {
    expect(parseRange('banana')).toBeNull();
    expect(parseRange('^1.2.3 nope')).toBeNull();
    expect(parseRange('1.x - ')).toBeNull();
  });
});

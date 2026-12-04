import { describe, expect, it } from 'vitest';
import { parseNumber, toWords, intWords, ordinal, moneyWords, roundAmount, applyCase, type Parsed, type Lang } from './logic';

const P = (s: string, dec = '.') => parseNumber(s, dec) as Parsed;
const w = (s: string, lang: Lang = 'en', ord = false) => toWords(P(s), lang, { ordinal: ord });

describe('parsing', () => {
  it('locales and grouping', () => {
    expect(P('1,234.56')).toEqual({ neg: false, int: '1234', frac: '56' });
    expect(P('1.234,56', ',')).toEqual({ neg: false, int: '1234', frac: '56' });
    expect(P('1.500', ',')).toEqual({ neg: false, int: '1500', frac: '' });
    expect(P('1.5', ',')).toEqual({ neg: false, int: '1', frac: '5' });
    expect(P('−0042')).toEqual({ neg: true, int: '42', frac: '' });
    expect(P('-0')).toEqual({ neg: false, int: '0', frac: '' });
    expect(P('.5')).toEqual({ neg: false, int: '0', frac: '5' });
  });
  it('rejects junk and oversize', () => {
    expect(parseNumber('', '.')).toHaveProperty('error');
    expect(parseNumber('12a', '.')).toHaveProperty('error');
    expect(parseNumber('-', '.')).toHaveProperty('error');
    expect(parseNumber('1'.repeat(37), '.')).toHaveProperty('error');
    expect(parseNumber('1'.repeat(36), '.')).not.toHaveProperty('error');
  });
});

describe('English', () => {
  it('known answers', () => {
    expect(w('0')).toBe('zero');
    expect(w('7')).toBe('seven');
    expect(w('13')).toBe('thirteen');
    expect(w('21')).toBe('twenty-one');
    expect(w('100')).toBe('one hundred');
    expect(w('101')).toBe('one hundred one');
    expect(w('1234')).toBe('one thousand two hundred thirty-four');
    expect(w('1000000')).toBe('one million');
    expect(w('1000001')).toBe('one million one');
    expect(w('999999999999999')).toBe('nine hundred ninety-nine trillion nine hundred ninety-nine billion nine hundred ninety-nine million nine hundred ninety-nine thousand nine hundred ninety-nine');
    expect(intWords('1' + '0'.repeat(33), 'en')).toBe('one decillion');
  });
  it('decimals and negatives', () => {
    expect(w('1234.56')).toBe('one thousand two hundred thirty-four point five six');
    expect(w('0.05')).toBe('zero point zero five');
    expect(w('-3.10')).toBe('minus three point one');
    expect(w('2.000')).toBe('two');
  });
  it('ordinals', () => {
    expect(w('1', 'en', true)).toBe('first');
    expect(w('2', 'en', true)).toBe('second');
    expect(w('12', 'en', true)).toBe('twelfth');
    expect(w('20', 'en', true)).toBe('twentieth');
    expect(w('21', 'en', true)).toBe('twenty-first');
    expect(w('100', 'en', true)).toBe('one hundredth');
    expect(w('0', 'en', true)).toBe('zeroth');
    expect(w('1.0', 'en', true)).toBe('first');
    expect(w('3.00', 'en', true)).toBe('third');
    expect(ordinal('one thousand eight')).toBe('one thousand eighth');
  });
});

describe('Indonesian', () => {
  it('known answers', () => {
    expect(w('0', 'id')).toBe('nol');
    expect(w('10', 'id')).toBe('sepuluh');
    expect(w('11', 'id')).toBe('sebelas');
    expect(w('12', 'id')).toBe('dua belas');
    expect(w('19', 'id')).toBe('sembilan belas');
    expect(w('25', 'id')).toBe('dua puluh lima');
    expect(w('100', 'id')).toBe('seratus');
    expect(w('111', 'id')).toBe('seratus sebelas');
    expect(w('1000', 'id')).toBe('seribu');
    expect(w('1234', 'id')).toBe('seribu dua ratus tiga puluh empat');
    expect(w('2000', 'id')).toBe('dua ribu');
    expect(w('11000', 'id')).toBe('sebelas ribu');
    expect(w('100000', 'id')).toBe('seratus ribu');
    expect(w('1000000', 'id')).toBe('satu juta');
    expect(w('1001000', 'id')).toBe('satu juta seribu');
    expect(w('1000000000', 'id')).toBe('satu miliar');
    expect(w('1000000000000', 'id')).toBe('satu triliun');
    expect(w('1000000000000000', 'id')).toBe('satu kuadriliun');
  });
  it('decimals and negatives', () => {
    expect(w('1.5', 'id')).toBe('satu koma lima');
    expect(toWords(P('2,05', ','), 'id')).toBe('dua koma nol lima');
    expect(w('-7', 'id')).toBe('minus tujuh');
  });
});

describe('money', () => {
  it('English', () => {
    expect(moneyWords(P('1234.5'), 'USD', 'en')).toBe('one thousand two hundred thirty-four dollars and fifty cents');
    expect(moneyWords(P('1.01'), 'USD', 'en')).toBe('one dollar and one cent');
    expect(moneyWords(P('0.99'), 'EUR', 'en')).toBe('zero euros and ninety-nine cents');
    expect(moneyWords(P('2'), 'GBP', 'en')).toBe('two pounds');
    expect(moneyWords(P('2.01'), 'GBP', 'en')).toBe('two pounds and one penny');
    expect(moneyWords(P('1500.7'), 'JPY', 'en')).toBe('one thousand five hundred one yen');
    expect(moneyWords(P('10'), 'SGD', 'en')).toBe('ten Singapore dollars');
  });
  it('Indonesian rupiah, no sen by default', () => {
    expect(moneyWords(P('1234'), 'IDR', 'id', false)).toBe('seribu dua ratus tiga puluh empat rupiah');
    expect(moneyWords(P('1500000'), 'IDR', 'id', false)).toBe('satu juta lima ratus ribu rupiah');
    expect(moneyWords(P('1234.5'), 'IDR', 'id', false)).toBe('seribu dua ratus tiga puluh lima rupiah');
    expect(moneyWords(P('1234.5'), 'IDR', 'id', true)).toBe('seribu dua ratus tiga puluh empat rupiah lima puluh sen');
    expect(moneyWords(P('20.5'), 'USD', 'id')).toBe('dua puluh dolar lima puluh sen');
  });
  it('rounding carries into the major unit', () => {
    expect(roundAmount(P('9.995'), 2)).toEqual({ major: 10n, minor: 0n });
    expect(roundAmount(P('0.004'), 2)).toEqual({ major: 0n, minor: 0n });
    expect(moneyWords(P('-0.004'), 'USD', 'en')).toBe('zero dollars');
    expect(moneyWords(P('-5'), 'USD', 'en')).toBe('minus five dollars');
  });
  it('capitalisation', () => {
    expect(applyCase('seribu dua ratus rupiah', 'sentence')).toBe('Seribu dua ratus rupiah');
    expect(applyCase('twenty-one dollars', 'title')).toBe('Twenty-One Dollars');
    expect(applyCase('satu juta rupiah', 'upper')).toBe('SATU JUTA RUPIAH');
  });
});

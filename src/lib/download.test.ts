import { describe, it, expect } from 'vitest';
import { toCsv } from './download';

describe('toCsv', () => {
  it('quotes and neutralises formula cells but keeps numbers', () => {
    expect(toCsv([['a,b', 'say "hi"'], [1, 'x']])).toBe('"a,b","say ""hi"""\r\n1,x');
    expect(toCsv([['=1+1', '+SUM(A1)', '-cmd', '@x', '\tx', '\rx']])).toBe(`'=1+1,'+SUM(A1),'-cmd,'@x,'\tx,"'\rx"`);
    expect(toCsv([[-5, '-5', '+1.5', '-.5e3', '-', '+62 812']])).toBe(`-5,-5,+1.5,-.5e3,'-,'+62 812`);
  });
});

import { describe, expect, it } from 'vitest';
import { metrics, solve, roasExtras } from './logic';

const ok = (x: ReturnType<typeof solve>) => {
  if ('error' in x) throw new Error(x.error);
  return x;
};

describe('ad metrics', () => {
  it('ROAS: 25M revenue on 5M spend = 5×', () => {
    expect(ok(solve(metrics.roas, 'r', 25e6, 5e6, NaN)).r).toBe(5);
  });
  it('CPC: 2,000,000 over 1,250 clicks = 1,600', () => {
    expect(ok(solve(metrics.cpc, 'r', 2e6, 1250, NaN)).r).toBe(1600);
  });
  it('CPM: 3,000,000 for 400,000 impressions = 7,500 per thousand', () => {
    expect(ok(solve(metrics.cpm, 'r', 3e6, 400000, NaN)).r).toBe(7500);
  });
  it('CTR: 1,250 / 50,000 = 2.5%', () => {
    expect(ok(solve(metrics.ctr, 'r', 1250, 50000, NaN)).r).toBe(2.5);
  });
  it('conversion: 48 / 3,200 = 1.5%', () => {
    expect(ok(solve(metrics.conversion, 'r', 48, 3200, NaN)).r).toBe(1.5);
  });
  it('solves for the other two values', () => {
    expect(ok(solve(metrics.cpm, 'a', NaN, 400000, 7500)).a).toBe(3e6); // budget for a CPM
    expect(ok(solve(metrics.cpm, 'b', 3e6, NaN, 7500)).b).toBe(400000); // impressions a budget buys
    expect(ok(solve(metrics.ctr, 'a', NaN, 50000, 2.5)).a).toBe(1250);
    expect(ok(solve(metrics.roas, 'b', 25e6, NaN, 5)).b).toBe(5e6); // max spend for a target ROAS
  });
  it('divide by zero becomes a message, never Infinity or NaN', () => {
    expect(solve(metrics.roas, 'r', 100, 0, NaN)).toEqual({ error: expect.stringMatching(/ad spend must be above zero/) });
    expect(solve(metrics.ctr, 'r', 0, 0, NaN)).toEqual({ error: expect.stringMatching(/impressions must be above zero/) });
    expect(solve(metrics.cpc, 'r', 100, 0, NaN)).toEqual({ error: expect.stringMatching(/clicks must be above zero/) });
    expect(solve(metrics.cpc, 'b', 100, NaN, 0)).toEqual({ error: expect.stringMatching(/cost per click must be above zero/) });
    expect(solve(metrics.cpm, 'b', 100, NaN, 0)).toEqual({ error: expect.stringMatching(/CPM/) });
  });
  it('zero numerator is a valid zero', () => {
    expect(ok(solve(metrics.ctr, 'r', 0, 1000, NaN)).r).toBe(0);
    expect(ok(solve(metrics.roas, 'r', 0, 1000, NaN)).r).toBe(0);
  });
  it('rates above 100% and junk are rejected', () => {
    expect(solve(metrics.ctr, 'r', 11, 10, NaN)).toEqual({ error: expect.stringMatching(/can’t be more/) });
    expect(solve(metrics.conversion, 'a', NaN, 10, 101)).toEqual({ error: expect.stringMatching(/100%/) });
    expect(solve(metrics.cpc, 'r', NaN, 10, NaN)).toEqual({ error: 'Enter the ad spend.' });
    expect(solve(metrics.cpc, 'r', -5, 10, NaN)).toEqual({ error: expect.stringMatching(/0 or more/) });
  });
  it('ROAS break-even from margin', () => {
    expect(roasExtras(25e6, 5e6, 0.4)).toEqual({ breakEven: 2.5, profit: 5e6 });
    expect(roasExtras(1, 1, 0).breakEven).toBeNull();
  });
});

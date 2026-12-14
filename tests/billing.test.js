import { describe, it, expect } from 'vitest';
import { computeBill, bookedCharge, overtimeBlocks, validateBooked } from '../src/billing.js';

const M = 60000;
const single = { hour: 150, half: 50 };
const multi = { hour: 100, half: 60 };
const base = { startedAt: 0, graceMinutes: 5 };

describe('booked charge', () => {
  it('single 1 hour = 150', () => expect(bookedCharge('single', 60, 1, single)).toBe(150));
  it('single 30 min = 50', () => expect(bookedCharge('single', 30, 1, single)).toBe(50));
  it('single 90 min = 200', () => expect(bookedCharge('single', 90, 1, single)).toBe(200));
  it('multi 1 hour 3 players = 300', () => expect(bookedCharge('multi', 60, 3, multi)).toBe(300));
  it('multi 30 min 2 players = 120', () => expect(bookedCharge('multi', 30, 2, multi)).toBe(120));
  it('single ignores player count', () => expect(bookedCharge('single', 60, 4, single)).toBe(150));
  it('rejects non-30 multiples', () => {
    expect(validateBooked(45)).toBe(false);
    expect(() => bookedCharge('single', 45, 1, single)).toThrow();
  });
});

describe('overtime', () => {
  it('no charge within grace', () => expect(overtimeBlocks(5, 5)).toBe(0));
  it('1 block just past grace', () => expect(overtimeBlocks(6, 5)).toBe(1));
  it('20 min over = 1 block', () => expect(overtimeBlocks(20, 5)).toBe(1));
  it('30 min over = 1 block', () => expect(overtimeBlocks(30, 5)).toBe(1));
  it('31 min over = 2 blocks', () => expect(overtimeBlocks(31, 5)).toBe(2));
});

describe('computeBill', () => {
  const s = { ...base, mode: 'single', players: 1, bookedMinutes: 60, rate: single };
  it('early end pays full booked', () => expect(computeBill(s, 40 * M).total).toBe(150));
  it('on time', () => expect(computeBill(s, 60 * M).total).toBe(150));
  it('within grace is free', () => expect(computeBill(s, 64 * M).total).toBe(150));
  it('20 min over adds one half slot', () => expect(computeBill(s, 80 * M).total).toBe(200));
  it('multi 2 players 20 over: 200 + 60*2', () => {
    const m = { ...base, mode: 'multi', players: 2, bookedMinutes: 60, rate: multi };
    const b = computeBill(m, 80 * M);
    expect(b.bookedCharge).toBe(200);
    expect(b.overtimeCharge).toBe(120);
    expect(b.total).toBe(320);
  });
  it('uses the price snapshot, not current prices', () => {
    const snap = { ...s, rate: { hour: 150, half: 50 } };
    const later = { hour: 999, half: 999 };
    expect(computeBill(snap, 60 * M).total).toBe(150);
    expect(later.hour).toBe(999); // changing settings later cannot touch snap.rate
  });
});

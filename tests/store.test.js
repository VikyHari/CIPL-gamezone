import { describe, it, expect } from 'vitest';
import { emptyState, startSession, endSession, extendSession, recordPayment, cancelSession, consoleStatus, dayReport, dayKey, paidAmount } from '../src/store.js';

const M = 60000;
const T0 = new Date(2026, 11, 14, 15, 0).getTime();
const input = (o = {}) => ({ consoleId: 'PS5-01', name: 'Rahul', phone: '9876543210', mode: 'single', players: 1, joysticks: 1, bookedMinutes: 60, ...o });

describe('sessions', () => {
  it('two consoles run simultaneously', () => {
    let s = startSession(emptyState(), input(), T0);
    s = startSession(s, input({ consoleId: 'PS5-02', name: 'Arjun', phone: '9123456780', mode: 'multi', players: 4, joysticks: 4 }), T0);
    expect(consoleStatus(s, 'PS5-01', T0 + M).status).toBe('occupied');
    expect(consoleStatus(s, 'PS5-02', T0 + M).status).toBe('occupied');
    expect(consoleStatus(s, 'PS5-03', T0).status).toBe('available');
  });
  it('prevents duplicate session on same console', () => {
    const s = startSession(emptyState(), input(), T0);
    expect(() => startSession(s, input({ name: 'X', phone: '9000000001' }), T0)).toThrow(/already/);
  });
  it('rejects bad phone, missing name, too many joysticks', () => {
    expect(() => startSession(emptyState(), input({ phone: '123' }), T0)).toThrow();
    expect(() => startSession(emptyState(), input({ name: ' ' }), T0)).toThrow();
    expect(() => startSession(emptyState(), input({ joysticks: 9 }), T0)).toThrow();
  });
  it('turns overtime at booked end', () => {
    const s = startSession(emptyState(), input(), T0);
    const st = consoleStatus(s, 'PS5-01', T0 + 70 * M);
    expect(st.status).toBe('overtime');
    expect(st.overMinutes).toBe(10);
  });
  it('extension moves end time and bill', () => {
    let s = startSession(emptyState(), input(), T0);
    s = extendSession(s, s.sessions[0].id, 30, T0 + 10 * M);
    s = endSession(s, s.sessions[0].id, T0 + 90 * M);
    expect(s.sessions[0].bill.total).toBe(200);
  });
  it('price snapshot survives settings change', () => {
    let s = startSession(emptyState(), input(), T0);
    s = { ...s, settings: { ...s.settings, rates: { ...s.settings.rates, single: { hour: 999, half: 999 } } } };
    s = endSession(s, s.sessions[0].id, T0 + 60 * M);
    expect(s.sessions[0].bill.total).toBe(150);
  });
  it('invoice numbers are unique and sequential', () => {
    let s = startSession(emptyState(), input(), T0);
    s = endSession(s, s.sessions[0].id, T0 + 60 * M);
    s = startSession(s, input({ phone: '9000000002' }), T0 + 61 * M);
    s = endSession(s, s.sessions[1].id, T0 + 120 * M);
    expect(s.sessions.map((x) => x.invoice)).toEqual(['CIPL-20261214-001', 'CIPL-20261214-002']);
  });
  it('payments: pending -> partial -> paid; unpaid stays in accounts', () => {
    let s = startSession(emptyState(), input(), T0);
    const id = s.sessions[0].id;
    s = endSession(s, id, T0 + 60 * M);
    expect(s.sessions[0].paymentStatus).toBe('pending');
    expect(dayReport(s, dayKey(T0)).pending).toBe(150);
    s = recordPayment(s, id, 'cash', 100, T0 + 61 * M);
    expect(s.sessions[0].paymentStatus).toBe('partial');
    expect(() => recordPayment(s, id, 'upi', 100, T0)).toThrow(/exceeds/);
    s = recordPayment(s, id, 'upi', 50, T0 + 62 * M);
    expect(s.sessions[0].paymentStatus).toBe('paid');
    const r = dayReport(s, dayKey(T0));
    expect([r.total, r.collected, r.pending, r.byMethod.cash, r.byMethod.upi]).toEqual([150, 150, 0, 100, 50]);
    expect(paidAmount(s.sessions[0])).toBe(150);
  });
  it('cancelled sessions free the console and are not billed', () => {
    let s = startSession(emptyState(), input(), T0);
    s = cancelSession(s, s.sessions[0].id, T0 + M);
    expect(consoleStatus(s, 'PS5-01', T0 + 2 * M).status).toBe('available');
    expect(dayReport(s, dayKey(T0)).total).toBe(0);
  });
});

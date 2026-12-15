import { describe, it, expect } from 'vitest';
import { emptyState, startSession, endSession, recordPayment } from '../src/store.js';
import { periodReport, sessionsCsv } from '../src/reports.js';

const M = 60000;
const T0 = new Date(2026, 11, 14, 15, 0).getTime();
const inp = (o) => ({ consoleId: 'PS5-01', name: 'Rahul', phone: '9876543210', mode: 'single', players: 1, joysticks: 1, bookedMinutes: 60, ...o });

function build() {
  let s = startSession(emptyState(), inp({}), T0);
  s = endSession(s, s.sessions[0].id, T0 + 60 * M);
  s = recordPayment(s, s.sessions[0].id, 'cash', 150, T0 + 61 * M);
  s = startSession(s, inp({ consoleId: 'PS5-02', name: 'Arjun', phone: '9123456780', mode: 'multi', players: 4, joysticks: 4 }), T0);
  s = endSession(s, s.sessions[1].id, T0 + 60 * M); // 400 pending
  s = startSession(s, inp({}), T0 + 120 * M);       // same customer again
  s = endSession(s, s.sessions[2].id, T0 + 200 * M); // 80 min booked 60 -> 20 over => 200
  s = recordPayment(s, s.sessions[2].id, 'upi', 200, T0 + 201 * M);
  return s;
}

describe('periodReport', () => {
  it('daily revenue, collections, pending are accurate', () => {
    const r = periodReport(build(), '2026-12-14');
    expect(r.count).toBe(3);
    expect(r.revenue).toBe(150 + 400 + 200);
    expect(r.collected).toBe(350);
    expect(r.pending).toBe(400);
    expect(r.byMethod).toMatchObject({ cash: 150, upi: 200 });
    expect(r.overtimeSessions).toBe(1);
  });
  it('single vs multi, consoles, retention', () => {
    const r = periodReport(build(), '2026-12');
    expect(r.singleRevenue).toBe(350);
    expect(r.multiRevenue).toBe(400);
    expect(r.mostProfitable.id).toBe('PS5-02');
    expect(r.uniqueCustomers).toBe(2);
    expect(r.repeatCustomers).toBe(1);
    expect(r.retentionPct).toBe(50);
  });
  it('other days are empty; csv has header + rows', () => {
    expect(periodReport(build(), '2026-12-15').count).toBe(0);
    expect(sessionsCsv(periodReport(build(), '2026-12-14')).split('\r\n')).toHaveLength(4);
  });
});

import { dayKey, paidAmount } from './store.js';

// period: 'YYYY-MM-DD' (day) or 'YYYY-MM' (month). Sessions count by the day they ended.
export function periodReport(state, period) {
  const done = state.sessions.filter((s) => s.status === 'ended' && dayKey(s.endedAt).startsWith(period));
  const minutes = (s) => Math.round((s.endedAt - s.startedAt) / 60000);
  const sum = (arr, f) => arr.reduce((a, s) => a + f(s), 0);
  const byMethod = { cash: 0, upi: 0, card: 0, other: 0 };
  done.forEach((s) => (s.payments || []).forEach((p) => (byMethod[p.method] += p.amount)));

  const byConsole = {};
  done.forEach((s) => {
    const c = (byConsole[s.consoleId] ||= { id: s.consoleId, sessions: 0, revenue: 0, minutes: 0 });
    c.sessions += 1; c.revenue += s.bill.total; c.minutes += minutes(s);
  });
  const consoles = Object.values(byConsole);
  const top = (key) => consoles.reduce((b, c) => (!b || c[key] > b[key] ? c : b), null);

  const mode = (m) => done.filter((s) => s.mode === m);
  const phones = {};
  done.forEach((s) => (phones[s.customer.phone] = (phones[s.customer.phone] || 0) + 1));
  const unique = Object.keys(phones).length;
  const repeat = Object.values(phones).filter((n) => n > 1).length;

  return {
    period,
    sessions: done,
    count: done.length,
    revenue: sum(done, (s) => s.bill.total),
    collected: sum(done, paidAmount),
    pending: sum(done, (s) => s.bill.total - paidAmount(s)),
    byMethod,
    people: sum(done, (s) => s.players),
    gamingHours: Math.round((sum(done, minutes) / 60) * 100) / 100,
    avgMinutes: done.length ? Math.round(sum(done, minutes) / done.length) : 0,
    overtimeSessions: done.filter((s) => s.bill.overtimeBlocks > 0).length,
    singleRevenue: sum(mode('single'), (s) => s.bill.total),
    multiRevenue: sum(mode('multi'), (s) => s.bill.total),
    consoles,
    mostUsed: top('minutes'),
    mostProfitable: top('revenue'),
    uniqueCustomers: unique,
    repeatCustomers: repeat,
    retentionPct: unique ? Math.round((repeat / unique) * 100) : 0,
  };
}

const q = (v) => {
  const t = String(v ?? '');
  return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
};
const hhmm = (ms) => new Date(ms).toLocaleString('en-IN', { hour12: false });

export function sessionsCsv(report) {
  const head = ['Invoice', 'Date', 'Console', 'Customer', 'Phone', 'Type', 'Players', 'Joysticks', 'Start', 'End', 'Minutes', 'Booked min', 'Overtime min', 'Total', 'Paid', 'Balance', 'Status'];
  const rows = report.sessions.map((s) => [
    s.invoice, dayKey(s.endedAt), s.consoleId, s.customer.name, s.customer.phone, s.mode, s.players, s.joysticks,
    hhmm(s.startedAt), hhmm(s.endedAt), Math.round((s.endedAt - s.startedAt) / 60000), s.bookedMinutes,
    s.bill.overtimeMinutes, s.bill.total, paidAmount(s), s.bill.total - paidAmount(s), s.paymentStatus,
  ]);
  return [head, ...rows].map((r) => r.map(q).join(',')).join('\r\n');
}

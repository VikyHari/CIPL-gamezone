import { computeBill, validateBooked } from './billing.js';

export const defaultSettings = {
  cafeName: 'CIPL Gaming Zone',
  rates: {
    single: { hour: 150, half: 50 },
    multi: { hour: 100, half: 60 }, // per player
  },
  graceMinutes: 5,
  consoles: [1, 2, 3, 4].map((n) => ({ id: `PS5-0${n}`, name: `PS5-0${n}`, joysticks: 6, active: true })),
  whatsappRecipients: [], // [{name, phone}]
};

export const emptyState = () => ({ version: 1, settings: defaultSettings, sessions: [], invoiceSeq: {} });

const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const pad = (n, l = 2) => String(n).padStart(l, '0');
export const dayKey = (ms) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export const normalizePhone = (p) => String(p || '').replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '');
export const validPhone = (p) => /^[6-9]\d{9}$/.test(normalizePhone(p));

export const activeSessionFor = (state, consoleId) =>
  state.sessions.find((s) => s.consoleId === consoleId && s.status === 'active');

export function startSession(state, input, now) {
  const { consoleId, name, phone, mode, players, joysticks, bookedMinutes, game, notes } = input;
  const con = state.settings.consoles.find((c) => c.id === consoleId);
  if (!con || !con.active) throw new Error('Select a valid console');
  if (activeSessionFor(state, consoleId)) throw new Error(`${consoleId} already has a running session`);
  if (!String(name || '').trim()) throw new Error('Customer name is required');
  if (!validPhone(phone)) throw new Error('Enter a valid 10-digit mobile number');
  if (!validateBooked(bookedMinutes)) throw new Error('Choose a booking time in 30-minute steps');
  const p = mode === 'multi' ? Number(players) : 1;
  if (!Number.isInteger(p) || p < 1 || p > 12) throw new Error('Invalid number of players');
  if (mode === 'multi' && p < 2) throw new Error('Multiplayer needs at least 2 players');
  const j = Number(joysticks);
  if (!Number.isInteger(j) || j < 1 || j > con.joysticks) throw new Error(`Joysticks must be 1 to ${con.joysticks}`);
  const session = {
    id: uid(),
    consoleId,
    customer: { name: name.trim(), phone: normalizePhone(phone) },
    mode,
    players: p,
    joysticks: j,
    game: (game || '').trim(),
    notes: (notes || '').trim(),
    startedAt: now,
    bookedMinutes,
    // price snapshot: later Settings changes never affect this session
    rate: { ...state.settings.rates[mode] },
    graceMinutes: state.settings.graceMinutes,
    status: 'active',
    events: [{ at: now, type: 'start', bookedMinutes }],
  };
  return { ...state, sessions: [...state.sessions, session] };
}

const patch = (state, id, fn) => ({
  ...state,
  sessions: state.sessions.map((s) => (s.id === id ? fn(s) : s)),
});

export function extendSession(state, id, minutes, now) {
  if (!validateBooked(minutes)) throw new Error('Extension must be in 30-minute steps');
  const s = state.sessions.find((x) => x.id === id);
  if (!s || s.status !== 'active') throw new Error('Session is not active');
  return patch(state, id, (x) => ({
    ...x,
    bookedMinutes: x.bookedMinutes + minutes,
    events: [...x.events, { at: now, type: 'extend', minutes }],
  }));
}

export function cancelSession(state, id, now) {
  const s = state.sessions.find((x) => x.id === id);
  if (!s || s.status !== 'active') throw new Error('Session is not active');
  return patch(state, id, (x) => ({
    ...x,
    status: 'cancelled',
    endedAt: now,
    events: [...x.events, { at: now, type: 'cancel' }],
  }));
}

function nextInvoice(state, now) {
  const key = dayKey(now);
  const n = (state.invoiceSeq[key] || 0) + 1;
  return {
    number: `CIPL-${key.replace(/-/g, '')}-${pad(n, 3)}`,
    seq: { ...state.invoiceSeq, [key]: n },
  };
}

export function endSession(state, id, now) {
  const s = state.sessions.find((x) => x.id === id);
  if (!s || s.status !== 'active') throw new Error('Session is not active');
  const bill = computeBill(s, now);
  const inv = nextInvoice(state, now);
  const next = patch(state, id, (x) => ({
    ...x,
    status: 'ended',
    endedAt: now,
    bill,
    invoice: inv.number,
    payments: [],
    paymentStatus: 'pending',
    events: [...x.events, { at: now, type: 'end', total: bill.total }],
  }));
  return { ...next, invoiceSeq: inv.seq };
}

export const paidAmount = (s) => (s.payments || []).reduce((a, p) => a + p.amount, 0);

export function recordPayment(state, id, method, amount, now) {
  const s = state.sessions.find((x) => x.id === id);
  if (!s || s.status !== 'ended') throw new Error('Session is not ended');
  const a = Number(amount);
  if (!Number.isInteger(a) || a <= 0) throw new Error('Enter a valid amount');
  if (!['cash', 'upi', 'card', 'other'].includes(method)) throw new Error('Invalid payment method');
  const due = s.bill.total - paidAmount(s);
  if (a > due) throw new Error(`Amount exceeds the balance of ₹${due}`);
  return patch(state, id, (x) => {
    const payments = [...(x.payments || []), { at: now, method, amount: a }];
    const total = payments.reduce((t, p) => t + p.amount, 0);
    return {
      ...x,
      payments,
      paymentStatus: total >= x.bill.total ? 'paid' : 'partial',
      events: [...x.events, { at: now, type: 'payment', method, amount: a }],
    };
  });
}

export function sessionEndsAt(s) {
  return s.startedAt + s.bookedMinutes * 60000;
}

export function consoleStatus(state, consoleId, now) {
  const s = activeSessionFor(state, consoleId);
  if (!s) return { status: 'available' };
  const end = sessionEndsAt(s);
  if (now >= end) return { status: 'overtime', session: s, overMinutes: Math.floor((now - end) / 60000) };
  return { status: 'occupied', session: s, remainingMs: end - now };
}

export function dayReport(state, key) {
  const done = state.sessions.filter((s) => s.status === 'ended' && dayKey(s.endedAt) === key);
  const sum = (f) => done.reduce((a, s) => a + f(s), 0);
  const byMethod = { cash: 0, upi: 0, card: 0, other: 0 };
  done.forEach((s) => (s.payments || []).forEach((p) => (byMethod[p.method] += p.amount)));
  return {
    sessions: done,
    total: sum((s) => s.bill.total),
    collected: sum(paidAmount),
    pending: sum((s) => s.bill.total - paidAmount(s)),
    byMethod,
    people: sum((s) => s.players),
    overtimeSessions: done.filter((s) => s.bill.overtimeBlocks > 0).length,
  };
}

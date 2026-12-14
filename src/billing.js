// Billing engine. All money is whole rupees (integers). Pure functions, no I/O.
// Rules (docs/REQUIREMENTS.md A18-A21):
//  - booked time is in 30-min slots; 60 min = 1 full slot (hour price), 30 min = half slot price
//  - single: one person, price as listed. multi: price x number of players. Joysticks never charged.
//  - early finish pays full booked time
//  - overtime beyond grace: every started 30 min over = one half-slot charge

export const SLOT = 30;

export function validateBooked(minutes) {
  return Number.isInteger(minutes) && minutes >= SLOT && minutes % SLOT === 0;
}

export function personCount(mode, players) {
  return mode === 'multi' ? Math.max(1, players) : 1;
}

export function bookedCharge(mode, bookedMinutes, players, rate) {
  if (!validateBooked(bookedMinutes)) throw new Error('Booked time must be a multiple of 30 minutes');
  const full = Math.floor(bookedMinutes / 60);
  const half = (bookedMinutes % 60) / SLOT;
  return (full * rate.hour + half * rate.half) * personCount(mode, players);
}

export function overtimeMinutes(startedAt, bookedMinutes, endedAt) {
  const over = (endedAt - (startedAt + bookedMinutes * 60000)) / 60000;
  return over > 0 ? over : 0;
}

export function overtimeBlocks(overMinutes, graceMinutes) {
  if (overMinutes <= graceMinutes) return 0;
  return Math.ceil(overMinutes / SLOT);
}

// session: { mode, players, bookedMinutes, startedAt, rate:{hour,half}, graceMinutes }
export function computeBill(session, endedAt) {
  const { mode, players, bookedMinutes, startedAt, rate, graceMinutes } = session;
  const booked = bookedCharge(mode, bookedMinutes, players, rate);
  const overMin = overtimeMinutes(startedAt, bookedMinutes, endedAt);
  const blocks = overtimeBlocks(overMin, graceMinutes);
  const overtime = blocks * rate.half * personCount(mode, players);
  return {
    bookedCharge: booked,
    overtimeMinutes: Math.floor(overMin),
    overtimeBlocks: blocks,
    overtimeCharge: overtime,
    total: booked + overtime,
  };
}

export function formatDuration(minutes) {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (h && m) return `${h} Hour${h > 1 ? 's' : ''} ${m} Minutes`;
  if (h) return `${h} Hour${h > 1 ? 's' : ''}`;
  return `${m} Minutes`;
}

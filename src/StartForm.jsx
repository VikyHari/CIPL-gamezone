import React, { useState } from 'react';
import { bookedCharge, formatDuration } from './billing.js';
import { normalizePhone } from './store.js';

const DURATIONS = Array.from({ length: 12 }, (_, i) => (i + 1) * 30);

export function StartForm({ state, consoleId, onClose, onStart }) {
  const con = state.settings.consoles.find((c) => c.id === consoleId);
  const [f, setF] = useState({ name: '', phone: '', mode: 'single', players: 2, joysticks: 1, bookedMinutes: 60, game: '', notes: '' });
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const known = normalizePhone(f.phone).length === 10
    ? [...state.sessions].reverse().find((s) => s.customer.phone === normalizePhone(f.phone))
    : null;
  const players = f.mode === 'multi' ? Number(f.players) : 1;
  let price = 0;
  try { price = bookedCharge(f.mode, f.bookedMinutes, players, state.settings.rates[f.mode]); } catch { /* ignore */ }
  const visits = known ? state.sessions.filter((s) => s.customer.phone === known.customer.phone && s.status !== 'cancelled').length : 0;

  return (
    <div className="modal"><form className="sheet" onSubmit={(e) => { e.preventDefault(); onStart({ ...f, consoleId, players, joysticks: Number(f.joysticks) }); }}>
      <h2>Start session – {consoleId}</h2>
      <label>Mobile number<input autoFocus inputMode="numeric" maxLength={13} value={f.phone} onChange={(e) => {
        set('phone', e.target.value);
      }} /></label>
      {known && <div className="hint">Returning customer · {visits} visit(s) · <a href="#" onClick={(e) => { e.preventDefault(); set('name', known.customer.name); }}>use name "{known.customer.name}"</a></div>}
      <label>Customer name<input value={f.name} onChange={(e) => set('name', e.target.value)} /></label>
      <div className="row2">
        <label>Type<select value={f.mode} onChange={(e) => set('mode', e.target.value)}>
          <option value="single">Single player</option><option value="multi">Multiplayer</option></select></label>
        {f.mode === 'multi' && <label>Players<input type="number" min="2" max="12" value={f.players} onChange={(e) => set('players', e.target.value)} /></label>}
        <label>Joysticks<input type="number" min="1" max={con.joysticks} value={f.joysticks} onChange={(e) => set('joysticks', e.target.value)} /></label>
      </div>
      <label>Duration<select value={f.bookedMinutes} onChange={(e) => set('bookedMinutes', Number(e.target.value))}>
        {DURATIONS.map((m) => <option key={m} value={m}>{formatDuration(m)}</option>)}</select></label>
      <label>Game (optional)<input value={f.game} onChange={(e) => set('game', e.target.value)} /></label>
      <label>Notes (optional)<input value={f.notes} onChange={(e) => set('notes', e.target.value)} /></label>
      <div className="price">Booking charge: ₹{price}</div>
      <div className="row"><button type="button" onClick={onClose}>Cancel</button><button className="primary" type="submit">Start timer</button></div>
    </form></div>
  );
}

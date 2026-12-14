import React, { useState } from 'react';
import { normalizePhone, validPhone } from './store.js';

export function SettingsPage({ settings, state, setState, hasActive }) {
  const [d, setD] = useState(structuredClone(settings));
  const [msg, setMsg] = useState('');
  const num = (v) => Math.max(0, Math.floor(Number(v) || 0));
  const rate = (mode, k, v) => setD((x) => ({ ...x, rates: { ...x.rates, [mode]: { ...x.rates[mode], [k]: num(v) } } }));
  const save = () => {
    for (const r of d.whatsappRecipients) if (r.phone && !validPhone(r.phone)) return setMsg('Invalid WhatsApp number: ' + r.phone);
    if (!d.cafeName.trim()) return setMsg('Café name is required');
    const clean = { ...d, whatsappRecipients: d.whatsappRecipients.filter((r) => r.phone).map((r) => ({ ...r, phone: normalizePhone(r.phone) })) };
    setState((s) => ({ ...s, settings: clean }));
    setMsg('Saved. New prices apply to sessions started from now on; running sessions keep their original prices.');
  };
  const setRec = (i, k, v) => setD((x) => ({ ...x, whatsappRecipients: x.whatsappRecipients.map((r, j) => (j === i ? { ...r, [k]: v } : r)) }));
  const setCon = (i, k, v) => setD((x) => ({ ...x, consoles: x.consoles.map((c, j) => (j === i ? { ...c, [k]: v } : c)) }));
  const exportJson = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }));
    a.download = `cipl-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
  };
  return (
    <div className="panel">
      <h2>Settings</h2>
      <label>Café name<input value={d.cafeName} onChange={(e) => setD({ ...d, cafeName: e.target.value })} /></label>
      <h3>Prices (₹)</h3>
      <table className="tbl"><thead><tr><th></th><th>Per hour</th><th>Half hour</th></tr></thead><tbody>
        <tr><td>Single player</td><td><input type="number" value={d.rates.single.hour} onChange={(e) => rate('single', 'hour', e.target.value)} /></td><td><input type="number" value={d.rates.single.half} onChange={(e) => rate('single', 'half', e.target.value)} /></td></tr>
        <tr><td>Multiplayer (per player)</td><td><input type="number" value={d.rates.multi.hour} onChange={(e) => rate('multi', 'hour', e.target.value)} /></td><td><input type="number" value={d.rates.multi.half} onChange={(e) => rate('multi', 'half', e.target.value)} /></td></tr>
      </tbody></table>
      <label>Grace period before overtime is charged (minutes)<input type="number" min="0" value={d.graceMinutes} onChange={(e) => setD({ ...d, graceMinutes: num(e.target.value) })} /></label>
      <h3>Consoles</h3>
      {d.consoles.map((c, i) => (
        <div className="row" key={c.id}>
          <input value={c.name} onChange={(e) => setCon(i, 'name', e.target.value)} />
          <label className="inline">Joysticks <input type="number" min="1" value={c.joysticks} onChange={(e) => setCon(i, 'joysticks', num(e.target.value))} /></label>
          <label className="inline"><input type="checkbox" checked={c.active} onChange={(e) => setCon(i, 'active', e.target.checked)} /> Active</label>
        </div>))}
      <h3>WhatsApp numbers for the daily report</h3>
      {d.whatsappRecipients.map((r, i) => (
        <div className="row" key={i}>
          <input placeholder="Name" value={r.name} onChange={(e) => setRec(i, 'name', e.target.value)} />
          <input placeholder="10-digit mobile" value={r.phone} onChange={(e) => setRec(i, 'phone', e.target.value)} />
          <button onClick={() => setD((x) => ({ ...x, whatsappRecipients: x.whatsappRecipients.filter((_, j) => j !== i) }))}>Remove</button>
        </div>))}
      <button onClick={() => setD((x) => ({ ...x, whatsappRecipients: [...x.whatsappRecipients, { name: '', phone: '' }] }))}>+ Add number</button>
      <div className="row"><button className="primary" onClick={save}>Save settings</button><button onClick={exportJson}>Download backup</button></div>
      {msg && <p className="hint">{msg}</p>}
      {hasActive && <p className="muted">A session is running: console name/joystick edits only apply to new sessions.</p>}
    </div>
  );
}

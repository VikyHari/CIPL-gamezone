import React, { useEffect, useMemo, useRef, useState } from 'react';
import { loadState, saveState } from './storage.js';
import {
  consoleStatus, startSession, endSession, extendSession, cancelSession, recordPayment,
  dayReport, dayKey, paidAmount, activeSessionFor, sessionEndsAt,
} from './store.js';
import { formatDuration } from './billing.js';
import { overtimeAlert, requestNotifyPermission } from './notify.js';
import { waLink, customerBillText, dailyReportText } from './whatsapp.js';
import { StartForm } from './StartForm.jsx';
import { SettingsPage } from './SettingsPage.jsx';
import { ReportsPage } from './ReportsPage.jsx';

const fmtTime = (ms) => new Date(ms).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
const mmss = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
  return `${h ? h + ':' : ''}${String(m).padStart(h ? 2 : 1, '0')}:${String(x).padStart(2, '0')}`;
};

export default function App() {
  const [state, setState] = useState(loadState);
  const [now, setNow] = useState(Date.now());
  const [tab, setTab] = useState('dashboard');
  const [startFor, setStartFor] = useState(null);
  const [billId, setBillId] = useState(null);
  const [toast, setToast] = useState('');
  const notified = useRef(new Set(JSON.parse(localStorage.getItem('cipl-notified') || '[]')));

  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i); }, []);
  useEffect(() => saveState(state), [state]);

  // Compute the next state OUTSIDE React's updater so validation errors become toasts, not crashes.
  const stateRef = useRef(state);
  stateRef.current = state;
  const act = (fn, okMsg) => {
    try { const next = fn(stateRef.current); stateRef.current = next; setState(next); if (okMsg) setToast(okMsg); return true; }
    catch (e) { setToast('⚠ ' + e.message); return false; }
  };
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 4000); return () => clearTimeout(t); }, [toast]);

  const consoles = state.settings.consoles.filter((c) => c.active);
  const statuses = useMemo(
    () => consoles.map((c) => ({ c, ...consoleStatus(state, c.id, now) })),
    [state, now]
  );

  // overtime alerts: once per session + booking length
  useEffect(() => {
    statuses.forEach(({ status, session }) => {
      if (status !== 'overtime') return;
      const key = `${session.id}:${session.bookedMinutes}`;
      if (notified.current.has(key)) return;
      notified.current.add(key);
      localStorage.setItem('cipl-notified', JSON.stringify([...notified.current]));
      overtimeAlert(session);
    });
  }, [statuses]);

  const today = dayKey(now);
  const report = dayReport(state, today);
  const todays = state.sessions.filter((s) => dayKey(s.startedAt) === today && s.status !== 'cancelled');
  const inside = state.sessions.filter((s) => s.status === 'active').reduce((a, s) => a + s.players, 0);
  const entries = todays.reduce((a, s) => a + s.players, 0);
  const overtimeList = statuses.filter((x) => x.status === 'overtime');
  const pendingAll = state.sessions.filter((s) => s.status === 'ended' && paidAmount(s) < s.bill.total);
  const billSession = state.sessions.find((s) => s.id === billId);

  return (
    <div className="app">
      <header>
        <h1>🎮 {state.settings.cafeName}</h1>
        <nav>
          {['dashboard', 'sessions', 'reports', 'endofday', 'settings'].map((t) => (
            <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>
              {{ dashboard: 'Dashboard', sessions: 'Sessions', reports: 'Reports', endofday: 'End of Day', settings: 'Settings' }[t]}
            </button>
          ))}
        </nav>
        {'Notification' in window && Notification.permission === 'default' && (
          <button className="warn" onClick={requestNotifyPermission}>Enable alerts</button>
        )}
      </header>

      {overtimeList.length > 0 && (
        <div className="banner">
          {overtimeList.map(({ session, overMinutes }) => (
            <div key={session.id}>
              ⏰ OVERTIME – {session.consoleId} · {session.customer.name} · {session.customer.phone} · +{overMinutes} min
            </div>
          ))}
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}

      {tab === 'dashboard' && (
        <>
          <div className="stats">
            <Stat l="Total consoles" v={consoles.length} />
            <Stat l="Available" v={statuses.filter((x) => x.status === 'available').length} />
            <Stat l="Occupied" v={statuses.filter((x) => x.status === 'occupied').length} />
            <Stat l="Overtime" v={overtimeList.length} />
            <Stat l="People inside" v={inside} />
            <Stat l="Entries today" v={entries} />
            <Stat l="Revenue today" v={`₹${report.total}`} />
            <Stat l="Pending payments" v={`₹${pendingAll.reduce((a, s) => a + s.bill.total - paidAmount(s), 0)}`} />
          </div>
          <div className="grid">
            {statuses.map(({ c, status, session, remainingMs, overMinutes }) => (
              <div key={c.id} className={`card ${status}`}>
                <div className="cardhead"><b>{c.name}</b><span className="badge">{status.toUpperCase()}</span></div>
                {session ? (
                  <>
                    <div className="info">
                      <div className="f"><span>Customer</span><b>{session.customer.name}</b><em>{session.customer.phone}</em></div>
                      <div className="f"><span>Players</span><b>{session.players} · {session.mode === 'multi' ? 'Multi' : 'Single'}</b><em>{session.joysticks} joystick(s)</em></div>
                      <div className="f"><span>Time</span><b>{fmtTime(session.startedAt)} → {fmtTime(sessionEndsAt(session))}</b><em>{formatDuration(session.bookedMinutes)}</em></div>
                    </div>
                    <div className="timer">
                      {status === 'occupied' ? `⏱ ${mmss(remainingMs)}` : `+${overMinutes} min`}
                      <small>{status === 'occupied' ? 'remaining' : 'overtime'}</small>
                    </div>
                    <div className="row actions">
                      <button onClick={() => act((s) => extendSession(s, session.id, 30, Date.now()), 'Extended 30 min')}>+30 min</button>
                      <button className="primary" onClick={() => { if (act((s) => endSession(s, session.id, Date.now()))) setBillId(session.id); }}>End & Bill</button>
                      <button className="ghost" onClick={() => confirm('Cancel this session? No bill will be made.') && act((s) => cancelSession(s, session.id, Date.now()), 'Session cancelled')}>Cancel</button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="info"><div className="f"><span>Status</span><b>Ready to play</b><em>{c.joysticks} joysticks</em></div></div>
                    <div className="timer" />
                    <div className="row actions"><button className="primary" onClick={() => setStartFor(c.id)}>Start Session</button></div>
                  </>
                )}
              </div>
            ))}
          </div>
        </>
      )}

      {tab === 'sessions' && <SessionsTable sessions={state.sessions} openBill={setBillId} />}

      {tab === 'reports' && <ReportsPage state={state} cafe={state.settings.cafeName} />}

      {tab === 'endofday' && <EndOfDay state={state} today={today} report={report} />}

      {tab === 'settings' && (
        <SettingsPage settings={state.settings} state={state} setState={setState} hasActive={state.sessions.some((s) => s.status === 'active')} />
      )}

      {startFor && (
        <StartForm
          state={state}
          consoleId={startFor}
          onClose={() => setStartFor(null)}
          onStart={(input) => {
            if (act((s) => startSession(s, input, Date.now()))) {
              setStartFor(null);
              requestNotifyPermission();
            }
          }}
        />
      )}

      {billSession && billSession.status === 'ended' && (
        <BillModal
          s={billSession}
          cafe={state.settings.cafeName}
          onClose={() => setBillId(null)}
          pay={(m, a) => act((s) => recordPayment(s, billSession.id, m, a, Date.now()), 'Payment recorded')}
        />
      )}
    </div>
  );
}

const Stat = ({ l, v }) => (<div className="stat"><div className="v">{v}</div><div className="l">{l}</div></div>);

function BillModal({ s, cafe, onClose, pay }) {
  const due = s.bill.total - paidAmount(s);
  const [method, setMethod] = useState('cash');
  const [amount, setAmount] = useState(due);
  useEffect(() => setAmount(due), [due]);
  const b = s.bill;
  return (
    <div className="modal"><div className="sheet">
      <h2>Invoice {s.invoice}</h2>
      <div>{s.consoleId} · {s.customer.name} · {s.customer.phone}</div>
      <div>{fmtTime(s.startedAt)} → {fmtTime(s.endedAt)} · {s.mode === 'multi' ? `Multiplayer, ${s.players} players` : 'Single player'} · {s.joysticks} joystick(s)</div>
      <table className="bill"><tbody>
        <tr><td>Booked {formatDuration(s.bookedMinutes)}{s.mode === 'multi' ? ` × ${s.players} players` : ''}</td><td>₹{b.bookedCharge}</td></tr>
        <tr><td>Overtime {b.overtimeMinutes} min ({b.overtimeBlocks} × half slot)</td><td>₹{b.overtimeCharge}</td></tr>
        <tr className="total"><td>Total</td><td>₹{b.total}</td></tr>
        <tr><td>Paid</td><td>₹{paidAmount(s)}</td></tr>
        <tr><td>Balance</td><td>₹{due}</td></tr>
      </tbody></table>
      {due > 0 && (
        <div className="row">
          <select value={method} onChange={(e) => setMethod(e.target.value)}>
            <option value="cash">Cash</option><option value="upi">UPI</option><option value="card">Card</option><option value="other">Other</option>
          </select>
          <input type="number" min="1" max={due} value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
          <button className="primary" onClick={() => pay(method, amount)}>Record payment</button>
        </div>
      )}
      <div className="row">
        <a className="btn wa" target="_blank" rel="noreferrer" href={waLink(s.customer.phone, customerBillText(s, cafe))}>Send bill on WhatsApp</a>
        <button onClick={onClose}>Close{due > 0 ? ' (keep pending)' : ''}</button>
      </div>
    </div></div>
  );
}

function SessionsTable({ sessions, openBill }) {
  const rows = [...sessions].reverse();
  return (
    <div className="panel"><table className="tbl">
      <thead><tr><th>Date</th><th>Console</th><th>Customer</th><th>Phone</th><th>Players</th><th>Time</th><th>Status</th><th>Amount</th><th>Payment</th><th></th></tr></thead>
      <tbody>{rows.map((s) => (
        <tr key={s.id}>
          <td>{dayKey(s.startedAt)}</td><td>{s.consoleId}</td><td>{s.customer.name}</td><td>{s.customer.phone}</td>
          <td>{s.players}</td><td>{fmtTime(s.startedAt)}{s.endedAt ? `–${fmtTime(s.endedAt)}` : ''}</td>
          <td>{s.status}</td><td>{s.bill ? `₹${s.bill.total}` : '-'}</td><td>{s.paymentStatus || '-'}</td>
          <td>{s.status === 'ended' && <button onClick={() => openBill(s.id)}>Bill</button>}</td>
        </tr>))}
        {rows.length === 0 && <tr><td colSpan="10">No sessions yet.</td></tr>}
      </tbody></table></div>
  );
}

function EndOfDay({ state, today, report }) {
  const cafe = state.settings.cafeName;
  const text = dailyReportText(cafe, today, report);
  const rec = state.settings.whatsappRecipients;
  return (
    <div className="panel">
      <h2>End of day – {today}</h2>
      <pre className="report">{text}</pre>
      {rec.length === 0 && <p>Add 2–3 WhatsApp numbers in Settings to send the report.</p>}
      <div className="row">
        {rec.map((r, i) => (<a key={i} className="btn wa" target="_blank" rel="noreferrer" href={waLink(r.phone, text)}>Send to {r.name || r.phone}</a>))}
      </div>
      <p className="muted">WhatsApp opens with the message ready; tap Send in WhatsApp for each person.</p>
    </div>
  );
}

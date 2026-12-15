import React, { useMemo, useState } from 'react';
import { periodReport, sessionsCsv } from './reports.js';
import { dayKey } from './store.js';

const hrs = (m) => `${Math.floor(m / 60)}h ${m % 60}m`;

export function ReportsPage({ state, cafe }) {
  const today = dayKey(Date.now());
  const [kind, setKind] = useState('day');
  const [day, setDay] = useState(today);
  const [month, setMonth] = useState(today.slice(0, 7));
  const period = kind === 'day' ? day : month;
  const r = useMemo(() => periodReport(state, period), [state, period]);

  const download = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + sessionsCsv(r)], { type: 'text/csv;charset=utf-8' }));
    a.download = `cipl-report-${period}.csv`;
    a.click();
  };

  return (
    <div className="panel printable">
      <div className="row noprint">
        <select value={kind} onChange={(e) => setKind(e.target.value)}>
          <option value="day">Daily</option><option value="month">Monthly</option>
        </select>
        {kind === 'day'
          ? <input type="date" value={day} onChange={(e) => setDay(e.target.value)} />
          : <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} />}
        <button onClick={download} disabled={!r.count}>Export CSV</button>
        <button onClick={() => window.print()}>Save as PDF / Print</button>
      </div>
      <h2>{cafe} – {kind === 'day' ? 'Daily' : 'Monthly'} report ({period})</h2>
      <div className="stats">
        <div className="stat"><div className="v">₹{r.revenue}</div><div className="l">Total revenue</div></div>
        <div className="stat"><div className="v">₹{r.collected}</div><div className="l">Collected</div></div>
        <div className="stat"><div className="v">₹{r.pending}</div><div className="l">Pending</div></div>
        <div className="stat"><div className="v">{r.count}</div><div className="l">Sessions</div></div>
        <div className="stat"><div className="v">{r.people}</div><div className="l">Customers (people)</div></div>
        <div className="stat"><div className="v">{r.gamingHours}</div><div className="l">Gaming hours</div></div>
        <div className="stat"><div className="v">{hrs(r.avgMinutes)}</div><div className="l">Avg session</div></div>
        <div className="stat"><div className="v">{r.overtimeSessions}</div><div className="l">Overtime sessions</div></div>
      </div>
      <div className="two">
        <div>
          <h3>Payment breakdown</h3>
          <table className="tbl"><tbody>
            {Object.entries(r.byMethod).map(([k, v]) => <tr key={k}><td>{k.toUpperCase()}</td><td>₹{v}</td></tr>)}
            <tr><td>Pending</td><td>₹{r.pending}</td></tr>
          </tbody></table>
          <h3>Single vs Multiplayer revenue</h3>
          <table className="tbl"><tbody>
            <tr><td>Single player</td><td>₹{r.singleRevenue}</td></tr>
            <tr><td>Multiplayer</td><td>₹{r.multiRevenue}</td></tr>
          </tbody></table>
          <h3>Customers</h3>
          <table className="tbl"><tbody>
            <tr><td>Unique customers</td><td>{r.uniqueCustomers}</td></tr>
            <tr><td>Returning (2+ sessions)</td><td>{r.repeatCustomers} ({r.retentionPct}%)</td></tr>
          </tbody></table>
        </div>
        <div>
          <h3>Console utilisation</h3>
          <table className="tbl"><thead><tr><th>Console</th><th>Sessions</th><th>Time played</th><th>Revenue</th></tr></thead><tbody>
            {r.consoles.map((c) => <tr key={c.id}><td>{c.id}</td><td>{c.sessions}</td><td>{hrs(c.minutes)}</td><td>₹{c.revenue}</td></tr>)}
            {!r.consoles.length && <tr><td colSpan="4">No completed sessions in this period.</td></tr>}
          </tbody></table>
          {r.mostUsed && <p className="muted">Most used: <b>{r.mostUsed.id}</b> · Most profitable: <b>{r.mostProfitable.id}</b></p>}
        </div>
      </div>
    </div>
  );
}

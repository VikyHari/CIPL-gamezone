// Manual WhatsApp: builds wa.me links with pre-filled text. Staff taps Send. No API credentials involved.
import { formatDuration } from './billing.js';
import { paidAmount } from './store.js';

export const waLink = (phone, text) => {
  const digits = String(phone).replace(/\D/g, '');
  const num = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${num}?text=${encodeURIComponent(text)}`;
};

const t = (ms) => new Date(ms).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
const statusLabel = { pending: 'Pending', partial: 'Partially Paid', paid: 'Paid' };

export function customerBillText(s, cafe) {
  const mins = Math.round((s.endedAt - s.startedAt) / 60000);
  return [
    `Thank you for visiting ${cafe}!`,
    'Your Gaming Session Details:',
    `Invoice: ${s.invoice}`,
    `Console: ${s.consoleId}`,
    `Customer: ${s.customer.name}`,
    `Players: ${s.players}`,
    `Start Time: ${t(s.startedAt)}`,
    `End Time: ${t(s.endedAt)}`,
    `Total Duration: ${formatDuration(mins)}`,
    `Total Amount: ₹${s.bill.total}`,
    `Paid: ₹${paidAmount(s)}`,
    `Payment Status: ${statusLabel[s.paymentStatus]}`,
    'Thank you for gaming with us!',
  ].join('\n');
}

export function dailyReportText(cafe, dateLabel, r) {
  const lines = [
    `${cafe} – Daily Report (${dateLabel})`,
    `Sessions: ${r.sessions.length} | People: ${r.people}`,
    `Revenue: ₹${r.total} | Collected: ₹${r.collected} | Pending: ₹${r.pending}`,
    `Cash ₹${r.byMethod.cash} | UPI ₹${r.byMethod.upi} | Card ₹${r.byMethod.card} | Other ₹${r.byMethod.other}`,
    '',
    'Bookings:',
  ];
  r.sessions.forEach((s, i) => {
    lines.push(
      `${i + 1}. ${s.customer.name} (${s.customer.phone}) – ${s.consoleId}, ${s.mode === 'multi' ? 'Multi' : 'Single'}, ${s.players}p, ${t(s.startedAt)}-${t(s.endedAt)}, ₹${s.bill.total} ${statusLabel[s.paymentStatus]}`
    );
  });
  return lines.join('\n');
}

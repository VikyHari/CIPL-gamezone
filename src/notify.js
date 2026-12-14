export function requestNotifyPermission() {
  if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission();
}

export function beep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.35, 0.7].forEach((d) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.connect(g); g.connect(ctx.destination);
      o.frequency.value = 880; g.gain.value = 0.2;
      o.start(ctx.currentTime + d); o.stop(ctx.currentTime + d + 0.25);
    });
  } catch { /* audio blocked until user interacts */ }
}

export function overtimeAlert(s) {
  const body = `Console: ${s.consoleId}\nCustomer: ${s.customer.name}\nPhone: ${s.customer.phone}\nPlease check the gaming station.`;
  beep();
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification('OVERTIME ALERT!', { body, tag: s.id, requireInteraction: true });
  }
}

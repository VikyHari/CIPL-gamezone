// Storage adapter. Today: browser localStorage. Next milestone: replace with the S3/Lambda API
// (same load/save interface) so all devices share one dataset.
import { emptyState, defaultSettings } from './store.js';

const KEY = 'cipl-gamezone-v1';

export function loadState() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return emptyState();
    const s = JSON.parse(raw);
    return { ...emptyState(), ...s, settings: { ...defaultSettings, ...s.settings } };
  } catch {
    return emptyState();
  }
}

export function saveState(state) {
  localStorage.setItem(KEY, JSON.stringify(state));
}

// The save file: everything is kept on the tablet itself (localStorage).
import { freshState, SAVE_VERSION } from './core/sim.js';

const KEY = 'erwtjes.save.v1';
const freshPrefs = () => ({ lang: null, sfx: true, music: true, seed: 'groen' });

function load() {
  const base = { ...freshState(), prefs: freshPrefs() };
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (!raw || typeof raw !== 'object' || raw.v !== SAVE_VERSION || !raw.areas || !raw.areas.plek) return base;
    const out = { ...base, ...raw };
    out.prefs = { ...base.prefs, ...(raw.prefs || {}) };
    out.rain = { ...base.rain, ...(raw.rain || {}) };
    for (const k of ['stats', 'peas', 'pods', 'cats', 'decor', 'critters', 'help', 'seen']) out[k] = { ...(raw[k] || {}) };
    return out;
  } catch (e) {
    return base;
  }
}

export const state = load();
export const isNewGame = () => !state.last;

export function persist() {
  state.last = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* private mode or full: play on without saving */ }
}

// start again, keeping language and sound choices
export function wipe() {
  const prefs = state.prefs;
  for (const k of Object.keys(state)) delete state[k];
  Object.assign(state, freshState(), { prefs });
  persist();
}

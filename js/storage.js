import { DEFAULTS, STORAGE_KEYS } from './sessionDefaults.js';

export function normalizeSettings(raw = {}) {
  const toPositiveInt = (value, fallback, max) => {
    if (!['string', 'number'].includes(typeof value)) return fallback;
    const parsed = Number(value);
    return Number.isInteger(parsed) && parsed > 0 && parsed <= max ? parsed : fallback;
  };
  const mode = raw.mode === 'clock' ? 'clock' : DEFAULTS.mode;

  return {
    mode,
    focusMinutes: toPositiveInt(raw.focusMinutes, DEFAULTS.focusMinutes, 240),
    shortBreakMinutes: toPositiveInt(raw.shortBreakMinutes, DEFAULTS.shortBreakMinutes, 120),
    longBreakMinutes: toPositiveInt(raw.longBreakMinutes, DEFAULTS.longBreakMinutes, 180),
    soundEnabled: raw.soundEnabled ?? DEFAULTS.soundEnabled,
    goal: typeof raw.goal === 'string' ? raw.goal.trim() : DEFAULTS.goal,
    city: typeof raw.city === 'string' ? raw.city.trim() : DEFAULTS.city
  };
}

export function loadStoredSettings(storage) {
  try {
    if (storage === undefined) storage = globalThis.localStorage;
    const raw = storage?.getItem(STORAGE_KEYS.settings);
    return normalizeSettings(raw ? JSON.parse(raw) : DEFAULTS);
  } catch {
    return { ...DEFAULTS };
  }
}

export function saveStoredSettings(settings, storage) {
  try {
    if (storage === undefined) storage = globalThis.localStorage;
    storage?.setItem(STORAGE_KEYS.settings, JSON.stringify(normalizeSettings(settings)));
  } catch {
    // Ignore storage failures and keep the session running in-memory.
  }
}

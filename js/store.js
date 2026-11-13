import { t } from './i18n.js';
import { addDays, hash100, startOfToday, toKey } from './utils.js';

/**
 * Persistence layer: each signed-in account has its own localStorage key.
 *
 * {
 *   version, user: { name, account },
 *   habits:  [{ id, name, category, icon, detail, scheduleLabel, createdOn, active, order }],
 *   logs:    { "YYYY-MM-DD": [habitId, ...] },      // completed habits per day
 *   achievements: { code: "YYYY-MM-DD" },           // date each achievement was unlocked
 *   xp: { ledger: { awardKey: amount }, level },    // see gamification.js
 *   notified: { eventId: true },                    // celebrations already shown (each shows only once)
 *   notifications: [{ id, kind, title, text, at, read }],   // what the bell shows, newest first (max 30)
 *   nextId
 * }
 * version 2 added xp / notified / pending. Version 1 data is migrated on load.
 */
const LEGACY_KEY = 'steadily:v1';
const DATA_KEY_PREFIX = 'steadily:data:v1:';
const AUTH_KEY = 'steadily:accounts:v1';

export const CATEGORY_KEYS = ['health', 'learning', 'personal'];
export const HABIT_ICON_KEYS = ['dumbbell', 'book-open', 'droplet', 'code-xml', 'moon', 'sprout'];

/** Labels in the current language (call at render time, not at load time). */
export const categories = () => Object.fromEntries(CATEGORY_KEYS.map((key) => [key, t(`cat.${key}`)]));
export const habitIcons = () => Object.fromEntries(HABIT_ICON_KEYS.map((key) => [key, t(`icon.${key}`)]));

let state = null;

const dataKeyFor = (email) => `${DATA_KEY_PREFIX}${encodeURIComponent(email)}`;
const activeDataKey = () => {
  const auth = getAuth();
  return auth.signedIn ? dataKeyFor(auth.email) : LEGACY_KEY;
};

const emptyState = () => ({
  version: 2,
  user: { name: '', account: '' },
  habits: [],
  logs: {},
  achievements: {},
  xp: { ledger: {}, level: 1 },
  notified: {},
  notifications: [],
  nextId: 1,
});

const looksValid = (s) =>
  s && (s.version === 1 || s.version === 2) && Array.isArray(s.habits) && s.logs && typeof s.logs === 'object' && s.achievements && Number.isInteger(s.nextId);

/** Bring older saved data up to the current shape. Never removes habits or logs. */
function migrate(s) {
  if (s.version === 1) {
    const renamed = { checkins_100: 'architect', streak_7: 'rising_momentum', streak_14: 'two_weeks' };   // v1 achievement codes
    s.achievements = Object.fromEntries(Object.entries(s.achievements).filter(([code]) => renamed[code]).map(([code, date]) => [renamed[code], date]));
    s.version = 2;
  }
  s.xp ??= { ledger: {}, level: 1 };
  s.xp.ledger ??= {};
  s.xp.level ??= 1;
  s.notified ??= {};
  s.notifications ??= [];
  s.user ??= { name: '', account: '' };
  if (s.user.account === 'Personal account') s.user.account = '';      // older data stored the English default text
  delete s.pending;
  return s;
}

/** Demo data matching the Figma dashboards: 5 habits, ~6 weeks of check-ins, 3 of 5 done today. */
function demoState() {
  const s = emptyState();
  const today = startOfToday();
  const created = toKey(addDays(today, -60));
  // '@daily' is shown as "Daily goal" in whichever language is active.
  const habits = [
    [t('demo.h1'), 'health', 'dumbbell', t('demo.d1'), '7:00 AM'],
    [t('demo.h2'), 'learning', 'book-open', t('demo.d2'), '8:00 AM'],
    [t('demo.h3'), 'health', 'droplet', t('demo.d3'), '@daily'],
    [t('demo.h4'), 'learning', 'code-xml', t('demo.d4'), '6:00 PM'],
    [t('demo.h5'), 'health', 'moon', t('demo.d5'), '10:30 PM'],
  ];
  habits.forEach(([name, category, icon, detail, scheduleLabel], i) => {
    s.habits.push({ id: s.nextId, name, category, icon, detail, scheduleLabel, createdOn: created, active: true, order: i + 1 });
    s.nextId += 1;
  });

  // Active days (days ago). The gaps create separate streaks; today is the 12th day of the current one.
  const active = [
    ...Array.from({ length: 12 }, (_, i) => i), ...[13, 14, 15, 16, 17, 18], ...[20, 21, 22, 23, 24],
    ...[26, 27, 28, 29, 30, 31], ...[33, 34, 35, 36, 37, 38], ...[40, 41, 42, 43, 44, 45],
  ];
  active.forEach((ago) => {
    let done = s.habits.filter((h, i) => (ago === 0 ? i < 3 : hash100(`seed-${ago}-${i}`) < 82)).map((h) => h.id);
    if (done.length === 0) done = [s.habits[0].id];
    s.logs[toKey(addDays(today, -ago))] = done;
  });
  return s;
}

function persist() {
  try {
    localStorage.setItem(activeDataKey(), JSON.stringify(state));
    return true;
  } catch {
    return false;          // storage blocked or full: the app keeps working for this session only
  }
}

export function load() {
  let raw = null;
  const key = activeDataKey();
  try {
    raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (looksValid(parsed)) {
        state = migrate(parsed);
        return state;
      }
    }
  } catch { /* unreadable JSON or storage blocked: handled below */ }

  if (raw) {
    try { localStorage.setItem(`${key}:backup`, raw); } catch { /* nothing more we can do */ }   // never silently destroy unreadable data
  }
  state = emptyState();
  persist();
  return state;
}

export const getState = () => state;
export const save = () => persist();

/* ---------- Local account session --------------------------------------- */
/* This static prototype has no server, so accounts intentionally live only
   in this browser. A production build should replace these with server-side
   authentication and never persist passwords in the client. */
const readAccounts = () => {
  try {
    const value = JSON.parse(localStorage.getItem(AUTH_KEY) || '{"accounts":{},"currentEmail":""}');
    return value && typeof value.accounts === 'object' ? value : { accounts: {}, currentEmail: '' };
  } catch { return { accounts: {}, currentEmail: '' }; }
};

const writeAccounts = (value) => {
  try { localStorage.setItem(AUTH_KEY, JSON.stringify(value)); return true; } catch { return false; }
};

export const getAuth = () => {
  const auth = readAccounts();
  const account = auth.accounts[auth.currentEmail];
  return account ? { signedIn: true, name: account.name, email: auth.currentEmail } : { signedIn: false, name: '', email: '' };
};

const validEmail = (email) => /^\S+@\S+\.\S+$/.test(email);

export function registerAccount({ name, email, password }) {
  const cleanName = String(name ?? '').trim();
  const cleanEmail = String(email ?? '').trim().toLowerCase();
  const secret = String(password ?? '');
  if (!cleanName) return { ok: false, error: 'auth.nameRequired' };
  if (!validEmail(cleanEmail)) return { ok: false, error: 'auth.emailInvalid' };
  if (secret.length < 8) return { ok: false, error: 'auth.passwordShort' };
  const auth = readAccounts();
  if (auth.accounts[cleanEmail]) return { ok: false, error: 'auth.emailUsed' };
  auth.accounts[cleanEmail] = { name: cleanName, password: secret };
  auth.currentEmail = cleanEmail;
  writeAccounts(auth);
  state = emptyState();
  state.user = { name: cleanName, account: cleanEmail };
  persist();
  return { ok: true };
}

export function loginAccount({ email, password }) {
  const cleanEmail = String(email ?? '').trim().toLowerCase();
  const auth = readAccounts();
  const account = auth.accounts[cleanEmail];
  if (!account || account.password !== String(password ?? '')) return { ok: false, error: 'auth.loginFailed' };
  auth.currentEmail = cleanEmail;
  writeAccounts(auth);
  load();
  state.user = { name: account.name, account: cleanEmail };
  persist();
  return { ok: true };
}

export function logoutAccount() {
  const auth = readAccounts();
  auth.currentEmail = '';
  writeAccounts(auth);
  return { ok: true };
}

/** Deletes the signed-in local account and its on-device habit data. */
export function deleteAccount() {
  const auth = readAccounts();
  if (!auth.currentEmail || !auth.accounts[auth.currentEmail]) return false;
  const key = dataKeyFor(auth.currentEmail);
  try { localStorage.removeItem(key); } catch { /* browser storage unavailable */ }
  delete auth.accounts[auth.currentEmail];
  auth.currentEmail = '';
  writeAccounts(auth);
  state = emptyState();
  return true;
}

/** "demo" restores the demo data, "empty" starts with no habits. */
export function reset(mode) {
  backupCurrent();
  state = mode === 'empty' ? emptyState() : demoState();
  persist();
}

/** "6:05 PM" -> "18:05" (for <input type="time">), or null when the label is not a clock time (e.g. "Daily goal"). */
export function to24h(label) {
  const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(label ?? '');
  if (!m) return null;
  const hour = (Number(m[1]) % 12) + (m[3].toUpperCase() === 'PM' ? 12 : 0);
  return `${String(hour).padStart(2, '0')}:${m[2]}`;
}

function to12h(time) {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);
  if (!m) return null;
  const h = Number(m[1]);
  return `${h % 12 === 0 ? 12 : h % 12}:${m[2]} ${h < 12 ? 'AM' : 'PM'}`;
}

/** Check the fields of the Add / Edit form. Returns the cleaned values and any errors. */
function validateHabit(input) {
  const values = {
    name: String(input.name ?? '').trim(),
    category: String(input.category ?? 'personal'),
    icon: String(input.icon ?? 'sprout'),
    detail: String(input.detail ?? '').trim(),
    time: String(input.time ?? '').trim(),
  };
  const errors = {};
  if (values.name === '') errors.name = t('err.name');
  else if (values.name.length > 80) errors.name = t('err.maxChars', { n: 80 });
  if (!CATEGORY_KEYS.includes(values.category)) errors.category = t('err.category');
  if (!HABIT_ICON_KEYS.includes(values.icon)) errors.icon = t('err.icon');
  if (values.detail.length > 40) errors.detail = t('err.maxChars', { n: 40 });
  values.timeLabel = values.time === '' ? '' : to12h(values.time);
  if (values.time !== '' && values.timeLabel === null) errors.time = t('err.time');
  return { values, errors };
}

/** @returns {{ok:true,id:number}|{ok:false,errors:Record<string,string>}} */
export function createHabit(input) {
  const { values, errors } = validateHabit(input);
  if (Object.keys(errors).length) return { ok: false, errors };

  const id = state.nextId;
  state.nextId += 1;
  const order = Math.max(0, ...state.habits.map((h) => h.order)) + 1;
  state.habits.push({ id, name: values.name, category: values.category, icon: values.icon, detail: values.detail, scheduleLabel: values.timeLabel,
    createdOn: toKey(startOfToday()), active: true, order });
  persist();
  return { ok: true, id };
}

/** Change an existing habit. Its history (check-ins) is kept. */
export function updateHabit(id, input) {
  const habit = state.habits.find((h) => h.id === id);
  if (!habit) return { ok: false, errors: { name: t('err.habitGone') } };
  const { values, errors } = validateHabit(input);
  if (Object.keys(errors).length) return { ok: false, errors };

  // A label that is not a clock time (like "Daily goal") is kept unless the user types a time.
  const hadClockTime = to24h(habit.scheduleLabel) !== null;
  habit.scheduleLabel = values.time ? values.timeLabel : (hadClockTime ? '' : habit.scheduleLabel);
  Object.assign(habit, { name: values.name, category: values.category, icon: values.icon, detail: values.detail });
  persist();
  return { ok: true, id };
}

/** A copy of a habit, placed right after it. Check-ins are not copied. */
export function duplicateHabit(id) {
  const habit = state.habits.find((h) => h.id === id);
  if (!habit) return null;
  let copyName = t('habit.copy', { name: habit.name });
  if (copyName.length > 80) copyName = t('habit.copy', { name: habit.name.slice(0, habit.name.length - (copyName.length - 80)) });
  const copy = { ...habit, id: state.nextId, name: copyName, createdOn: toKey(startOfToday()), order: habit.order + 0.5 };
  state.nextId += 1;
  state.habits.push(copy);
  persist();
  return copy.id;
}

/** Remove a habit and its check-ins. XP that came from those check-ins is recalculated by the XP rules. */
export function deleteHabit(id) {
  const index = state.habits.findIndex((h) => h.id === id);
  if (index < 0) return false;
  state.habits.splice(index, 1);
  Object.keys(state.logs).forEach((day) => {
    state.logs[day] = state.logs[day].filter((habitId) => habitId !== id);
    if (!state.logs[day].length) delete state.logs[day];
  });
  persist();
  return true;
}

/** @returns {{ok:true}|{ok:false,errors:Record<string,string>}} */
export function updateProfile({ name, account }) {
  const cleanName = String(name ?? '').trim();
  const cleanAccount = String(account ?? '').trim();
  const errors = {};
  if (cleanName === '') errors.name = t('err.profileName');
  else if (cleanName.length > 60) errors.name = t('err.maxChars', { n: 60 });
  if (cleanAccount.length > 40) errors.account = t('err.maxChars', { n: 40 });
  if (Object.keys(errors).length) return { ok: false, errors };
  state.user = { name: cleanName, account: cleanAccount };
  persist();
  const auth = readAccounts();
  if (auth.currentEmail && auth.accounts[auth.currentEmail]) {
    auth.accounts[auth.currentEmail].name = cleanName;
    writeAccounts(auth);
  }
  return { ok: true };
}

/* ---------- Notifications (the bell) ---------- */
export function addNotifications(list) {
  const known = new Set(state.notifications.map((n) => n.id));
  const fresh = list.filter((n) => !known.has(n.id)).map((n) => ({ ...n, at: Date.now(), read: false }));
  if (!fresh.length) return;
  state.notifications = [...fresh.reverse(), ...state.notifications].slice(0, 30);
  persist();
}

export function markNotificationsRead() {
  let changed = false;
  state.notifications.forEach((n) => { if (!n.read) { n.read = true; changed = true; } });
  if (changed) persist();
}

export function clearNotifications() {
  state.notifications = [];
  persist();
}

/* ---------- Backup ---------- */
export const exportState = () => JSON.stringify(state, null, 2);

const backupCurrent = () => {
  try { localStorage.setItem(`${activeDataKey()}:backup`, JSON.stringify(state)); } catch { /* storage blocked */ }
};

/** Is this text a Steadily backup that can safely replace the current data? */
export function isBackup(text) {
  let parsed;
  try { parsed = JSON.parse(text); } catch { return false; }
  return Boolean(looksValid(parsed)
    && parsed.habits.every((h) => Number.isInteger(h.id) && typeof h.name === 'string' && h.name.length > 0)
    && Object.values(parsed.logs).every((ids) => Array.isArray(ids) && ids.every(Number.isInteger)));
}

/** Replace everything with a backup file. The current data is copied to steadily:v1:backup first. */
export function importState(text) {
  if (!isBackup(text)) return { ok: false, error: t('msg.notBackup') };
  backupCurrent();
  state = migrate(JSON.parse(text));
  persist();
  return { ok: true };
}

/** Flip a habit's completion for a day. @returns {boolean|null} new state, or null if unknown habit */
export function toggleHabit(id, dayKey) {
  if (!state.habits.some((h) => h.id === id && h.active)) return null;
  const list = state.logs[dayKey] ?? [];
  const index = list.indexOf(id);
  if (index >= 0) list.splice(index, 1);
  else list.push(id);
  if (list.length) state.logs[dayKey] = list;
  else delete state.logs[dayKey];
  persist();
  return index < 0;
}

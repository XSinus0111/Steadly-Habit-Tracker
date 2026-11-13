import { setLanguage } from './i18n.js';

/**
 * Appearance and language. Kept in their own storage key so that importing a backup or clearing
 * your data never changes how the app looks or which language it speaks.
 * The same theme logic runs as a tiny inline script in every <head>, so the right colors are there on first paint.
 */
const KEY = 'steadily:prefs';
const THEMES = ['light', 'dark', 'system'];
const prefs = { theme: 'system', lang: null };

const persist = () => {
  try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch { /* storage blocked: applies for this session only */ }
};

const resolvedTheme = () => (prefs.theme === 'system'
  ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
  : prefs.theme);

export function applyTheme() {
  const root = document.documentElement;
  root.dataset.theme = resolvedTheme();
  root.dataset.themePref = prefs.theme;
}

export function loadPrefs() {
  try { Object.assign(prefs, JSON.parse(localStorage.getItem(KEY) ?? '{}')); } catch { /* use defaults */ }
  if (!THEMES.includes(prefs.theme)) prefs.theme = 'system';
  if (prefs.lang !== 'en' && prefs.lang !== 'id') prefs.lang = (navigator.language ?? 'en').toLowerCase().startsWith('id') ? 'id' : 'en';
  setLanguage(prefs.lang);
  applyTheme();
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (prefs.theme === 'system') applyTheme(); });
}

export const getPrefs = () => ({ ...prefs });

export function setTheme(theme) {
  if (!THEMES.includes(theme)) return;
  prefs.theme = theme;
  persist();
  applyTheme();
}

export function setLang(lang) {
  prefs.lang = lang;
  persist();
  setLanguage(lang);
}

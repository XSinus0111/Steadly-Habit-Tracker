import { locale } from './i18n.js';

/** Small shared helpers: HTML escaping and local-time date handling. */

export const esc = (value) =>
  String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const pad = (n) => String(n).padStart(2, '0');

/** Local date -> "YYYY-MM-DD" (never use toISOString: it shifts to UTC). */
export const toKey = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const fromKey = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const addDays = (date, n) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + n);

export const startOfToday = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
};

export const format = (date, options) => new Intl.DateTimeFormat(locale(), options).format(date);


/** Deterministic pseudo-random number 0-99 for the demo data. */
export const hash100 = (text) => {
  let h = 5381;
  for (let i = 0; i < text.length; i += 1) h = ((h << 5) + h + text.charCodeAt(i)) >>> 0;
  return h % 100;
};

/** A number that counts up when it appears or changes (see motion.js). The final text is already in the HTML. */
export const count = (key, value, suffix = '') =>
  `<span class="tabular" data-count="${value}" data-key="${esc(key)}" data-suffix="${esc(suffix)}">${Number(value).toLocaleString(locale())}${esc(suffix)}</span>`;

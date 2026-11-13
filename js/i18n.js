import en from './lang/en.js';
import id from './lang/id.js';

/**
 * Translations. Every visible string lives in js/lang/en.js and js/lang/id.js under the same key.
 * t('key', { name: 'x' })   fills {name}
 * tn('key', 3)              picks key_one / key_other by count ({n} is filled in; Indonesian only needs key_other)
 * A value may also be a function ({ n }) => string for sentences that need logic.
 */
const DICTS = { en, id };
const LOCALES = { en: 'en-US', id: 'id-ID' };

/** Each language is named in itself. */
export const LANGUAGES = { en: 'English', id: 'Bahasa Indonesia' };

let current = 'en';
export const getLanguage = () => current;
export const locale = () => LOCALES[current];

export function setLanguage(lang) {
  if (!(lang in DICTS)) return;
  current = lang;
  document.documentElement.lang = lang;
}

const fill = (entry, vars) => {
  const text = typeof entry === 'function' ? entry(vars) : entry;
  return text.replace(/\{(\w+)\}/g, (match, name) => (name in vars ? String(vars[name]) : match));
};

export function t(key, vars = {}) {
  const entry = DICTS[current][key] ?? DICTS.en[key];
  return entry === undefined ? key : fill(entry, vars);
}

export function tn(key, n, vars = {}) {
  const dict = DICTS[current];
  const candidates = [`${key}${n === 1 ? '_one' : '_other'}`, `${key}_other`, key];
  const found = candidates.find((k) => dict[k] !== undefined) ?? candidates.find((k) => DICTS.en[k] !== undefined);
  return found ? t(found, { n, ...vars }) : key;
}

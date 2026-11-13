/**
 * Motion helpers. The screen is re-rendered from scratch after every change, so each helper
 * remembers what was on screen before ("snapshot") and animates from there to the new values.
 * Bars, rings and charts animate with CSS transitions; numbers count up with one short rAF loop.
 */
import { locale } from './i18n.js';

export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const formatNumber = (n) => Math.round(n).toLocaleString(locale());
const COUNT_MS = 700;
const BAR_MS = 800;
const REVEAL = '.page-header, .mobile-header, .stat-card, .hero-card, .habits, .achievements, .week, .month, .streak-card, .level-card, .xp-rules, .toolbar, .chips, .achv-card, .habit-list, .habit-rates';

/** Remember the animated values currently on screen. */
export function snapshot(root) {
  const bars = new Map();
  const counts = new Map();
  root.querySelectorAll('[data-anim-key]').forEach((el) => bars.set(el.dataset.animKey, parseFloat(el.style.getPropertyValue('--value'))));
  root.querySelectorAll('[data-count][data-key]').forEach((el) => counts.set(el.dataset.key, Number(el.dataset.count)));
  return { bars, counts };
}

/** Animate numbers inside `el` from `from` to `to` (shared by counters and the XP reward). */
export function animateNumber(el, from, to, { suffix = '', prefix = '', duration = COUNT_MS, onDone } = {}) {
  if (prefersReducedMotion() || from === to) {
    el.textContent = `${prefix}${formatNumber(to)}${suffix}`;
    onDone?.();
    return;
  }
  const start = performance.now();
  const tick = (now) => {
    const t = Math.min(1, (now - start) / duration);
    const eased = 1 - (1 - t) ** 3;
    el.textContent = `${prefix}${formatNumber(from + (to - from) * eased)}${suffix}`;
    if (t < 1) requestAnimationFrame(tick);
    else onDone?.();
  };
  requestAnimationFrame(tick);
}

function playBars(root, prev, entering) {
  const els = [...root.querySelectorAll('[data-anim-key]')];
  if (!els.length) return;
  const finals = els.map((el) => parseFloat(el.style.getPropertyValue('--value')));
  if (prefersReducedMotion()) return;

  els.forEach((el) => el.style.setProperty('--value', prev.bars.get(el.dataset.animKey) ?? 0));   // start where it was
  void root.offsetWidth;                                                                       // commit that frame...
  els.forEach((el, i) => el.style.setProperty('--value', finals[i]));                           // ...so the change transitions

  els.forEach((el, i) => {                                                                     // reaching 100% earns a small flourish
    const before = prev.bars.get(el.dataset.animKey);
    if (!entering && 'celebrate' in el.dataset && finals[i] >= 100 && before < 100) {
      setTimeout(() => {
        el.classList.add('is-complete');
        el.addEventListener('animationend', () => el.classList.remove('is-complete'), { once: true });
      }, BAR_MS * 0.7);
    }
  });
}

function playCounts(root, prev) {
  root.querySelectorAll('[data-count][data-key]').forEach((el) => {
    const to = Number(el.dataset.count);
    const from = prev.counts.get(el.dataset.key) ?? 0;
    if (from !== to) animateNumber(el, from, to, { suffix: el.dataset.suffix ?? '' });
  });
}

/** Gentle staggered entrance for the visible blocks of a page (only on first load of a page). */
function reveal(root) {
  if (prefersReducedMotion()) return;
  let i = 0;
  root.querySelectorAll(REVEAL).forEach((el) => {
    if (!el.getClientRects().length) return;               // skip blocks hidden at this screen size
    el.classList.add('reveal');
    el.style.setProperty('--i', Math.min(i, 14));
    i += 1;
  });
  const holder = root.closest('#app') ?? root;
  holder.classList.add('is-entering');
  setTimeout(() => holder.classList.remove('is-entering'), 1600);
}

export function play(root, prev, { entering = false, instant = false } = {}) {
  if (instant) return;                     // route change: the page is simply there, no animating from zero
  playBars(root, prev, entering);
  playCounts(root, prev);
  if (entering) reveal(root);
}

/** Close a <dialog> with its exit animation. */
export function closeDialog(dialog) {
  if (!dialog.open || dialog.dataset.closing) return;
  if (prefersReducedMotion()) { dialog.close(); return; }
  dialog.dataset.closing = 'true';
  const done = () => {
    if (!dialog.dataset.closing) return;
    delete dialog.dataset.closing;
    dialog.close();
  };
  dialog.addEventListener('animationend', done, { once: true });
  setTimeout(done, 400);
}

/** Checkbox completion animation on the row that was just ticked. */
export function markJustChecked(habitId) {
  const row = document.querySelector(`.habit__action[data-habit-id="${habitId}"]`)?.closest('.habit');
  if (!row || prefersReducedMotion()) return;
  row.classList.add('habit--just-done');
  setTimeout(() => row.classList.remove('habit--just-done'), 900);
}

/** Floating "+10 XP" next to a completed habit. */
export function xpPop(habitId, amount) {
  const row = document.querySelector(`.habit__action[data-habit-id="${habitId}"]`)?.closest('.habit');
  if (!row || prefersReducedMotion()) return;
  const pop = document.createElement('span');
  pop.className = 'xp-pop';
  pop.textContent = `+${amount} XP`;
  pop.setAttribute('aria-hidden', 'true');
  row.appendChild(pop);
  pop.addEventListener('animationend', () => pop.remove(), { once: true });
}

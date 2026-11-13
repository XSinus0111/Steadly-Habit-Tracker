import { locale, t } from './i18n.js';
import { icon } from './icons.js';
import { animateNumber, prefersReducedMotion } from './motion.js';
import { esc } from './utils.js';

/**
 * Unlock and level-up notifications. One shows at a time; extra ones wait in a queue.
 * Each event id is stored in state.notified before it is queued, so it can never show twice.
 */
const HOLD_MS = 6000;
const EXIT_MS = 260;
const BURST_COLORS = ['var(--color-primary)', 'var(--green-300)', 'var(--green-400)', 'var(--rarity-color)'];

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function burst(container, count) {
  if (prefersReducedMotion()) return;
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
    const distance = 46 + Math.random() * 44;
    const dot = document.createElement('i');
    dot.style.cssText = `--dx:${Math.cos(angle) * distance}px;--dy:${Math.sin(angle) * distance}px;--s:${4 + Math.random() * 4}px;--d:${Math.random() * 120}ms;--c:${BURST_COLORS[i % BURST_COLORS.length]}`;
    container.appendChild(dot);
  }
  setTimeout(() => container.replaceChildren(), 1400);
}

function buildAchievement(view) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.dataset.rarity = view.rarity;
  el.setAttribute('role', 'group');
  el.setAttribute('aria-label', t('notif.achievement'));
  el.innerHTML = `
    <span class="toast__burst" aria-hidden="true"></span>
    <span class="achv-badge achv-badge--lg toast__badge is-unlocked" aria-hidden="true">${icon(view.icon)}</span>
    <div class="toast__body">
      <p class="toast__eyebrow">${t('notif.achievement')}</p>
      <p class="toast__title">${esc(view.title)}</p>
      <p class="toast__desc">${esc(view.description)}</p>
      <p class="toast__xp">${icon('zap')}<span data-xp>+${view.xp}</span> XP</p>
    </div>
    <button class="icon-btn icon-btn--ghost toast__close" type="button" aria-label="${t('common.dismiss')}">${icon('x')}</button>`;
  return el;
}

function buildLevel(event) {
  const el = document.createElement('div');
  el.className = 'toast toast--level';
  el.dataset.rarity = 'rare';
  el.setAttribute('role', 'group');
  el.setAttribute('aria-label', t('notif.levelUp'));
  el.innerHTML = `
    <span class="toast__burst" aria-hidden="true"></span>
    <span class="achv-badge achv-badge--lg toast__badge is-unlocked" aria-hidden="true">${icon('star')}</span>
    <div class="toast__body">
      <p class="toast__eyebrow">${t('notif.levelUp')}</p>
      <p class="toast__title">${t('toast.level', { n: event.level })}</p>
      <p class="toast__desc">${t('toast.xpTotal', { n: event.totalXp.toLocaleString(locale()) })}</p>
    </div>
    <button class="icon-btn icon-btn--ghost toast__close" type="button" aria-label="${t('common.dismiss')}">${icon('x')}</button>`;
  return el;
}

/** Resolves when the toast should leave: timer, close button. Hovering or focusing pauses the timer. */
function hold(el) {
  return new Promise((resolve) => {
    let timer;
    const start = () => { timer = setTimeout(resolve, HOLD_MS); };
    const stop = () => clearTimeout(timer);
    el.addEventListener('pointerenter', stop);
    el.addEventListener('pointerleave', start);
    el.addEventListener('focusin', stop);
    el.addEventListener('focusout', start);
    el.querySelector('.toast__close').addEventListener('click', resolve);
    start();
  });
}

export function createNotifier({ region, findAchievement }) {
  const queue = [];
  let busy = false;

  async function run() {
    busy = true;
    while (queue.length) {
      const event = queue.shift();
      const view = event.type === 'achievement' ? findAchievement(event.code) : null;
      if (event.type === 'achievement' && !view) continue;

      const el = event.type === 'achievement' ? buildAchievement(view) : buildLevel(event);
      region.appendChild(el);
      burst(el.querySelector('.toast__burst'), event.type === 'achievement' ? 16 : 10);
      const xp = el.querySelector('[data-xp]');
      if (xp) animateNumber(xp, 0, view.xp, { prefix: '+', duration: 900 });

      await hold(el);
      el.classList.add('is-out');
      await wait(prefersReducedMotion() ? 0 : EXIT_MS);
      el.remove();
      await wait(prefersReducedMotion() ? 0 : 160);
    }
    busy = false;
  }

  return {
    enqueue(events) {
      queue.push(...events);
      if (!busy && queue.length) run();
    },
  };
}

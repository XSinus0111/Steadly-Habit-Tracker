import { esc } from './utils.js';
import { icon } from './icons.js';

/**
 * Accessible custom dropdown (design system sheet 08.4): Enter/Space opens, arrow keys move,
 * Escape closes and returns focus. A hidden input holds the value, so it works inside forms and
 * fires a normal `change` event.
 */
export function dropdown({ id, name = '', label, options, value }) {
  const current = options.find(([v]) => v === value) ?? options[0];
  return `
<div class="dropdown" data-dropdown data-label="${esc(label)}">
  <input type="hidden" id="${id}"${name ? ` name="${name}"` : ''} value="${esc(current[0])}">
  <button class="input dropdown__trigger" type="button" id="${id}-trigger" aria-haspopup="listbox" aria-expanded="false" aria-controls="${id}-list" aria-label="${esc(label)}: ${esc(current[1])}">
    <span class="dropdown__value">${esc(current[1])}</span>${icon('chevron-down', 'dropdown__chevron')}
  </button>
  <ul class="dropdown__menu" id="${id}-list" role="listbox" aria-labelledby="${id}-trigger" tabindex="-1">
    ${options.map(([v, text]) => `<li class="dropdown__option" role="option" tabindex="-1" data-value="${esc(v)}" aria-selected="${v === current[0]}"><span>${esc(text)}</span>${icon('check', 'dropdown__check')}</li>`).join('')}
  </ul>
</div>`;
}

const parts = (dd) => ({
  input: dd.querySelector('input[type="hidden"]'),
  trigger: dd.querySelector('.dropdown__trigger'),
  options: [...dd.querySelectorAll('[role="option"]')],
});

function open(dd) {
  document.querySelectorAll('[data-dropdown][data-open]').forEach((other) => other !== dd && close(other));
  const { trigger, options, input } = parts(dd);
  dd.dataset.open = 'true';
  trigger.setAttribute('aria-expanded', 'true');
  (options.find((o) => o.dataset.value === input.value) ?? options[0]).focus({ preventScroll: true });
}

function close(dd, returnFocus = false) {
  if (!dd.dataset.open) return;
  delete dd.dataset.open;
  const { trigger } = parts(dd);
  trigger.setAttribute('aria-expanded', 'false');
  if (returnFocus) trigger.focus();
}

function choose(dd, option) {
  const { input, trigger, options } = parts(dd);
  const changed = input.value !== option.dataset.value;
  input.value = option.dataset.value;
  options.forEach((o) => o.setAttribute('aria-selected', String(o === option)));
  const text = option.querySelector('span').textContent;
  trigger.querySelector('.dropdown__value').textContent = text;
  trigger.setAttribute('aria-label', `${dd.dataset.label}: ${text}`);
  close(dd, true);
  if (changed) input.dispatchEvent(new Event('change', { bubbles: true }));
}

/** Re-read the hidden input (after form.reset()) and update what the trigger shows. */
export function syncDropdowns(root) {
  root.querySelectorAll('[data-dropdown]').forEach((dd) => {
    const { input, trigger, options } = parts(dd);
    const option = options.find((o) => o.dataset.value === input.value) ?? options[0];
    options.forEach((o) => o.setAttribute('aria-selected', String(o === option)));
    trigger.querySelector('.dropdown__value').textContent = option.querySelector('span').textContent;
    trigger.setAttribute('aria-label', `${dd.dataset.label}: ${option.querySelector('span').textContent}`);
    close(dd);
  });
}

export function initDropdowns() {
  document.addEventListener('click', (event) => {
    const dd = event.target.closest('[data-dropdown]');
    if (!dd) {
      document.querySelectorAll('[data-dropdown][data-open]').forEach((d) => close(d));
      return;
    }
    const option = event.target.closest('[role="option"]');
    if (option) choose(dd, option);
    else if (event.target.closest('.dropdown__trigger')) (dd.dataset.open ? close(dd) : open(dd));
  });

  document.addEventListener('keydown', (event) => {
    const dd = event.target.closest?.('[data-dropdown]');
    if (!dd) return;
    const { options } = parts(dd);
    const isTrigger = event.target.classList.contains('dropdown__trigger');
    const index = options.indexOf(event.target);

    if (isTrigger && ['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) {
      event.preventDefault();
      open(dd);
    } else if (!isTrigger && index >= 0) {
      const move = (i) => { event.preventDefault(); options[(i + options.length) % options.length].focus({ preventScroll: true }); };
      if (event.key === 'ArrowDown') move(index + 1);
      else if (event.key === 'ArrowUp') move(index - 1);
      else if (event.key === 'Home') move(0);
      else if (event.key === 'End') move(options.length - 1);
      else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); choose(dd, event.target); }
      else if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(dd, true); }
      else if (event.key === 'Tab') close(dd);
    } else if (isTrigger && event.key === 'Escape' && dd.dataset.open) {
      event.preventDefault(); event.stopPropagation(); close(dd);
    }
  });
}

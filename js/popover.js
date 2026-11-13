/**
 * Small popovers: the habit "⋮" menu, the weekly "⋯" menu and the notifications panel.
 * Markup:  <div data-popover> <button data-popover-trigger> … </button> <… class="popover__panel"> … </…> </div>
 * Keyboard: Enter/Space/ArrowDown opens, arrows move between menu items, Escape closes and returns focus, Tab closes.
 */
const panelOf = (pop) => pop.querySelector('.popover__panel');
const triggerOf = (pop) => pop.querySelector('[data-popover-trigger]');
const itemsOf = (pop) => [...pop.querySelectorAll('[role="menuitem"]')];

export function closePopovers({ except = null, returnFocus = false } = {}) {
  document.querySelectorAll('[data-popover][data-open]').forEach((pop) => {
    if (pop === except) return;
    delete pop.dataset.open;
    delete pop.dataset.flip;
    triggerOf(pop).setAttribute('aria-expanded', 'false');
    if (returnFocus) triggerOf(pop).focus();
  });
}

function open(pop) {
  closePopovers({ except: pop });
  pop.dataset.open = 'true';
  triggerOf(pop).setAttribute('aria-expanded', 'true');

  requestAnimationFrame(() => {
    const box = panelOf(pop).getBoundingClientRect();                 // open upward when there is no room below
    if (box.bottom > window.innerHeight - 8 && box.height < triggerOf(pop).getBoundingClientRect().top) pop.dataset.flip = 'true';
    const first = itemsOf(pop)[0] ?? panelOf(pop).querySelector('button, a[href]');
    first?.focus({ preventScroll: true });
  });
  document.dispatchEvent(new CustomEvent('popover:open', { detail: { trigger: triggerOf(pop) } }));
}

export function initPopovers() {
  document.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-popover-trigger]');
    if (trigger) {
      const pop = trigger.closest('[data-popover]');
      if (pop.dataset.open) closePopovers();
      else open(pop);
      return;
    }
    const inside = event.target.closest('[data-popover]');
    if (!inside || event.target.closest('.menu__item') || event.target.closest('[data-clear-notifications]')) closePopovers();
  });

  document.addEventListener('keydown', (event) => {
    const pop = event.target.closest?.('[data-popover]');
    if (!pop) return;
    const isTrigger = event.target === triggerOf(pop);

    if (isTrigger && event.key === 'ArrowDown' && !pop.dataset.open) { event.preventDefault(); open(pop); return; }
    if (!pop.dataset.open) return;

    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closePopovers({ returnFocus: true }); return; }
    if (event.key === 'Tab') { closePopovers(); return; }

    const items = itemsOf(pop);
    const index = items.indexOf(document.activeElement);
    const move = (i) => { event.preventDefault(); items[(i + items.length) % items.length]?.focus(); };
    if (event.key === 'ArrowDown') move(index + 1);
    else if (event.key === 'ArrowUp') move(index - 1);
    else if (event.key === 'Home') move(0);
    else if (event.key === 'End') move(items.length - 1);
  });
}

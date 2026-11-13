/** Developer preview of the design tokens and base components. Not part of the product UI. */
import { loadIcons, icon } from './icons.js';

const colors = ['color-primary', 'color-secondary', 'color-accent', 'color-background', 'color-surface', 'color-text-main', 'color-text-secondary',
  'color-text-muted', 'color-border', 'color-success', 'color-warning', 'color-error', 'green-50', 'green-100', 'green-300', 'green-400', 'green-500', 'green-700'];
const types = { display: 'Small steps. Lasting change.', h1: 'Good afternoon, Alex', h2: 'Your everyday, a little better', h3: "Today's Habits",
  subtitle: 'A little progress every day adds up.', body: 'Build a routine that works for you.', label: 'Add Habit', caption: '30 min · 7:00 AM' };
const spaces = [1, 2, 3, 4, 5, 6, 8, 10, 12, 16];
const radii = ['small', 'control', 'card', 'feature'];

await loadIcons('../');
const plus = icon('plus');

document.getElementById('sg').innerHTML = `
<header class="stack">
  <p class="wordmark">steadily</p>
  <h1 class="page-title">Design foundation</h1>
  <p class="text-subtitle text-secondary">Tokens and reusable styles. Resize the window to check the 390px and 1440px layouts.</p>
</header>

<section class="sg-section"><h2 class="text-h3">Color</h2><div class="sg-grid">
  ${colors.map((n) => `<div class="sg-swatch"><div class="sg-swatch__chip" style="background: var(--${n})"></div><span class="text-caption">--${n}</span></div>`).join('')}
</div></section>

<section class="sg-section"><h2 class="text-h3">Typography</h2><div class="card stack">
  ${Object.entries(types).map(([s, t]) => `<div><p class="text-caption text-secondary">text-${s}</p><p class="text-${s}">${t}</p></div>`).join('')}
</div></section>

<section class="sg-section"><h2 class="text-h3">Spacing and radius</h2>
  <div class="card stack">${spaces.map((n) => `<div class="sg-spacing"><span class="text-caption text-secondary" style="width: 64px;">space-${n}</span><div class="sg-spacing__bar" style="width: var(--space-${n})"></div></div>`).join('')}</div>
  <div class="sg-row">${radii.map((r) => `<div class="stack" style="--stack-gap: var(--space-2)"><div class="sg-radius" style="border-radius: var(--radius-${r})"></div><span class="text-caption text-secondary">radius-${r}</span></div>`).join('')}</div>
</section>

<section class="sg-section"><h2 class="text-h3">Buttons</h2><div class="card stack">
  <div class="cluster"><button class="btn btn--primary" type="button">${plus}Add Habit</button><button class="btn btn--secondary" type="button">${plus}Add Habit</button><button class="btn btn--ghost" type="button">${plus}Add Habit</button></div>
  <div class="cluster"><button class="btn btn--primary" type="button" disabled>${plus}Add Habit</button><button class="btn btn--secondary" type="button" disabled>${plus}Add Habit</button><button class="btn btn--ghost" type="button" disabled>${plus}Add Habit</button></div>
</div></section>

<section class="sg-section"><h2 class="text-h3">Cards</h2><div class="card-grid">
  <div class="card"><p class="text-label">Default card</p><p class="text-caption text-secondary">1px border, 16px radius</p></div>
  <div class="card card--accent"><p class="text-label">Accent card</p><p class="text-caption text-secondary">Soft positive panel</p></div>
  <div class="card card--compact"><p class="text-label">Compact card</p><p class="text-caption text-secondary">16px padding</p></div>
</div></section>

<section class="sg-section"><h2 class="text-h3">Fields</h2><div class="card-grid">
  <div class="field"><label class="field__label" for="sg-default">Habit name</label><input class="input" id="sg-default" type="text" placeholder="e.g. Read 20 Pages"><p class="field__help">Give your habit a short, specific name.</p></div>
  <div class="field"><label class="field__label" for="sg-error">Habit name</label><input class="input" id="sg-error" type="text" placeholder="e.g. Read 20 Pages" aria-invalid="true" aria-describedby="sg-error-msg"><p class="field__error" id="sg-error-msg">Enter a habit name to continue.</p></div>
  <div class="field"><label class="field__label" for="sg-disabled">Habit name</label><input class="input" id="sg-disabled" type="text" placeholder="e.g. Read 20 Pages" disabled><p class="field__help">Habit editing is unavailable.</p></div>
</div></section>`;

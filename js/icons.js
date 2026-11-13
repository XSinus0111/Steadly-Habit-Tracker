import { esc } from './utils.js';

/**
 * Icons are the SVG files in assets/icons (Lucide, ISC). They are fetched once at
 * start-up and inlined so they inherit currentColor. To use a different icon set,
 * replace the files with the same names. To use a new icon, add its name below.
 */
const NAMES = [
  'arrow-right', 'award', 'bell', 'book-open', 'calendar', 'chart-no-axes-combined', 'check', 'chevron-down', 'chevron-left',
  'chevron-right', 'chevrons-up-down', 'circle-check', 'circle-user-round', 'code-xml', 'dumbbell', 'droplet', 'ellipsis', 'flame',
  'house', 'layout-dashboard', 'list-checks', 'lock', 'moon', 'plus', 'rotate-ccw', 'search', 'settings', 'sparkles', 'sprout', 'trophy', 'x',
  'footprints', 'trending-up', 'zap', 'drafting-compass', 'sunrise', 'target', 'compass', 'calendar-days', 'layers', 'gem', 'circle-help', 'star',
  'ellipsis-vertical', 'pencil', 'copy', 'trash-2', 'download', 'upload', 'sun', 'monitor', 'languages',
];

const cache = new Map();

export async function loadIcons(base) {
  await Promise.all(NAMES.map(async (name) => {
    try {
      const res = await fetch(`${base}assets/icons/${name}.svg`);
      if (res.ok) cache.set(name, (await res.text()).trim());
    } catch { /* a missing icon simply renders nothing */ }
  }));
}

export function icon(name, extraClass = '') {
  const svg = cache.get(name);
  if (!svg) return '';
  return svg.replace('<svg', `<svg class="${esc(`icon ${extraClass}`.trim())}" aria-hidden="true" focusable="false"`);
}

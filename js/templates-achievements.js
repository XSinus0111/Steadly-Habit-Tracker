import { AREA_KEYS, EXPLORER_GOAL, MONTHLY_ACTIVE_DAYS, WEEKLY_GOAL_PERCENT, XP } from './gamification.js';
import { t } from './i18n.js';
import { count, esc } from './utils.js';
import { icon } from './icons.js';
import { dropdown } from './dropdown.js';

/* HTML builders for levels, XP and the Achievements screen. */

const pips = (n) => Array.from({ length: 5 }, (_, i) => `<span class="rarity__pip${i < n ? ' is-on' : ''}"></span>`).join('');

export const rarityTag = (v) => (v.hidden && !v.earned
  ? `<span class="rarity" data-rarity="unknown"><span class="rarity__label">${t('area.hidden')}</span></span>`
  : `<span class="rarity" data-rarity="${v.rarity}"><span class="rarity__pips" aria-hidden="true">${pips(v.rarityLevel)}</span><span class="rarity__label">${v.rarityLabel}</span></span>`);

const xpBar = (xp, key, label) => `
<div class="progress xp-bar" role="progressbar" aria-label="${esc(label)}" aria-valuemin="0" aria-valuemax="${xp.needed}" aria-valuenow="${xp.intoLevel}"
     style="--value: ${xp.percent}" data-anim-key="${key}" data-celebrate><div class="progress__fill"></div></div>`;

/** Compact level + XP line used inside the dashboard's Achievements card. */
export const levelStrip = (data) => {
  const xp = data.xp;
  return `
<div class="level-strip">
  <span class="level-badge level-badge--sm" aria-hidden="true">${icon('star')}</span>
  <div class="level-strip__main">
    <p class="level-strip__text text-label">Level ${count('strip-level', xp.level)} · ${count('strip-xp', xp.totalXp)} XP <span class="text-secondary">· ${count('strip-left', xp.remaining)} ${t('ach.toNext', { n: xp.level + 1 })}</span></p>
    ${xpBar(xp, 'xp-strip', t('ach.toNext', { n: xp.level + 1 }))}
  </div>
</div>`;
};

export const levelCard = (data) => {
  const xp = data.xp;
  return `
<section class="card level-card" aria-labelledby="level-title">
  <div class="level-badge" aria-hidden="true">${icon('star')}</div>
  <div class="level-card__main">
    <h2 class="text-h3" id="level-title">Level ${count('level', xp.level)}</h2>
    <p class="text-body text-secondary">${count('xp-total', xp.totalXp)} ${t('ach.xpTotal')}</p>
    ${xpBar(xp, 'xp-main', t('ach.toNext', { n: xp.level + 1 }))}
    <p class="text-caption text-secondary">${count('xp-left', xp.remaining)} ${t('ach.toNext', { n: xp.level + 1 })}</p>
  </div>
</section>`;
};

export const completionCard = (data) => {
  const pct = Math.round((data.unlocked / data.totalAchievements) * 100);
  return `
<section class="card level-card completion-card" aria-labelledby="completion-title">
  <div class="level-badge level-badge--plain" aria-hidden="true">${icon('trophy')}</div>
  <div class="level-card__main">
    <h2 class="text-h3" id="completion-title">${count('unlocked', data.unlocked)} ${t('ach.ofUnlocked', { m: data.totalAchievements })}</h2>
    <p class="text-body text-secondary">${count('completion', pct, '%')} ${t('ach.complete')}</p>
    <div class="progress" role="progressbar" aria-label="${esc(t('ach.statusUnlocked'))}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" style="--value: ${pct}" data-anim-key="completion" data-celebrate><div class="progress__fill"></div></div>
  </div>
</section>`;
};

export const xpRules = () => `
<details class="card xp-rules">
  <summary class="text-label">${t('xp.how')}</summary>
  <ul class="xp-rules__list text-caption text-secondary">
    <li><strong>+${XP.habit} XP</strong> ${t('xp.habit')}</li>
    <li><strong>+${XP.perfectDay} XP</strong> ${t('xp.perfect')}</li>
    <li><strong>+${XP.weeklyGoal} XP</strong> ${t('xp.weekly', { p: WEEKLY_GOAL_PERCENT })}</li>
    <li><strong>+${XP.achievement} XP</strong> ${t('xp.achievement')}</li>
    <li><strong>+${XP.monthlyMilestone} XP</strong> ${t('xp.monthly', { d: MONTHLY_ACTIVE_DAYS })}</li>
  </ul>
  <p class="text-caption text-secondary">${t('xp.noPenalty')}</p>
</details>`;

export function achievementCard(v) {
  const unknown = v.hidden && !v.earned;
  const title = unknown ? t('ach.hiddenTitle') : v.title;
  const desc = unknown ? t('ach.hiddenText') : v.description;
  const footer = v.earned
    ? `<span class="achv-card__note">${esc(t('ach.unlockedOn', { date: v.earnedLabel }))}</span>`
    : unknown
      ? `<span class="achv-card__note">${t('ach.locked')}</span>`
      : `<span class="progress" role="progressbar" aria-label="${esc(t('ach.progressAria', { title: v.title }))}" aria-valuemin="0" aria-valuemax="${v.goal}" aria-valuenow="${v.current}" aria-valuetext="${esc(t('hero.ofTotal', { c: v.current, t: v.goal }))}" style="--value: ${v.percent}" data-anim-key="achv-${v.code}"><span class="progress__fill"></span></span>
         <span class="achv-card__note">${v.current} / ${v.goal}</span>`;
  return `
<li>
  <button class="achv-card${v.earned ? '' : ' achv-card--locked'}${unknown ? ' achv-card--hidden' : ''}" type="button" data-achv="${v.code}" data-rarity="${unknown ? 'unknown' : v.rarity}">
    <span class="achv-badge" aria-hidden="true">${icon(unknown ? 'circle-help' : v.icon)}</span>
    <span class="achv-card__body">
      <span class="achv-card__title">${esc(title)}</span>
      <span class="achv-card__desc">${esc(desc)}</span>
      ${footer}
    </span>
    ${rarityTag(v)}
    <span class="sr-only">${v.earned ? t('ach.unlocked') : t('ach.locked')}</span>
  </button>
</li>`;
}

export const achievementGrid = (shown, total) => `
<ul class="achv-grid" data-region="achv-grid">
  ${shown.length ? shown.map(achievementCard).join('') : `<li class="achv-empty text-body text-secondary">${total ? t('ach.noneFound') : t('ach.none')}</li>`}
</ul>`;

export const achievementToolbar = (filter) => `
<div class="toolbar achv-toolbar">
  <div class="field toolbar__search">
    <label class="field__label sr-only" for="achv-search">${t('ach.search')}</label>
    <div class="search">
      ${icon('search', 'search__icon')}
      <input class="input search__input" id="achv-search" type="search" placeholder="${esc(t('ach.search'))}" autocomplete="off" value="${esc(filter.query)}" aria-describedby="achv-count">
      <button class="search__clear icon-btn icon-btn--ghost" type="button" aria-label="${t('common.clearSearch')}"${filter.query ? '' : ' hidden'}>${icon('x')}</button>
    </div>
  </div>
  <div class="field toolbar__filter">
    <label class="field__label sr-only" for="achv-status-trigger">${t('ach.status')}</label>
    ${dropdown({ id: 'achv-status', label: t('ach.status'), options: [['all', t('ach.statusAll')], ['unlocked', t('ach.statusUnlocked')], ['locked', t('ach.statusLocked')]], value: filter.status })}
  </div>
</div>
<div class="chips" role="group" aria-label="${t('common.category')}">
  ${['all', ...AREA_KEYS].map((key) => `<button class="chip" type="button" data-area="${key}" aria-pressed="${filter.area === key}">${key === 'all' ? t('common.all') : t(`area.${key}`)}</button>`).join('')}
</div>`;

export const achievementDialogShell = () => `
<dialog class="dialog dialog--achievement" id="achievement-dialog" aria-labelledby="achv-detail-title">
  <div class="dialog__form" data-achv-detail></div>
</dialog>`;

export function achievementDetail(v) {
  const unknown = v.hidden && !v.earned;
  const title = unknown ? t('ach.hiddenTitle') : v.title;
  const body = unknown ? t('ach.hiddenText') : v.description;
  return `
<header class="dialog__header">
  <span class="rarity-meta text-caption text-secondary">${esc(v.areaLabel)}</span>
  <button class="icon-btn icon-btn--ghost" type="button" data-close-dialog aria-label="${t('common.close')}">${icon('x')}</button>
</header>
<div class="achv-detail" data-rarity="${unknown ? 'unknown' : v.rarity}">
  <span class="achv-badge achv-badge--lg${v.earned ? ' is-unlocked' : ''}" aria-hidden="true">${icon(unknown ? 'circle-help' : v.icon)}</span>
  <h2 class="text-h2" id="achv-detail-title">${esc(title)}</h2>
  ${rarityTag(v)}
  <p class="text-body">${esc(body)}</p>
  ${!unknown && v.hint ? `<p class="text-caption text-secondary">${esc(v.hint)}</p>` : ''}
  ${v.earned
    ? `<p class="achv-detail__status text-label">${icon('circle-check')}${esc(t('ach.unlockedOn', { date: v.earnedLabel }))}</p>`
    : unknown
      ? `<p class="achv-detail__status text-label">${t('ach.locked')}</p>`
      : `<div class="achv-detail__progress"><div class="progress" role="progressbar" aria-label="${esc(t('ach.progressAria', { title: v.title }))}" aria-valuemin="0" aria-valuemax="${v.goal}" aria-valuenow="${v.current}" style="--value: ${v.percent}" data-anim-key="detail-${v.code}"><div class="progress__fill"></div></div><p class="text-caption text-secondary">${esc(t('hero.ofTotal', { c: v.current, t: v.goal }))} · ${esc(v.note)}</p></div>`}
  <p class="achv-detail__xp">${icon('zap')}<span>+${v.xp} XP</span><span class="text-caption text-secondary">${v.earned ? t('ach.rewardEarned') : t('ach.rewardReward')}</span></p>
</div>
<footer class="dialog__footer"><button class="btn btn--secondary" type="button" data-close-dialog>${t('common.close')}</button></footer>`;
}

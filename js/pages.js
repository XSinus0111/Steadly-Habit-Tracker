import { categories } from './store.js';
import { t, tn } from './i18n.js';
import { getPrefs } from './prefs.js';
import { esc } from './utils.js';
import { icon } from './icons.js';
import { dropdown } from './dropdown.js';
import { achievementGrid, achievementToolbar, completionCard, levelCard, xpRules } from './templates-achievements.js';
import { accountCard, appearanceCard, dataCard, profileCard, profileHeroCard, profileStats, settingsLinkCard } from './templates-settings.js';
import {
  achievementsSection, habitListRegion, habitRates, habitsSection, headerDesktop, headerMobile,
  heroProgress, monthActivity, pageHeader, statCard, streakCard, weekProgress,
} from './templates.js';

/** Habits matching the My Habits search + category filter. */
export const filterHabits = (habits, { query, category }) => {
  const q = query.trim().toLowerCase();
  return habits.filter((h) => (!q || h.name.toLowerCase().includes(q)) && (!category || h.category === category));
};

/** Achievements matching search, category chip and status. Hidden locked ones never match a search (no spoilers). */
export const filterAchievements = (views, { query, area, status }) => {
  const q = query.trim().toLowerCase();
  return views.filter((v) => {
    const revealed = v.earned || !v.hidden;
    if (q && !(revealed && (v.title.toLowerCase().includes(q) || v.description.toLowerCase().includes(q)))) return false;
    if (area !== 'all' && v.area !== area) return false;
    if (status === 'unlocked' && !v.earned) return false;
    if (status === 'locked' && v.earned) return false;
    return true;
  });
};

export const achievementCountText = (n) => tn('ach.found', n);

export const countText = (n) => tn('habit.found', n);

/** One entry per screen: the <main> content for that page. */
export const pages = {
  dashboard: {
    title: () => t('nav.dashboard'),
    view: (d, ctx) => `
<div class="dashboard section">
  ${headerMobile(d, ctx.base)}
  ${headerDesktop(d)}
  <section class="stat-grid desktop-only" aria-label="Summary">${d.stats.map(statCard).join('')}</section>
  ${heroProgress(d)}
  <div class="dashboard-layout">
    <div class="dashboard-layout__col dashboard-layout__col--primary">${habitsSection(d, ctx.base)}${achievementsSection(d, ctx.base)}</div>
    <div class="dashboard-layout__col dashboard-layout__col--secondary">${weekProgress(d, ctx.selectedDay, ctx.base, 'dashboard')}${streakCard(d)}${monthActivity(d, ctx.base)}</div>
  </div>
</div>`,
  },

  habits: {
    title: () => t('nav.habits'),
    view: (d, ctx) => {
      const shown = filterHabits(d.habits, ctx.filter);
      return `
<div class="dashboard section">
  ${pageHeader(t('nav.habits'), true)}
  <div class="toolbar">
    <div class="field toolbar__search">
      <label class="field__label sr-only" for="habit-search">${t('habit.search')}</label>
      <div class="search">
        ${icon('search', 'search__icon')}
        <input class="input search__input" id="habit-search" type="search" placeholder="${esc(t('habit.search'))}" autocomplete="off" value="${esc(ctx.filter.query)}" aria-describedby="habit-count">
        <button class="search__clear icon-btn icon-btn--ghost" type="button" aria-label="${t('common.clearSearch')}"${ctx.filter.query ? '' : ' hidden'}>${icon('x')}</button>
      </div>
    </div>
    <div class="field toolbar__filter">
      <label class="field__label sr-only" for="habit-category-filter-trigger">${t('common.category')}</label>
      ${dropdown({ id: 'habit-category-filter', label: t('common.category'), options: [['', t('habit.allHabits')], ...Object.entries(categories())], value: ctx.filter.category })}
    </div>
  </div>
  <p class="field__help" id="habit-count" aria-live="polite" data-result-count>${countText(shown.length)}</p>
  ${habitListRegion(d.habits, shown)}
</div>`;
    },
  },

  progress: {
    title: () => t('nav.progress'),
    view: (d, ctx) => `
<div class="dashboard section">
  ${pageHeader(t('nav.progress'))}
  <section class="stat-grid" aria-label="Summary">${statCard(d.stats[2])}${statCard(d.stats[3])}</section>
  <div class="dashboard-layout">
    <div class="dashboard-layout__col">${habitRates(d)}</div>
    <div class="dashboard-layout__col">${weekProgress(d, ctx.selectedDay, ctx.base, 'progress')}</div>
  </div>
</div>`,
  },

  calendar: {
    title: () => t('nav.calendar'),
    view: (d, ctx) => `<div class="dashboard section">${pageHeader(t('nav.calendar'))}${monthActivity(d, ctx.base, true, ctx.monthDir)}</div>`,
  },

  achievements: {
    title: () => t('nav.achievements'),
    view: (d, ctx) => {
      const shown = filterAchievements(d.achievementViews, ctx.achv);
      return `
<div class="dashboard section">
  ${pageHeader(t('nav.achievements'))}
  <div class="achv-top">${levelCard(d)}${completionCard(d)}</div>
  ${xpRules()}
  ${achievementToolbar(ctx.achv)}
  <p class="field__help" id="achv-count" aria-live="polite" data-result-count>${achievementCountText(shown.length)}</p>
  ${achievementGrid(shown, d.achievementViews.length)}
</div>`;
    },
  },

  profile: {
    title: () => t('nav.profile'),
    view: (d, ctx) => `
<div class="dashboard section">
  ${pageHeader(t('profile.title'))}
  ${profileHeroCard(d)}
  ${profileStats(d)}
  <div class="dashboard-layout">
    <div class="dashboard-layout__col">${profileCard(d)}${accountCard(d.auth)}</div>
    <div class="dashboard-layout__col">${settingsLinkCard(ctx.base)}</div>
  </div>
</div>`,
  },

  settings: {
    title: () => t('nav.settings'),
    view: (d) => `
<div class="dashboard section">
  ${pageHeader(t('settings.title'))}
  <div class="dashboard-layout">
    <div class="dashboard-layout__col">${appearanceCard(getPrefs())}</div>
    <div class="dashboard-layout__col">${dataCard(d)}</div>
  </div>
</div>`,
  },
};

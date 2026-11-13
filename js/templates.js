import { categories, habitIcons } from './store.js';
import { t, tn } from './i18n.js';
import { count, esc } from './utils.js';
import { icon } from './icons.js';
import { dropdown } from './dropdown.js';
import { levelStrip } from './templates-achievements.js';

/* HTML builders. Class names match css/components.css, css/dashboard.css and css/responsive.css.
   Every user-supplied string goes through esc(). */

const url = (base, path) => `${base}${path}`;

export const brand = (base) => `
<a class="brand" href="${url(base, 'pages/dashboard.html')}">
  <span class="brand__mark">${icon('sprout')}</span>
  <span class="wordmark">steadily</span>
</a>`;

export function sidebar(data, active, base) {
  const items = [
    ['dashboard', t('nav.dashboard'), 'layout-dashboard', 'pages/dashboard.html'],
    ['habits', t('nav.habits'), 'list-checks', 'pages/habits.html'],
    ['progress', t('nav.progress'), 'chart-no-axes-combined', 'pages/progress.html'],
    ['calendar', t('nav.calendar'), 'calendar', 'pages/calendar.html'],
    ['achievements', t('nav.achievements'), 'award', 'pages/achievements.html'],
  ];
  return `
<aside class="sidebar" aria-label="${t('nav.primary')}">
  <div class="sidebar__brand">${brand(base)}</div>
  <nav class="sidebar__nav" aria-label="${t('nav.workspace')}">
    <p class="sidebar__section-label">${t('nav.workspace')}</p>
    <ul class="sidebar__list">
      ${items.map(([key, label, ic, path]) => `
      <li><a class="nav-item" data-nav="${key}" href="${url(base, path)}"${key === active ? ' aria-current="page"' : ''}>
        ${icon(ic)}<span>${label}</span><span class="nav-item__dot" aria-hidden="true"></span></a></li>`).join('')}
    </ul>
  </nav>
  <div class="sidebar__footer">
    <div class="motto">
      ${icon('sprout', 'motto__icon')}
      <p class="motto__title">${esc(data.motto[0])}</p>
      <p class="motto__text">${esc(data.motto[1])}</p>
    </div>
    <a class="nav-item" data-nav="settings" href="${url(base, 'pages/settings.html')}"${active === 'settings' ? ' aria-current="page"' : ''}>${icon('settings')}<span>${t('nav.settings')}</span><span class="nav-item__dot" aria-hidden="true"></span></a>
    <a class="account" data-nav="profile" href="${url(base, 'pages/profile.html')}"${active === 'profile' ? ' aria-current="page"' : ''} aria-label="${esc(t('nav.accountProfile', { name: data.user.name }))}">
      <span class="avatar" aria-hidden="true">${esc(data.user.initials)}</span>
      <div class="account__text">
        <p class="account__name">${esc(data.user.name)}</p>
        <p class="account__type">${esc(data.user.account)}</p>
      </div>
      ${icon('chevrons-up-down', 'account__chevron')}
    </a>
  </div>
</aside>`;
}

export function bottomNav(active, base) {
  const items = [
    ['dashboard', t('nav.home'), 'house', 'pages/dashboard.html'],
    ['habits', t('nav.habitsShort'), 'list-checks', 'pages/habits.html'],
    ['progress', t('nav.progress'), 'chart-no-axes-combined', 'pages/progress.html'],
    ['calendar', t('nav.calendar'), 'calendar', 'pages/calendar.html'],
    ['profile', t('nav.profile'), 'circle-user-round', 'pages/profile.html'],
  ];
  return `
<nav class="bottom-nav" aria-label="${t('nav.primary')}">
  ${items.map(([key, label, ic, path]) => `
  <a class="nav-item"${path ? ` data-nav="${key}"` : ''} href="${path ? url(base, path) : '#'}"${key === active ? ' aria-current="page"' : ''}${path ? '' : ' aria-disabled="true"'}>
    ${icon(ic)}<span>${label}</span></a>`).join('')}
</nav>`;
}

export const pageHeader = (title, addHabit = false) => `
<header class="page-header page-header--simple">
  <h1 class="page-title">${esc(title)}</h1>
  ${addHabit ? `<button class="btn btn--primary" type="button" data-open-add-habit>${icon('plus')}${t('habit.add')}</button>` : ''}
</header>`;

export const notificationsBell = (data) => `
<div class="popover popover--right" data-popover>
  <button class="icon-btn" type="button" data-popover-trigger data-notif-bell aria-haspopup="true" aria-expanded="false" aria-label="${t('notif.title')}${data.unread ? t('notif.bellNew', { n: data.unread }) : ''}">
    ${icon('bell')}${data.unread ? '<span class="icon-btn__dot" aria-hidden="true" data-notif-dot></span>' : ''}
  </button>
  <div class="popover__panel notif-panel" role="group" aria-label="${t('notif.title')}">
    <div class="notif-panel__head">
      <p class="text-label">${t('notif.title')}</p>
      ${data.notifications.length ? `<button class="link-action" type="button" data-clear-notifications>${t('notif.clear')}</button>` : ''}
    </div>
    ${data.notifications.length ? `<ul class="notif-list">${data.notifications.map((n) => `
      <li class="notif${n.read ? '' : ' is-unread'}">
        <span class="notif__icon" aria-hidden="true">${icon(n.kind === 'level' ? 'star' : 'trophy')}</span>
        <div class="notif__body"><p class="notif__title">${esc(n.title)}</p><p class="notif__text">${esc(n.text)}</p></div>
        <span class="notif__time">${esc(n.when)}</span>
      </li>`).join('')}</ul>` : `<p class="notif-empty text-caption text-secondary">${t('notif.empty')}</p>`}
  </div>
</div>`;

export const headerDesktop = (data) => `
<header class="page-header desktop-only">
  <div class="page-header__text">
    <h1 class="page-title">${esc(data.greeting)}, ${esc(data.user.firstName)}</h1>
    <p class="text-body text-secondary">${esc(data.subtitle)}</p>
  </div>
  <div class="page-header__actions">
    <p class="page-header__date text-label text-secondary">${icon('calendar')}${esc(data.dateLabel)}</p>
    ${notificationsBell(data)}
  </div>
</header>`;

export const headerMobile = (data, base) => `
<header class="mobile-header mobile-only">
  <div class="mobile-header__top">
    ${brand(base)}
    ${notificationsBell(data)}
  </div>
  <div class="mobile-header__greeting">
    <div>
      <p class="text-label text-secondary">${esc(data.dateLabel)}</p>
      <h1 class="page-title">${esc(data.greeting)}, ${esc(data.user.firstName)}</h1>
    </div>
    <span class="avatar" role="img" aria-label="${esc(data.user.name)}">${esc(data.user.initials)}</span>
  </div>
</header>`;

export const statCard = (s) => `
<article class="card stat-card">
  <header class="stat-card__head">
    <h3 class="stat-card__label">${esc(s.label)}</h3>
    ${icon(s.icon, 'stat-card__icon')}
  </header>
  <p class="stat-card__value${s.positive ? ' stat-card__value--positive' : ''}">
    <span class="stat-card__number">${(() => { const m = /^(\d+)(.*)$/.exec(s.value); return m ? count(`stat-${s.label}`, Number(m[1]), m[2]) : esc(s.value); })()}</span>
    ${s.unit ? `<span class="stat-card__unit">${esc(s.unit)}</span>` : ''}
    ${s.badge ? `<span class="badge${s.badge.startsWith('↑') ? ' badge--positive' : ''}">${esc(s.badge)}</span>` : ''}
  </p>
  <p class="stat-card__note">${esc(s.note)}</p>
</article>`;

export function heroProgress(data) {
  const radius = 46;                                   // (100 - 8 stroke) / 2
  return `
<section class="hero-card mobile-only" aria-labelledby="hero-title">
  <div class="hero-card__main">
    <div>
      <h2 class="hero-card__title text-label" id="hero-title">${t('hero.title')}</h2>
      <p class="hero-card__count">${t('hero.ofTotal', { c: count('hero-completed', data.completed), t: data.total })}</p>
      <p class="text-label">${t('hero.habitsCompleted')}</p>
    </div>
    <div class="ring" role="img" aria-label="${t('hero.percentAria', { p: data.percent })}" style="--value: ${data.percent}" data-anim-key="ring" data-celebrate>
      <svg class="ring__svg" viewBox="0 0 100 100" aria-hidden="true">
        <circle class="ring__track" cx="50" cy="50" r="${radius}"/>
        <circle class="ring__fill" cx="50" cy="50" r="${radius}" pathLength="100"/>
      </svg>
      <p class="ring__label"><span class="ring__value">${count('ring-percent', data.percent, '%')}</span><span class="text-caption">${t('hero.complete')}</span></p>
    </div>
  </div>
  <p class="hero-card__message text-label">${icon('sparkles')}${esc(data.heroMessage)}</p>
</section>`;
}

const menuItem = (icon_, label, attrs, extra = '') => `<li role="none"><button class="menu__item${extra}" role="menuitem" type="button" ${attrs}>${icon(icon_)}<span>${label}</span></button></li>`;

const habitMenu = (h) => `
<div class="popover popover--right habit__menu" data-popover>
  <button class="icon-btn icon-btn--ghost" type="button" data-popover-trigger aria-haspopup="menu" aria-expanded="false" aria-label="${esc(t('habit.options', { name: h.name }))}">${icon('ellipsis-vertical')}</button>
  <ul class="popover__panel menu" role="menu" aria-label="${esc(t('habit.options', { name: h.name }))}">
    ${menuItem('pencil', t('habit.menuEdit'), `data-habit-action="edit" data-habit-id="${h.id}"`)}
    ${menuItem('copy', t('habit.menuDuplicate'), `data-habit-action="duplicate" data-habit-id="${h.id}"`)}
    ${menuItem('trash-2', t('habit.menuDelete'), `data-habit-action="delete" data-habit-id="${h.id}"`, ' menu__item--danger')}
  </ul>
</div>`;

export const habitItem = (h) => {
  const state = h.done ? t('habit.stateDone') : t('habit.stateTodo');
  return `
<li class="habit${h.done ? ' habit--done' : ''}" data-category="${esc(h.category)}">
  <span class="habit__symbol">${icon(h.icon)}</span>
  <div class="habit__body">
    <p class="habit__name">${esc(h.name)}</p>
    <p class="habit__meta">${esc(h.meta)}</p>
  </div>
  ${habitMenu(h)}
  <button class="habit__action" type="button" data-habit-id="${h.id}" aria-pressed="${h.done}" aria-label="${esc(h.name)}: ${state}">
    <span class="habit__check">${icon('check')}</span>
  </button>
</li>`;
};

export const habitsSection = (data, base) => `
<section class="habits" aria-labelledby="habits-title">
  <header class="habits__header">
    <h2 class="text-h3" id="habits-title">${t('habit.today')}</h2>
    <span class="badge desktop-only">${data.total}</span>
    <button class="btn btn--secondary habits__add mobile-only" type="button" data-open-add-habit>${icon('plus')}${t('habit.add')}</button>
    <button class="btn btn--primary habits__add desktop-only" type="button" data-open-add-habit>${icon('plus')}${t('habit.add')}</button>
  </header>

  <div class="habits__summary desktop-only">
    <p class="habits__summary-row text-label"><span>${t('habit.completedOf', { c: data.completed, t: data.total })}</span>${count('day-percent', data.percent, '%')}</p>
    <div class="progress progress--on-accent" role="progressbar" aria-label="${t('habit.completedAria')}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${data.percent}" style="--value: ${data.percent}" data-anim-key="day-progress" data-celebrate>
      <div class="progress__fill"></div>
    </div>
  </div>

  <div class="habits__panel">
    ${data.habits.length ? `<ul class="habits__list">${data.habits.map(habitItem).join('')}</ul>` : `<p class="habits__empty text-body text-secondary">${t('common.noneYet')}</p>`}
    <footer class="habits__footer desktop-only">
      <p class="text-caption text-secondary habits__note">${icon('rotate-ccw')}${t('habit.freshStart')}</p>
      <a class="link-action" href="${base}pages/habits.html">${t('habit.allHabits')} ${icon('arrow-right')}</a>
    </footer>
  </div>
</section>`;

export const weekProgress = (data, selected = '', base = '', current = '') => {
  const week = data.week;
  return `
<section class="card week" aria-labelledby="week-title">
  <header class="week__header">
    <h2 class="text-h3 week__title" id="week-title">${t('week.title')}</h2>
    <div class="popover popover--right week__more desktop-only" data-popover>
      <button class="icon-btn icon-btn--ghost" type="button" data-popover-trigger aria-haspopup="menu" aria-expanded="false" aria-label="${t('week.more')}">${icon('ellipsis')}</button>
      <ul class="popover__panel menu" role="menu" aria-label="${t('week.options')}">
        ${current === 'progress' ? '' : `<li role="none"><a class="menu__item" role="menuitem" href="${base}pages/progress.html">${icon('chart-no-axes-combined')}<span>${t('week.viewProgress')}</span></a></li>`}
        <li role="none"><a class="menu__item" role="menuitem" href="${base}pages/calendar.html">${icon('calendar')}<span>${t('week.viewCalendar')}</span></a></li>
      </ul>
    </div>
    <p class="text-caption text-secondary week__range">${esc(week.range)}<span class="mobile-only">${t('week.todaySoFar')}</span></p>
    <p class="week__average text-label">${count('week-average', week.average, '%')} <span class="text-secondary week__average-label">${t('week.avg')}</span></p>
  </header>
  <ol class="week-chart">
    ${week.days.map((d) => `
    <li class="week-chart__day${d.today ? ' week-chart__day--today' : ''}${d.key === selected ? ' is-selected' : ''}"${d.today ? ' aria-current="date"' : ''}>
      <span class="week-chart__value tabular">${d.value}%</span>
      <button class="week-chart__hit" type="button" data-day="${d.key}" aria-pressed="${d.key === selected}" aria-label="${esc(t('week.barAria', { day: d.full, v: d.value, d: d.done, t: d.total }))}">
        <span class="week-chart__track" style="--value: ${d.value}" data-anim-key="bar-${d.key}"><span class="week-chart__fill"></span></span>
      </button>
      <span class="chart-tip" role="presentation"><strong>${esc(d.full)}</strong>${esc(t('week.tip', { d: d.done, t: d.total, v: d.value }))}</span>
      <span class="week-chart__label">${esc(d.label)}</span>
      <span class="week-chart__date desktop-only">${esc(d.date)}</span>
      ${d.today ? '<span class="week-chart__today-dot mobile-only" aria-hidden="true"></span>' : ''}
    </li>`).join('')}
  </ol>
  <p class="week__legend text-caption text-secondary desktop-only"><span class="week__legend-dot" aria-hidden="true"></span>${t('week.legend')}</p>
</section>`;
};

export const monthActivity = (data, base, standalone = false, direction = '') => {
  const m = data.month;
  const nav = `${base}pages/calendar.html`;
  return `
<section class="card month${standalone ? ' month--page' : ' desktop-only'}" aria-labelledby="month-title">
  <h2 class="text-h3" id="month-title">${t('month.title')}</h2>
  <div class="month__nav">
    <p class="text-body">${esc(m.label)}</p>
    <div class="cluster" style="--cluster-gap: 0">
      <a class="icon-btn icon-btn--ghost" href="${nav}?month=${m.prev}" aria-label="${t('month.prev')}">${icon('chevron-left')}</a>
      <a class="icon-btn icon-btn--ghost" href="${nav}?month=${m.next}" aria-label="${t('month.next')}">${icon('chevron-right')}</a>
    </div>
  </div>
  <div class="calendar" role="group" aria-label="${esc(m.label)}">
    <ul class="calendar__weekdays text-caption text-secondary" aria-hidden="true">${t('month.weekdays').split(',').map((d) => `<li>${d}</li>`).join('')}</ul>
    <ol class="calendar__grid${direction ? ` calendar__grid--${direction}` : ''}" style="--start: ${m.startColumn}">
      ${m.cells.map((c, i) => {
        const cls = c.state === 'today' ? 'calendar__cell--today' : c.state === 'future' ? 'calendar__cell--future' : `calendar__cell--level-${c.level}`;
        return `<li class="calendar__cell ${cls}" style="--n: ${i}"${c.state === 'today' ? ' aria-current="date"' : ''}>${c.day}${c.state === 'today' ? '<span class="calendar__today-dot" aria-hidden="true"></span>' : ''}</li>`;
      }).join('')}
    </ol>
  </div>
  <div class="calendar__legend text-caption text-secondary">
    <span class="calendar__scale"><span>${t('month.less')}</span>${[0, 1, 2, 3, 4].map((i) => `<span class="calendar__swatch calendar__swatch--level-${i}"></span>`).join('')}<span>${t('month.more')}</span></span>
    <span class="calendar__scale"><span class="calendar__swatch calendar__swatch--future"></span><span>${t('month.future')}</span></span>
  </div>
</section>`;
};

export const streakCard = (data) => `
<section class="streak-card mobile-only" aria-label="${t('streak.label')}">
  <span class="streak-card__icon">${icon('flame')}</span>
  <div>
    <p class="text-label text-secondary">${t('streak.label')}</p>
    <p class="streak-card__headline">${esc(data.streak.headline)}</p>
    ${data.streak.note ? `<p class="text-caption text-secondary">${esc(data.streak.note)}</p>` : ''}
  </div>
</section>`;

const achievementItem = (item, showLocked) => {
  const pct = item.earned ? 0 : Math.round((item.current / item.goal) * 100);
  return `
<li class="achievement${item.earned ? ' achievement--earned' : ` achievement--locked${showLocked ? '' : ' desktop-only'}`}">
  <div class="achievement__top">
    <span class="achievement__icon">${icon(item.icon)}</span>
    ${item.earned ? icon('circle-check', 'achievement__earned-mark') : ''}
  </div>
  <p class="achievement__title">${esc(item.title)}</p>
  <p class="achievement__note">${esc(item.note)}</p>
  ${item.earned ? '' : `<div class="progress" role="progressbar" aria-label="${esc(t('ach.progressAria', { title: item.title }))}" aria-valuemin="0" aria-valuemax="${item.goal}" aria-valuenow="${item.current}" aria-valuetext="${esc(t('hero.ofTotal', { c: item.current, t: item.goal }))}" style="--value: ${pct}" data-anim-key="ach-${esc(item.code ?? item.title)}"><div class="progress__fill"></div></div>`}
</li>`;
};

export const achievementsSection = (data, base, showAll = false) => {
  const list = showAll ? data.achievements : data.achievements.slice(0, 3);
  return `
<section class="achievements" aria-labelledby="ach-title">
  <header class="achievements__header">
    <h2 class="text-h3${showAll ? ' sr-only' : ''}" id="ach-title">${t('ach.title')}</h2>
    ${showAll ? '' : `<a class="link-action" href="${base}pages/achievements.html">${t('ach.viewAll')} ${icon('arrow-right', 'desktop-only')}</a>`}
  </header>
  ${showAll ? '' : levelStrip(data)}
  <ul class="achievements__grid">${list.map((a) => achievementItem(a, showAll)).join('')}</ul>
</section>`;
};

export const habitRates = (data) => `
<section class="card habit-rates" aria-labelledby="rates-title">
  <h2 class="text-h3" id="rates-title">${t('rates.title')}</h2>
  <p class="text-caption text-secondary">${t('rates.last30')}</p>
  ${data.habits.length ? `<ul class="habit-rates__list">${data.habits.map((h) => {
    const rate = data.rates[h.id] ?? 0;
    return `<li class="rate">
      <span class="habit__symbol">${icon(h.icon)}</span>
      <div class="rate__body">
        <p class="rate__head"><span class="habit__name">${esc(h.name)}</span><span class="rate__value text-label tabular">${rate}%</span></p>
        <div class="progress" role="progressbar" aria-label="${esc(t('rates.aria', { name: h.name }))}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${rate}" style="--value: ${rate}" data-anim-key="rate-${h.id}"><div class="progress__fill"></div></div>
      </div></li>`;
  }).join('')}</ul>` : `<p class="habits__empty text-body text-secondary">${t('common.noneYet')}</p>`}
</section>`;

export function habitListRegion(habits, filtered) {
  const body = filtered.length
    ? `<ul class="habits__list">${filtered.map(habitItem).join('')}</ul>`
    : `<p class="habits__empty text-body text-secondary">${habits.length ? t('habit.noneFound') : t('common.noneYet')}</p>`;
  return `<div class="card habit-list" data-region="habit-list">${body}</div>`;
}

export const addHabitDialog = () => `
<dialog class="dialog" id="add-habit-dialog" aria-labelledby="add-habit-title">
  <form class="dialog__form" id="add-habit-form" novalidate>
    <header class="dialog__header">
      <h2 class="text-h3" id="add-habit-title" data-form-title>${t('habit.add')}</h2>
      <button class="icon-btn icon-btn--ghost" type="button" data-close-dialog aria-label="${t('common.close')}">${icon('x')}</button>
    </header>
    <div class="field">
      <label class="field__label" for="habit-name">${t('form.name')}</label>
      <input class="input" id="habit-name" name="name" type="text" maxlength="80" autocomplete="off" placeholder="${esc(t('form.namePlaceholder'))}" aria-describedby="habit-name-msg">
      <p class="field__help" id="habit-name-msg" data-help="${esc(t('form.nameHelp'))}">${t('form.nameHelp')}</p>
    </div>
    <div class="field">
      <label class="field__label" for="habit-category-trigger">${t('common.category')}</label>
      ${dropdown({ id: 'habit-category', name: 'category', label: t('common.category'), options: Object.entries(categories()), value: 'health' })}
    </div>
    <div class="dialog__row">
      <div class="field">
        <label class="field__label" for="habit-detail">${t('form.target')}</label>
        <input class="input" id="habit-detail" name="detail" type="text" maxlength="40" autocomplete="off" placeholder="${esc(t('form.targetPlaceholder'))}" aria-describedby="habit-detail-msg">
        <p class="field__help" id="habit-detail-msg" data-help="${t('common.optional')}">${t('common.optional')}</p>
      </div>
      <div class="field">
        <label class="field__label" for="habit-time">${t('form.time')}</label>
        <input class="input" id="habit-time" name="time" type="time" aria-describedby="habit-time-msg">
        <p class="field__help" id="habit-time-msg" data-help="${t('common.optional')}">${t('common.optional')}</p>
      </div>
    </div>
    <div class="field">
      <label class="field__label" for="habit-icon-trigger">${t('form.icon')}</label>
      ${dropdown({ id: 'habit-icon', name: 'icon', label: t('form.icon'), options: Object.entries(habitIcons()), value: 'dumbbell' })}
    </div>
    <p class="field__error" id="add-habit-error" role="alert" hidden></p>
    <footer class="dialog__footer">
      <button class="btn btn--ghost" type="button" data-close-dialog>${t('common.cancel')}</button>
      <button class="btn btn--primary" type="submit" data-form-submit>${t('habit.save')}</button>
    </footer>
  </form>
</dialog>`;

export const confirmDialog = () => `
<dialog class="dialog dialog--confirm" id="confirm-dialog" aria-labelledby="confirm-title" aria-describedby="confirm-text">
  <div class="dialog__form">
    <h2 class="text-h3" id="confirm-title"></h2>
    <p class="text-body text-secondary" id="confirm-text"></p>
    <footer class="dialog__footer">
      <button class="btn btn--ghost" type="button" data-close-dialog>${t('common.cancel')}</button>
      <button class="btn btn--primary" type="button" data-confirm-yes></button>
    </footer>
  </div>
</dialog>`;

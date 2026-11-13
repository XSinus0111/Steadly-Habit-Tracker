import { buildData } from './data.js';
import { initDropdowns, syncDropdowns } from './dropdown.js';
import { t } from './i18n.js';
import { applyProgress, habitXp } from './gamification.js';
import { loadIcons } from './icons.js';
import { closeDialog, markJustChecked, play, snapshot, xpPop } from './motion.js';
import { createNotifier } from './notifications.js';
import { loadPrefs, setLang, setTheme } from './prefs.js';
import { initPopovers } from './popover.js';
import { achievementCountText, countText, filterAchievements, filterHabits, pages } from './pages.js';
import {
  addNotifications, clearNotifications, createHabit, deleteHabit, duplicateHabit, exportState, getState, importState, isBackup, load,
  deleteAccount, getAuth, loginAccount, logoutAccount, markNotificationsRead, registerAccount, reset, save, toggleHabit, updateHabit, updateProfile,
} from './store.js';
import { addHabitDialog, bottomNav, confirmDialog, habitListRegion, sidebar } from './templates.js';
import { achievementDetail, achievementDialogShell, achievementGrid } from './templates-achievements.js';
import { authDialog, authGate } from './templates-settings.js';
import { startOfToday, toKey } from './utils.js';

/* One document for the whole app. Each .html file is only an entry point: the page you land on decides the
   first route, then links are handled here without reloading, so the shell (sidebar, bottom nav, dialogs) never goes away. */
let page = document.body.dataset.page;
const root = new URL(document.body.dataset.base || './', location.href).pathname;      // app root, e.g. "/" or "/habit-tracker/"
const ROUTES = { login: 'index.html', dashboard: 'pages/dashboard.html', habits: 'pages/habits.html', progress: 'pages/progress.html', calendar: 'pages/calendar.html', achievements: 'pages/achievements.html', settings: 'pages/settings.html', profile: 'pages/profile.html' };
const app = document.getElementById('app');
const ctx = {
  base: root,
  filter: { query: '', category: '' },                       // My Habits
  achv: { query: '', area: 'all', status: 'all' },           // Achievements
  month: new URLSearchParams(location.search).get('month'),  // Calendar
  monthDir: '',
  selectedDay: '',                                           // weekly chart
};

let renderedDay = '';
let lastData = null;
let hasRendered = false;
let notifier = null;

/** Which route a URL path belongs to, or null if it is not one of ours. */
function routeFor(pathname) {
  if (!pathname.startsWith(root)) return null;
  const rel = pathname.slice(root.length);
  const file = rel === '' || rel.endsWith('/') ? 'index.html' : rel;
  return Object.keys(ROUTES).find((key) => ROUTES[key] === file) ?? null;
}

/** The entrance animation is for arriving at the app, not for moving around in it. */
const firstVisit = (() => {
  try { return !sessionStorage.getItem('steadily:entered'); } catch { return false; }
})();

const announce = (message) => {
  const region = document.getElementById('app-status');
  if (region) region.textContent = message;
};

/** Build the persistent shell once. It is never torn down afterwards. */
function mountShell(data) {
  app.innerHTML = `
    <a class="skip-link" href="#main">${t('nav.skip')}</a>
    <div class="app-shell">
      ${sidebar(data, page, root)}
      <main class="app-main" id="main" tabindex="-1"></main>
      ${bottomNav(page, root)}
    </div>
    ${addHabitDialog()}
    ${achievementDialogShell()}
    ${confirmDialog()}
    ${authDialog()}
    <p class="sr-only" id="app-status" role="status"></p>`;
}

function mountAuthGate(mode = 'login') {
  app.innerHTML = authGate(mode);
  document.getElementById(mode === 'register' ? 'auth-name' : 'auth-email')?.focus();
}

function syncNav() {
  app.querySelectorAll('[data-nav]').forEach((link) => {
    if (link.dataset.nav === page) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
}

/**
 * Render the current route into <main>. Everything outside <main> stays exactly as it is.
 * The new content is built first and swapped in one step, so there is never an empty screen.
 */
function render(focusSelector, { route = false } = {}) {
  const today = startOfToday();
  renderedDay = toKey(today);

  const data = buildData(getState(), ctx.month, today);
  lastData = data;
  const definition = pages[page] ?? pages.dashboard;
  document.title = `${definition.title()} · Steadily`;

  const main = document.getElementById('main');
  const previous = hasRendered && !route ? snapshot(main) : { bars: new Map(), counts: new Map() };
  main.innerHTML = definition.view(data, ctx);
  syncNav();

  play(main, previous, { entering: !hasRendered && firstVisit, instant: route });
  hasRendered = true;
  ctx.monthDir = '';
  if (focusSelector) app.querySelector(focusSelector)?.focus();
}

/** Move to another route without reloading. */
function navigate(key, url, { push = true } = {}) {
  const sameMonthPage = key === 'calendar' && page === 'calendar';
  const nextMonth = url.searchParams.get('month');
  if (sameMonthPage) ctx.monthDir = nextMonth > (ctx.month ?? toKey(startOfToday()).slice(0, 7)) ? 'next' : 'prev';
  page = key;
  ctx.month = nextMonth;
  if (push) history.pushState(null, '', url);
  render(null, { route: !sameMonthPage });
  if (!sameMonthPage) {
    window.scrollTo(0, 0);
    document.getElementById('main').focus({ preventScroll: true });
    announce(document.title);
  }
}

/** Re-run XP / achievement rules after a change and show any celebrations. */
function progress() {
  const events = applyProgress(getState(), startOfToday());
  addNotifications(events.map((e) => (e.type === 'achievement'
    ? { id: e.id, kind: 'achievement', code: e.code }
    : { id: e.id, kind: 'level', level: e.level })));
  save();
  return events;
}

/** The sidebar lives outside <main>, so refresh it when the profile or all data changes. */
function updateSidebar() {
  document.querySelector('.sidebar').outerHTML = sidebar(lastData, page, root);
}

/** Ask before anything destructive. Resolves true only if the user confirms. */
function askConfirm({ title, message, confirmLabel, danger = false }) {
  const dialog = document.getElementById('confirm-dialog');
  dialog.querySelector('#confirm-title').textContent = title;
  dialog.querySelector('#confirm-text').textContent = message;
  const yes = dialog.querySelector('[data-confirm-yes]');
  yes.textContent = confirmLabel;
  yes.className = `btn ${danger ? 'btn--danger' : 'btn--primary'}`;
  delete dialog.dataset.result;
  dialog.showModal();
  dialog.querySelector('[data-close-dialog]').focus();          // the safe choice is focused first
  return new Promise((resolve) => dialog.addEventListener('close', () => resolve(dialog.dataset.result === 'yes'), { once: true }));
}

function showMessage(id, text, isError = false) {
  const box = document.getElementById(id);
  if (!box) return;
  box.textContent = text;
  box.className = `${isError ? 'field__error' : 'field__help'} settings-message`;
  box.hidden = false;
}

function openAuth(mode) {
  const dialog = document.getElementById('auth-dialog');
  const form = dialog.querySelector('form');
  form.reset();
  form.dataset.mode = mode;
  dialog.querySelector('#auth-title').textContent = t(mode === 'register' ? 'auth.registerTitle' : 'auth.loginTitle');
  dialog.querySelector('[data-auth-submit]').textContent = t(mode === 'register' ? 'auth.register' : 'auth.login');
  dialog.querySelector('[data-auth-name]').hidden = mode !== 'register';
  dialog.querySelector('#auth-password').autocomplete = mode === 'register' ? 'new-password' : 'current-password';
  dialog.querySelector('#auth-password-help').hidden = mode !== 'register';
  dialog.querySelector('#auth-error').hidden = true;
  dialog.showModal();
  form.querySelector(mode === 'register' ? '[name="name"]' : '[name="email"]').focus();
}

/** After data was replaced (import / reset): rebuild everything that depends on it. */
function afterDataReplaced() {
  applyProgress(getState(), startOfToday(), { silent: true });
  save();
  ctx.filter = { query: '', category: '' };
  ctx.achv = { query: '', area: 'all', status: 'all' };
  render();
  updateSidebar();
}

/* ---------- Add Habit dialog ---------- */
const FIELDS = ['name', 'detail', 'time'];

function clearFormErrors(form) {
  const box = form.querySelector('#add-habit-error');
  box.hidden = true;
  box.textContent = '';
  FIELDS.forEach((field) => {
    form.querySelector(`[name="${field}"]`).removeAttribute('aria-invalid');
    const help = form.querySelector(`#habit-${field}-msg`);
    help.textContent = help.dataset.help;
    help.className = 'field__help';
  });
}

function showFieldError(form, field, message) {
  const input = form.querySelector(`[name="${field}"]`);
  const help = form.querySelector(`#habit-${field}-msg`);
  if (!input || !help) {                        // category / icon have no inline message
    const box = form.querySelector('#add-habit-error');
    box.textContent = message;
    box.hidden = false;
    return null;
  }
  input.setAttribute('aria-invalid', 'true');
  help.textContent = message;
  help.className = 'field__error';
  return input;
}

/** The same dialog adds a habit (no argument) or edits one (pass the habit). */
function openHabitForm(habit = null) {
  const dialog = document.getElementById('add-habit-dialog');
  const form = dialog.querySelector('form');
  form.reset();
  delete form.dataset.editing;
  dialog.querySelector('[data-form-title]').textContent = habit ? t('habit.editTitle') : t('habit.add');
  dialog.querySelector('[data-form-submit]').textContent = habit ? t('habit.saveChanges') : t('habit.save');
  if (habit) {
    form.dataset.editing = String(habit.id);
    form.querySelector('[name="name"]').value = habit.name;
    form.querySelector('[name="detail"]').value = habit.detail;
    form.querySelector('[name="time"]').value = habit.time;
    form.querySelector('[name="category"]').value = habit.category;
    form.querySelector('[name="icon"]').value = habit.icon;
  }
  syncDropdowns(form);
  clearFormErrors(form);
  dialog.showModal();
  form.querySelector('[name="name"]').focus();
}

async function handleHabitAction(action, id) {
  const habit = lastData.habits.find((h) => h.id === id);
  if (!habit) return;

  if (action === 'edit') {
    openHabitForm(habit);
  } else if (action === 'duplicate') {
    const copyId = duplicateHabit(id);
    if (copyId === null) return;
    const events = progress();
    render(`.habit__action[data-habit-id="${copyId}"]`);
    announce(t('habit.duplicated', { name: habit.name }));
    notifier.enqueue(events);
  } else if (action === 'delete') {
    const ok = await askConfirm({
      title: t('confirm.deleteTitle'),
      message: t('confirm.deleteText', { name: habit.name }),
      confirmLabel: t('confirm.deleteYes'),
      danger: true,
    });
    if (!ok) return;
    deleteHabit(id);
    progress();
    render();
    announce(t('habit.deleted'));
  }
}

function openAchievement(code) {
  const view = lastData.achievementViews.find((v) => v.code === code);
  if (!view) return;
  const dialog = document.getElementById('achievement-dialog');
  const body = dialog.querySelector('[data-achv-detail]');
  body.innerHTML = achievementDetail(view);
  dialog.showModal();
  play(body, { bars: new Map(), counts: new Map() });
}

/* ---------- Filtering (re-renders only the list, so typing never loses focus) ---------- */
function updateHabitList() {
  const shown = filterHabits(lastData.habits, ctx.filter);
  document.querySelector('[data-region="habit-list"]').outerHTML = habitListRegion(lastData.habits, shown);
  document.querySelector('[data-result-count]').textContent = countText(shown.length);
  document.querySelector('.search__clear').hidden = ctx.filter.query === '';
}

function updateAchievementList() {
  const shown = filterAchievements(lastData.achievementViews, ctx.achv);
  const old = document.querySelector('[data-region="achv-grid"]');
  const previous = snapshot(old);
  old.outerHTML = achievementGrid(shown, lastData.achievementViews.length);
  const fresh = document.querySelector('[data-region="achv-grid"]');
  play(fresh, previous);
  document.querySelector('[data-result-count]').textContent = achievementCountText(shown.length);
  document.querySelector('.search__clear').hidden = ctx.achv.query === '';
  document.querySelectorAll('.chip').forEach((chip) => chip.setAttribute('aria-pressed', String(chip.dataset.area === ctx.achv.area)));
}

/* ---------- Events (delegated: the DOM is re-rendered, the listeners never change) ---------- */
document.addEventListener('click', (event) => {
  const target = event.target;

  // Internal links: navigate in place. Modified clicks (new tab, download...) and anchors keep the browser's behavior.
  const link = target.closest('a[href]');
  if (link && !event.defaultPrevented && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey
      && !link.hasAttribute('download') && !['_blank', '_top', '_parent'].includes(link.target) && !link.getAttribute('href').startsWith('#')) {
    const url = new URL(link.href);
    const key = url.origin === location.origin ? routeFor(url.pathname) : null;
    if (key) {
      event.preventDefault();
      if (url.pathname !== location.pathname || url.search !== location.search) navigate(key, url);
      return;
    }
  }

  const toggle = target.closest('.habit__action[data-habit-id]');
  if (toggle) {
    const id = Number(toggle.dataset.habitId);
    const before = habitXp(getState());
    const nowDone = toggleHabit(id, toKey(startOfToday()));
    const events = progress();
    const gained = habitXp(getState()) - before;
    render(`.habit__action[data-habit-id="${id}"]`);
    if (nowDone) {
      markJustChecked(id);
      if (gained > 0) xpPop(id, gained);
    }
    notifier.enqueue(events);
    return;
  }

  if (target.closest('[data-open-add-habit]')) { openHabitForm(); return; }

  const authSwitch = target.closest('[data-auth-switch]');
  if (authSwitch) { mountAuthGate(authSwitch.dataset.authSwitch); return; }

  const authButton = target.closest('[data-open-auth]');
  if (authButton) { openAuth(authButton.dataset.openAuth); return; }

  if (target.closest('[data-logout]')) {
    logoutAccount();
    mountAuthGate();
    announce(t('auth.loggedOut'));
    return;
  }

  if (target.closest('[data-delete-account]')) {
    askConfirm({ title: t('auth.deleteTitle'), message: t('auth.deleteText'), confirmLabel: t('auth.delete'), danger: true }).then((ok) => {
      if (!ok || !deleteAccount()) return;
      mountAuthGate();
      announce(t('auth.deleted'));
    });
    return;
  }

  const habitAction = target.closest('[data-habit-action]');
  if (habitAction) { handleHabitAction(habitAction.dataset.habitAction, Number(habitAction.dataset.habitId)); return; }

  if (target.closest('[data-clear-notifications]')) { clearNotifications(); render(); return; }

  const themeChoice = target.closest('[data-theme-choice]');
  if (themeChoice) {
    setTheme(themeChoice.dataset.themeChoice);
    render('[data-theme-choice][aria-pressed="true"]');
    announce(t('msg.themeChanged'));
    return;
  }

  const langChoice = target.closest('[data-lang-choice]');
  if (langChoice) {
    setLang(langChoice.dataset.langChoice);
    mountShell(buildData(getState(), ctx.month, startOfToday()));        // the shell has translated text too
    render('[data-lang-choice][aria-pressed="true"]');
    announce(t('msg.langChanged'));
    return;
  }

  if (target.closest('[data-confirm-yes]')) {
    const confirmDlg = document.getElementById('confirm-dialog');
    confirmDlg.dataset.result = 'yes';
    closeDialog(confirmDlg);
    return;
  }

  if (target.closest('[data-export]')) {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([exportState()], { type: 'application/json' }));
    link.download = `steadily-backup-${toKey(startOfToday())}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    showMessage('data-message', t('msg.downloaded'));
    return;
  }

  const resetButton = target.closest('[data-reset]');
  if (resetButton) {
    const mode = resetButton.dataset.reset;
    askConfirm(mode === 'empty'
      ? { title: t('confirm.clearTitle'), message: t('confirm.clearText'), confirmLabel: t('confirm.clearYes'), danger: true }
      : { title: t('confirm.demoTitle'), message: t('confirm.demoText'), confirmLabel: t('confirm.demoYes'), danger: true })
      .then((ok) => {
        if (!ok) return;
        reset(mode);
        afterDataReplaced();
        showMessage('data-message', t(mode === 'empty' ? 'msg.cleared' : 'msg.demoLoaded'));
      });
    return;
  }

  const card = target.closest('.achv-card[data-achv]');
  if (card) { openAchievement(card.dataset.achv); return; }

  const dialog = target.closest('dialog') ?? (target.tagName === 'DIALOG' ? target : null);
  if (target.tagName === 'DIALOG' || target.closest('[data-close-dialog]')) {
    closeDialog(dialog ?? target);
    return;
  }

  const clear = target.closest('.search__clear');
  if (clear) {
    const input = document.querySelector('.search__input');
    input.value = '';
    if (input.id === 'achv-search') { ctx.achv.query = ''; updateAchievementList(); } else { ctx.filter.query = ''; updateHabitList(); }
    input.focus();
    return;
  }

  const chip = target.closest('.chip[data-area]');
  if (chip) {
    ctx.achv.area = chip.dataset.area;
    updateAchievementList();
    return;
  }

  const bar = target.closest('.week-chart__hit');
  if (bar) {                                                   // select a day: works on touch where there is no hover
    ctx.selectedDay = ctx.selectedDay === bar.dataset.day ? '' : bar.dataset.day;
    document.querySelectorAll('.week-chart__day').forEach((li) => {
      const hit = li.querySelector('.week-chart__hit');
      const on = hit.dataset.day === ctx.selectedDay;
      li.classList.toggle('is-selected', on);
      hit.setAttribute('aria-pressed', String(on));
    });
    return;
  }
  if (ctx.selectedDay && !target.closest('.week-chart')) {
    ctx.selectedDay = '';
    document.querySelectorAll('.week-chart__day.is-selected').forEach((li) => {
      li.classList.remove('is-selected');
      li.querySelector('.week-chart__hit').setAttribute('aria-pressed', 'false');
    });
  }
});

document.addEventListener('input', (event) => {
  if (event.target.id === 'habit-search') { ctx.filter.query = event.target.value; updateHabitList(); }
  if (event.target.id === 'achv-search') { ctx.achv.query = event.target.value; updateAchievementList(); }
});

document.addEventListener('change', async (event) => {
  if (event.target.id === 'import-file') {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    const text = await file.text();
    if (!isBackup(text)) { showMessage('data-message', t('msg.notBackup'), true); return; }
    const ok = await askConfirm({ title: t('confirm.importTitle'), message: t('confirm.importText', { file: file.name }), confirmLabel: t('confirm.importYes'), danger: true });
    if (!ok) return;
    importState(text);
    afterDataReplaced();
    showMessage('data-message', t('msg.imported'));
    return;
  }
  if (event.target.id === 'habit-category-filter') { ctx.filter.category = event.target.value; updateHabitList(); }
  if (event.target.id === 'achv-status') { ctx.achv.status = event.target.value; updateAchievementList(); }
});

document.addEventListener('cancel', (event) => {              // Escape closes dialogs with the exit animation
  if (event.target.tagName === 'DIALOG') { event.preventDefault(); closeDialog(event.target); }
}, true);

document.addEventListener('submit', (event) => {
  if (event.target.id !== 'add-habit-form') return;
  event.preventDefault();
  const form = event.target;
  clearFormErrors(form);

  const editing = form.dataset.editing ? Number(form.dataset.editing) : null;
  const values = Object.fromEntries(new FormData(form));
  const result = editing ? updateHabit(editing, values) : createHabit(values);
  if (!result.ok) {
    const inputs = Object.entries(result.errors).map(([field, message]) => showFieldError(form, field, message));
    inputs.find(Boolean)?.focus();
    return;
  }
  const events = progress();
  document.getElementById('add-habit-dialog').close();
  render();
  announce(t(editing ? 'habit.updated' : 'habit.added'));
  notifier.enqueue(events);
});

document.addEventListener('submit', (event) => {                // Settings > Profile
  if (event.target.id !== 'profile-form') return;
  event.preventDefault();
  const form = event.target;
  ['name', 'account'].forEach((field) => {
    form.querySelector(`[name="${field}"]`).removeAttribute('aria-invalid');
    const help = form.querySelector(`#profile-${field}-msg`);
    help.textContent = help.dataset.help;
    help.className = 'field__help';
  });
  document.getElementById('profile-saved').hidden = true;

  const result = updateProfile(Object.fromEntries(new FormData(form)));
  if (!result.ok) {
    const fields = Object.keys(result.errors);
    fields.forEach((field) => {
      form.querySelector(`[name="${field}"]`).setAttribute('aria-invalid', 'true');
      const help = form.querySelector(`#profile-${field}-msg`);
      help.textContent = result.errors[field];
      help.className = 'field__error';
    });
    form.querySelector(`[name="${fields[0]}"]`).focus();
    return;
  }
  render();
  updateSidebar();
  document.getElementById('profile-saved').hidden = false;
  announce(t('profile.saved'));
});

document.addEventListener('submit', (event) => {
  if (event.target.id !== 'auth-form') return;
  event.preventDefault();
  const form = event.target;
  const mode = form.dataset.mode;
  const result = mode === 'register'
    ? registerAccount(Object.fromEntries(new FormData(form)))
    : loginAccount(Object.fromEntries(new FormData(form)));
  const error = form.querySelector('#auth-error');
  if (!result.ok) {
    error.textContent = t(result.error);
    error.hidden = false;
    return;
  }
  // Reload through boot so icons, notifications, and the full app shell are
  // initialized exactly once after the session starts.
  location.href = `${root}pages/dashboard.html`;
});

document.addEventListener('popover:open', (event) => {          // opening the bell marks everything as read
  if (!event.detail.trigger.hasAttribute('data-notif-bell')) return;
  markNotificationsRead();
  document.querySelectorAll('[data-notif-dot]').forEach((dot) => dot.remove());
  document.querySelectorAll('[data-notif-bell]').forEach((bell) => bell.setAttribute('aria-label', t('notif.title')));
});

window.addEventListener('popstate', () => {                  // back / forward
  const key = routeFor(location.pathname);
  if (key) navigate(key, new URL(location.href), { push: false });
});

/* Stay in sync with other tabs and with a day change while the page is open. */
const dialogOpen = () => Boolean(document.querySelector('dialog[open]'));

window.addEventListener('storage', (event) => {
  if (event.key !== 'steadily:v1' && event.key !== 'steadily:accounts:v1' && !event.key?.startsWith('steadily:data:v1:')) return;
  load();
  if (!getAuth().signedIn) { mountAuthGate(); return; }
  if (!dialogOpen()) render();
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && toKey(startOfToday()) !== renderedDay && !dialogOpen()) render();
});

/* ---------- Boot ---------- */
async function boot() {
  const params = new URLSearchParams(location.search);
  const resetMode = params.get('reset');
  loadPrefs();
  load();
  if (page === 'login' || !getAuth().signedIn) {
    mountAuthGate();
    // Show the form immediately; refresh the small brand mark once SVGs load.
    loadIcons(root).then(() => mountAuthGate());
    return;
  }
  await loadIcons(root);
  if (resetMode === 'demo' || resetMode === 'empty') {
    reset(resetMode);
    params.delete('reset');
    history.replaceState(null, '', `${location.pathname}${params.size ? `?${params}` : ''}`);
    ctx.month = params.get('month');
  }
  applyProgress(getState(), startOfToday(), { silent: true });   // catch up quietly: no celebrations for existing data
  save();

  const region = document.createElement('div');
  region.className = 'toast-region';
  region.setAttribute('aria-live', 'polite');
  document.body.appendChild(region);
  notifier = createNotifier({ region, findAchievement: (code) => lastData?.achievementViews.find((v) => v.code === code) });

  initDropdowns();
  initPopovers();
  history.scrollRestoration = 'manual';
  mountShell(buildData(getState(), ctx.month, startOfToday()));
  render();
  try { sessionStorage.setItem('steadily:entered', '1'); } catch { /* storage blocked: entrance simply replays */ }
}

boot();

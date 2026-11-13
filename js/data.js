import { achievementViews, levelInfo, totalXp } from './gamification.js';
import { activityLevel, dailyCompletion, activeDates, habitRates, streaks, totalCheckins, windowPercent } from './stats.js';
import { getLanguage, locale, t, tn } from './i18n.js';
import { getAuth, to24h } from './store.js';
import { addDays, format, toKey } from './utils.js';

/** "7:00 AM" is stored; show it the way the active language writes times ("07.00" in Indonesian). */
function displayTime(label) {
  const hhmm = to24h(label);
  if (!hhmm) return label;
  const [h, m] = hhmm.split(':').map(Number);
  return new Intl.DateTimeFormat(locale(), { hour: 'numeric', minute: '2-digit' }).format(new Date(2000, 0, 1, h, m));
}

const displayLabel = (label) => {
  const text = (label ?? '').trim();
  if (text === '') return '';
  if (text === '@daily' || text === 'Daily goal') return t('habit.dailyGoal');          // "Daily goal" was stored as text by older versions
  return displayTime(text);
};

export const habitMeta = (habit) => [(habit.detail ?? '').trim(), displayLabel(habit.scheduleLabel)].filter(Boolean).join(' · ') || t('habit.dailyGoal');

/** Greeting by time of day. Indonesian has four parts of the day, English three. */
function greetingFor(hour) {
  if (getLanguage() === 'id') return t(hour < 11 ? 'greet.morning' : hour < 15 ? 'greet.noon' : hour < 18 ? 'greet.afternoon' : 'greet.evening');
  return t(hour < 12 ? 'greet.morning' : hour < 18 ? 'greet.afternoon' : 'greet.evening');
}

function notificationView(n, today) {
  const view = { ...n, when: whenLabel(n.at, today) };
  if (n.kind === 'level' && n.level) Object.assign(view, { title: t('notif.levelUp'), text: t('notif.reached', { n: n.level }) });
  else if (n.kind === 'achievement' && n.code) Object.assign(view, { title: t('notif.achievement'), text: t(`ach.${n.code}.title`) });
  return view;                                  // older entries keep the text they were saved with
}

/** Everything the templates need, derived from the stored state. */
export function buildData(state, monthParam, today) {
  const todayKey = toKey(today);
  const habits = state.habits
    .filter((h) => h.active)
    .sort((a, b) => a.order - b.order || a.id - b.id)
    .map((h) => ({
      id: h.id, name: h.name, category: h.category, icon: h.icon, meta: habitMeta(h), created: h.createdOn,
      detail: h.detail ?? '', time: to24h(h.scheduleLabel) ?? '',          // raw values, for the Edit form
      done: (state.logs[todayKey] ?? []).includes(h.id),
    }));
  const total = habits.length;
  const completed = habits.filter((h) => h.done).length;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
  const remaining = total - completed;

  const streak = streaks(activeDates(state), today);
  const views = achievementViews(state, today);
  const xp = levelInfo(totalXp(state));

  const overall = windowPercent(state, today, 30);
  const previous = windowPercent(state, addDays(today, -30), 30);
  const delta = overall !== null && previous !== null ? overall - previous : 0;

  const nextMilestone = views.find((a) => !a.earned && a.area === 'consistency');
  const daysToMilestone = nextMilestone ? nextMilestone.goal - streak.current : 0;

  const greeting = greetingFor(new Date().getHours());

  let heroMessage;
  if (total === 0) heroMessage = t('hero.none');                       // copy not in design
  else if (remaining === 0) heroMessage = t('hero.done');             // copy not in design
  else heroMessage = t('hero.remaining', { n: remaining });

  // A stale local session can briefly have no saved profile name. Keep the
  // view renderable instead of letting an empty string break avatar initials.
  const name = state.user.name.trim() || t('auth.account');
  const parts = name.split(/\s+/);
  return {
    auth: getAuth(),
    user: { name, firstName: parts[0], initials: (parts[0][0] + parts[parts.length - 1][0]).toUpperCase(), account: state.user.account || t('profile.personal'), accountRaw: state.user.account },
    greeting,
    subtitle: t('dash.subtitle'),
    dateLabel: format(today, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }),
    motto: [t('brand.motto1'), t('brand.motto2')],
    habits, rates: habitRates(state, today), total, completed, percent, heroMessage,
    stats: [
      { label: t('stat.active'), icon: 'list-checks', value: String(total), unit: '', note: t('stat.activeNote') },
      { label: t('stat.completed'), icon: 'circle-check', value: String(completed), unit: `/ ${total}`, note: t('stat.completedNote', { p: percent }) },
      { label: t('stat.streak'), icon: 'flame', value: String(streak.current), unit: tn('unit.day', streak.current), note: tn('stat.streakNote', streak.best) },
      { label: t('stat.overall'), icon: 'chart-no-axes-combined', value: `${overall ?? 0}%`, unit: '', positive: true,
        badge: delta === 0 ? '' : `${delta > 0 ? '↑' : '↓'} ${t('stat.pts', { n: Math.abs(delta) })}`, note: t('stat.overallNote') },
    ],
    streak: {
      days: streak.current, best: streak.best, headline: tn('streak.headline', streak.current),
      note: daysToMilestone > 0 ? tn('streak.note', daysToMilestone) : '',
    },
    week: weekData(state, today),
    month: monthData(state, today, monthParam),
    xp,
    notifications: state.notifications.map((n) => notificationView(n, today)),
    unread: state.notifications.filter((n) => !n.read).length,
    summary: { habits: total, checkins: totalCheckins(state), unlocked: views.filter((v) => v.earned).length },
    achievements: dashboardAchievements(views),      // the 3 tiles on the dashboard
    achievementViews: views,                         // everything, for the Achievements page
    unlocked: views.filter((v) => v.earned).length,
    totalAchievements: views.length,
  };
}

/** Dashboard tiles keep the Figma composition: the 2 newest unlocks plus the closest locked one. */
function dashboardAchievements(views) {
  const earned = views.filter((v) => v.earned).sort((a, b) => b.earnedOn.localeCompare(a.earnedOn));
  const locked = views.filter((v) => !v.earned && !v.hidden).sort((a, b) => b.percent - a.percent);
  const picked = [...earned.slice(0, 2), ...locked.slice(0, 1)];
  [...locked.slice(1), ...earned.slice(2)].forEach((v) => { if (picked.length < 3) picked.push(v); });
  return picked.map((v) => ({ ...v, icon: v.earned ? v.icon : 'lock' }));
}

function weekData(state, today) {
  const from = addDays(today, -6);
  const days = dailyCompletion(state, from, today).map((r) => ({
    label: format(r.date, { weekday: 'short' }), date: String(r.date.getDate()), value: r.percent, today: r.key === toKey(today),
    key: r.key, done: r.done, total: r.total, full: format(r.date, { weekday: 'long', month: 'short', day: 'numeric' }),
  }));
  const short = { month: 'short', day: 'numeric' };
  const range = from.getFullYear() === today.getFullYear()
    ? `${format(from, short)} – ${format(today, { ...short, year: 'numeric' })}`
    : `${format(from, { ...short, year: 'numeric' })} – ${format(today, { ...short, year: 'numeric' })}`;
  return { range, average: Math.round(days.reduce((n, d) => n + d.value, 0) / days.length), days };
}

function monthData(state, today, param) {
  let first = new Date(today.getFullYear(), today.getMonth(), 1);
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(param ?? '');
  if (match) first = new Date(Number(match[1]), Number(match[2]) - 1, 1);

  const last = new Date(first.getFullYear(), first.getMonth() + 1, 0);
  const todayKey = toKey(today);
  const cells = dailyCompletion(state, first, last).map((r) => ({
    day: r.date.getDate(),
    state: r.key === todayKey ? 'today' : r.key > todayKey ? 'future' : 'level',
    level: activityLevel(r.percent),
  }));
  const ym = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  return {
    label: format(first, { month: 'long', year: 'numeric' }),
    startColumn: ((first.getDay() + 6) % 7) + 1,          // Monday-first grid
    cells,
    prev: ym(new Date(first.getFullYear(), first.getMonth() - 1, 1)),
    next: ym(new Date(first.getFullYear(), first.getMonth() + 1, 1)),
  };
}

function whenLabel(timestamp, today) {
  const day = new Date(timestamp);
  const key = toKey(day);
  if (key === toKey(today)) return t('when.today');
  if (key === toKey(addDays(today, -1))) return t('when.yesterday');
  return format(day, { month: 'short', day: 'numeric' });
}

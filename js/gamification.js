import { activeDates, dailyCompletion, streaks } from './stats.js';
import { CATEGORY_KEYS } from './store.js';
import { t, tn } from './i18n.js';
import { addDays, format, fromKey, toKey } from './utils.js';

/**
 * Achievements, XP and levels.
 *
 * Nothing here tracks habits on its own: every number is derived from the same
 * state the rest of the app uses (habits + logs). The only things stored are
 *   state.achievements  { code: "YYYY-MM-DD" }  which achievements are unlocked, and when
 *   state.xp            { ledger, level }        one entry per XP award, keyed so it can never be paid twice
 *   state.notified      { id: true }             celebrations already shown (so none repeats)
 */

/* ---------- Rules (change numbers here) ---------- */
export const XP = { habit: 10, perfectDay: 30, weeklyGoal: 100, achievement: 50, monthlyMilestone: 200 };
export const WEEKLY_GOAL_PERCENT = 80;      // weekly goal: at least 80% of the week's habit slots completed
export const MONTHLY_ACTIVE_DAYS = 20;      // monthly milestone: at least 20 days with a check-in
export const COMEBACK_GAP_DAYS = 7;         // comeback: 7+ days without any check-in, then a check-in
export const MORNING_BEFORE_HOUR = 12;      // habits scheduled before 12:00 PM
export const EVENING_FROM_HOUR = 18;        // habits scheduled at 6:00 PM or later
export const PERFECT_DAY_MIN_HABITS = 3;    // "all habits in a day" achievements need at least this many habits
export const EXPLORER_GOAL = CATEGORY_KEYS.length;   // the design has 3 categories (a brief asked for 5)

export const AREA_KEYS = ['progression', 'consistency', 'time', 'hidden', 'collection'];
export const RARITY_KEYS = ['common', 'uncommon', 'rare', 'epic', 'legendary'];
/** Labels in the current language. */
export const areas = () => Object.fromEntries(AREA_KEYS.map((k) => [k, t(`area.${k}`)]));
const RARITY_ORDER = RARITY_KEYS;

/* ---------- Levels ---------- */
/** Total XP needed to reach a level: 100, 300, 600, 1000... (each level needs 100 XP more than the last). */
export const xpForLevel = (level) => 50 * level * (level - 1);

export function levelInfo(totalXp) {
  let level = 1;
  while (xpForLevel(level + 1) <= totalXp) level += 1;
  const start = xpForLevel(level);
  const next = xpForLevel(level + 1);
  return {
    level, totalXp, start, next, intoLevel: totalXp - start, needed: next - start, remaining: next - totalXp,
    percent: Math.round(((totalXp - start) / (next - start)) * 100),
  };
}

export const totalXp = (state) => Object.values(state.xp.ledger).reduce((n, v) => n + v, 0);

/* ---------- Facts: everything the rules need, computed once per evaluation ---------- */
const slotOf = (habit) => {
  const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(habit.scheduleLabel ?? '');
  if (!m) return null;
  const hour = (Number(m[1]) % 12) + (m[3].toUpperCase() === 'PM' ? 12 : 0);
  if (hour < MORNING_BEFORE_HOUR) return 'morning';
  if (hour >= EVENING_FROM_HOUR) return 'evening';
  return null;
};

const weekendId = (key) => {
  const d = fromKey(key);
  const day = d.getDay();
  if (day === 6) return key;
  if (day === 0) return toKey(addDays(d, -1));
  return null;
};

const nthDate = (dates, n) => dates[n - 1] ?? null;

function gatherFacts(state, today) {
  const habits = state.habits.filter((h) => h.active);
  const byId = new Map(habits.map((h) => [h.id, h]));
  const dates = Object.keys(state.logs).sort();

  const completions = [];
  dates.forEach((date) => state.logs[date].forEach((id) => byId.has(id) && completions.push({ date, habit: byId.get(id) })));

  const totalOn = (key) => habits.filter((h) => h.createdOn <= key).length;
  const doneOn = (key) => (state.logs[key] ?? []).filter((id) => byId.has(id)).length;

  const perDay = new Map();
  dates.forEach((date) => perDay.set(date, { done: doneOn(date), total: totalOn(date) }));
  const perfectDays = dates.filter((d) => perDay.get(d).total >= 1 && perDay.get(d).done >= perDay.get(d).total);
  const strictPerfect = perfectDays.filter((d) => perDay.get(d).total >= PERFECT_DAY_MIN_HABITS);

  const active = activeDates(state);
  const streak = streaks(active, today);

  // consecutive runs of strictly perfect days
  const perfectRuns = [];
  strictPerfect.forEach((key, i) => {
    if (i > 0 && key === toKey(addDays(fromKey(strictPerfect[i - 1]), 1))) perfectRuns[perfectRuns.length - 1].length += 1;
    else perfectRuns.push({ start: key, length: 1 });
  });
  const lastPerfect = perfectRuns[perfectRuns.length - 1];
  const perfectRunNow = lastPerfect && [toKey(today), toKey(addDays(today, -1))].includes(toKey(addDays(fromKey(lastPerfect.start), lastPerfect.length - 1))) ? lastPerfect.length : 0;

  // distinct categories / weekends, with the date each was reached
  const seenCategories = new Set();
  const categoryDates = [];
  const seenWeekends = new Set();
  const weekendDates = [];
  completions.forEach(({ date, habit }) => {
    if (!seenCategories.has(habit.category)) { seenCategories.add(habit.category); categoryDates.push(date); }
    const w = weekendId(date);
    if (w && !seenWeekends.has(w)) { seenWeekends.add(w); weekendDates.push(date); }
  });

  // comeback: first check-in after a long break
  let comebackOn = null;
  for (let i = 1; i < active.length && !comebackOn; i += 1) {
    const gap = Math.round((fromKey(active[i]) - fromKey(active[i - 1])) / 86400000);
    if (gap > COMEBACK_GAP_DAYS) comebackOn = active[i];
  }

  const createdDates = habits.map((h) => h.createdOn).sort();

  return {
    habits, completions, dates, perDay, perfectDays, active, streak, perfectRuns, perfectRunNow, totalOn, doneOn,
    morning: completions.filter((c) => slotOf(c.habit) === 'morning').map((c) => c.date),
    evening: completions.filter((c) => slotOf(c.habit) === 'evening').map((c) => c.date),
    completionDates: completions.map((c) => c.date),
    categoryDates, categoryCount: seenCategories.size, weekendDates, comebackOn, createdDates,
  };
}

/* ---------- The catalog ---------- */
const countRule = (key, goal) => (f) => ({ current: Math.min(f[key].length, goal), earnedOn: nthDate(f[key], goal) });
const streakRule = (goal) => (f) => {
  const run = f.streak.runs.find((r) => r.length >= goal);
  return { current: Math.min(f.streak.current, goal), earnedOn: run ? toKey(addDays(fromKey(run.start), goal - 1)) : null };
};

export const CATALOG = [
  /* Titles, descriptions and hints are in js/lang/*.js under ach.<code>.title / .desc / .hint.
     hintVars: present when the achievement has a hint. descVars: values for {n} in the description. */
  { code: 'first_step', area: 'progression', rarity: 'common', icon: 'footprints', unit: 'completion', goal: 1, measure: countRule('completionDates', 1) },
  { code: 'architect', area: 'progression', rarity: 'rare', icon: 'drafting-compass', unit: 'completion', goal: 100, measure: countRule('completionDates', 100) },
  { code: 'perfectionist', area: 'progression', rarity: 'rare', icon: 'target', unit: 'perfect', goal: 1, hintVars: { n: PERFECT_DAY_MIN_HABITS },
    measure: (f) => { const days = f.perfectDays.filter((d) => f.perDay.get(d).total >= PERFECT_DAY_MIN_HABITS); return { current: Math.min(days.length, 1), earnedOn: days[0] ?? null }; } },

  { code: 'rising_momentum', area: 'consistency', rarity: 'uncommon', icon: 'trending-up', unit: 'day', goal: 7, measure: streakRule(7) },
  { code: 'two_weeks', area: 'consistency', rarity: 'rare', icon: 'flame', unit: 'day', goal: 14, measure: streakRule(14) },
  { code: 'unstoppable', area: 'consistency', rarity: 'epic', icon: 'zap', unit: 'day', goal: 30, measure: streakRule(30) },

  { code: 'early_bird', area: 'time', rarity: 'common', icon: 'sunrise', unit: 'time', goal: 5, hintVars: {}, measure: countRule('morning', 5) },
  { code: 'night_owl', area: 'time', rarity: 'common', icon: 'moon', unit: 'time', goal: 5, hintVars: {}, measure: countRule('evening', 5) },
  { code: 'weekend_warrior', area: 'time', rarity: 'uncommon', icon: 'calendar-days', unit: 'weekend', goal: 4, measure: countRule('weekendDates', 4) },

  { code: 'comeback_kid', area: 'hidden', hidden: true, rarity: 'rare', icon: 'rotate-ccw', unit: 'step', goal: 1, hintVars: { n: COMEBACK_GAP_DAYS },
    measure: (f) => ({ current: f.comebackOn ? 1 : 0, earnedOn: f.comebackOn }) },
  { code: 'flawless_week', area: 'hidden', hidden: true, rarity: 'legendary', icon: 'gem', unit: 'day', goal: 7, hintVars: { n: PERFECT_DAY_MIN_HABITS },
    measure: (f) => { const run = f.perfectRuns.find((r) => r.length >= 7); return { current: Math.min(f.perfectRunNow, 7), earnedOn: run ? toKey(addDays(fromKey(run.start), 6)) : null }; } },

  { code: 'explorer', area: 'collection', rarity: 'uncommon', icon: 'compass', unit: 'category', goal: EXPLORER_GOAL, descVars: { n: EXPLORER_GOAL },
    measure: (f) => ({ current: Math.min(f.categoryCount, EXPLORER_GOAL), earnedOn: nthDate(f.categoryDates, EXPLORER_GOAL) }) },
  { code: 'habit_collector', area: 'collection', rarity: 'common', icon: 'layers', unit: 'habit', goal: 5,
    measure: (f) => ({ current: Math.min(f.habits.length, 5), earnedOn: nthDate(f.createdDates, 5) }) },
];

/* ---------- Engine ---------- */
function weeklyGoalKeys(state, f, today) {
  if (!f.dates.length) return [];
  const keys = [];
  let monday = fromKey(f.dates[0]);
  monday = addDays(monday, -((monday.getDay() + 6) % 7));
  for (; monday <= today; monday = addDays(monday, 7)) {
    let done = 0; let total = 0;
    for (let i = 0; i < 7; i += 1) {
      const key = toKey(addDays(monday, i));
      total += f.totalOn(key);
      done += f.doneOn(key);
    }
    if (total > 0 && (done / total) * 100 >= WEEKLY_GOAL_PERCENT) keys.push(toKey(monday));
  }
  return keys;
}

function monthlyMilestoneKeys(f) {
  const days = {};
  f.active.forEach((key) => { const ym = key.slice(0, 7); days[ym] = (days[ym] ?? 0) + 1; });
  return Object.keys(days).filter((ym) => days[ym] >= MONTHLY_ACTIVE_DAYS);
}

/** Current progress for every achievement. */
export function evaluate(state, today) {
  const facts = gatherFacts(state, today);
  return { facts, results: new Map(CATALOG.map((a) => [a.code, a.measure(facts)])) };
}

/**
 * Bring XP, achievements and level up to date with the habit logs.
 * Idempotent: every award has a unique key, so running it twice pays nothing twice.
 * Returns the celebrations to show (empty when `silent`, used for first load / imports).
 */
export function applyProgress(state, today, { silent = false } = {}) {
  const { facts, results } = evaluate(state, today);
  const ledger = state.xp.ledger;
  const events = [];
  const queue = (event) => {
    if (!state.notified[event.id]) {
      state.notified[event.id] = true;
      if (!silent) events.push(event);
    }
  };

  // Achievements: unlocked once, never taken back.
  CATALOG.forEach((a) => {
    const r = results.get(a.code);
    if (!state.achievements[a.code] && r.earnedOn) {
      state.achievements[a.code] = r.earnedOn;
      queue({ id: `ach:${a.code}`, type: 'achievement', code: a.code, xp: XP.achievement });
    }
    if (state.achievements[a.code]) ledger[`a:${a.code}`] ??= XP.achievement;
  });

  // Habit and perfect-day XP follow the logs, so un-ticking a habit takes back only what that tick gave.
  const derived = {};
  facts.completions.forEach((c) => { derived[`h:${c.date}:${c.habit.id}`] = XP.habit; });
  facts.perfectDays.forEach((d) => { derived[`d:${d}`] = XP.perfectDay; });
  Object.keys(ledger).forEach((k) => { if ((k.startsWith('h:') || k.startsWith('d:')) && !(k in derived)) delete ledger[k]; });
  Object.assign(ledger, derived);

  // Weekly goals and monthly milestones: paid once per period, permanent.
  weeklyGoalKeys(state, facts, today).forEach((k) => { ledger[`w:${k}`] ??= XP.weeklyGoal; });
  monthlyMilestoneKeys(facts).forEach((k) => { ledger[`m:${k}`] ??= XP.monthlyMilestone; });

  // Level: celebrate only a new high.
  const info = levelInfo(totalXp(state));
  if (info.level > state.xp.level) {
    for (let l = state.xp.level + 1; l < info.level; l += 1) state.notified[`level:${l}`] = true;
    queue({ id: `level:${info.level}`, type: 'level', level: info.level, totalXp: info.totalXp });
    state.xp.level = info.level;
  }
  return events;
}

/** XP that comes from habit ticks and perfect days only (used for the "+10 XP" pop). */
export const habitXp = (state) => Object.entries(state.xp.ledger).reduce((n, [k, v]) => (k[0] === 'h' || k[0] === 'd' ? n + v : n), 0);

/** Achievements shaped for the templates. */
export function achievementViews(state, today) {
  const { results } = evaluate(state, today);
  return CATALOG.map((a) => {
    const r = results.get(a.code);
    const earnedOn = state.achievements[a.code] ?? null;
    const earned = Boolean(earnedOn);
    const current = earned ? a.goal : r.current;
    const left = Math.max(a.goal - current, 0);
    return {
      code: a.code, title: t(`ach.${a.code}.title`), description: t(`ach.${a.code}.desc`, a.descVars ?? {}), hint: a.hintVars ? t(`ach.${a.code}.hint`, a.hintVars) : '',
      area: a.area, areaLabel: t(`area.${a.area}`),
      rarity: a.rarity, rarityLabel: t(`rarity.${a.rarity}`), rarityLevel: RARITY_ORDER.indexOf(a.rarity) + 1, hidden: Boolean(a.hidden), icon: a.icon,
      earned, earnedOn, earnedLabel: earned ? shortDate(earnedOn) : '',
      current, goal: a.goal, percent: Math.round((current / a.goal) * 100), xp: XP.achievement,
      note: earned ? t('ach.earned', { date: shortDate(earnedOn) }) : t('ach.toGo', { n: left, unit: tn(`unit.${a.unit}`, left) }),
    };
  });
}

const shortDate = (key) => format(fromKey(key), { month: 'short', day: 'numeric' });

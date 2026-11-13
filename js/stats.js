import { addDays, fromKey, toKey } from './utils.js';

const activeHabits = (state) => state.habits.filter((h) => h.active);

/** Completed habit ids for a day, limited to habits that still exist. */
const doneOn = (state, key, ids) => (state.logs[key] ?? []).filter((id) => ids.has(id));

/**
 * Completion per day for [from, to] (Date objects). "total" counts the active
 * habits that already existed that day.
 */
export function dailyCompletion(state, from, to) {
  const habits = activeHabits(state);
  const ids = new Set(habits.map((h) => h.id));
  const out = [];
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const key = toKey(d);
    const total = habits.filter((h) => h.createdOn <= key).length;
    const done = doneOn(state, key, ids).length;
    out.push({ key, date: d, done, total, percent: total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0 });
  }
  return out;
}

/** Completion % over a window of days ending on `end`, or null when there is nothing to measure. */
export function windowPercent(state, end, days) {
  const rows = dailyCompletion(state, addDays(end, -(days - 1)), end);
  const done = rows.reduce((n, r) => n + r.done, 0);
  const total = rows.reduce((n, r) => n + r.total, 0);
  return total > 0 ? Math.round((done / total) * 100) : null;
}

export function activeDates(state) {
  const ids = new Set(activeHabits(state).map((h) => h.id));
  return Object.keys(state.logs).filter((key) => doneOn(state, key, ids).length > 0).sort();
}

/**
 * Streak = consecutive days with at least one completed habit. The current
 * streak survives until the day ends (counted up to yesterday if today is empty).
 */
export function streaks(dates, today) {
  const runs = [];
  let prev = null;
  dates.forEach((key) => {
    if (prev !== null && key === toKey(addDays(fromKey(prev), 1))) runs[runs.length - 1].length += 1;
    else runs.push({ start: key, length: 1 });
    prev = key;
  });

  let current = 0;
  if (runs.length) {
    const last = runs[runs.length - 1];
    const lastDay = toKey(addDays(fromKey(last.start), last.length - 1));
    if (lastDay === toKey(today) || lastDay === toKey(addDays(today, -1))) current = last.length;
  }
  const best = runs.reduce((m, r) => Math.max(m, r.length), 0);
  return { current, best, runs };
}

/** Completion rate per habit over the last 30 days (days since creation, max 30). */
export function habitRates(state, today) {
  const fromKeyStr = toKey(addDays(today, -29));
  const rates = {};
  activeHabits(state).forEach((habit) => {
    let count = 0;
    Object.entries(state.logs).forEach(([key, ids]) => {
      if (key >= fromKeyStr && key <= toKey(today) && ids.includes(habit.id)) count += 1;
    });
    const start = habit.createdOn > fromKeyStr ? habit.createdOn : fromKeyStr;
    const days = Math.round((today - fromKey(start)) / 86400000) + 1;
    rates[habit.id] = Math.min(100, Math.round((count / Math.max(days, 1)) * 100));
  });
  return rates;
}

/** Calendar intensity 0-4. Thresholds are provisional: the design gives none. */
export function activityLevel(percent) {
  if (percent <= 0) return 0;
  if (percent < 40) return 1;
  if (percent < 70) return 2;
  if (percent < 100) return 3;
  return 4;
}

export const totalCheckins = (state) => {
  const ids = new Set(activeHabits(state).map((h) => h.id));
  return Object.keys(state.logs).reduce((n, key) => n + doneOn(state, key, ids).length, 0);
};

// Which sessions were done on which days, and the streak they add up to.
import { readSaved } from './storage.js';

// Change this number to change how often you must train to keep the streak.
// It applies to past weeks too. Weeks run Monday to Sunday.
export const STREAK_RULE = { sessionsPerWeek: 1 };

const KEY = 'hugo-fitness.history';

// Days are saved as local dates like "2026-12-27", so time zones and clock changes can't move them.
export function dayOf(time) {
  const d = new Date(time);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Counts weeks since 1970; every Monday starts a new number.
export function weekOf(day) {
  const [y, m, d] = day.split('-').map(Number);
  return Math.floor((Date.UTC(y, m - 1, d) / 86400000 + 3) / 7);
}

export function streaks(entries, today, rule = STREAK_RULE) {
  const counts = new Map();
  for (const { day } of entries) counts.set(weekOf(day), (counts.get(weekOf(day)) || 0) + 1);
  const isDone = (week) => (counts.get(week) || 0) >= rule.sessionsPerWeek;

  const thisWeek = weekOf(today);
  let current = 0;
  // An unfinished current week doesn't break the streak; it just isn't counted yet.
  for (let week = isDone(thisWeek) ? thisWeek : thisWeek - 1; isDone(week); week -= 1) current += 1;

  let longest = 0;
  let run = 0;
  let previous = null;
  for (const week of [...counts.keys()].filter(isDone).sort((a, b) => a - b)) {
    run = week - 1 === previous ? run + 1 : 1;
    previous = week;
    longest = Math.max(longest, run);
  }
  return {
    current,
    longest,
    isDone,
    thisWeekDone: isDone(thisWeek),
    leftThisWeek: Math.max(rule.sessionsPerWeek - (counts.get(thisWeek) || 0), 0),
  };
}

export function createHistory(storage) {
  let entries = readSaved(storage, KEY, Array.isArray) || [];
  const save = () => storage.setItem(KEY, JSON.stringify(entries));
  return {
    entries: () => entries,
    on: (day) => entries.filter((e) => e.day === day),

    // Call whenever an exercise is finished; each workout is only added once.
    // Returns true if it made the streak longer.
    record({ startedAt, session }, today) {
      if (entries.some((e) => e.id === startedAt)) return false;
      const before = streaks(entries, today).current;
      entries.push({ id: startedAt, day: dayOf(startedAt), sessionId: session.id, icon: session.icon, title: session.title });
      save();
      return streaks(entries, today).current > before;
    },
    replace(newEntries) {
      entries = newEntries;
      save();
    },
    remove(id) {
      entries = entries.filter((e) => e.id !== id);
      save();
    },
  };
}

// Turns your sessions and history into a backup file, and checks a file before restoring it.
import { LIMITS } from './store.js';

const APP = 'hugo-fitness';

export const createBackup = (library, history, now) =>
  JSON.stringify({ app: APP, version: 1, savedAt: new Date(now).toISOString(), library, history }, null, 2);

function need(ok) {
  if (!ok) throw new Error('This backup file is damaged, so nothing was changed.');
}
const text = (value) => {
  need(typeof value === 'string');
  return value;
};
const number = (value, [min, max]) => {
  need(Number.isInteger(value) && value >= min && value <= max);
  return value;
};
const list = (value) => {
  need(Array.isArray(value));
  return value;
};
const details = (thing) => {
  need(thing && typeof thing === 'object');
  return { icon: text(thing.icon), title: text(thing.title), description: text(thing.description) };
};
const target = (value) => {
  need(['reps', 'time', 'failure'].includes(value?.type));
  return value.type === 'failure' ? { type: 'failure' } : { type: value.type, value: number(value.value, LIMITS[value.type]) };
};

// Returns the backup's contents, or throws an error with a message to show.
// Everything is checked and copied field by field, so a bad file can't break the app.
export function readBackup(fileText) {
  let data;
  try {
    data = JSON.parse(fileText);
  } catch { /* handled below */ }
  if (data?.app !== APP) throw new Error("This isn't a Hugo-Fitness backup file, so nothing was changed.");
  if (data.version !== 1) throw new Error('This backup is from a newer version. Update the app and try again.');

  need(data.library?.exercises && typeof data.library.exercises === 'object');
  const exercises = Object.fromEntries(Object.entries(data.library.exercises).map(([id, e]) => [id, details(e)]));
  const sessions = list(data.library.sessions).map((s) => ({
    id: text(s?.id),
    ...details(s),
    items: list(s.items).map((i) => {
      need(Object.hasOwn(exercises, text(i?.exerciseId)));
      return { exerciseId: i.exerciseId, sets: number(i.sets, LIMITS.sets), target: target(i.target), rest: number(i.rest, LIMITS.rest) };
    }),
  }));
  need(new Set(sessions.map((s) => s.id)).size === sessions.length);

  const history = list(data.history).map((e) => {
    need(Number.isFinite(e?.id) && /^\d{4}-\d{2}-\d{2}$/.test(e.day) && !Number.isNaN(Date.parse(e.day)));
    return { id: e.id, day: e.day, sessionId: text(e.sessionId), icon: text(e.icon), title: text(e.title) };
  });
  const savedAt = Date.parse(data.savedAt);
  need(!Number.isNaN(savedAt));
  return { savedAt, library: { version: 1, exercises, sessions }, history };
}

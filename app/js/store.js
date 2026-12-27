// Your sessions and the shared exercise list, saved on this phone.
// Until something is edited, the built-in ones are used.
import * as builtIn from './sessions.js';

const KEY = 'hugo-fitness.library';
export const DEFAULT_ICON = '🏋️';

export function createStore(storage) {
  let library = read();

  function read() {
    const text = storage.getItem(KEY);
    if (text) {
      try {
        const saved = JSON.parse(text);
        if (Array.isArray(saved.sessions) && saved.exercises) return saved;
      } catch { /* handled below */ }
      // Keep unreadable data instead of overwriting it.
      storage.setItem(`${KEY}.unreadable`, text);
    }
    return JSON.parse(JSON.stringify({ version: 1, exercises: builtIn.exercises, sessions: builtIn.sessions }));
  }

  const withFallbacks = (thing, title) => ({ ...thing, icon: thing.icon || DEFAULT_ICON, title: thing.title.trim() || title });
  const exercise = (id) => library.exercises[id];
  const shownExercise = (id) => ({ ...withFallbacks(exercise(id), 'Untitled exercise'), id });

  const store = {
    save: () => storage.setItem(KEY, JSON.stringify(library)),

    sessions: () => library.sessions,
    session: (id) => library.sessions.find((s) => s.id === id),
    exercise,
    shownExercise,
    exercises: () => Object.keys(library.exercises).map(shownExercise).sort((a, b) => a.title.localeCompare(b.title)),
    usedIn: (exerciseId) => library.sessions.filter((s) => s.items.some((i) => i.exerciseId === exerciseId)),

    // A full copy with exercise details, so a running workout never changes underneath you.
    shownSession: (session) => ({
      ...withFallbacks(session, 'Untitled session'),
      items: session.items.map((item) => {
        const { icon, title, description } = shownExercise(item.exerciseId);
        return { ...item, target: { ...item.target }, icon, title, description };
      }),
    }),

    addSession() {
      const session = { id: crypto.randomUUID(), icon: DEFAULT_ICON, title: '', description: '', items: [] };
      library.sessions.push(session);
      store.save();
      return session;
    },
    duplicateSession(id) {
      const index = library.sessions.findIndex((s) => s.id === id);
      const copy = JSON.parse(JSON.stringify(library.sessions[index]));
      copy.id = crypto.randomUUID();
      copy.title = `${store.shownSession(copy).title} copy`;
      library.sessions.splice(index + 1, 0, copy);
      store.save();
      return copy;
    },
    deleteSession(id) {
      library.sessions = library.sessions.filter((s) => s.id !== id);
      store.save();
    },

    addExercise() {
      const id = crypto.randomUUID();
      library.exercises[id] = { icon: DEFAULT_ICON, title: '', description: '' };
      store.save();
      return id;
    },
    // Also takes it out of every session that uses it.
    deleteExercise(id) {
      delete library.exercises[id];
      for (const s of library.sessions) s.items = s.items.filter((i) => i.exerciseId !== id);
      store.save();
    },

    addItem(session, exerciseId) {
      const item = { exerciseId, sets: 3, target: { type: 'reps', value: 10 }, rest: 60 };
      session.items.push(item);
      store.save();
      return item;
    },
    removeItem(session, item) {
      session.items = session.items.filter((i) => i !== item);
      store.save();
    },
    moveItem(session, from, to) {
      if (to < 0 || to >= session.items.length) return;
      session.items.splice(to, 0, ...session.items.splice(from, 1));
      store.save();
    },
  };
  return store;
}

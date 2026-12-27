// The rules of a workout, with no screen or sound code, so they can be tested alone.
// Phases: ready (waiting for a tap), timing (timed set running), rest, over.
// Actions change the workout and return the name of what happened, or null.

export const current = (w) => w.session.items[w.index];

export function start(session, now) {
  return { session, startedAt: now, index: 0, set: 0, phase: 'ready', endsAt: 0, finished: [] };
}

// True while resting after an exercise's last set, when the next one is already on screen.
export const isBetweenExercises = (w) => w.phase === 'rest' && w.set >= current(w).sets;

function nextExercise(w) {
  w.index += 1;
  w.set = 0;
  w.phase = w.index >= w.session.items.length ? 'over' : 'ready';
}

function beginRest(w, now) {
  const { rest } = current(w);
  if (rest <= 0) return false;
  w.phase = 'rest';
  w.endsAt = now + rest * 1000;
  return true;
}

function endRest(w) {
  if (isBetweenExercises(w)) nextExercise(w);
  else w.phase = 'ready';
}

function completeSet(w, now) {
  w.set += 1;
  if (w.set < current(w).sets) {
    if (!beginRest(w, now)) w.phase = 'ready';
    return 'set';
  }
  w.finished.push(w.index);
  if (w.index === w.session.items.length - 1) {
    w.phase = 'over';
    return 'session';
  }
  if (!beginRest(w, now)) nextExercise(w);
  return 'exercise';
}

// The big ring button.
export function press(w, now) {
  if (w.phase === 'rest') {
    endRest(w);
    return 'go';
  }
  if (w.phase !== 'ready') return null;
  const { target } = current(w);
  if (target.type !== 'time') return completeSet(w, now);
  w.phase = 'timing';
  w.endsAt = now + target.value * 1000;
  return 'start';
}

// The "Complete exercise" button. Sets left undone mean the exercise is skipped.
export function skipExercise(w) {
  if (w.phase === 'over' || isBetweenExercises(w)) return null;
  nextExercise(w);
  if (w.phase !== 'over') return 'skip';
  return w.finished.length ? 'session' : 'empty';
}

// Catches up with the clock, also after the app has been in the background.
export function tick(w, now) {
  const events = [];
  while ((w.phase === 'timing' || w.phase === 'rest') && now >= w.endsAt) {
    const at = w.endsAt;
    if (w.phase === 'timing') {
      events.push({ type: completeSet(w, at), at });
    } else {
      endRest(w);
      events.push({ type: 'go', at });
    }
  }
  return events;
}

const RESUME_LIMIT = 12 * 60 * 60 * 1000;

// Prepares a saved workout for resuming, or returns null if there is nothing to resume.
export function restore(w, now) {
  if (!w || w.phase === 'over' || now - w.startedAt > RESUME_LIMIT) return null;
  // A timed set can't have been trusted to continue while the app was closed.
  if (w.phase === 'timing') w.phase = 'ready';
  return w;
}

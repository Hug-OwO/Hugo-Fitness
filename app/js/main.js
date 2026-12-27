import * as sound from './audio.js';
import * as fx from './fx.js';
import * as workout from './workout.js';
import { createStore } from './store.js';
import { setupEditor } from './editor.js';
import { createHistory, dayOf, streaks } from './history.js';
import { setupCalendar, streakAdvice } from './calendar.js';
import { setupSettings } from './settings.js';
import { $, open, ask, row, plural, planText, clock } from './ui.js';

const { WORK, REST } = fx;
const WHITE = '#ffffff';
const SAVED = 'hugo-fitness.workout';

const store = createStore(localStorage);
const history = createHistory(localStorage);
const streakNow = () => streaks(history.entries(), dayOf(Date.now()));
const weeksText = (n) => `${n}-week streak`;
const ring = $('ring');

let active = null;
let lastTick = 0;
let lockedUntil = 0;

// Screens
function openMenu() {
  active = null;
  releaseScreen();
  const saved = loadSaved();
  $('resume').hidden = !saved;
  if (saved) $('resume').textContent = `Resume ${saved.session.title}`;
  const streak = streakNow();
  $('menu-streak').hidden = !streak.current;
  $('menu-streak-count').textContent = weeksText(streak.current);
  $('menu-streak-advice').textContent = streakAdvice(streak);
  open('menu');
}

function openPicker() {
  const sessions = store.sessions().map(store.shownSession);
  $('session-list').replaceChildren(...sessions.map((session) => {
    const empty = !session.items.length;
    const button = row(
      session,
      [session.description, empty ? 'Add exercises under Edit sessions first' : plural(session.items.length, 'exercise')],
      () => begin(session),
    );
    button.disabled = empty;
    return button;
  }));
  $('no-sessions').hidden = sessions.length > 0;
  open('picker');
}
// Saving, so a workout survives the app being closed
function save() {
  if (active && active.phase !== 'over') localStorage.setItem(SAVED, JSON.stringify(active));
  else localStorage.removeItem(SAVED);
}
function loadSaved() {
  try {
    return workout.restore(JSON.parse(localStorage.getItem(SAVED)), Date.now());
  } catch {
    return null;
  }
}

// Workout
async function begin(session) {
  const saved = loadSaved();
  if (saved && !await ask({
    title: 'Start over?',
    text: `${saved.session.title} is still in progress. Starting a new session ends it.`,
    yes: 'Start new session',
    no: 'Go back',
  })) return;
  run(workout.start(session, Date.now()));
}

function run(state) {
  active = state;
  lastTick = 0;
  sound.wake();
  keepAwake();
  save();
  open('workout');
  render();
  fx.slideIn($('card'));
  loop();
}

function setRing(percent) {
  $('fill').style.strokeDasharray = `${percent} 100`;
  // A zero-length round line would still draw a dot.
  $('fill').style.opacity = percent > 0 ? 1 : 0;
}

function render() {
  const { items } = active.session;
  const over = active.phase === 'over';
  const between = !over && workout.isBetweenExercises(active);
  const shown = Math.min(active.index + (between ? 1 : 0), items.length - 1);
  const item = items[shown];

  $('position').textContent = `Exercise ${shown + 1} of ${items.length}`;
  $('progress').replaceChildren(...items.map((_, i) => {
    const bar = document.createElement('i');
    if (active.finished.includes(i)) bar.dataset.state = 'done';
    else if (i === shown && !over) bar.dataset.state = 'now';
    else if (i < active.index) bar.dataset.state = 'skipped';
    return bar;
  }));

  $('card-note').textContent = between ? 'Up next' : '';
  $('card-icon').textContent = item.icon;
  $('card-title').textContent = item.title;
  $('card-description').textContent = item.description;
  $('card-plan').textContent = planText(item);

  // Nothing to complete until the next exercise has opened.
  $('complete').style.visibility = between || over ? 'hidden' : 'visible';

  const counting = active.phase === 'rest' || active.phase === 'timing';
  ring.dataset.phase = active.phase;
  ring.classList.toggle('counting', counting);
  if (counting) {
    $('ring-sub').textContent = active.phase === 'rest' ? 'Tap to skip rest' : `Set ${active.set + 1} of ${item.sets}`;
    renderCountdown();
  } else {
    $('ring-main').textContent = over ? 'Done' : item.target.type === 'time' ? 'Start' : 'Set done';
    $('ring-sub').textContent = over ? '' : `Set ${active.set + 1} of ${item.sets}`;
    setRing(over ? 100 : (active.set / item.sets) * 100);
  }
}

function renderCountdown() {
  const item = workout.current(active);
  const total = active.phase === 'rest' ? item.rest : item.target.value;
  const left = Math.max(active.endsAt - Date.now(), 0) / 1000;
  const seconds = Math.ceil(left);
  $('ring-main').textContent = clock(seconds);
  setRing((left / total) * 100);
  if (seconds > 3) lastTick = 0;
  else if (seconds > 0 && seconds !== lastTick) {
    lastTick = seconds;
    sound.tick(seconds);
  }
}

let frame = 0;
function loop() {
  cancelAnimationFrame(frame);
  if (!active || active.phase === 'over') return;
  for (const { type, at } of workout.tick(active, Date.now())) {
    // No late fireworks for things that happened while the app was hidden.
    react(type, Date.now() - at < 1000);
  }
  if (!active || active.phase === 'over') return;
  if (active.phase === 'rest' || active.phase === 'timing') renderCountdown();
  frame = requestAnimationFrame(loop);
}

function react(type, celebrate = true) {
  if (!type) return;
  lastTick = 0;
  // Counts from the first finished exercise, even if the session is ended early.
  if (active.finished.length && history.record(active, dayOf(Date.now()))) active.streakGrew = true;
  save();
  render();
  const at = fx.centreOf(ring);
  const progress = active.index / active.session.items.length;

  if (type === 'session') return finish();
  if (type === 'empty') return openMenu();
  if (type === 'skip' || type === 'exercise') fx.slideIn($('card'));
  if (!celebrate) return;

  if (type === 'start' || type === 'skip') sound.click();
  if (type === 'go') {
    sound.go();
    fx.wave(at, { reach: 120, color: REST });
    fx.flash(REST, 0.2);
  }
  if (type === 'set') {
    sound.setDone(Math.round(progress * 4) + active.set - 1);
    fx.burst(at);
    fx.wave(at, { reach: 160 });
    fx.shake($('workout'), 7);
  }
  if (type === 'exercise') {
    sound.exerciseDone();
    fx.shout($('shout'), 'Exercise done');
    fx.burst(at, { count: 160, speed: 1000, colors: [WORK, WORK, WHITE] });
    fx.wave(at, { reach: 320 });
    fx.wave(at, { reach: 180, color: WHITE, life: 0.5 });
    fx.flash(WORK, 0.35);
    fx.shake($('workout'), 14);
  }
}

// A quick double tap should not complete two things.
function guarded(action) {
  return () => {
    if (!active || performance.now() < lockedUntil) return;
    lockedUntil = performance.now() + 350;
    sound.wake();
    keepAwake();
    react(action(active, Date.now()));
  };
}

function finish() {
  if ($('confirm').open) $('confirm').close('no');
  const { finished, session, streakGrew } = active;
  const { current } = streakNow();
  $('finale-streak').hidden = !current;
  $('finale-streak').textContent = weeksText(current);
  $('finale-count').textContent = `${finished.length} of ${plural(session.items.length, 'exercise')} finished`;
  sound.sessionDone();
  const hit = (delay, size) => setTimeout(() => {
    // Starts outside the text so it stays readable.
    const at = { x: innerWidth / 2, y: innerHeight / 2, radius: Math.min(innerWidth * 0.4, 180) };
    fx.burst(at, { count: size, speed: 1300, colors: [WORK, REST, WHITE] });
    fx.wave(at, { reach: Math.max(innerWidth, innerHeight) * 0.6, life: 1 });
    fx.shake($('finale'), 12);
  }, sound.SESSION_DROP_MS + delay);
  setTimeout(() => {
    $('finale').hidden = false;
    fx.flash(WORK, 0.5);
  }, sound.SESSION_DROP_MS);
  hit(0, 140);
  hit(300, 90);
  hit(600, 220);
  if (streakGrew) {
    setTimeout(() => {
      if ($('finale').hidden) return;
      sound.setDone(5);
      fx.pop($('finale-streak'));
      fx.burst(fx.centreOf($('finale-streak')), { count: 110, speed: 800, colors: [REST, WHITE] });
    }, sound.SESSION_DROP_MS + 1300);
  }
}

// Buttons
$('open-settings').addEventListener('click', setupSettings(localStorage, store, history, openMenu).open);
$('open-calendar').addEventListener('click', setupCalendar(history, openMenu).open);
const editor = setupEditor(store, openMenu);
$('edit-sessions').addEventListener('click', () => {
  // Asks the phone not to clear saved data when it runs low on space.
  navigator.storage?.persist?.();
  editor.open();
});
$('new-session').addEventListener('click', openPicker);
$('picker-back').addEventListener('click', openMenu);
$('resume').addEventListener('click', () => {
  const saved = loadSaved();
  if (saved) run(saved);
  else openMenu();
});
ring.addEventListener('click', guarded(workout.press));
$('complete').addEventListener('click', guarded(workout.skipExercise));
$('end').addEventListener('click', async () => {
  if (!active || active.phase === 'over') return;
  const yes = await ask({
    title: 'End session?',
    text: `You have finished ${active.finished.length} of ${plural(active.session.items.length, 'exercise')}. ${
      active.finished.length ? 'It still counts in your calendar.' : 'Finish at least one for it to count in your calendar.'}`,
    yes: 'End session',
    no: 'Keep going',
  });
  if (!yes || !active || active.phase === 'over') return;
  active = null;
  save();
  openMenu();
});
$('finale').addEventListener('click', () => {
  $('finale').hidden = true;
  openMenu();
});

// Keep the screen on during a workout
let wakeLock = null;
async function keepAwake() {
  if (wakeLock && !wakeLock.released) return;
  try {
    wakeLock = await navigator.wakeLock.request('screen');
    if (!active) releaseScreen();
  } catch {
    wakeLock = null; // Not supported, or battery saver is on.
  }
}
function releaseScreen() {
  if (wakeLock) wakeLock.release();
  wakeLock = null;
}
document.addEventListener('visibilitychange', () => {
  // The phone turns this off whenever the app is hidden.
  if (document.visibilityState !== 'visible' || !active) return;
  sound.wake();
  keepAwake();
});

// Offline copy and updates
if ('serviceWorker' in navigator) {
  const updating = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    // Show a new version at once, but never interrupt a workout.
    if (updating && !$('menu').hidden) location.reload();
  });
  navigator.serviceWorker.register('sw.js').catch((error) => console.warn('No offline copy:', error));
}

openMenu();

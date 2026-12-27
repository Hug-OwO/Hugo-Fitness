import * as sound from './audio.js';
import * as fx from './fx.js';

const SETS = 3;
const REST_SECONDS = 5;
const WORK = '#c6ff3d';
const REST = '#3de0ff';
const WHITE = '#ffffff';

const $ = (id) => document.getElementById(id);
const stage = $('stage');
const ring = $('ring');

let sets = 0;
let phase = 'work';
let restEnds = 0;
let lastTick = 0;
let lockedUntil = 0;

function setRing(percent) {
  const fill = $('fill');
  fill.style.strokeDasharray = `${percent} 100`;
  // A zero-length round line would still draw a dot.
  fill.style.opacity = percent > 0 ? 1 : 0;
}

function show() {
  ring.dataset.phase = phase;
  if (phase === 'work') {
    $('ring-main').textContent = 'Set done';
    $('ring-sub').textContent = `Set ${sets + 1} of ${SETS}`;
    setRing((sets / SETS) * 100);
  } else if (phase === 'done') {
    $('ring-main').textContent = 'Exercise done';
    $('ring-sub').textContent = 'Tap to go again';
    setRing(100);
  }
}

function completeSet() {
  const at = fx.centreOf(ring);
  sets += 1;
  if (sets === SETS) {
    phase = 'done';
    lockedUntil = performance.now() + 900;
    show();
    sound.exerciseDone();
    fx.burst(at, { count: 160, speed: 1000, colors: [WORK, WORK, WHITE] });
    fx.wave(at, { reach: 320 });
    fx.wave(at, { reach: 180, color: WHITE, life: 0.5 });
    fx.flash(WORK, 0.35);
    fx.shake(stage, 14);
    return;
  }
  sound.setDone(sets - 1);
  fx.burst(at, { count: 60 });
  fx.wave(at, { reach: 160 });
  fx.shake(stage, 7);
  phase = 'rest';
  restEnds = Date.now() + REST_SECONDS * 1000;
  lastTick = 0;
  show();
  rest();
}

// Uses the clock instead of counting, so it stays right after leaving the app.
function rest() {
  if (phase !== 'rest') return;
  const left = restEnds - Date.now();
  if (left <= 0) {
    endRest(left > -1000);
    return;
  }
  const seconds = Math.ceil(left / 1000);
  $('ring-main').textContent = seconds;
  $('ring-sub').textContent = 'Tap to skip rest';
  setRing((left / (REST_SECONDS * 1000)) * 100);
  if (seconds <= 3 && seconds !== lastTick) {
    lastTick = seconds;
    sound.tick(seconds);
  }
  requestAnimationFrame(rest);
}

function endRest(celebrate) {
  phase = 'work';
  show();
  if (!celebrate) return;
  sound.go();
  fx.wave(fx.centreOf(ring), { reach: 120, color: REST });
  fx.flash(REST, 0.2);
}

ring.addEventListener('click', () => {
  sound.wake();
  keepAwake();
  if (performance.now() < lockedUntil) return;
  if (phase === 'work') completeSet();
  else if (phase === 'rest') endRest(true);
  else {
    sets = 0;
    phase = 'work';
    show();
  }
});

let finaleTimers = [];
$('finish').addEventListener('click', () => {
  if (finaleTimers.length) return;
  keepAwake();
  sound.sessionDone();
  const drop = sound.SESSION_DROP_MS;
  const hit = (delay, size) => setTimeout(() => {
    // Starts outside the text so it stays readable.
    const at = { x: innerWidth / 2, y: innerHeight / 2, radius: Math.min(innerWidth * 0.4, 180) };
    fx.burst(at, { count: size, speed: 1300, colors: [WORK, REST, WHITE] });
    fx.wave(at, { reach: Math.max(innerWidth, innerHeight) * 0.6, life: 1 });
    fx.shake($('finale'), 12);
  }, drop + delay);
  finaleTimers = [
    setTimeout(() => {
      $('finale').hidden = false;
      fx.flash(WORK, 0.5);
    }, drop),
    hit(0, 140),
    hit(300, 90),
    hit(600, 220),
  ];
});
$('finale').addEventListener('click', () => {
  finaleTimers.forEach(clearTimeout);
  finaleTimers = [];
  $('finale').hidden = true;
});

$('modes').addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  for (const b of $('modes').children) b.setAttribute('aria-pressed', String(b === button));
  sound.setMode(button.dataset.mode);
  sound.setDone();
});

// Phone check
function report(id, ok, text) {
  $(id).textContent = text;
  $(id).classList.toggle('ok', ok);
}

let wakeLock = null;
let wakeWanted = false;
async function keepAwake() {
  wakeWanted = true;
  if (wakeLock && !wakeLock.released) return;
  try {
    wakeLock = await navigator.wakeLock.request('screen');
    report('c-awake', true, 'Yes');
  } catch {
    report('c-awake', false, 'No');
  }
}

document.addEventListener('visibilitychange', () => {
  // The phone releases the wake lock whenever the app is hidden.
  if (document.visibilityState !== 'visible' || !wakeWanted) return;
  sound.wake();
  keepAwake();
});

const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
report('c-installed', installed, installed ? 'Yes' : 'No');
report('c-audio', sound.modesSupported, sound.modesSupported ? 'Yes' : 'No');
sound.setMode('ambient');
show();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js')
    .then(() => navigator.serviceWorker.ready)
    .then(() => report('c-offline', true, 'Yes'))
    .catch(() => report('c-offline', false, 'No'));
} else {
  report('c-offline', false, 'No');
}

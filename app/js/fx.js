const canvas = document.getElementById('fx');
const flashLayer = document.getElementById('flash');
const pen = canvas.getContext('2d');

// Animations are reduced by the setting in the app or the one on the phone.
const phone = matchMedia('(prefers-reduced-motion: reduce)');
let reduced = false;
const isCalm = () => reduced || phone.matches;
const tellStyles = () => document.documentElement.classList.toggle('calm', isCalm());
phone.addEventListener('change', tellStyles);
export const phoneReducesMotion = () => phone.matches;
export function setReduced(value) {
  reduced = value;
  tellStyles();
}

// Colours come from the stylesheet, so they only need changing there.
const color = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
export const WORK = color('--work');
export const REST = color('--rest');

let sparks = [];
let waves = [];
let last = 0;
let running = false;

function resize() {
  const scale = Math.min(devicePixelRatio || 1, 2);
  canvas.width = innerWidth * scale;
  canvas.height = innerHeight * scale;
  pen.setTransform(scale, 0, 0, scale, 0, 0);
}
addEventListener('resize', resize);
resize();

function frame(time) {
  const dt = Math.min((time - last) / 1000, 0.05);
  last = time;
  pen.clearRect(0, 0, innerWidth, innerHeight);
  pen.globalCompositeOperation = 'lighter';
  pen.lineCap = 'round';

  waves = waves.filter((w) => (w.age += dt) < w.life);
  for (const w of waves) {
    const p = w.age / w.life;
    pen.globalAlpha = (1 - p) ** 2;
    pen.strokeStyle = w.color;
    pen.lineWidth = 14 * (1 - p) + 1;
    pen.beginPath();
    pen.arc(w.x, w.y, w.start + w.reach * (1 - (1 - p) ** 3), 0, Math.PI * 2);
    pen.stroke();
  }

  sparks = sparks.filter((s) => (s.age += dt) < s.life);
  for (const s of sparks) {
    const drag = Math.exp(-2.6 * dt);
    s.vx *= drag;
    s.vy = s.vy * drag + 420 * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    pen.globalAlpha = 1 - s.age / s.life;
    pen.strokeStyle = s.color;
    pen.lineWidth = s.size;
    pen.beginPath();
    pen.moveTo(s.x, s.y);
    pen.lineTo(s.x - s.vx * 0.03, s.y - s.vy * 0.03);
    pen.stroke();
  }

  pen.globalAlpha = 1;
  running = sparks.length > 0 || waves.length > 0;
  if (running) requestAnimationFrame(frame);
  else pen.clearRect(0, 0, innerWidth, innerHeight);
}

function start() {
  if (running) return;
  running = true;
  last = performance.now();
  requestAnimationFrame(frame);
}

export function centreOf(element) {
  const box = element.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2, radius: box.width / 2 };
}

export function burst({ x, y, radius = 0 }, { count = 60, speed = 700, colors = [WORK] } = {}) {
  if (isCalm()) return;
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const v = speed * (0.35 + Math.random() * 0.9);
    sparks.push({
      x: x + Math.cos(angle) * radius,
      y: y + Math.sin(angle) * radius,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v,
      size: 1.5 + Math.random() * 3.5,
      age: 0,
      life: 0.5 + Math.random() * 0.8,
      color: colors[i % colors.length],
    });
  }
  start();
}

export function wave({ x, y, radius = 0 }, { reach = 200, color = WORK, life = 0.7 } = {}) {
  if (isCalm()) return;
  waves.push({ x, y, start: radius, reach, color, life, age: 0 });
  start();
}

// One soft flash per event; never strobes.
export function flash(color, strength = 0.3) {
  flashLayer.style.background = color;
  flashLayer.animate([{ opacity: isCalm() ? strength / 3 : strength }, { opacity: 0 }], { duration: 380, easing: 'ease-out' });
}

export function slideIn(element) {
  if (isCalm()) return;
  element.animate(
    [{ transform: 'translateX(70%) rotate(5deg)', opacity: 0 }, { transform: 'none', opacity: 1 }],
    { duration: 420, easing: 'cubic-bezier(.2, 1.3, .4, 1)' },
  );
}

export function pop(element) {
  if (isCalm()) return;
  element.animate(
    [{ transform: 'none' }, { transform: 'scale(1.6)', offset: 0.3 }, { transform: 'none' }],
    { duration: 600, easing: 'cubic-bezier(.2, 1.4, .4, 1)' },
  );
}

// A big word that slams in and fades away.
export function shout(element, text) {
  element.textContent = text;
  const slam = isCalm() ? 'none' : 'scale(2.2)';
  element.animate([
    { opacity: 0, transform: slam },
    { opacity: 1, transform: 'none', offset: 0.18 },
    { opacity: 1, transform: 'none', offset: 0.75 },
    { opacity: 0, transform: 'none' },
  ], { duration: 1300, easing: 'ease-out' });
}

export function shake(element, size = 8) {
  if (isCalm()) return;
  const frames = [];
  for (let i = 0; i <= 8; i++) {
    const s = size * (1 - i / 8);
    frames.push({ transform: `translate(${(i % 2 ? 1 : -1) * s}px, ${(Math.random() * 2 - 1) * s}px)` });
  }
  element.animate(frames, { duration: 340 });
}

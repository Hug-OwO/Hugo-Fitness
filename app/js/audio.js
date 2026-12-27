// All sounds are generated here, so there are no audio files to download.

let ctx = null;
let master = null;
let volume = 1;

// The compressor adds volume of its own; this keeps the loudest sounds from crackling.
const CEILING = 0.72;
// Squared, because that is closer to how loudness is heard.
const level = () => CEILING * volume ** 2;
export function setVolume(value) {
  volume = value;
  if (master) master.gain.value = level();
}

let out = null;
let reverb = null;
let noiseBuffer = null;

// Plays alongside music instead of stopping it. Chosen after testing on the iPhone.
if ('audioSession' in navigator) navigator.audioSession.type = 'ambient';

function makeNoise(seconds, shape) {
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * shape(i / data.length);
  return buffer;
}

function build() {
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -10;
  limiter.ratio.value = 12;
  limiter.attack.value = 0.002;
  limiter.release.value = 0.15;
  out = ctx.createGain();
  out.gain.value = 0.8;
  master = ctx.createGain();
  master.gain.value = level();
  out.connect(limiter).connect(master).connect(ctx.destination);

  const convolver = ctx.createConvolver();
  convolver.buffer = makeNoise(1.6, (p) => (1 - p) ** 3);
  reverb = ctx.createGain();
  reverb.gain.value = 0.35;
  reverb.connect(convolver).connect(out);
  noiseBuffer = makeNoise(1, () => 1);
}

// Call from a tap: iPhones only allow sound to start after one.
export function wake() {
  if (!ctx) build();
  // iOS also uses "interrupted", for example after a phone call.
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
}

function now() {
  wake();
  return ctx.currentTime + 0.01;
}

function tone(t, { type = 'sine', from, to = from, length, gain, attack = 0.004, wet = false }) {
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + length * 0.6);
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(gain, t + attack);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(amp).connect(out);
  if (wet) amp.connect(reverb);
  osc.start(t);
  osc.stop(t + length + 0.02);
}

function noise(t, { from, to = from, length, gain, attack = 0.002, wet = false }) {
  const src = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const amp = ctx.createGain();
  src.buffer = noiseBuffer;
  src.loop = true;
  filter.type = 'bandpass';
  filter.Q.value = 0.8;
  filter.frequency.setValueAtTime(from, t);
  filter.frequency.exponentialRampToValueAtTime(to, t + length);
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(gain, t + attack);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + length);
  src.connect(filter).connect(amp).connect(out);
  if (wet) amp.connect(reverb);
  src.start(t);
  src.stop(t + length + 0.02);
}

// The triangle layer keeps the hit audible on phone speakers, which can't play deep bass.
function impact(t, power = 1) {
  tone(t, { from: 170, to: 42, length: 0.45, gain: 0.9 * power });
  tone(t, { type: 'triangle', from: 420, to: 110, length: 0.2, gain: 0.5 * power });
  noise(t, { from: 3200, to: 500, length: 0.1, gain: 0.6 * power, wet: true });
}

const step = (base, semitones) => base * 2 ** (semitones / 12);

export function setDone(level = 0) {
  const t = now();
  const root = step(440, level * 2);
  impact(t);
  [0, 7, 12].forEach((s, i) =>
    tone(t + 0.05 + i * 0.045, { type: 'triangle', from: step(root, s), length: 0.4, gain: 0.22, wet: true }));
}

export function tick(secondsLeft) {
  const t = now();
  tone(t, { type: 'triangle', from: step(660, (3 - secondsLeft) * 3), length: 0.12, gain: 0.35 });
}

// Neutral on purpose: starting a timer or skipping is not a reward.
export function click() {
  const t = now();
  tone(t, { type: 'triangle', from: 330, to: 300, length: 0.1, gain: 0.3 });
}

export function go() {
  const t = now();
  tone(t, { type: 'sawtooth', from: 880, to: 1320, length: 0.22, gain: 0.22, wet: true });
  tone(t, { type: 'triangle', from: 1320, length: 0.4, gain: 0.35, wet: true });
  noise(t, { from: 1200, to: 6000, length: 0.18, gain: 0.25 });
}

export function exerciseDone() {
  const t = now();
  impact(t, 1);
  impact(t + 0.16, 1);
  [0, 4, 7, 12, 16].forEach((s, i) =>
    tone(t + 0.16 + i * 0.06, { type: 'triangle', from: step(523.25, s), length: 0.7, gain: 0.22, wet: true }));
}

export function sessionDone() {
  const t = now();
  noise(t, { from: 300, to: 7000, length: 0.7, attack: 0.6, gain: 0.4, wet: true });
  tone(t, { type: 'sawtooth', from: 110, to: 440, length: 0.7, attack: 0.5, gain: 0.15, wet: true });
  const drop = t + 0.7;
  impact(drop, 1);
  impact(drop + 0.3, 0.8);
  impact(drop + 0.6, 1);
  [[0, 4, 7], [5, 9, 12], [7, 12, 16, 19, 24]].forEach((chord, i) =>
    chord.forEach((s) =>
      tone(drop + i * 0.3, { type: 'triangle', from: step(392, s), length: i === 2 ? 2.2 : 0.5, gain: 0.16, wet: true })));
}

// How long the build-up lasts before the drop, so the visuals can match it.
export const SESSION_DROP_MS = 700;

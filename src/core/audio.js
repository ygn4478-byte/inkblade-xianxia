// Chinese pentatonic scale frequencies (C4..A5)
const PENTATONIC = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0];

let ctx = null;
let muted = false;
let noiseBuffer = null;

function ensureContext() {
  if (muted) return null;
  if (!ctx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      ctx = new AudioCtx();
    } catch {
      return null;
    }
  }
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

function getNoiseBuffer(ac) {
  if (noiseBuffer) return noiseBuffer;
  const len = Math.floor(ac.sampleRate * 0.25);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buf;
  return buf;
}

function tone(freq, duration, type = 'sine', gainPeak = 0.08, endFreq = null, delay = 0) {
  const ac = ensureContext();
  if (!ac) return;
  const t = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (endFreq !== null) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + duration);
  }
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(gainPeak, t + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(t);
  osc.stop(t + duration + 0.02);
}

function noiseBurst(duration, freq, q = 1.6, gainPeak = 0.06, delay = 0) {
  const ac = ensureContext();
  if (!ac) return;
  const t = ac.currentTime + delay;
  const src = ac.createBufferSource();
  src.buffer = getNoiseBuffer(ac);
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(freq, t);
  filter.Q.setValueAtTime(q, t);
  const gain = ac.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(gainPeak, t + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(ac.destination);
  src.start(t);
  src.stop(t + duration + 0.02);
}

export function unlock() {
  ensureContext();
}

export function setMuted(value) {
  muted = Boolean(value);
}

export function isMuted() {
  return muted;
}

export function playClick() {
  tone(PENTATONIC[5], 0.09, 'triangle', 0.055, PENTATONIC[6]);
}

export function playSword() {
  const idx = 4 + Math.floor(Math.random() * 4);
  noiseBurst(0.08, 1900 + Math.random() * 500, 2.2, 0.032);
  tone(PENTATONIC[idx] * 1.15, 0.09, 'triangle', 0.028, PENTATONIC[idx] * 0.72);
}

export function playDash() {
  noiseBurst(0.16, 850, 1.2, 0.07);
  tone(420, 0.14, 'sine', 0.04, 180);
}

export function playPerfectDodge() {
  tone(PENTATONIC[5], 0.28, 'sine', 0.085, PENTATONIC[5] * 1.02, 0);
  tone(PENTATONIC[7], 0.36, 'triangle', 0.07, PENTATONIC[7], 0.05);
  tone(PENTATONIC[9], 0.45, 'sine', 0.06, PENTATONIC[9], 0.11);
  noiseBurst(0.2, 2400, 2.5, 0.045, 0);
}

export function playSkill(id) {
  if (id === 'wanjian') {
    noiseBurst(0.24, 2200, 1.4, 0.085);
    [5, 6, 7, 8, 9].forEach((n, i) => {
      tone(PENTATONIC[n], 0.28, 'triangle', 0.055, PENTATONIC[n] * 0.98, i * 0.042);
    });
    tone(140, 0.32, 'sine', 0.08, 65, 0);
  } else if (id === 'bagua') {
    tone(PENTATONIC[2], 0.4, 'sine', 0.07, PENTATONIC[4], 0);
    tone(PENTATONIC[5], 0.38, 'triangle', 0.05, PENTATONIC[7], 0.08);
  } else {
    noiseBurst(0.22, 1200, 0.8, 0.09);
    tone(190, 0.3, 'sawtooth', 0.06, 55, 0);
  }
}

export function playHit(heavy = false) {
  if (heavy) {
    noiseBurst(0.14, 520, 1.1, 0.085);
    tone(135, 0.16, 'triangle', 0.08, 52);
  } else {
    noiseBurst(0.06, 1100, 1.8, 0.032);
    tone(280 + Math.random() * 80, 0.06, 'sine', 0.028, 120);
  }
}

export function playEnemyDown() {
  noiseBurst(0.14, 720, 1.2, 0.055);
  tone(PENTATONIC[3], 0.14, 'triangle', 0.045, PENTATONIC[0] * 0.75);
}

export function playBossWarn() {
  tone(110, 0.48, 'sawtooth', 0.055, 82, 0);
  tone(PENTATONIC[0] * 0.5, 0.55, 'triangle', 0.07, 98, 0.14);
}

export function playVictory() {
  [0, 2, 3, 5, 7, 9].forEach((n, i) => {
    tone(PENTATONIC[n], 0.46, 'triangle', 0.065, PENTATONIC[n], i * 0.09);
  });
}

export function playDefeat() {
  [4, 2, 1, 0].forEach((n, i) => {
    tone(PENTATONIC[n] * 0.75, 0.42, 'sine', 0.065, PENTATONIC[n] * 0.68, i * 0.12);
  });
}

// Chinese pentatonic scale frequencies (C4..E6)
const PENTATONIC = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
const MODE_CFG = {
  title: { tempo: 1150, notes: [0, 2, 3, 5, 7, 5, 3, 2], octave: 0.5, drone: 130.81, gain: 0.022 },
  story: { tempo: 980, notes: [0, 3, 4, 5, 4, 2, 3, 0], octave: 0.5, drone: 146.83, gain: 0.02 },
  combat: { tempo: 340, notes: [0, 2, 4, 5, 7, 4, 3, 5, 8, 7, 5, 2], octave: 0.5, drone: 98.0, gain: 0.018 },
  boss: { tempo: 245, notes: [0, 0, 3, 2, 0, 4, 3, 2, 0, 5, 4, 3], octave: 0.5, drone: 73.42, gain: 0.022 },
  ending: { tempo: 920, notes: [0, 2, 5, 7, 9, 7, 5, 3], octave: 0.5, drone: 130.81, gain: 0.024 }
};

let ctx = null;
let master = null;
let muted = false;
let noiseBuffer = null;
let ambientTimer = 0;
let ambientMode = null;
let ambientStep = 0;
let droneOsc = null;
let droneGain = null;

function ensureContext() {
  if (muted) return null;
  if (!ctx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      ctx = new AudioCtx();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.ratio.value = 6;
      master = ctx.createGain();
      master.gain.value = 0.85;
      master.connect(comp);
      comp.connect(ctx.destination);
    } catch {
      return null;
    }
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function outNode(ac) {
  return master || ac.destination;
}

function getNoiseBuffer(ac) {
  if (noiseBuffer) return noiseBuffer;
  const len = Math.floor(ac.sampleRate * 0.45);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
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
  if (endFreq !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + duration);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(gainPeak, t + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(gain);
  gain.connect(outNode(ac));
  osc.start(t);
  osc.stop(t + duration + 0.02);
}

function noiseBurst(duration, freq, q = 1.6, gainPeak = 0.06, delay = 0, filterType = 'bandpass') {
  const ac = ensureContext();
  if (!ac) return;
  const t = ac.currentTime + delay;
  const src = ac.createBufferSource();
  src.buffer = getNoiseBuffer(ac);
  const filter = ac.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.setValueAtTime(freq, t);
  filter.Q.setValueAtTime(q, t);
  const gain = ac.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(gainPeak, t + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(outNode(ac));
  src.start(t);
  src.stop(t + duration + 0.02);
}

function stopDrone() {
  if (droneOsc) {
    try { droneOsc.stop(); } catch {}
    droneOsc = null;
  }
  droneGain = null;
}

function startDrone(freq, level) {
  stopDrone();
  const ac = ensureContext();
  if (!ac) return;
  const osc = ac.createOscillator();
  const filt = ac.createBiquadFilter();
  const gain = ac.createGain();
  osc.type = 'triangle';
  osc.frequency.value = freq;
  filt.type = 'lowpass';
  filt.frequency.value = 320;
  gain.gain.value = 0.0001;
  gain.gain.linearRampToValueAtTime(level, ac.currentTime + 0.6);
  osc.connect(filt);
  filt.connect(gain);
  gain.connect(outNode(ac));
  osc.start();
  droneOsc = osc;
  droneGain = gain;
}

export function stopAmbient() {
  if (ambientTimer) { clearInterval(ambientTimer); ambientTimer = 0; }
  stopDrone();
}

export function startAmbient(mode = 'title') {
  ambientMode = MODE_CFG[mode] ? mode : 'title';
  stopAmbient();
  if (muted) return;
  const cfg = MODE_CFG[ambientMode];
  const ac = ensureContext();
  if (!ac) return;
  ambientStep = 0;
  startDrone(cfg.drone, ambientMode === 'boss' ? 0.028 : 0.018);
  ambientTimer = setInterval(() => {
    if (muted) { stopAmbient(); return; }
    if (!ctx || ctx.state !== 'running') return;
    const idx = cfg.notes[ambientStep % cfg.notes.length];
    const freq = PENTATONIC[idx] * cfg.octave;
    const isAccent = ambientStep % 4 === 0;
    const pluckType = ambientMode === 'boss' ? 'sawtooth' : 'triangle';
    if (ambientMode === 'combat' || ambientMode === 'boss') {
      tone(freq, 0.24, pluckType, isAccent ? cfg.gain : cfg.gain * 0.65, freq * 0.992);
      if (isAccent) {
        tone(cfg.drone * 0.95, 0.16, 'sine', ambientMode === 'boss' ? 0.045 : 0.03, 42);
      }
      if (ambientMode === 'boss' && ambientStep % 2 === 1) {
        noiseBurst(0.05, 900, 2.0, 0.012);
      }
    } else {
      tone(freq * (isAccent ? 1 : 2), 0.95, 'sine', cfg.gain * (isAccent ? 1.15 : 0.72), freq * (isAccent ? 1.002 : 1.995));
      if (ambientStep % 8 === 0) tone(PENTATONIC[5], 1.1, 'triangle', cfg.gain * 0.55, PENTATONIC[5] * 0.998, 0.18);
    }
    ambientStep += 1;
  }, cfg.tempo);
}

export function unlock() {
  ensureContext();
  if (ambientMode && !ambientTimer && !muted) startAmbient(ambientMode);
}

export function setMuted(value) {
  muted = Boolean(value);
  if (muted) stopAmbient();
  else if (ambientMode) startAmbient(ambientMode);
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
  tone(PENTATONIC[9], 0.48, 'sine', 0.065, PENTATONIC[9], 0.11);
  noiseBurst(0.22, 2400, 2.5, 0.048, 0);
}

export function playSkill(id) {
  if (id === 'wanjian') {
    noiseBurst(0.28, 2500, 1.2, 0.085);
    [5, 6, 7, 8, 9, 10].forEach((n, i) => {
      tone(PENTATONIC[n], 0.3, 'triangle', 0.052, PENTATONIC[n] * 1.02, i * 0.036);
      tone(PENTATONIC[n] * 2, 0.16, 'sine', 0.018, PENTATONIC[n] * 1.9, i * 0.036);
    });
    tone(145, 0.34, 'sine', 0.075, 68, 0);
  } else if (id === 'bagua') {
    // Deep temple bronze bell + harmonic cyan shimmer pad
    tone(196, 1.05, 'sine', 0.09, 194, 0);
    tone(392, 0.75, 'triangle', 0.045, 389, 0);
    tone(528, 0.6, 'sine', 0.025, 524, 0.02);
    [4, 6, 7, 9].forEach((n, i) => tone(PENTATONIC[n], 0.55, 'sine', 0.026, PENTATONIC[n], 0.06 + i * 0.07));
  } else if (id === 'shenlei') {
    // Electric snap crackle + low-pass sub-bass thunder roll
    noiseBurst(0.08, 3800, 1.8, 0.1, 0, 'highpass');
    noiseBurst(0.42, 420, 0.9, 0.12, 0.03, 'lowpass');
    tone(165, 0.44, 'sawtooth', 0.05, 42, 0.01);
    tone(92, 0.52, 'sine', 0.095, 34, 0.02);
  } else {
    noiseBurst(0.22, 1200, 0.8, 0.08);
    tone(190, 0.3, 'sawtooth', 0.05, 55, 0);
  }
}

export function playHit(heavy = false) {
  if (heavy) {
    noiseBurst(0.14, 520, 1.1, 0.082);
    tone(135, 0.16, 'triangle', 0.075, 52);
  } else {
    noiseBurst(0.06, 1100, 1.8, 0.03);
    tone(280 + Math.random() * 80, 0.06, 'sine', 0.026, 120);
  }
}

export function playEnemyDown() {
  noiseBurst(0.14, 720, 1.2, 0.055);
  tone(PENTATONIC[3], 0.14, 'triangle', 0.045, PENTATONIC[0] * 0.75);
}

export function playBossWarn() {
  tone(110, 0.48, 'sawtooth', 0.05, 82, 0);
  tone(PENTATONIC[0] * 0.5, 0.55, 'triangle', 0.068, 98, 0.14);
}

export function playBossPhase() {
  noiseBurst(0.32, 340, 0.8, 0.1, 0, 'lowpass');
  tone(98, 0.65, 'sawtooth', 0.065, 58, 0);
  [3, 2, 0].forEach((n, i) => tone(PENTATONIC[n] * 0.5, 0.55, 'triangle', 0.055, PENTATONIC[n] * 0.48, 0.08 + i * 0.1));
}

export function playShieldBreak() {
  noiseBurst(0.24, 3200, 1.5, 0.11, 0, 'highpass');
  [9, 7, 5, 3, 0].forEach((n, i) => tone(PENTATONIC[n] * 1.15, 0.28, 'triangle', 0.055, PENTATONIC[n] * 0.8, i * 0.04));
  tone(120, 0.42, 'sine', 0.09, 44, 0.04);
}

export function playBreakthrough() {
  [0, 2, 4, 5, 7, 9, 10].forEach((n, i) => tone(PENTATONIC[n], 0.52, 'triangle', 0.055, PENTATONIC[n] * 1.005, i * 0.075));
  tone(196, 0.8, 'sine', 0.06, 196, 0);
}

export function playEnding(theme = 'taixu') {
  const seq = theme === 'qinglian' ? [0, 2, 5, 7, 9, 10] : theme === 'chisha' ? [4, 3, 2, 0, 2, 5] : [0, 3, 5, 7, 5, 9];
  seq.forEach((n, i) => tone(PENTATONIC[n] * (theme === 'chisha' ? 0.75 : 1), 0.78, 'sine', 0.06, PENTATONIC[n] * (theme === 'chisha' ? 0.74 : 1), i * 0.16));
}

export function playVictory() {
  [0, 2, 3, 5, 7, 9].forEach((n, i) => tone(PENTATONIC[n], 0.46, 'triangle', 0.062, PENTATONIC[n], i * 0.09));
}

export function playDefeat() {
  [4, 2, 1, 0].forEach((n, i) => tone(PENTATONIC[n] * 0.75, 0.42, 'sine', 0.062, PENTATONIC[n] * 0.68, i * 0.12));
}

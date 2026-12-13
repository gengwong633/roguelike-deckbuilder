// audio.js — tiny synthesized bleeps, no audio files. The context is only
// created after a user gesture, and the mute toggle silences everything.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'triangle', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  playCard() { tone(520, 0.09, 'triangle', 0.10, 760); },
  hit() { tone(180, 0.14, 'sawtooth', 0.14, 70); },
  bigHit() { tone(130, 0.26, 'sawtooth', 0.20, 45); tone(65, 0.3, 'square', 0.12, 40); },
  block() { tone(340, 0.10, 'square', 0.07, 300); },
  burn() { tone(900, 0.22, 'sawtooth', 0.05, 240); },
  coin() { tone(1180, 0.08, 'square', 0.06); tone(1560, 0.14, 'square', 0.06, null, 0.07); },
  heal() { tone(523, 0.16, 'sine', 0.12); tone(784, 0.22, 'sine', 0.12, null, 0.1); },
  hurt() { tone(220, 0.2, 'sawtooth', 0.16, 110); },
  turn() { tone(392, 0.1, 'triangle', 0.09); },
  victory() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.24, 'triangle', 0.13, null, i * 0.13)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'triangle', 0.13, null, i * 0.16)); },
  select() { tone(660, 0.06, 'triangle', 0.07); },
};

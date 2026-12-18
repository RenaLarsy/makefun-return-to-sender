// audio.js — tiny WebAudio post-office sounds, all synthesized, no files.
let ctx = null;
let muted = false;
export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, delay = 0, slideTo = null) {
  if (muted) return;
  const ac = ensureContext();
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
  play() { tone(520, 0.12, 'triangle', 0.14, 0, 880); },
  flip() { tone(880, 0.14, 'triangle', 0.12, 0.05, 440); },
  hit() { tone(150, 0.18, 'square', 0.10, 0, 70); },
  shield() { tone(330, 0.16, 'sine', 0.12); tone(495, 0.16, 'sine', 0.08, 0.06); },
  heal() { tone(523, 0.14, 'sine', 0.10); tone(659, 0.14, 'sine', 0.10, 0.09); tone(784, 0.2, 'sine', 0.10, 0.18); },
  venom() { tone(220, 0.25, 'sawtooth', 0.05, 0, 110); },
  seal() { tone(196, 0.2, 'triangle', 0.16); tone(98, 0.3, 'triangle', 0.14, 0.08); },
  stamp() { tone(110, 0.16, 'square', 0.16, 0, 55); tone(740, 0.1, 'triangle', 0.1, 0.07); },
  relic() { [659, 880, 1174].forEach((f, i) => tone(f, 0.24, 'triangle', 0.13, i * 0.1)); },
  draw() { tone(700, 0.07, 'triangle', 0.07, 0, 980); },
  denied() { tone(180, 0.12, 'square', 0.07); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.28, 'triangle', 0.14, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.32, 'triangle', 0.13, i * 0.16)); },
};

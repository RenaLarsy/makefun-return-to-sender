// audio.js — tiny WebAudio post-office sounds, all oscillators, no files.
// Paper flicks, stamp thumps and a soft "boomerang" whoosh for returns.

let ctx = null;
let muted = false;

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, dur, type = "sine", gain = 0.08, slideTo = null, delay = 0) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const t = a.currentTime + delay;
  const osc = a.createOscillator(), g = a.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(a.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}

function noise(dur, gain = 0.05, delay = 0) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const t = a.currentTime + delay;
  const buf = a.createBuffer(1, a.sampleRate * dur, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = a.createBufferSource(); src.buffer = buf;
  const g = a.createGain(); g.gain.value = gain;
  const f = a.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 1800;
  src.connect(f).connect(g).connect(a.destination);
  src.start(t);
}

export const sfx = {
  draw()   { noise(0.08, 0.04); },
  play()   { noise(0.12, 0.07); tone(320, 0.12, "triangle", 0.06, 520); },
  hit()    { tone(140, 0.18, "square", 0.07, 70); noise(0.1, 0.06); },
  block()  { tone(520, 0.14, "sine", 0.07, 780); },
  heal()   { tone(523, 0.16, "sine", 0.06); tone(784, 0.2, "sine", 0.06, null, 0.1); },
  returnCard() { tone(900, 0.28, "sine", 0.05, 300); noise(0.22, 0.03); },
  seal()   { tone(110, 0.22, "square", 0.09, 60); noise(0.06, 0.08); },
  chain()  { [660, 880, 1100].forEach((f, i) => tone(f, 0.12, "triangle", 0.06, null, i * 0.07)); },
  hurt()   { tone(200, 0.2, "sawtooth", 0.06, 90); },
  win()    { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, "triangle", 0.08, null, i * 0.13)); },
  lose()   { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.34, "triangle", 0.07, null, i * 0.16)); },
  toggleMute() { muted = !muted; return muted; },
  get muted() { return muted; },
};

// Tiny synthesized harbor sounds: no audio files, everything is made
// with oscillators and filtered noise the first time a key is pressed.
let ctx = null;
let muted = false;
export const setMuted = (m) => { muted = m; };
export const isMuted = () => muted;

function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted || !ensure()) return;
  const t0 = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t0); o.stop(t0 + dur + 0.02);
}
function noise(dur, gain = 0.1, freq = 900, delay = 0) {
  if (muted || !ensure()) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(f).connect(g).connect(ctx.destination);
  src.start(t0);
}
export const sfx = {
  cast:   () => noise(0.35, 0.07, 1600),
  splash: () => { noise(0.3, 0.14, 700); tone(320, 0.18, 'sine', 0.05, 140); },
  nibble: () => tone(880, 0.07, 'sine', 0.05),
  bite:   () => { tone(1320, 0.12, 'square', 0.06); tone(1760, 0.16, 'square', 0.06, null, 0.1); noise(0.25, 0.12, 900); },
  hook:   () => tone(520, 0.14, 'triangle', 0.12, 900),
  reel:   () => tone(1500 + Math.random() * 500, 0.03, 'square', 0.015),
  run:    () => tone(220, 0.3, 'sawtooth', 0.05, 160),
  snap:   () => { tone(2400, 0.08, 'square', 0.1, 300); noise(0.2, 0.1, 2400); },
  escape: () => tone(600, 0.35, 'sine', 0.08, 240),
  coin:   () => { tone(1568, 0.09, 'square', 0.05); tone(2093, 0.18, 'square', 0.05, null, 0.08); },
  catch:  () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.11, null, i * 0.11)),
  buy:    () => { tone(784, 0.1, 'triangle', 0.1); tone(1175, 0.16, 'triangle', 0.1, null, 0.09); },
  deny:   () => tone(196, 0.18, 'square', 0.06),
  gull:   () => tone(1400, 0.22, 'sine', 0.025, 900),
};

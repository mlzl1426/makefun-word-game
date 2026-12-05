// Tiny WebAudio synth: blips for drafting, a rising arpeggio for chain growth,
// a low thud for damage. No audio files, no network — oscillators only.
let ctx = null;

function ensureCtx() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, gainValue, when) {
  const c = ensureCtx();
  if (!c) return;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  const t = c.currentTime + (when || 0);
  gain.gain.setValueAtTime(gainValue, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(c.destination);
  osc.start(t);
  osc.stop(t + dur);
}

export function sfxDraft() {
  tone(660, 0.08, 'triangle', 0.08, 0);
}

export function sfxWord(chain) {
  const base = 440 + chain * 40;
  tone(base, 0.1, 'triangle', 0.1, 0);
  tone(base * 1.25, 0.12, 'triangle', 0.08, 0.06);
  tone(base * 1.5, 0.14, 'triangle', 0.06, 0.12);
}

export function sfxGold() {
  tone(880, 0.1, 'square', 0.05, 0);
  tone(1320, 0.16, 'square', 0.04, 0.07);
}

export function sfxHurt() {
  tone(160, 0.18, 'sawtooth', 0.07, 0);
}

export function sfxReject() {
  tone(220, 0.12, 'square', 0.05, 0);
}

export function sfxWin() {
  [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.18, 'triangle', 0.09, i * 0.09));
}

export function sfxLose() {
  [392, 330, 262, 196].forEach((f, i) => tone(f, 0.2, 'triangle', 0.08, i * 0.1));
}

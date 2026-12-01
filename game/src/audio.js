// Tiny WebAudio bleeps for Sunnypatch Garden: no sound files, everything is
// synthesised on first use so the game stays a handful of static files.

let audioContext = null;

function context() {
  if (audioContext) return audioContext;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;
  audioContext = new AudioContextClass();
  return audioContext;
}

function blip(frequency, duration, type = 'sine', volume = 0.08, when = 0) {
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime + when;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, now);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  oscillator.connect(gain).connect(ctx.destination);
  oscillator.start(now);
  oscillator.stop(now + duration + 0.02);
}

export const SOUNDS = {
  plant(game) {
    if (game.muted) return;
    blip(520, 0.09, 'triangle', 0.09);
    blip(780, 0.12, 'triangle', 0.07, 0.07);
  },
  water(game) {
    if (game.muted) return;
    blip(300, 0.18, 'sine', 0.06);
    blip(220, 0.22, 'sine', 0.05, 0.08);
    blip(180, 0.2, 'sine', 0.04, 0.16);
  },
  harvest(game) {
    if (game.muted) return;
    blip(660, 0.1, 'sine', 0.09);
    blip(880, 0.14, 'sine', 0.09, 0.09);
    blip(1320, 0.2, 'sine', 0.07, 0.18);
  },
  coin(game) {
    if (game.muted) return;
    blip(990, 0.08, 'square', 0.04);
    blip(1320, 0.16, 'square', 0.04, 0.07);
  },
  error(game) {
    if (game.muted) return;
    blip(140, 0.16, 'sawtooth', 0.05);
  },
  dayEnd(game) {
    if (game.muted) return;
    blip(440, 0.12, 'triangle', 0.07);
    blip(554, 0.12, 'triangle', 0.07, 0.1);
    blip(659, 0.2, 'triangle', 0.07, 0.2);
  },
  click(game) {
    if (game.muted) return;
    blip(700, 0.05, 'sine', 0.05);
  },
};

export function unlockAudio() {
  const ctx = context();
  if (ctx && ctx.state === 'suspended') void ctx.resume();
}

// Tiny WebAudio bell synth — no audio files, everything is struck live.
let ctx = null;
function audio() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}
// A struck bell: inharmonic partials with a long decay.
export function toll(freq = 523.25, gain = 0.16, when = 0) {
  try {
    const ac = audio();
    const t = ac.currentTime + when;
    for (const [mult, amp] of [[1, 1], [2.02, 0.55], [2.74, 0.32], [3.76, 0.18], [5.4, 0.08]]) {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.frequency.value = freq * mult;
      g.gain.setValueAtTime(gain * amp, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
      osc.connect(g).connect(ac.destination);
      osc.start(t);
      osc.stop(t + 1.7);
    }
  } catch { /* sound is decoration; never break the game for it */ }
}
export const sfx = {
  play: () => toll(659.25, 0.1),
  hit: () => toll(196, 0.2),
  draw: () => toll(880, 0.05),
  win: () => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => toll(f, 0.16, i * 0.22)),
  loss: () => [392, 311.13, 261.63].forEach((f, i) => toll(f, 0.16, i * 0.3)),
};

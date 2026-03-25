/**
 * Materialization sound effects using Web Audio API.
 * No external files — pure synthesis. All sounds < 200ms, subtle.
 */

let ctx: AudioContext | null = null;

function getCtx(): AudioContext {
  if (!ctx) ctx = new AudioContext();
  return ctx;
}

/** Crystalline whoosh — plays when a tool materializes */
export function playMaterialize() {
  try {
    const ac = getCtx();
    const now = ac.currentTime;

    // Main sweep: sine 600→1800Hz over 180ms
    const osc1 = ac.createOscillator();
    const gain1 = ac.createGain();
    osc1.type = "sine";
    osc1.frequency.setValueAtTime(600, now);
    osc1.frequency.exponentialRampToValueAtTime(1800, now + 0.18);
    gain1.gain.setValueAtTime(0.06, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc1.connect(gain1).connect(ac.destination);
    osc1.start(now);
    osc1.stop(now + 0.2);

    // Shimmer tail: triangle 1200Hz, quiet
    const osc2 = ac.createOscillator();
    const gain2 = ac.createGain();
    osc2.type = "triangle";
    osc2.frequency.setValueAtTime(1200, now);
    osc2.frequency.exponentialRampToValueAtTime(2400, now + 0.15);
    gain2.gain.setValueAtTime(0.03, now + 0.05);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc2.connect(gain2).connect(ac.destination);
    osc2.start(now + 0.03);
    osc2.stop(now + 0.25);
  } catch {}
}

/** Quick descending tone — plays when a tool is closed */
export function playClose() {
  try {
    const ac = getCtx();
    const now = ac.currentTime;

    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(500, now);
    osc.frequency.exponentialRampToValueAtTime(200, now + 0.1);
    gain.gain.setValueAtTime(0.04, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain).connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  } catch {}
}

/** Tiny pop — plays when command bar opens */
export function playCommandOpen() {
  try {
    const ac = getCtx();
    const now = ac.currentTime;

    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(1000, now);
    osc.frequency.setValueAtTime(800, now + 0.02);
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain).connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  } catch {}
}

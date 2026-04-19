/**
 * soundEngine.js
 * ─────────────────────────────────────────────────────────────────────────
 * Provides procedurally-generated audio feedback using the Web Audio API.
 * No external sound files needed – all tones are synthesised in real-time.
 *
 * Exported functions:
 *   playStepSuccess()   – Short ascending ding when a gesture step completes
 *   playStepError()     – Short low buzz for wrong gesture
 *   playFinalSuccess()  – Triumphant multi-note fanfare on full completion
 *   playHoldTick()      – Subtle tick during hold progress
 * ─────────────────────────────────────────────────────────────────────────
 */

/** Lazily-created AudioContext – only created after first user interaction */
let audioCtx = null;

function getCtx() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  // Resume if suspended (autoplay policy)
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

/**
 * Plays a synthesised tone.
 *
 * @param {number} frequency    - Hz
 * @param {number} duration     - seconds
 * @param {'sine'|'square'|'sawtooth'|'triangle'} waveType
 * @param {number} volume       - 0–1
 * @param {number} startOffset  - seconds from now (default 0)
 * @param {number} endFreq      - optional: frequency to slide to (portamento)
 */
function playTone(frequency, duration, waveType = 'sine', volume = 0.25, startOffset = 0, endFreq = null) {
  try {
    const ctx = getCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.type = waveType;
    const t = ctx.currentTime + startOffset;

    osc.frequency.setValueAtTime(frequency, t);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, t + duration * 0.8);
    }

    // Envelope: fast attack, gentle decay
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

    osc.start(t);
    osc.stop(t + duration + 0.05);
  } catch (e) {
    // Audio is non-critical; swallow errors silently
    console.warn('[SoundEngine] Audio error:', e.message);
  }
}

/**
 * Step success: bright ascending triad (C5 → E5 → G5)
 */
export function playStepSuccess() {
  playTone(523.25, 0.12, 'sine', 0.22, 0);      // C5
  playTone(659.25, 0.12, 'sine', 0.20, 0.10);   // E5
  playTone(783.99, 0.22, 'sine', 0.22, 0.20);   // G5
}

/**
 * Step error: low sawtooth buzz
 */
export function playStepError() {
  playTone(180, 0.18, 'sawtooth', 0.12, 0, 130);
}

/**
 * Final success fanfare: ascending arpeggio + triumphant chord
 */
export function playFinalSuccess() {
  // Arpeggio: C4 → E4 → G4 → C5
  playTone(261.63, 0.15, 'sine', 0.20, 0.00);
  playTone(329.63, 0.15, 'sine', 0.20, 0.12);
  playTone(392.00, 0.15, 'sine', 0.20, 0.24);
  playTone(523.25, 0.15, 'sine', 0.22, 0.36);

  // Big chord at peak
  const chordStart = 0.55;
  [523.25, 659.25, 783.99, 1046.50].forEach((freq, i) => {
    playTone(freq, 0.80, 'sine', 0.18, chordStart + i * 0.02);
  });

  // Sparkle on top
  playTone(1567.98, 0.40, 'sine', 0.10, chordStart + 0.10);
}

/**
 * Hold progress tick: subtle high chime (gets higher as progress increases)
 *
 * @param {number} progress - 0 to 1
 */
export function playHoldTick(progress) {
  const baseFreq = 600;
  const freq = baseFreq + progress * 600; // 600 Hz → 1200 Hz as progress increases
  playTone(freq, 0.06, 'sine', 0.06);
}

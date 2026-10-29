/**
 * SparkDuo Synthesized Web Audio Sound Engine for Voice & Video Calling
 * Generates tones directly using the Web Audio API (zero external mp3 dependencies)
 */

let audioCtx = null;
let currentInterval = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return null;
  if (!audioCtx || audioCtx.state === 'closed') {
    audioCtx = new AudioContext();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

/**
 * Play a single tone at a given frequency, duration, and gain
 */
function playTone(freq, duration, type = 'sine', volume = 0.15) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);

  gain.gain.setValueAtTime(volume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start();
  osc.stop(ctx.currentTime + duration);
}

/**
 * Play Outgoing Telephone Ring (US / International soft dual ring)
 */
export function playOutgoingRingtone() {
  stopAllCallSounds();
  const ring = () => {
    // 440Hz + 480Hz dual tone for 1.8s
    playTone(440, 1.8, 'sine', 0.1);
    playTone(480, 1.8, 'sine', 0.1);
  };
  ring();
  currentInterval = setInterval(ring, 3800);
}

/**
 * Play Incoming Melodic Chime (pleasant SparkDuo marimba chime)
 */
export function playIncomingChime() {
  stopAllCallSounds();
  const chime = () => {
    const ctx = getAudioContext();
    if (!ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
    notes.forEach((freq, idx) => {
      setTimeout(() => {
        playTone(freq, 0.45, 'triangle', 0.18);
      }, idx * 160);
    });
  };
  chime();
  currentInterval = setInterval(chime, 2600);
}

/**
 * Play Call Connected Chime (Upbeat double chime)
 */
export function playConnectedChime() {
  stopAllCallSounds();
  playTone(587.33, 0.2, 'triangle', 0.2); // D5
  setTimeout(() => {
    playTone(880.00, 0.35, 'sine', 0.2); // A5
  }, 140);
}

/**
 * Play Call Ended Tone (Soft descending double tone)
 */
export function playEndedTone() {
  stopAllCallSounds();
  playTone(493.88, 0.2, 'sine', 0.18); // B4
  setTimeout(() => {
    playTone(392.00, 0.3, 'sine', 0.18); // G4
  }, 180);
}

/**
 * Stop any looping tones (ringtone or incoming chime)
 */
export function stopAllCallSounds() {
  if (currentInterval) {
    clearInterval(currentInterval);
    currentInterval = null;
  }
}


// Web Audio API Sound Synthesizer to provide digital "click" feedback
let audioCtx = null;

function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
}

/**
 * Play a futuristic short digital beep/click sound.
 * @param {number} frequency - Beep frequency in Hz
 * @param {number} duration - Beep duration in seconds
 * @param {number} volume - Volume of beep (0 to 1)
 */
export function playBeep(frequency = 1200, duration = 0.05, volume = 0.1) {
  try {
    initAudio();
    if (!audioCtx || audioCtx.state === 'suspended') {
      // AudioContext state could be suspended initially due to browser autoplay policies
      audioCtx.resume();
    }

    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    osc.type = "sine"; // Clean digital beep
    osc.frequency.setValueAtTime(frequency, audioCtx.currentTime);

    // Fade out to avoid harsh pops
    gainNode.gain.setValueAtTime(volume, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);

    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch (e) {
    // Fail silently if AudioContext is blocked or unsupported
    console.debug("Audio play blocked or unsupported:", e);
  }
}

/**
 * Play standard digital click feedback
 */
export function playClickSound() {
  playBeep(1000, 0.04, 0.05);
}

/**
 * Play success status beep
 */
export function playSuccessSound() {
  playBeep(880, 0.08, 0.1);
  setTimeout(() => {
    playBeep(1760, 0.12, 0.1);
  }, 80);
}

/**
 * Play error status beep
 */
export function playErrorSound() {
  playBeep(220, 0.15, 0.15);
}

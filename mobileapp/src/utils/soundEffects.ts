/* ============================================================
   SOUND EFFECTS SYSTEM FOR TV BOX / SMART TV
   Generates UI sounds using Web Audio API (no external files)
   - navigate: subtle tick when moving between items
   - select:   confirmation tone when pressing Enter
   - back:     soft descending tone on Escape/Back
   - error:    short buzz for invalid actions
   ============================================================ */

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  // Resume if suspended (autoplay policy)
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => { });
  }
  return audioCtx;
}

/** Subtle tick when navigating between items (D-Pad) */
export function playNavigateSound(): void {
  // Silent per user request
}

/** Confirmation tone when selecting/pressing Enter */
export function playSelectSound(): void {
  // Silent per user request
}

/** Soft descending tone on Back/Escape */
export function playBackSound(): void {
  // Silent per user request
}

/** Short buzz for invalid/error actions */
export function playErrorSound(): void {
  // Silent per user request
}

/**
 * Initialize audio context on first user interaction.
 * Call this once on the first click/keydown to unlock audio on mobile/TV.
 */
export function initAudio(): void {
  try {
    const ctx = getAudioContext();
    if (ctx.state === 'suspended') {
      ctx.resume();
    }
    // Create and immediately stop a silent oscillator to unlock
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, ctx.currentTime);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.001);
  } catch {
    // Silently fail
  }
}

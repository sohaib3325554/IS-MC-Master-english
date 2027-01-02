const SFX_STORAGE_KEY = 'bacmaster_sfx_enabled';

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!audioCtx || audioCtx.state === 'closed') {
      audioCtx = new AudioCtx();
    }
    return audioCtx;
  } catch {
    return null;
  }
}

export function loadSoundEffectsEnabled(): boolean {
  try {
    const raw = localStorage.getItem(SFX_STORAGE_KEY);
    if (raw === 'false') return false;
  } catch {
    // ignore storage errors
  }
  return true;
}

export function saveSoundEffectsEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(SFX_STORAGE_KEY, enabled ? 'true' : 'false');
  } catch {
    // ignore storage errors
  }
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  peakGain: number,
  type: OscillatorType = 'sine'
): void {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(peakGain, now + 0.014);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.onended = () => {
    try {
      osc.disconnect();
      gain.disconnect();
    } catch {
      // ignore disconnect errors
    }
  };

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

function scheduleFeedbackTones(ctx: AudioContext, isCorrect: boolean): void {
  try {
    if (ctx.state !== 'running') return;
    if (isCorrect) {
      // Soft, calm two-note ascending chime (C5 -> E5)
      playTone(ctx, 523.25, 0, 0.16, 0.06, 'sine');
      playTone(ctx, 659.25, 0.075, 0.22, 0.055, 'sine');
    } else {
      // Quiet, gentle low descending tap (Eb4 -> C4)
      playTone(ctx, 311.13, 0, 0.13, 0.05, 'triangle');
      playTone(ctx, 261.63, 0.08, 0.18, 0.045, 'sine');
    }
  } catch {
    // ignore audio playback errors
  }
}

export function playAnswerSound(isCorrect: boolean): void {
  if (!loadSoundEffectsEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  if (ctx.state === 'suspended') {
    void ctx
      .resume()
      .then(() => scheduleFeedbackTones(ctx, isCorrect))
      .catch(() => {});
    return;
  }
  scheduleFeedbackTones(ctx, isCorrect);
}

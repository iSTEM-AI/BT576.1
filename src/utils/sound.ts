// Lightweight procedural Web Audio cues. Never autoplays; only plays in response to explicit user clicks when unmuted.

let audioCtx: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) {
    audioCtx = new Ctor();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playCue(kind: 'practice-pass' | 'final-pass' | 'needs-work' | 'hint', muted: boolean): void {
  if (muted) return;
  const ctx = getContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const playTone = (freq: number, startOffset: number, duration: number, gainLevel = 0.05) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + startOffset);
    gain.gain.setValueAtTime(0.0001, now + startOffset);
    gain.gain.exponentialRampToValueAtTime(gainLevel, now + startOffset + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + startOffset);
    osc.stop(now + startOffset + duration + 0.02);
  };

  if (kind === 'practice-pass') {
    playTone(523.25, 0, 0.14);
    playTone(659.25, 0.1, 0.18);
  } else if (kind === 'final-pass') {
    playTone(523.25, 0, 0.14);
    playTone(659.25, 0.1, 0.14);
    playTone(783.99, 0.2, 0.26);
  } else if (kind === 'needs-work') {
    playTone(329.63, 0, 0.16, 0.04);
  } else if (kind === 'hint') {
    playTone(440, 0, 0.12, 0.035);
  }
}

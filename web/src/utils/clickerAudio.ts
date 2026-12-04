let sharedAudioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) {
      return null;
    }
    if (!sharedAudioContext || sharedAudioContext.state === 'closed') {
      sharedAudioContext = new AudioCtx();
    }
    if (sharedAudioContext.state === 'suspended') {
      void sharedAudioContext.resume().catch(() => {
        // Ignore autoplay resume errors when triggered outside gesture
      });
    }
    return sharedAudioContext;
  } catch {
    return null;
  }
}

function triggerMetalSnap(ctx: AudioContext, startTime: number, baseFreq: number, peakGain: number): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(baseFreq, startTime);
  osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.35, startTime + 0.018);

  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(baseFreq * 0.9, startTime);
  filter.Q.setValueAtTime(1.8, startTime);

  gain.gain.setValueAtTime(0.001, startTime);
  gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.002);
  gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.022);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startTime);
  osc.stop(startTime + 0.024);

  // Short noise transient for realistic mechanical snap
  const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * 0.012));
  const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i += 1) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
  }

  const noise = ctx.createBufferSource();
  noise.buffer = noiseBuffer;

  const noiseFilter = ctx.createBiquadFilter();
  noiseFilter.type = 'highpass';
  noiseFilter.frequency.setValueAtTime(1400, startTime);

  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(peakGain * 0.55, startTime);
  noiseGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.012);

  noise.connect(noiseFilter);
  noiseFilter.connect(noiseGain);
  noiseGain.connect(ctx.destination);

  noise.start(startTime);
  noise.stop(startTime + 0.013);
}

/**
 * Издаёт чёткий двойной щелчок механического кликера через Web Audio API.
 * Безопасно игнорирует вызов, если AudioContext недоступен.
 */
export function playClickerSound(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) {
      return;
    }
    const now = ctx.currentTime;
    // Double snap: click-clack (~46ms apart)
    triggerMetalSnap(ctx, now, 2500, 0.34);
    triggerMetalSnap(ctx, now + 0.046, 3150, 0.38);
  } catch {
    // Graceful no-op when audio playback is blocked or unsupported
  }
}

/**
 * Издаёт мягкий позитивный двутоновый сигнал завершения тренировки.
 */
export function playSuccessChime(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) {
      return;
    }
    const now = ctx.currentTime;
    const notes = [
      { freq: 523.25, offset: 0, duration: 0.18 }, // C5
      { freq: 659.25, offset: 0.11, duration: 0.28 }, // E5
    ];

    for (const note of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + note.offset;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(note.freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.16, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + note.duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(start);
      osc.stop(start + note.duration + 0.02);
    }
  } catch {
    // Graceful no-op when audio playback is blocked or unsupported
  }
}

// Synthesised sound effects with WebAudio: no audio files, no network. Every effect is a
// short oscillator or noise burst built on demand; the context is created lazily on the
// first user gesture so autoplay rules never block the page.

export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  function tone(freq, dur, type, gain, slideTo) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), now + dur);
    amp.gain.setValueAtTime(gain, now);
    amp.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function noise(dur, gain, lowpass) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const now = ctx.currentTime;
    const length = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(gain, now);
    amp.gain.exponentialRampToValueAtTime(0.001, now + dur);
    source.connect(filter);
    filter.connect(amp);
    amp.connect(ctx.destination);
    source.start(now);
  }

  return {
    unlock() {
      const ctx = ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    shoot() {
      tone(880, 0.08, 'square', 0.05, 440);
    },
    launch() {
      tone(330, 0.1, 'triangle', 0.12, 660);
      window.setTimeout(() => tone(494, 0.14, 'triangle', 0.12), 90);
    },
    explosion() {
      noise(0.28, 0.22, 900);
      tone(160, 0.25, 'sawtooth', 0.12, 40);
    },
    hit() {
      noise(0.18, 0.2, 1400);
      tone(220, 0.18, 'sawtooth', 0.14, 60);
    },
    powerup() {
      tone(523, 0.09, 'sine', 0.12);
      window.setTimeout(() => tone(659, 0.09, 'sine', 0.12), 70);
      window.setTimeout(() => tone(784, 0.14, 'sine', 0.12), 140);
    },
    waveClear() {
      tone(392, 0.12, 'triangle', 0.14);
      window.setTimeout(() => tone(523, 0.12, 'triangle', 0.14), 110);
      window.setTimeout(() => tone(659, 0.2, 'triangle', 0.14), 220);
    },
    win() {
      const notes = [523, 659, 784, 1047];
      notes.forEach((freq, i) => window.setTimeout(() => tone(freq, 0.22, 'triangle', 0.15), i * 130));
    },
    gameOver() {
      tone(392, 0.3, 'sawtooth', 0.12, 196);
      window.setTimeout(() => tone(311, 0.3, 'sawtooth', 0.12, 155), 260);
      window.setTimeout(() => tone(233, 0.5, 'sawtooth', 0.12, 110), 520);
    },
  };
}

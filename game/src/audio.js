// Tiny synthesized sounds — WebAudio only, no audio files, nothing fetched.
// Created lazily on the first user gesture; M mutes.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let crackleTimer = null;

  function ensure() {
    if (ctx === null) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx !== null && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function blip(freq, dur, type, gain) {
    if (muted) return;
    const ac = ensure();
    if (ac === null) return;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(gain, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.connect(g).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  }

  function howl() {
    if (muted) return;
    const ac = ensure();
    if (ac === null) return;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'sine';
    const t = ac.currentTime;
    osc.frequency.setValueAtTime(620, t);
    osc.frequency.linearRampToValueAtTime(880, t + 0.5);
    osc.frequency.linearRampToValueAtTime(520, t + 1.1);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.06, t + 0.2);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.2);
    osc.connect(g).connect(ac.destination);
    osc.start(t);
    osc.stop(t + 1.2);
  }

  // Occasional soft crackle while a fire burns nearby.
  function startCrackle() {
    if (crackleTimer !== null) return;
    crackleTimer = window.setInterval(() => {
      if (muted) return;
      const ac = ensure();
      if (ac === null) return;
      const len = Math.floor(ac.sampleRate * 0.05);
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ac.createBufferSource();
      src.buffer = buf;
      const g = ac.createGain();
      g.gain.value = 0.05;
      const filter = ac.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 1800;
      src.connect(filter).connect(g).connect(ac.destination);
      src.start();
    }, 420);
  }

  function stopCrackle() {
    if (crackleTimer !== null) {
      window.clearInterval(crackleTimer);
      crackleTimer = null;
    }
  }

  return {
    unlock: ensure,
    toggleMute() { muted = !muted; return muted; },
    pickup() { blip(660, 0.09, 'sine', 0.08); window.setTimeout(() => blip(880, 0.1, 'sine', 0.07), 60); },
    chop() { blip(140, 0.12, 'triangle', 0.14); },
    eat() { blip(520, 0.08, 'sine', 0.07); },
    build() { blip(220, 0.12, 'triangle', 0.1); window.setTimeout(() => blip(330, 0.14, 'triangle', 0.1), 90); },
    bite() { blip(110, 0.25, 'sawtooth', 0.16); },
    howl,
    startCrackle,
    stopCrackle,
  };
}

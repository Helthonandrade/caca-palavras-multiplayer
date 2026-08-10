const SoundFX = (() => {
  let ctx = null;
  let enabled = localStorage.getItem('cp_sound') !== 'off';

  function ensureCtx() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone({ freq = 440, duration = 0.15, type = 'sine', volume = 0.2, delay = 0 }) {
    if (!enabled) return;
    const c = ensureCtx();
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, c.currentTime + delay);
    gain.gain.linearRampToValueAtTime(volume, c.currentTime + delay + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + delay + duration);
    osc.connect(gain).connect(c.destination);
    osc.start(c.currentTime + delay);
    osc.stop(c.currentTime + delay + duration + 0.02);
  }

  return {
    unlock() { ensureCtx(); },
    setEnabled(v) {
      enabled = v;
      localStorage.setItem('cp_sound', v ? 'on' : 'off');
    },
    isEnabled() { return enabled; },
    found() {
      tone({ freq: 880, duration: 0.12, type: 'triangle', volume: 0.18 });
      tone({ freq: 1320, duration: 0.14, type: 'triangle', volume: 0.14, delay: 0.05 });
    },
    start() { tone({ freq: 520, duration: 0.18, type: 'sine', volume: 0.16 }); },
    join() { tone({ freq: 660, duration: 0.1, type: 'sine', volume: 0.12 }); },
    win() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone({ freq: f, duration: 0.22, type: 'triangle', volume: 0.16, delay: i * 0.1 }));
    }
  };
})();

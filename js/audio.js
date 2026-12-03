(function (root) {
  'use strict';

  let ctx = null;
  let enabled = true;

  function ensureCtx() {
    if (!enabled) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function setEnabled(v) {
    enabled = !!v;
  }

  function isEnabled() {
    return enabled;
  }

  // Synthesize crisp plastic bag crinkle / lid flip noise burst
  function playRustle() {
    const c = ensureCtx();
    if (!c) return;
    try {
      const now = c.currentTime;
      const len = Math.floor(c.sampleRate * 0.16);
      const buf = c.createBuffer(1, len, c.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const env = Math.sin((i / len) * Math.PI);
        ch[i] = (Math.random() * 2 - 1) * env * 0.25;
      }
      const src = c.createBufferSource();
      src.buffer = buf;

      const bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1600, now);
      bp.frequency.exponentialRampToValueAtTime(3400, now + 0.15);
      bp.Q.value = 1.8;

      const gain = c.createGain();
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

      src.connect(bp);
      bp.connect(gain);
      gain.connect(c.destination);
      src.start(now);
    } catch (_) {}
  }

  function playTone(freq, delay, duration, type, volume) {
    const c = ensureCtx();
    if (!c) return;
    try {
      const now = c.currentTime + (delay || 0);
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type || 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume || 0.1, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + (duration || 0.25));
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + (duration || 0.25) + 0.02);
    } catch (_) {}
  }

  function playReveal(rarityIdx) {
    if (!enabled) return;
    if (rarityIdx === 0) {
      playTone(330, 0, 0.14, 'triangle', 0.07);
      playTone(440, 0.06, 0.16, 'triangle', 0.06);
    } else if (rarityIdx === 1) {
      playTone(440, 0, 0.18, 'triangle', 0.08);
      playTone(554.37, 0.07, 0.22, 'triangle', 0.09);
      playTone(659.25, 0.14, 0.28, 'sine', 0.08);
    } else if (rarityIdx === 2) {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        playTone(f, i * 0.065, 0.34, 'triangle', 0.09);
      });
    } else if (rarityIdx === 3) {
      [523.25, 659.25, 783.99, 987.77, 1318.5].forEach((f, i) => {
        playTone(f, i * 0.07, 0.5, 'triangle', 0.11);
      });
    } else {
      // UR shimmering major9 fanfare
      [440, 554.37, 659.25, 880, 1108.73, 1318.51, 1760].forEach((f, i) => {
        playTone(f, i * 0.06, 0.65, 'sine', 0.11);
      });
    }
  }

  function playClick() {
    playTone(520, 0, 0.055, 'sine', 0.045);
  }

  function playTrophy() {
    [587.33, 880, 1174.66].forEach((f, i) => {
      playTone(f, i * 0.08, 0.32, 'triangle', 0.09);
    });
  }

  root.TrashApp = root.TrashApp || {};
  root.TrashApp.audio = {
    setEnabled,
    isEnabled,
    playRustle,
    playReveal,
    playClick,
    playTrophy,
  };
})(window);

window.BikiniSlot = window.BikiniSlot || {};

/**
 * Procedural Web Audio API synthesizer for slot sound effects.
 * Zero external MP3 files required.
 */
window.BikiniSlot.Audio = (function () {
  let ctx = null;
  let muted = false;

  function ensureCtx() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freq, duration, type = 'sine', gainVal = 0.12, slideTo = null, delay = 0) {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playNoise(duration, gainVal = 0.18, filterFreq = 800, delay = 0) {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime + delay;
    const bufferSize = Math.floor(c.sampleRate * duration);
    const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = c.createBufferSource();
    src.buffer = buffer;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.frequency.exponentialRampToValueAtTime(90, now + duration);

    const gain = c.createGain();
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    src.start(now);
  }

  return {
    setMuted(val) {
      muted = Boolean(val);
    },
    isMuted() {
      return muted;
    },
    click() {
      playTone(620, 0.06, 'triangle', 0.08, 420);
    },
    spinStart() {
      playTone(180, 0.16, 'sawtooth', 0.07, 460);
      playTone(260, 0.14, 'triangle', 0.06, 540, 0.04);
    },
    reelDrop(col) {
      playTone(130 + col * 14, 0.07, 'sine', 0.08, 70);
    },
    scatterLand(count) {
      const base = 520 + count * 120;
      playTone(base, 0.25, 'triangle', 0.14, base * 1.15);
      playTone(base * 1.5, 0.3, 'sine', 0.1, base * 1.6, 0.05);
    },
    cascadeWin(step) {
      const notes = [330, 392, 440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5];
      const f = notes[Math.min(step, notes.length - 1)];
      playTone(f, 0.22, 'triangle', 0.14, f * 1.06);
      playTone(f * 1.25, 0.25, 'sine', 0.10, null, 0.05);
      playTone(f * 1.5, 0.28, 'sine', 0.08, null, 0.10);
    },
    xWaysReveal(infectious) {
      playTone(300, 0.18, 'sawtooth', 0.11, 920);
      if (infectious) {
        playTone(620, 0.28, 'square', 0.09, 1320, 0.08);
        playTone(980, 0.25, 'triangle', 0.1, 1560, 0.14);
      }
    },
    bombExplode(upgraded) {
      playNoise(upgraded ? 0.55 : 0.38, upgraded ? 0.28 : 0.22, upgraded ? 1400 : 950);
      playTone(upgraded ? 120 : 100, upgraded ? 0.45 : 0.32, 'sawtooth', 0.18, 28);
      if (upgraded) {
        playTone(440, 0.3, 'triangle', 0.1, 880, 0.06);
      }
    },
    bonusTrigger() {
      const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      chord.forEach((f, i) => {
        playTone(f, 0.45, 'triangle', 0.13, f * 1.02, i * 0.08);
      });
    },
    bigWin() {
      const fanfare = [392, 523.25, 659.25, 783.99, 659.25, 1046.5];
      fanfare.forEach((f, i) => {
        playTone(f, 0.32, 'sawtooth', 0.09, null, i * 0.1);
        playTone(f * 0.5, 0.32, 'triangle', 0.09, null, i * 0.1);
      });
    },
    extraSpin() {
      playTone(440, 0.15, 'sine', 0.12, 880);
      playTone(660, 0.2, 'triangle', 0.1, 990, 0.08);
    }
  };
})();

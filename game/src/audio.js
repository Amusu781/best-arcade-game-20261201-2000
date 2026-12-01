// Synthesised sound effects: WebAudio oscillators only, no audio files, no network.
// Everything is a no-op until the first user gesture unlocks the AudioContext.
export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, gain, slideTo) {
    if (muted) return;
    const ac = ensure();
    if (!ac || ac.state === 'suspended') return;
    try {
      const osc = ac.createOscillator();
      const amp = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ac.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
      amp.gain.setValueAtTime(gain, ac.currentTime);
      amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
      osc.connect(amp);
      amp.connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + dur);
    } catch {
      // Sound is garnish: never let it break the game.
    }
  }

  return {
    unlock() {
      const ac = ensure();
      if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    collect(combo) {
      tone(520 + Math.min(combo, 12) * 40, 0.12, 'sine', 0.12, 940 + Math.min(combo, 12) * 40);
    },
    nearMiss() {
      tone(1200, 0.08, 'square', 0.05, 1800);
    },
    dash() {
      tone(300, 0.16, 'sawtooth', 0.06, 90);
    },
    hit() {
      tone(160, 0.4, 'sawtooth', 0.18, 40);
    },
    shieldBreak() {
      tone(700, 0.2, 'triangle', 0.12, 180);
    },
    waveClear() {
      tone(440, 0.12, 'sine', 0.12, 660);
      setTimeout(() => tone(660, 0.16, 'sine', 0.12, 880), 110);
    },
    bossHit() {
      tone(220, 0.2, 'square', 0.12, 90);
    },
    bossDown() {
      tone(330, 0.5, 'sawtooth', 0.14, 55);
    },
    gameOver() {
      tone(392, 0.25, 'triangle', 0.12, 311);
      setTimeout(() => tone(311, 0.4, 'triangle', 0.12, 196), 220);
    },
  };
}

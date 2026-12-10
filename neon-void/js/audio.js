/* ============================================================
   NEON VOID — procedural audio engine (Web Audio, no assets)
   All SFX + music are synthesized at runtime.
   ============================================================ */
"use strict";

const AudioEngine = (() => {
  let ctx = null;          // AudioContext (created on first user gesture)
  let master = null;       // master gain
  let sfxBus = null;       // sfx -> master
  let musicBus = null;     // music -> master
  let noiseBuf = null;     // reusable white-noise buffer
  let muted = false;
  let musicTimer = null;
  let musicStep = 0;
  let musicIntensity = 0;  // 0..1, raises tempo/brightness with waves

  function ensure() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.55;
    master.connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.9; sfxBus.connect(master);
    musicBus = ctx.createGain(); musicBus.gain.value = 0.34; musicBus.connect(master);
    // white noise buffer (1s)
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return true;
  }

  function resume() { if (ctx && ctx.state === "suspended") ctx.resume(); }

  // --- primitive voices -------------------------------------
  function env(gainNode, t, a, peak, dec, sustain = 0) {
    const g = gainNode.gain;
    g.setValueAtTime(0.0001, t);
    g.exponentialRampToValueAtTime(Math.max(peak, 0.0001), t + a);
    g.exponentialRampToValueAtTime(Math.max(sustain, 0.0001), t + a + dec);
  }

  function tone({ type = "sine", f0 = 440, f1 = null, dur = 0.2, vol = 0.3,
                  attack = 0.005, bus = null, detune = 0 }) {
    if (!ctx || muted) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== null) o.frequency.exponentialRampToValueAtTime(Math.max(f1, 1), t + dur);
    if (detune) o.detune.value = detune;
    env(g, t, attack, vol, dur);
    o.connect(g); g.connect(bus || sfxBus);
    o.start(t); o.stop(t + dur + 0.1);
  }

  function noise({ dur = 0.3, vol = 0.3, f0 = 3000, f1 = 200, q = 0.8, type = "lowpass", attack = 0.005 }) {
    if (!ctx || muted) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf; src.loop = true;
    const flt = ctx.createBiquadFilter();
    flt.type = type; flt.Q.value = q;
    flt.frequency.setValueAtTime(f0, t);
    flt.frequency.exponentialRampToValueAtTime(Math.max(f1, 20), t + dur);
    const g = ctx.createGain();
    env(g, t, attack, vol, dur);
    src.connect(flt); flt.connect(g); g.connect(sfxBus);
    src.start(t); src.stop(t + dur + 0.1);
  }

  // --- game SFX ---------------------------------------------
  const SFX = {
    shoot() {
      tone({ type: "square", f0: 880, f1: 220, dur: 0.09, vol: 0.12 });
      tone({ type: "sawtooth", f0: 1400, f1: 300, dur: 0.06, vol: 0.05 });
    },
    enemyShoot() {
      tone({ type: "sawtooth", f0: 300, f1: 90, dur: 0.18, vol: 0.1 });
    },
    hit() {
      noise({ dur: 0.08, vol: 0.16, f0: 2400, f1: 500, type: "bandpass", q: 1.2 });
    },
    explode(big = false) {
      noise({ dur: big ? 0.55 : 0.3, vol: big ? 0.5 : 0.32, f0: big ? 1800 : 2600, f1: 60 });
      tone({ type: "sine", f0: big ? 160 : 220, f1: 40, dur: big ? 0.5 : 0.3, vol: big ? 0.5 : 0.3 });
    },
    playerHit() {
      tone({ type: "sawtooth", f0: 200, f1: 55, dur: 0.45, vol: 0.45 });
      noise({ dur: 0.4, vol: 0.35, f0: 1200, f1: 80 });
    },
    powerup() {
      [523, 659, 784, 1047].forEach((f, i) =>
        setTimeout(() => tone({ type: "triangle", f0: f, dur: 0.14, vol: 0.22 }), i * 55));
    },
    wave() {
      [392, 523, 659].forEach((f, i) =>
        setTimeout(() => tone({ type: "triangle", f0: f, dur: 0.22, vol: 0.25 }), i * 110));
    },
    bomb() {
      noise({ dur: 0.9, vol: 0.6, f0: 3000, f1: 40 });
      tone({ type: "sine", f0: 90, f1: 28, dur: 0.9, vol: 0.6 });
    },
    gameover() {
      [440, 349, 293, 220].forEach((f, i) =>
        setTimeout(() => tone({ type: "sawtooth", f0: f, f1: f * 0.94, dur: 0.4, vol: 0.22 }), i * 230));
    },
    uiClick() {
      tone({ type: "triangle", f0: 660, f1: 990, dur: 0.07, vol: 0.15 });
    },
  };

  // --- music: dark synthwave arpeggio + kick ------------------
  // A minor-ish progression, 16 steps per bar pattern.
  const BASS = [55, 55, 65.4, 49];          // A1 A1 C2 G1 per bar
  const ARP = [220, 261.6, 329.6, 392, 440, 523.3]; // A C E G A C (pentatonic-ish)

  function scheduleStep(step, t) {
    const bar = Math.floor(step / 16) % 4;
    const s16 = step % 16;
    const bpm = 112 + musicIntensity * 26;
    const spb = 60 / bpm / 4; // 16th note

    // kick on quarters
    if (s16 % 4 === 0) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(150, t);
      o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
      g.gain.setValueAtTime(0.85, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      o.connect(g); g.connect(musicBus);
      o.start(t); o.stop(t + 0.25);
    }
    // hat on off-beats (brighter as intensity rises)
    if (s16 % 4 === 2) {
      const src = ctx.createBufferSource(); src.buffer = noiseBuf;
      const f = ctx.createBiquadFilter(); f.type = "highpass";
      f.frequency.value = 6000 + musicIntensity * 3000;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.12 + musicIntensity * 0.1, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      src.connect(f); f.connect(g); g.connect(musicBus);
      src.start(t); src.stop(t + 0.08);
    }
    // bass: root on 8ths
    if (s16 % 2 === 0) {
      const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
      o.type = "sawtooth";
      o.frequency.value = BASS[bar];
      f.type = "lowpass"; f.frequency.value = 300 + musicIntensity * 500; f.Q.value = 6;
      g.gain.setValueAtTime(0.3, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + spb * 1.8);
      o.connect(f); f.connect(g); g.connect(musicBus);
      o.start(t); o.stop(t + spb * 2);
    }
    // arp: 16ths, pattern walks the scale, skips some steps at low intensity
    const skip = musicIntensity < 0.3 ? (s16 % 2 ? 0.6 : 0) : 0;
    if (Math.random() > skip) {
      const idx = (step * 3 + bar) % ARP.length;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "square";
      o.frequency.value = ARP[idx] * (musicIntensity > 0.6 && s16 % 8 === 6 ? 2 : 1);
      g.gain.setValueAtTime(0.07 + musicIntensity * 0.05, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + spb * 0.9);
      o.connect(g); g.connect(musicBus);
      o.start(t); o.stop(t + spb);
    }
  }

  function startMusic() {
    if (!ctx || musicTimer) return;
    musicStep = 0;
    let nextTime = ctx.currentTime + 0.1;
    musicTimer = setInterval(() => {
      if (!ctx || muted) return;
      const bpm = 112 + musicIntensity * 26;
      const spb = 60 / bpm / 4;
      while (nextTime < ctx.currentTime + 0.25) { // lookahead scheduler
        scheduleStep(musicStep, nextTime);
        musicStep++;
        nextTime += spb;
      }
    }, 80);
  }

  function stopMusic() {
    if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
  }

  function setIntensity(v) { musicIntensity = Math.max(0, Math.min(1, v)); }

  function toggleMute() {
    muted = !muted;
    if (master) master.gain.value = muted ? 0 : 0.55;
    return muted;
  }

  return {
    init() { if (ensure()) { resume(); startMusic(); } },
    resume,
    sfx: SFX,
    startMusic, stopMusic, setIntensity, toggleMute,
    get muted() { return muted; },
  };
})();
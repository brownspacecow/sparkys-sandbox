"use strict";
/* ============================================================
   EMBERFALL — procedural audio: dungeon drones + SFX
   Web Audio only, zero assets. Init on first user gesture.
   ============================================================ */

const AudioEngine = (() => {
  let ctx = null, master = null, sfxBus = null, noiseBuf = null;
  // B-072: the mute flag persists across reloads — D2 stores audio settings,
  // an in-memory flag reset every page load to "unmuted" against the player's
  // choice. Read once at load (guarded: storage can throw in private modes);
  // every toggle writes it back (toggleMute). ensure() builds the master gain
  // from this flag, so a persisted mute is silent from the first note.
  let muted = storeGet("emberfall.mute") === "1"; // B-108: the read rides the shared rule — blocked storage reads unmuted, session-only
  let drone = null;       // {g, nodes[]}
  let bellTimer = null;

  function ensure() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try { ctx = new AC(); } catch (e) { return false; }
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    sfxBus = ctx.createGain();
    sfxBus.gain.value = 0.9;
    sfxBus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return true;
  }
  function resume() { if (ctx && ctx.state === "suspended") ctx.resume(); }

  function env(g, t, a, peak, dec) {
    const p = g.gain;
    p.setValueAtTime(0.0001, t);
    p.exponentialRampToValueAtTime(Math.max(peak, 0.0001), t + a);
    p.exponentialRampToValueAtTime(0.0001, t + a + dec);
  }

  function tone({ type = "sine", f0 = 440, f1 = null, dur = 0.2, vol = 0.3, attack = 0.005 }) {
    if (!ctx || muted) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== null) o.frequency.exponentialRampToValueAtTime(Math.max(f1, 1), t + dur);
    env(g, t, attack, vol, dur);
    o.connect(g); g.connect(sfxBus);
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

  // B-010: voice variety — the horde sounds like distinct creatures.
  // `type` is optional; unknown/absent types (bosses, skeletons) fall
  // through to the generic voices so old call sites keep working.
  const VOICE_HURT = {
    husk: () => { // wet, low groan
      tone({ type: "sawtooth", f0: 128, f1: 68, dur: 0.16, vol: 0.12 });
      noise({ dur: 0.1, vol: 0.07, f0: 500, f1: 140 });
    },
    rattler: () => { // skeletal chitter
      for (let i = 0; i < 3; i++)
        setTimeout(() => noise({ dur: 0.03, vol: 0.09, f0: 2600, f1: 1400, type: "bandpass", q: 3 }), i * 42);
    },
    imp: () => { // high cackle
      tone({ type: "square", f0: 660, f1: 980, dur: 0.09, vol: 0.07 });
      setTimeout(() => tone({ type: "square", f0: 780, f1: 1120, dur: 0.08, vol: 0.06 }), 70);
    },
    brute: () => { // deep bellow
      tone({ type: "sawtooth", f0: 88, f1: 48, dur: 0.24, vol: 0.16 });
      noise({ dur: 0.16, vol: 0.08, f0: 350, f1: 90 });
    },
  };
  const VOICE_DIE = {
    husk: () => { // crumple
      noise({ dur: 0.26, vol: 0.2, f0: 600, f1: 80 });
      tone({ type: "sawtooth", f0: 96, f1: 36, dur: 0.3, vol: 0.15 });
    },
    rattler: () => { // bones skitter away
      for (let i = 0; i < 5; i++)
        setTimeout(() => noise({ dur: 0.025, vol: 0.08, f0: 2200 + Math.random() * 1600, f1: 900, type: "bandpass", q: 3.5 }), i * 55);
      tone({ type: "sine", f0: 120, f1: 60, dur: 0.14, vol: 0.08 });
    },
    imp: () => { // burst + falling whistle
      noise({ dur: 0.16, vol: 0.18, f0: 1800, f1: 300 });
      tone({ type: "triangle", f0: 900, f1: 180, dur: 0.22, vol: 0.09 });
    },
    brute: () => { // heavy collapse
      noise({ dur: 0.5, vol: 0.3, f0: 700, f1: 50 });
      tone({ type: "sawtooth", f0: 70, f1: 26, dur: 0.55, vol: 0.22 });
    },
    skeleton: () => { // dry bone shatter (minion deaths)
      for (let i = 0; i < 4; i++)
        setTimeout(() => noise({ dur: 0.03, vol: 0.1, f0: 1600 + Math.random() * 1800, f1: 600, type: "bandpass", q: 2.6 }), i * 48);
      tone({ type: "sine", f0: 140, f1: 55, dur: 0.16, vol: 0.09 });
    },
  };
  const VOICE_WAKE = {
    husk: () => tone({ type: "sawtooth", f0: 90, f1: 62, dur: 0.3, vol: 0.1 }),
    rattler: () => {
      noise({ dur: 0.05, vol: 0.08, f0: 2400, f1: 1200, type: "bandpass", q: 3 });
      setTimeout(() => noise({ dur: 0.05, vol: 0.07, f0: 2000, f1: 1000, type: "bandpass", q: 3 }), 90);
    },
    imp: () => tone({ type: "square", f0: 520, f1: 860, dur: 0.14, vol: 0.07 }),
    brute: () => {
      tone({ type: "sawtooth", f0: 72, f1: 44, dur: 0.5, vol: 0.14 });
      noise({ dur: 0.35, vol: 0.07, f0: 300, f1: 70 });
    },
  };

  const SFX = {
    swing() { noise({ dur: 0.13, vol: 0.16, f0: 800, f1: 2800, type: "bandpass", q: 0.6 }); },
    hit() {
      noise({ dur: 0.09, vol: 0.3, f0: 700, f1: 120 });
      tone({ type: "sine", f0: 190, f1: 55, dur: 0.09, vol: 0.28 });
    },
    crit() {
      SFX.hit();
      tone({ type: "triangle", f0: 1300, f1: 900, dur: 0.12, vol: 0.14 });
    },
    monsterHurt(type) { // B-010: per-type voices, generic fallback
      const v = VOICE_HURT[type];
      if (v) v();
      else tone({ type: "sawtooth", f0: 150, f1: 95, dur: 0.12, vol: 0.13 });
    },
    monsterDie(type) { // B-010: per-type deaths, generic fallback
      const v = VOICE_DIE[type];
      if (v) v();
      else {
        noise({ dur: 0.3, vol: 0.24, f0: 900, f1: 90 });
        tone({ type: "sawtooth", f0: 115, f1: 42, dur: 0.35, vol: 0.18 });
      }
    },
    monsterWake(type) { // B-010: short aggro call (caller distance-gates it)
      const v = VOICE_WAKE[type];
      if (v) v();
      else tone({ type: "sawtooth", f0: 110, f1: 70, dur: 0.25, vol: 0.09 });
    },
    arrowShot() { noise({ dur: 0.1, vol: 0.1, f0: 2200, f1: 600, type: "bandpass", q: 2 }); },
    bolt() {
      tone({ type: "sawtooth", f0: 280, f1: 720, dur: 0.16, vol: 0.12 });
      noise({ dur: 0.18, vol: 0.08, f0: 1600, f1: 400 });
    },
    nova() {
      noise({ dur: 0.6, vol: 0.42, f0: 1500, f1: 60 });
      tone({ type: "sine", f0: 95, f1: 32, dur: 0.6, vol: 0.4 });
    },
    potion() {
      tone({ type: "sine", f0: 300, f1: 520, dur: 0.09, vol: 0.2 });
      setTimeout(() => tone({ type: "sine", f0: 420, f1: 680, dur: 0.11, vol: 0.2 }), 90);
    },
    levelUp() {
      [392, 466.2, 587.3, 784].forEach((f, i) =>
        setTimeout(() => tone({ type: "triangle", f0: f, dur: 0.24, vol: 0.2 }), i * 95));
    },
    pickup(rarity) {
      // B-023: sets get their own voice — between rare and unique
      const base = rarity === "unique" ? 880 : rarity === "rare" ? 784 : rarity === "set" ? 740 : rarity === "magic" ? 659 : 523;
      tone({ type: "triangle", f0: base, dur: 0.11, vol: 0.15 });
      if (rarity === "rare" || rarity === "unique" || rarity === "set")
        setTimeout(() => tone({ type: "triangle", f0: base * 1.5, dur: 0.14, vol: 0.13 }), 85);
    },
    gold() { tone({ type: "square", f0: 1150, f1: 1650, dur: 0.06, vol: 0.07 }); },
    scroll() { noise({ dur: 0.14, vol: 0.09, f0: 2600, f1: 900, type: "bandpass", q: 1.4 }); }, // B-007: parchment rustle
    identify() { // B-007: a short revelation arpeggio
      tone({ type: "triangle", f0: 659.3, dur: 0.1, vol: 0.14 });
      setTimeout(() => tone({ type: "triangle", f0: 880, dur: 0.12, vol: 0.14 }), 90);
      setTimeout(() => tone({ type: "triangle", f0: 1318.5, dur: 0.2, vol: 0.12 }), 185);
    },
    rune() { // B-007b: a rune picked up — soft crystalline chime
      tone({ type: "triangle", f0: 987.8, dur: 0.09, vol: 0.12 });
      setTimeout(() => tone({ type: "triangle", f0: 1479.9, dur: 0.13, vol: 0.1 }), 75);
    },
    socket() { // B-007b: rune seated — chisel bite, stone thunk, faint ring
      noise({ dur: 0.06, vol: 0.16, f0: 2400, f1: 900, type: "bandpass", q: 2 });
      tone({ type: "square", f0: 220, f1: 110, dur: 0.09, vol: 0.1 });
      setTimeout(() => tone({ type: "triangle", f0: 1318.5, dur: 0.16, vol: 0.07 }), 70);
    },
    stairs() {
      noise({ dur: 0.8, vol: 0.28, f0: 320, f1: 45 });
      tone({ type: "sine", f0: 72, f1: 38, dur: 0.8, vol: 0.3 });
    },
    playerHurt() {
      tone({ type: "sawtooth", f0: 170, f1: 65, dur: 0.24, vol: 0.28 });
      noise({ dur: 0.18, vol: 0.18, f0: 900, f1: 200 });
    },
    death() {
      [220, 174.6, 146.8, 110].forEach((f, i) =>
        setTimeout(() => tone({ type: "sawtooth", f0: f, f1: f * 0.92, dur: 0.5, vol: 0.18 }), i * 270));
    },
    champion() {
      tone({ type: "sawtooth", f0: 82, f1: 58, dur: 0.7, vol: 0.22 });
      noise({ dur: 0.5, vol: 0.1, f0: 500, f1: 100 });
    },
    zap() { // B-002: storm aura discharge
      noise({ dur: 0.12, vol: 0.2, f0: 3400, f1: 800, type: "bandpass", q: 1.6 });
      tone({ type: "square", f0: 1500, f1: 240, dur: 0.13, vol: 0.09 });
    },
    // B-003: Bone Choir
    summon() { // bone rattle + rising grave-chill
      noise({ dur: 0.07, vol: 0.14, f0: 1900, f1: 500, type: "bandpass", q: 2.4 });
      setTimeout(() => noise({ dur: 0.07, vol: 0.12, f0: 1500, f1: 420, type: "bandpass", q: 2.4 }), 85);
      tone({ type: "sine", f0: 92, f1: 58, dur: 0.4, vol: 0.16 });
    },
    boneArmor() { // plates knitting together
      tone({ type: "triangle", f0: 210, f1: 320, dur: 0.22, vol: 0.11 });
      setTimeout(() => tone({ type: "triangle", f0: 320, f1: 430, dur: 0.2, vol: 0.09 }), 100);
      noise({ dur: 0.18, vol: 0.07, f0: 950, f1: 320 });
    },
    corpseExplosion() { // ruptured corpse: thump + bone shrapnel
      noise({ dur: 0.45, vol: 0.4, f0: 1200, f1: 55 });
      tone({ type: "sine", f0: 112, f1: 28, dur: 0.5, vol: 0.34 });
      setTimeout(() => noise({ dur: 0.22, vol: 0.15, f0: 2600, f1: 500, type: "bandpass", q: 1.1 }), 55);
    },
    boneBlock() { // armor soak: dry clack
      tone({ type: "square", f0: 880, f1: 480, dur: 0.05, vol: 0.055 });
      noise({ dur: 0.05, vol: 0.09, f0: 2100, f1: 750, type: "bandpass", q: 3 });
    },
    // B-025: Duskshot
    bowShot() { // string snap + the arrow's whisper
      tone({ type: "triangle", f0: 340, f1: 150, dur: 0.06, vol: 0.11 });
      noise({ dur: 0.1, vol: 0.05, f0: 2400, f1: 700, type: "bandpass", q: 2 });
    },
    volley() { // a fan of strings, staggered
      [0, 50, 100].forEach((ms, i) => setTimeout(() => {
        tone({ type: "triangle", f0: 300 + i * 45, f1: 135, dur: 0.055, vol: 0.08 });
      }, ms));
    },
    windstep() { // a breath of wind through the dark
      noise({ dur: 0.28, vol: 0.13, f0: 380, f1: 1900, type: "bandpass", q: 0.7 });
    },
    impale() { // a heavy draw and release
      tone({ type: "sawtooth", f0: 190, f1: 62, dur: 0.13, vol: 0.13 });
      noise({ dur: 0.12, vol: 0.09, f0: 1900, f1: 420 });
    },
    // B-005: bosses
    bossRoar() { // deep dual-saw growl + sub rumble
      tone({ type: "sawtooth", f0: 65, f1: 38, dur: 1.1, vol: 0.3 });
      tone({ type: "sawtooth", f0: 98, f1: 55, dur: 0.9, vol: 0.16 });
      noise({ dur: 0.9, vol: 0.2, f0: 600, f1: 70 });
    },
    whisperNova() { // the Whisperer's channel: breathy rising hiss
      noise({ dur: 0.5, vol: 0.22, f0: 900, f1: 2600, type: "bandpass", q: 1.6 });
      tone({ type: "sine", f0: 320, f1: 640, dur: 0.5, vol: 0.08 });
    },
    emberRain() { // The Ashen King calls the cinders down
      noise({ dur: 0.6, vol: 0.2, f0: 2200, f1: 350 });
      tone({ type: "sawtooth", f0: 240, f1: 90, dur: 0.5, vol: 0.1 });
    },
    emberBurst() { // a rain zone detonates
      noise({ dur: 0.35, vol: 0.32, f0: 1300, f1: 60 });
      tone({ type: "sine", f0: 130, f1: 34, dur: 0.4, vol: 0.28 });
    },
    bossDie() { // long collapse: roar falling into silence
      noise({ dur: 1.0, vol: 0.4, f0: 1500, f1: 40 });
      tone({ type: "sawtooth", f0: 110, f1: 26, dur: 1.0, vol: 0.28 });
      setTimeout(() => tone({ type: "sine", f0: 55, f1: 30, dur: 0.8, vol: 0.22 }), 220);
    },
    wardShatter() { // the sealed stair comes unmade
      noise({ dur: 0.3, vol: 0.24, f0: 3800, f1: 900, type: "bandpass", q: 2 });
      tone({ type: "triangle", f0: 900, f1: 1400, dur: 0.18, vol: 0.1 });
      tone({ type: "triangle", f0: 1200, f1: 700, dur: 0.25, vol: 0.08 });
    },
    victory() { // rising triad — the run ends in triumph
      [261.6, 329.6, 392, 523.3].forEach((f, i) =>
        setTimeout(() => tone({ type: "triangle", f0: f, dur: 0.5, vol: 0.13, attack: 0.02 }), i * 180));
    },
    uiClick() { tone({ type: "triangle", f0: 480, f1: 700, dur: 0.06, vol: 0.1 }); },
  };

  // --- ambient: low detuned drone + occasional distant bell ---
  // B-006: each biome band gets its own drone tuning + bell scale — the
  // depths shift audibly as you descend.
  const ZONE_DRONES = [
    { f: [55, 55.6, 27.5], cutoff: 210 },   // Catacombs — low, dead air
    { f: [49, 49.5, 24.5], cutoff: 170 },   // Ashen Halls — lower, desolate
    { f: [61.7, 62.4, 30.9], cutoff: 300 }, // Ember Keep — higher, taut with heat
    { f: [43.7, 44.1, 65.4], cutoff: 240 }, // King's Court — deep regal + a fifth
  ];
  const ZONE_BELLS = [
    [110, 130.8, 146.8],    // Catacombs — minor fall
    [98, 116.5, 138.6],     // Ashen Halls — darker
    [123.5, 146.8, 164.8],  // Ember Keep — tense, brighter
    [87.3, 110, 130.8],     // King's Court — deep and ceremonial
  ];
  let ambientZone = 0;
  function setZone(i) {
    ambientZone = clamp(Math.floor(i) || 0, 0, 3);
    if (!ctx || !drone) return; // recorded; startAmbient picks it up
    const z = ZONE_DRONES[ambientZone], t = ctx.currentTime;
    drone.oscs.forEach((o, k) => o.frequency.linearRampToValueAtTime(z.f[k], t + 2.5));
    drone.filter.frequency.linearRampToValueAtTime(z.cutoff, t + 2.5);
  }
  function startAmbient() {
    if (!ctx || drone) return;
    const z = ZONE_DRONES[ambientZone];
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.linearRampToValueAtTime(0.055, ctx.currentTime + 4);
    g.connect(master);
    const f = ctx.createBiquadFilter();
    f.type = "lowpass"; f.frequency.value = z.cutoff; f.Q.value = 2;
    f.connect(g);
    const o1 = ctx.createOscillator(); o1.type = "sawtooth"; o1.frequency.value = z.f[0];
    const o2 = ctx.createOscillator(); o2.type = "sawtooth"; o2.frequency.value = z.f[1];
    const o3 = ctx.createOscillator(); o3.type = "sine"; o3.frequency.value = z.f[2];
    const oscs = [o1, o2, o3];
    oscs.forEach((o) => { o.connect(f); o.start(); });
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.06;
    const lg = ctx.createGain(); lg.gain.value = 85;
    lfo.connect(lg); lg.connect(f.frequency); lfo.start();
    drone = { g, nodes: [...oscs, lfo], oscs, filter: f };
    scheduleBell();
  }
  function stopAmbient() {
    clearTimeout(bellTimer); bellTimer = null;
    clearTimeout(ambientEvtTimer); ambientEvtTimer = null; // B-010
    stopCombatLayer(); // B-010: the tension bed dies with the run
    if (drone && ctx) {
      try {
        drone.g.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 1);
        const nodes = drone.nodes;
        setTimeout(() => nodes.forEach((n) => { try { n.stop(); } catch (e) {} }), 1200);
      } catch (e) {}
    }
    drone = null;
  }
  function scheduleBell() {
    clearTimeout(bellTimer);
    bellTimer = setTimeout(() => {
      if (ctx && !muted) {
        const scale = ZONE_BELLS[ambientZone];
        const f = scale[Math.floor(Math.random() * scale.length)];
        tone({ type: "sine", f0: f, dur: 2.6, vol: 0.05, attack: 0.02 });
        tone({ type: "sine", f0: f * 2.76, dur: 1.7, vol: 0.018, attack: 0.02 }); // inharmonic partial = unease
      }
      scheduleBell();
    }, 9000 + Math.random() * 15000);
  }

  // --- B-010: combat intensity bed ---
  // A tense sub-bass cluster (beating detune + rough fifth) under an
  // opening lowpass, with an LFO "heartbeat" that quickens and deepens as
  // danger rises. Rides beneath the biome drone; near-silent when the
  // depths are quiet. Driven every frame by the game loop via setCombatIntensity.
  let combat = null; // {g, filter, lfo, lfoGain, nodes[]}
  let combatTarget = 0;
  let combatSent = -1; // throttle: skip redundant param ramps
  function startCombatLayer() {
    if (!ctx || combat) return;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.connect(master);
    const f = ctx.createBiquadFilter();
    f.type = "lowpass"; f.frequency.value = 240; f.Q.value = 1.1;
    f.connect(g);
    const o1 = ctx.createOscillator(); o1.type = "sawtooth"; o1.frequency.value = 55;
    const o2 = ctx.createOscillator(); o2.type = "sawtooth"; o2.frequency.value = 55.7; // beating detune
    const o3 = ctx.createOscillator(); o3.type = "triangle"; o3.frequency.value = 82.4; // rough fifth = unease
    [o1, o2, o3].forEach((o) => { o.connect(f); o.start(); });
    const lfo = ctx.createOscillator(); lfo.type = "sine"; lfo.frequency.value = 1.05;
    const lg = ctx.createGain(); lg.gain.value = 35;
    lfo.connect(lg); lg.connect(f.frequency); lfo.start();
    combat = { g, filter: f, lfo, lfoGain: lg, nodes: [o1, o2, o3, lfo] };
  }
  function setCombatIntensity(x) {
    combatTarget = clamp(x || 0, 0, 1);
    if (Math.abs(combatTarget - combatSent) < 0.004) return; // throttle param churn
    combatSent = combatTarget;
    if (!ctx || !combat) return;
    const t = ctx.currentTime, v = combatTarget;
    combat.g.gain.setTargetAtTime(0.0001 + v * 0.085, t, 0.45);      // swell in, ease out
    combat.filter.frequency.setTargetAtTime(240 + v * 950, t, 0.5);  // openness = alertness
    combat.lfo.frequency.setTargetAtTime(1.05 + v * 2.7, t, 0.5);    // heartbeat quickens
    combat.lfoGain.gain.setTargetAtTime(35 + v * 170, t, 0.5);       // pulse deepens
  }
  function stopCombatLayer() {
    if (combat && ctx) {
      try {
        combat.g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.3);
        const nodes = combat.nodes;
        setTimeout(() => nodes.forEach((n) => { try { n.stop(); } catch (e) {} }), 1600);
      } catch (e) {}
    }
    combat = null;
    combatSent = -1;
    combatTarget = 0;
  }

  // --- B-010: per-biome ambient events — the depths mutter to themselves ---
  // Quiet one-shots on a random timer, flavored by the zone (B-006 bands).
  let ambientEvtTimer = null;
  function scheduleAmbientEvent() {
    clearTimeout(ambientEvtTimer);
    ambientEvtTimer = setTimeout(() => {
      if (ctx && !muted && drone) ambientEvent(ambientZone);
      scheduleAmbientEvent();
    }, 8000 + Math.random() * 12000);
  }
  function ambientEvent(z) {
    if (z === 0) { // Catacombs: drips into dark water; bone creaks
      if (Math.random() < 0.7) {
        const drip = () => tone({ type: "sine", f0: 1150 + Math.random() * 500, f1: 420, dur: 0.09, vol: 0.045, attack: 0.004 });
        drip();
        if (Math.random() < 0.5) setTimeout(drip, 180 + Math.random() * 240);
      } else {
        noise({ dur: 0.7, vol: 0.05, f0: 300, f1: 120, type: "bandpass", q: 4, attack: 0.25 });
      }
    } else if (z === 1) { // Ashen Halls: wind through broken halls; falling ash-grit
      if (Math.random() < 0.65) {
        noise({ dur: 2.4, vol: 0.06, f0: 420, f1: 130, attack: 0.9 });
      } else {
        for (let i = 0; i < 3; i++)
          setTimeout(() => noise({ dur: 0.03, vol: 0.035, f0: 3200, f1: 1500, type: "bandpass", q: 2 }), i * (60 + Math.random() * 90));
      }
    } else if (z === 2) { // Ember Keep: coals pop; heat breathes
      if (Math.random() < 0.6) {
        const n = 2 + Math.floor(Math.random() * 3);
        for (let i = 0; i < n; i++)
          setTimeout(() => noise({ dur: 0.045, vol: 0.06, f0: 1500 + Math.random() * 1400, f1: 500, type: "bandpass", q: 2.2 }), i * (70 + Math.random() * 160));
      } else {
        noise({ dur: 1.6, vol: 0.05, f0: 250, f1: 620, type: "bandpass", q: 1.4, attack: 0.7 });
      }
    } else { // King's Court: a distant choir beats in place; gilded glints
      if (Math.random() < 0.55) {
        tone({ type: "sine", f0: 110, dur: 2.8, vol: 0.035, attack: 1.1 });
        tone({ type: "sine", f0: 111.3, dur: 2.8, vol: 0.03, attack: 1.2 }); // beating = many voices
        tone({ type: "sine", f0: 164.8, dur: 2.4, vol: 0.022, attack: 1.0 });
      } else {
        tone({ type: "triangle", f0: 1568 + Math.random() * 600, dur: 0.5, vol: 0.02, attack: 0.01 });
      }
    }
  }

  function toggleMute() {
    muted = !muted;
    if (master) master.gain.value = muted ? 0 : 0.5;
    // B-072: persist the choice (B-108: the write rides the shared rule — a
    // storage failure degrades to the old session-only behavior, never breaks
    // the toggle)
    storeSet("emberfall.mute", muted ? "1" : "0");
    return muted;
  }

  // B-073: a suspended context gets a recovery path. resume() ran only at
  // init (the run-start clicks), so a browser suspension MID-RUN — the mobile
  // interruptions: screen lock, phone call, app switch — left the run silent
  // until the next run start. Two hooks, both self-guarding (resume() no-ops
  // unless state === "suspended", so they are free on healthy desktops):
  // the visibility return, and the next user gesture (iOS requires a gesture
  // for resume() after an interruption). Installed once, from init().
  let recoveryInstalled = false;
  function installRecovery() {
    if (recoveryInstalled) return;
    recoveryInstalled = true;
    document.addEventListener("visibilitychange", () => { if (!document.hidden) resume(); });
    document.addEventListener("pointerdown", resume, { passive: true });
    document.addEventListener("keydown", resume, { passive: true });
  }

  return {
    init() {
      installRecovery(); // B-073: one-shot; harmless even before a ctx exists
      if (ensure()) {
        resume();
        startAmbient();
        startCombatLayer(); // B-010: tension bed lives alongside the drone
        scheduleAmbientEvent(); // B-010: biome ambient events
      }
    },
    resume,
    sfx: SFX,
    setZone,
    setCombatIntensity, // B-010: 0..1 danger level, driven by the game loop
    get intensity() { return combatTarget; }, // B-010: read-only (B-011 telemetry can ride this)
    stopAmbient,
    toggleMute,
    get muted() { return muted; },
  };
})();
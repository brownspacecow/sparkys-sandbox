"use strict";
/* ============================================================
   EMBERFALL — bosses (B-005): The Whisperer Below (depth 5),
   The Ashen King (depth 10). A boss guards its depth's arena and
   the stair is WARDed until the warden falls (B-036: the stair
   surfaces as the reward). The King's death PROMOTES the run —
   next difficulty, floor 1 again (B-037); runs end only in death.
   Bosses are regular monsters with an extra AI layer: they ride
   the monster entity system (damage, separation, targeting,
   corpses) and add cast/windup telegraphs, summon waves, an
   ember-rain zone system (King) and an enrage phase at 50% hp.
   ============================================================ */

const BOSS_DEFS = {
  whisperer: {
    id: "whisperer",
    name: "The Whisperer Below",
    title: "warden of the fifth dark",
    hp: 620, dmg: [10, 16], speed: 2.0, xp: 260, r: 0.6,
    color: "#8fa37a", glow: "#b8ffb0",
    elem: "frost", // B-098: the fifth dark is cold — the warden's grasp lands frost
    atkRange: 1.9, atkCd: 1.6, windup: 0.6,
    novaCd: 6.5, novaDmg: 10, novaShots: 14,
    summons: [["husk", 2], ["imp", 2]], // wave composition per threshold
    summonAt: [0.66, 0.33],
    enrageAt: 0.5,
    gold: 160,
  },
  king: {
    id: "king",
    name: "The Ashen King",
    title: "crown of the final depth",
    hp: 1350, dmg: [14, 22], speed: 2.15, xp: 620, r: 0.68,
    color: "#ff8a3d", glow: "#ffd27a",
    elem: "fire", // B-098: the color IS the element — the King burns
    atkRange: 2.1, atkCd: 1.5, windup: 0.55,
    rainCd: 5.5, rainZones: 5, rainDmg: 30, rainR: 1.6,
    dashCd: 6.5,
    summons: [["imp", 2], ["rattler", 2]],
    summonAt: [0.5],
    enrageAt: 0.5,
    gold: 400,
  },
};

// which boss guards which depth
const BOSS_DEPTH = { 5: "whisperer", 10: "king" };

// B-098/B-103: the warden's elemental fraction — ONE rule, every warden
// damage path reads it: floor 0.35 on every tier (the first boss teaches
// resistance before the hard tiers demand it), leaning further with the
// tier and each Clock. The melee grasp and the whisper nova share it (the
// nova orbs carried no element at all until B-103 — the frost warden's
// signature attack landed unresisted, untinted and unattributed).
const wardenFrac = () => Math.max(0.35, tierOf(GAME.tier).elem || 0);

let bossZones = []; // ember-rain telegraphs (The Ashen King)

// B-030: the warden's wake announcement — roar + banner + shake, ONE channel
// shared by both wake paths (the boss's own idle branch below AND the
// pack-alert loop in monsters.js), so a warden announces itself no matter
// who spotted the player first. (The B-010 "pack-woken monsters stay
// silent" convention governs the horde's growl chain; a warden's wake is a
// one-shot, unique event on its own channel — readable danger, pillar 3.)
function announceWardenWake(m) {
  AudioEngine.sfx.bossRoar();
  UI.banner(m.boss.name.toUpperCase() + " AWAKENS", 1800);
  shakeCamera(0.35);
}

// ---------- spawning ----------
function spawnBoss(dun, defId, depth) {
  const def = BOSS_DEFS[defId];
  const tier = tierOf(GAME.tier); // B-012b: wardens feel the tier too
  const m = {
    type: "boss", boss: def,
    // B-036: the warden holds the centre of its arena (the sealed stair sits
    // at the same spot until the warden falls — same throne, now in the open)
    x: (dun.arena ? dun.arena.cx : dun.stairs.x) + 0.5,
    y: (dun.arena ? dun.arena.cy : dun.stairs.y) + 0.5,
    vx: 0, vy: 0, r: def.r,
    // B-039: the warden's MOVE radius fits 1-tile doorways (visual/combat r
    // stays big — rendering, push-out, attack reach). User report: "the floor 5
    // boss can't get through doorways to attack you" — r 0.6/0.68 > corridor
    // half-width 0.5 meant moveWithCollision blocked them at every threshold,
    // even though A* found the path. Brutes (0.52) and champion brutes (0.65)
    // had the same stuck-at-doorways bug — fixed at the shared spawn sites.
    moveR: 0.42,
    hp: Math.round(def.hp * tier.hp), maxHp: Math.round(def.hp * tier.hp),
    dmg: [def.dmg[0] * tier.dmg, def.dmg[1] * tier.dmg], // B-012b: fresh array
    // B-080: m.xp stores the BASE worth — the tier is applied EXACTLY ONCE at
    // grant, in killMonster: `(m.xp + champBonus) * tierOf(GAME.tier).xp`, the
    // convention every other spawn site follows (regulars/champions/summon
    // waves all store base). B-012b scaled the tier at BOTH this site and the
    // grant site — bosses paid tier² xp on every tier above Normal (Torment
    // ×2.25 instead of ×1.5, Hell ×4.84 instead of ×2.2, Crowns compounding
    // on top); Normal's ×1.0 hid it. Byte-identical at Normal (tier.xp = 1).
    xp: def.xp, speed: def.speed,
    state: "idle", windupT: 0, attackCd: 1.4,
    hitFlash: 0, wobble: rand(0, 10), dead: false, champion: null,
    burnT: 0, burnDps: 0,
    path: null, repathT: 0, alertT: 0,
    focusMinion: null, loseT: 0, // B-022: minion focus + leash timer (field consistency)
    // boss-only timers
    novaT: def.novaCd ? def.novaCd * 0.7 : 0,
    rainT: def.rainCd ? def.rainCd * 0.8 : 0,
    dashT: 0, dashVX: 0, dashVY: 0, dashReadyT: def.dashCd ? def.dashCd * 0.9 : 0,
    castT: 0, summonIdx: 0, phase2: false,
  };
  monsters.push(m);
  return m;
}

// ---------- AI ----------
// B-022 targeting: a skeleton that strikes the warden draws its focus
// (damageMonster). The warden only ACTS on that focus while the player is out
// of its melee reach — a warden that can reach you is busy killing you (its
// swing still splashes nearby skeletons). No sight-pull: the choir cannot drag
// a warden off its stair by looking at it; only blades answer. The grudge is
// finite — lose sight of the skeleton for 6 s, or it outruns a 14-tile leash,
// and the focus lapses back to the player. Signature specials (nova, ember
// rain, crown charge) stay player-gated: they are anti-player set pieces;
// focus changes who the warden walks up to and swings at.
function updateBossAI(m, dt, dun, P) {
  const def = m.boss;
  const dx = P.x - m.x, dy = P.y - m.y;
  const d = Math.hypot(dx, dy) || 0.001; // distance to the PLAYER
  const losP = hasLineOfSight(dun, m.x, m.y, P.x, P.y);
  const hpFrac = m.hp / m.maxHp;

  // enrage transition (once, at 50% hp)
  if (!m.phase2 && hpFrac <= def.enrageAt) {
    m.phase2 = true;
    m.speed *= 1.22;
    AudioEngine.sfx.bossRoar();
    shakeCamera(0.5);
    UI.banner(def.id === "king" ? "THE CROWN IGNITES" : "THE WHISPERS DEEPEN", 1600);
    burstParticles(m.x, m.y, def.glow, 30, 3);
  }

  // summon waves at hp thresholds
  if (m.summonIdx < def.summonAt.length && hpFrac <= def.summonAt[m.summonIdx]) {
    m.summonIdx++;
    bossSummonWave(m, dun, def);
  }

  // B-022: focus upkeep — a shattered skeleton clears the focus at once; the
  // leash only ages while the warden is actually answering the choir (player
  // out of reach), so tanking never burns it off. The 14-tile distance leash
  // applies always (a skeleton that outruns the warden ends the grudge); the
  // 6 s blind clock applies when sight is broken.
  if (m.focusMinion && m.focusMinion.dead) { m.focusMinion = null; m.loseT = 0; }
  if (m.focusMinion && d > def.atkRange + 0.6) {
    if (hasLineOfSight(dun, m.x, m.y, m.focusMinion.x, m.focusMinion.y)) {
      m.loseT = 0;
    } else {
      m.loseT = (m.loseT || 0) + dt;
    }
    if (m.loseT > 6 || dist2(m.x, m.y, m.focusMinion.x, m.focusMinion.y) > 196) {
      m.focusMinion = null; m.loseT = 0; m.path = null;
    }
  } else {
    m.loseT = 0;
  }
  const fightMinion = !!m.focusMinion && d > def.atkRange + 0.6;
  const tgt = fightMinion ? m.focusMinion : P;
  const tdx = tgt.x - m.x, tdy = tgt.y - m.y;
  const td = Math.hypot(tdx, tdy) || 0.001; // distance to the CURRENT target
  const nx = tdx / td, ny = tdy / td;
  const los = hasLineOfSight(dun, m.x, m.y, tgt.x, tgt.y); // sight to the target

  // idle: drift in place until noticed (the wake check measures the PLAYER —
  // unchanged; focus only arrives via strikes, which wake the warden anyway)
  if (m.state === "idle") {
    if (d < 11 && (losP || d < 3)) {
      m.state = "chase";
      m.alertT = 0.85;
      bestiaryMark("bosses", def.id); // B-029: the warden is faced
      announceWardenWake(m); // B-030: roar + banner + shake (shared with the pack-alert wake)
    } else {
      m.vx = Math.cos(m.wobble * 0.35) * 0.25;
      m.vy = Math.sin(m.wobble * 0.3) * 0.25;
      moveWithCollision(m, m.vx * dt * 0.4, m.vy * dt * 0.4, m.moveR || m.r, dun);
      return;
    }
  }

  // King enrage: Crown of Cinders burn aura + rising embers
  if (def.id === "king" && m.phase2 && P.alive) {
    if (d < 2.3) {
      P.burnT = Math.max(P.burnT, 1.2);
      P.burnDps = Math.max(P.burnDps, (3 + GAME.depth * 0.4) * tierOf(GAME.tier).dmg); // B-012b: the crown burns hotter on crueler tiers
      P.burnBy = m; // B-011: the Crown of Cinders signs its own kills
    }
    // B-081: the AI side is the SINGLE owner of the King's enraged rising
    // embers — dt-scaled (frame-rate honest), pause-safe (updateBossAI only
    // runs while playing, so nothing freezes onto the particle budget) and
    // alive-gated. It absorbed the render-path emitter that used to live in
    // drawBoss (a 50%-per-frame push: frame-rate dependent, and it kept
    // firing while paused / hit-stop / the death screen froze
    // updateParticles, accumulating frozen embers against the shared cap).
    // The rate carries the old 60fps COMBINED density (~30/s render + ~8/s
    // AI ≈ 38 embers/s — the effect looks as it did, now from one honest
    // place).
    if (Math.random() < dt * 38 && particles.length < 650) {
      const a = mrand(0, TAU);
      particles.push({
        x: m.x + Math.cos(a) * mrand(0.4, 1.6), y: m.y + Math.sin(a) * mrand(0.4, 1.6),
        vx: 0, vy: -1, life: 0.5, maxLife: 0.5, color: "#ff8a3d", size: 2,
      });
    }
  }

  // cast state (Whisperer nova channel): stationary telegraph, then release
  if (m.state === "cast") {
    m.castT -= dt;
    m.vx *= Math.exp(-8 * dt); m.vy *= Math.exp(-8 * dt);
    moveWithCollision(m, m.vx * dt, m.vy * dt, m.moveR || m.r, dun);
    if (m.castT <= 0) {
      m.state = "chase";
      bossReleaseCast(m, dun, P);
    }
    return;
  }

  // windup -> melee swing. B-022: resolved against whoever the warden is
  // answering RIGHT NOW — the fight can shift mid-windup (the player steps in,
  // or the focused skeleton shatters). A minion-targeted swing does not splash
  // (the regular-monster rule); a player-targeted swing still splashes the
  // nearest skeleton, as since B-003.
  if (m.state === "windup") {
    m.windupT -= dt;
    m.vx *= Math.exp(-8 * dt); m.vy *= Math.exp(-8 * dt);
    moveWithCollision(m, m.vx * dt, m.vy * dt, m.moveR || m.r, dun);
    if (m.windupT <= 0) {
      m.state = "chase";
      m.attackCd = def.atkCd * (m.phase2 ? 0.75 : 1) * rand(0.85, 1.2);
      if (m.focusMinion && !m.focusMinion.dead && d > def.atkRange + 0.6) {
        const fm = m.focusMinion;
        if (dist(m.x, m.y, fm.x, fm.y) < def.atkRange + 0.5) {
          hurtMinion(fm, randInt(m.dmg[0], m.dmg[1]));
        }
      } else {
        // B-098: wardens always lean elemental (floor 0.35) — the first boss
        // teaches resistance before the hard tiers demand it. B-103: the
        // shared wardenFrac() rule (the nova reads the same one).
        const bef = wardenFrac();
        if (d < def.atkRange + 0.5) hurtPlayer(randInt(m.dmg[0], m.dmg[1]), m, def.elem || null, bef);
        let bs = null, bd = 1e9;
        const sr = def.atkRange + 0.5;
        for (const s of minions) {
          if (s.dead) continue;
          const sd2 = dist2(m.x, m.y, s.x, s.y);
          if (sd2 < sr * sr && sd2 < bd) { bd = sd2; bs = s; }
        }
        if (bs) hurtMinion(bs, randInt(m.dmg[0], m.dmg[1]));
      }
      AudioEngine.sfx.swing();
      shakeCamera(0.12);
    }
    return;
  }

  // dash burst (King) — committed movement, no steering mid-dash
  if (m.dashT > 0) {
    m.dashT -= dt;
    moveWithCollision(m, m.dashVX * dt, m.dashVY * dt, m.moveR || m.r, dun);
    if (Math.random() < dt * 24 && particles.length < 650) {
      particles.push({
        x: m.x + mrand(-0.3, 0.3), y: m.y + mrand(-0.3, 0.3),
        vx: 0, vy: -0.6, life: 0.4, maxLife: 0.4, color: "#ff8a3d", size: 2.4,
      });
    }
    if (m.dashT <= 0) m.attackCd = Math.max(m.attackCd, 0.35);
    return;
  }

  // --- chasing (B-022: toward the current target — the focused skeleton
  // when the warden is answering the choir, else the player) ---
  if (los) {
    m.path = null;
    m.vx = lerp(m.vx, nx * m.speed, 1 - Math.exp(-4 * dt));
    m.vy = lerp(m.vy, ny * m.speed, 1 - Math.exp(-4 * dt));
    moveWithCollision(m, m.vx * dt, m.vy * dt, m.moveR || m.r, dun);
  } else {
    followMonsterPath(m, dt, dun, tgt); // shares the global repath budget
  }

  // melee windup — against the current target's reach
  if (td < def.atkRange && m.attackCd <= 0) {
    m.state = "windup"; m.windupT = def.windup;
    return;
  }

  // Whisperer: whisper nova — channel a telegraph, then fire a ring of whispers
  // (player-gated: an anti-player set piece, B-022)
  if (def.novaCd) {
    m.novaT -= dt;
    if (m.novaT <= 0 && losP && d > 1.5 && d < 10) {
      m.state = "cast";
      m.castT = 0.9;
      m.novaT = def.novaCd * (m.phase2 ? 0.65 : 1);
      AudioEngine.sfx.whisperNova();
      return;
    }
  }

  // King: ember rain — telegraphed ground zones around the player
  // (player-gated, B-022: the rain answers the living, not the choir)
  if (def.rainCd) {
    m.rainT -= dt;
    if (m.rainT <= 0 && losP) {
      m.rainT = def.rainCd * (m.phase2 ? 0.6 : 1);
      bossEmberRain(m, P, def);
      return;
    }
  }

  // King: crown charge — committed dash to close gap (player-gated, B-022:
  // the charge is at the PLAYER even while the warden answers the choir)
  if (def.dashCd) {
    m.dashReadyT -= dt;
    if (m.dashReadyT <= 0 && losP && d > 3 && d < 8.5) {
      m.dashT = 0.42;
      m.dashVX = (dx / d) * m.speed * 3.1;
      m.dashVY = (dy / d) * m.speed * 3.1;
      m.dashReadyT = def.dashCd;
      AudioEngine.sfx.swing();
      return;
    }
  }
}

// ---------- boss attacks ----------
function bossReleaseCast(m, dun, P) {
  const def = m.boss;
  if (def.id !== "whisperer") return;
  const n = def.novaShots + (m.phase2 ? 4 : 0);
  const off = rand(0, TAU);
  for (let i = 0; i < n; i++) {
    const a = off + (i / n) * TAU;
    projectiles.push({
      x: m.x, y: m.y, vx: Math.cos(a) * 5.5, vy: Math.sin(a) * 5.5,
      r: 0.2, life: 2.4, dmg: def.novaDmg * tierOf(GAME.tier).dmg, from: "monster", // B-012b: the tier bites the nova too
      orb: true, color: def.glow,
      // B-103: the nova IS the warden — it carries its element, the shared
      // warden fraction (floor 0.35: the signature attack teaches resistance
      // like the grasp does) and its owner (B-011 attribution — a nova death
      // used to blame nobody, or the previous tracked hit).
      owner: m, elem: def.elem || null, ef: wardenFrac(),
    });
  }
  burstParticles(m.x, m.y, def.glow, 24, 3);
  shakeCamera(0.3);
}

function bossSummonWave(m, dun, def) {
  AudioEngine.sfx.summon();
  UI.banner(def.id === "king" ? "THE CROWN GUARD RISES" : "THE FAITHFUL ANSWER", 1500);
  shakeCamera(0.25);
  const scale = scaleForDepth(GAME.depth);
  const tierDmg = tierOf(GAME.tier).dmg; // B-012b
  for (const pair of def.summons) {
    const type = pair[0], n = pair[1];
    for (let i = 0; i < n; i++) {
      const a = mrand(0, TAU), rr = mrand(1.4, 2.6);
      let x = m.x + Math.cos(a) * rr, y = m.y + Math.sin(a) * rr;
      if (isSolid(dun, x, y)) { x = m.x; y = m.y; }
      const t = MTYPES[type];
      monsters.push({
        type, x, y, vx: 0, vy: 0, r: t.r,
        moveR: Math.min(t.r, 0.42), // B-049: corridor-fitting MOVE radius, like the other two spawn sites (spawnMonsters/spawnBoss). No summoned type exceeds 0.42 today (husk .36 / rattler .32 / imp .28) — this is hygiene so a future summon table (brute .52) can never silently re-break B-039's doorway fix.
        hp: Math.round(t.hp * scale.hp), maxHp: Math.round(t.hp * scale.hp),
        dmg: [t.dmg[0] * tierDmg, t.dmg[1] * tierDmg], // B-012b: fresh array
        xp: t.xp, speed: t.speed,
        state: "chase", windupT: 0, attackCd: rand(0.4, 1.2),
        dashT: 0, dashVX: 0, dashVY: 0,
        hitFlash: 0, wobble: rand(0, 10), dead: false, champion: null,
        burnT: 0, burnDps: 0,
        path: null, repathT: rand(0, 0.4), alertT: 0.85,
        focusMinion: null, loseT: 0, // B-016 (summoned guard — fields for consistency)
      });
      burstParticles(x, y, "#d8d2b8", 10, 2);
    }
  }
}

function bossEmberRain(m, P, def) {
  const n = def.rainZones + (m.phase2 ? 2 : 0);
  for (let i = 0; i < n; i++) {
    let x, y;
    if (i === 0) { x = P.x; y = P.y; } // first zone lands on the player — move!
    else {
      // B-006: re-roll scatter zones onto floor tiles — no wasted
      // telegraphs landing on walls (was a KNOWN_ISSUES)
      let tries = 0;
      do {
        const a = mrand(0, TAU), rr = mrand(1, 3.4);
        x = P.x + Math.cos(a) * rr; y = P.y + Math.sin(a) * rr;
      } while (isSolid(GAME.dun, x, y) && ++tries < 8);
    }
    bossZones.push({ x, y, r: def.rainR, t: 1.05, maxT: 1.05, dmg: def.rainDmg * tierOf(GAME.tier).dmg, src: m }); // B-011/B-012b: rain remembers the King — and the tier
  }
  AudioEngine.sfx.emberRain();
}

// ember-rain zone lifecycle (called from the main loop while playing)
function updateBossZones(dt) {
  for (let i = bossZones.length - 1; i >= 0; i--) {
    const z = bossZones[i];
    z.t -= dt;
    if (z.t > 0) continue;
    // detonate
    emberRing(z.x, z.y, 14);
    burstParticles(z.x, z.y, "#ff8a3d", 22, 3.4);
    shakeCamera(0.16);
    AudioEngine.sfx.emberBurst();
    if (P.alive) {
      const rr = z.r + P.r;
      if (dist2(z.x, z.y, P.x, P.y) < rr * rr) {
        hurtPlayer(randInt(z.dmg - 4, z.dmg + 4), z.src, "fire", Math.max(0.5, tierOf(GAME.tier).elem || 0)); // B-011: ember rain is attributed; B-098: it IS fire
      }
    }
    bossZones.splice(i, 1);
  }
}

// ---------- death & loot ----------
function onBossDeath(m) {
  const def = m.boss;
  UI.updateBossbar(null); // hide the bar immediately (the world may stop updating this very frame)
  GAME.warded = false;
  GAME.hitStop = Math.max(GAME.hitStop, 0.35);
  shakeCamera(0.8);
  burstParticles(m.x, m.y, def.glow, 60, 4.2);
  emberRing(m.x, m.y, 30);
  AudioEngine.sfx.bossDie();
  if (def.id === "king") {
    unlockTier("hell"); // B-012b: felling the King opens the final tier
    UI.toast("Hell unlocked — the court remembers your name", "#ff6b4d");
    promoteDifficulty(); // B-037: the run is PROMOTED, not ended
  } else {
    unlockTier("torment"); // B-012b: the warden's fall opens the crueler depths
    UI.toast("Torment unlocked — the depths grow crueler", "#e8c34d");
    // (GAME.warded = false already ran at the top of onBossDeath for BOTH
    // wardens — B-080 cycle hygiene: the duplicate line here came off.)
    // B-036: the stair SURFACES as the reward — the sealed tile becomes a
    // real stair now that the arena is clear. (The King's depth promotes the
    // run, so it never needs the reveal.)
    if (GAME.dun && GAME.dun.arena && !GAME.dun.stairsRevealed) {
      GAME.dun.tiles[GAME.dun.stairs.y * GAME.dun.w + GAME.dun.stairs.x] = T.STAIRS_DOWN;
      GAME.dun.stairsRevealed = true;
      GAME.dun.explored[GAME.dun.stairs.y * GAME.dun.w + GAME.dun.stairs.x] = 1;
    }
    UI.banner("THE WARD SHATTERS", 2200);
    UI.toast("The stair is open — descend", "#e8c34d");
    AudioEngine.sfx.wardShatter();
  }
}

// ---------- B-037: the King's fall PROMOTES the run ----------
// Runs are no longer finite: slaying The Ashen King opens the next
// difficulty (Normal → Torment → Hell) and the SAME character descends
// again from floor 1 — stronger monsters (tier multipliers ride
// scaleForDepth + the boss spawn), richer loot (lootDepth + tier gold/xp).
// Past Hell the crown itself reforges: each Clock compounds the Hell
// multipliers endlessly. The run ends only in death.
function promoteDifficulty() {
  GAME.clears = (GAME.clears || 0) + 1;
  // B-059: the hall of fame learns of the King's fall HERE. The run
  // CONTINUES (no logRunEnd — the ledger stays one-record-per-finished-
  // run), so this is the only moment the feat exists: the tier as it FELL
  // (captured before the advance below), the King's floor, and the run's
  // clock. The feat folds into the hall of fame only — swiftest King, and
  // the depth-10 moment surfacing as deepest descent (a promoted run that
  // dies on a shallow NG+ floor would otherwise report only the shallow
  // depth, disagreeing with the menu's own best-depth record).
  const fellTier = GAME.tier;
  const feat = {
    ts: Date.now(),
    seed: GAME.seed.toString(36),
    mode: GAME.mode || "random",
    tier: fellTier,
    class: GAME.classId,
    outcome: "promotion",
    depth: GAME.depth,
    level: P.level,
    kills: P.kills,
    gold: P.gold,
    time: Math.round(GAME.runTime),
    how: "promotion",
    killer: null,
    killerBase: null,
    variants: activeVariantLoadout(),
    clears: GAME.clears,
  };
  const i = TIER_IDS.indexOf(GAME.tier);
  if (i >= 0 && i < TIER_IDS.length - 1) {
    GAME.tier = TIER_IDS[i + 1];
    unlockTier(GAME.tier);
    // the menu picker follows the earned promotion (selectTier's write)
    localStorage.setItem("emberfall.tier", GAME.tier);
    const t = TIERS[GAME.tier];
    UI.banner("THE DEPTHS REBORN — " + t.n.toUpperCase(), 2400);
    // B-056: the promotion moment carries the TIERS lesson itself — this is
    // the exact moment the new multipliers start biting (the next floor's
    // spawns scale from here), and it was the one moment the tier lesson
    // (B-026, run-start only) never reached the player: "stronger foes,
    // richer loot" named the change without saying what it IS. The desc is
    // table-derived, so it can never drift from the TIERS table.
    UI.toast(t.n + " awaits — floor 1 — " + t.desc, "#ff6b4d");
  } else {
    GAME.crowns = (GAME.crowns || 0) + 1;
    UI.banner("THE CROWN REFORGES — CLOCK " + GAME.crowns, 2400);
    UI.toast("Clock " + GAME.crowns + " — the Hell multipliers compound. Descend again.", "#ff6b4d");
  }
  // records survive the promotion: the Kings counter + best depth (the run
  // CONTINUES — no logRunEnd, no victory overlay)
  GAME.best.kings++;
  localStorage.setItem("emberfall.kings", String(GAME.best.kings));
  if (GAME.depth > GAME.best.depth) {
    GAME.best.depth = GAME.depth;
    localStorage.setItem("emberfall.bestDepth", String(GAME.best.depth));
  }
  updateHallOfFame(feat); // B-059: the swiftest-King + deepest-descent feats ride the promotion
  AudioEngine.sfx.victory(); // the triumph chord still fires — the run just isn't over
  GAME.fade = { phase: "out", t: 0, to: 1 }; // rebirth at floor 1, same character
}

function bossLoot(m) {
  const def = m.boss;
  // B-012b: the crueler the tier, the heavier the hoard
  const gold = Math.round((def.gold + GAME.depth * 25) * tierOf(GAME.tier).gold);
  if (def.id === "king") {
    // B-047: THE KING'S HOARD RIDES THE PROMOTION — the FULL warden hoard
    // (gold, unique, potions, 2 scrolls, rune, the 35% set piece), stashed
    // because promoteDifficulty() fades to floor 1 ~0.4 s after this drop
    // and loadDepth wipes every ground item: a floor drop here was destroyed
    // uncollectable (the unique's 0.4 s noPickup outlasted the 0.385 s fade;
    // the 0.35 s hit-stop froze pickup entirely). loadDepth re-drops the
    // stash at the rebirth entry (js/main.js), at the conqueror's feet.
    const specs = [
      { kind: "gold", amount: gold },
      { kind: "item", item: rollItem(lootDepth(GAME.depth + 2), "unique"), noPickup: 0.4 }, // B-037
      { kind: "potion", potionType: "hp", noPickup: 0 },
      { kind: "potion", potionType: "mp", noPickup: 0 },
      { kind: "scroll", noPickup: 0.4 }, // B-007: the tools to read it
      { kind: "scroll", noPickup: 0.4 },
      { kind: "rune", rune: pick(RUNE_IDS), noPickup: 0.4 }, // B-007b: the stones to socket it
    ];
    if (chance(0.35)) { // B-023: wardens sometimes carry a set piece — the hoard is a hunt, twice over
      specs.push({ kind: "item", item: rollItem(lootDepth(GAME.depth + 2), "set"), noPickup: 0.4 }); // B-037
    }
    GAME.pendingHoard = { specs };
    return;
  }
  // The Whisperer: drops on the floor as before — the stair surfaces as the
  // reward and there is no promotion fade, so the hoard waits for pickup.
  dropGoldStack(m.x + 0.4, m.y, gold);
  groundItems.push({
    x: m.x - 0.4, y: m.y + 0.2, kind: "item",
    item: rollItem(lootDepth(GAME.depth + 2), "unique"), bob: rand(0, 6), noPickup: 0.4, // B-037
  });
  groundItems.push({ x: m.x, y: m.y + 0.6, kind: "potion", potionType: "hp", bob: rand(0, 6), noPickup: 0 });
  groundItems.push({ x: m.x + 0.6, y: m.y - 0.3, kind: "potion", potionType: "mp", bob: rand(0, 6), noPickup: 0 });
  // B-007: a warden's hoard includes the tools to read it
  groundItems.push({ x: m.x - 0.6, y: m.y - 0.4, kind: "scroll", bob: rand(0, 6), noPickup: 0.4 });
  groundItems.push({ x: m.x + 0.2, y: m.y + 0.9, kind: "scroll", bob: rand(0, 6), noPickup: 0.4 });
  // B-007b: …and the stones to socket it into
  groundItems.push({ x: m.x + 0.45, y: m.y + 0.5, kind: "rune", rune: pick(RUNE_IDS), bob: rand(0, 6), noPickup: 0.4 });
  // B-023: wardens sometimes carry a set piece — the hoard is a hunt, twice over
  if (chance(0.35)) {
    groundItems.push({ x: m.x + 0.75, y: m.y + 0.35, kind: "item", item: rollItem(lootDepth(GAME.depth + 2), "set"), bob: rand(0, 6), noPickup: 0.4 }); // B-037
  }
}

// ---------- rendering ----------
// Boss bodies live here (not in render.js) — drawMonster dispatches to this.
function drawBoss(c, m) {
  const def = m.boss;
  const sx = isoX(m.x, m.y), sy = isoY(m.x, m.y);
  const bob = Math.sin(m.wobble * 1.6) * 2.2;
  const by = sy - 18 + bob;
  // shadow
  c.fillStyle = "rgba(0,0,0,0.4)";
  c.beginPath(); c.ellipse(sx, sy + 3, m.r * 36, m.r * 18, 0, 0, TAU); c.fill();

  // windup / cast telegraph rings (Pillar 3: readable danger)
  if (m.state === "windup" || m.state === "cast") {
    const pu = 0.5 + 0.5 * Math.sin(Render.time * 22);
    c.save();
    if (m.state === "cast") {
      // nova channel: ring expands toward its blast size as castT runs out
      const prog = clamp(1 - m.castT / 0.9, 0, 1);
      const rx = (1.2 + prog * 2.6) * 45.25, ry = (1.2 + prog * 2.6) * 22.6;
      c.strokeStyle = withAlpha(def.glow, 0.3 + pu * 0.35);
      c.lineWidth = 2;
      c.beginPath(); c.ellipse(sx, sy + 2, rx, ry, 0, 0, TAU); c.stroke();
    } else {
      c.strokeStyle = "rgba(255,80,80," + (0.35 + pu * 0.5) + ")";
      c.lineWidth = 2.4;
      c.beginPath(); c.ellipse(sx, sy + 2, m.r * 50, m.r * 25, 0, 0, TAU); c.stroke();
    }
    c.restore();
  }

  const col = m.hitFlash > 0 ? "#ffffff" : def.color;
  const awake = m.state !== "idle";
  c.save();
  if (def.id === "whisperer") {
    // --- The Whisperer Below: a tall hooded wraith, many eyes, drifting sleeves ---
    // whisper glow behind the hood
    c.save();
    c.globalCompositeOperation = "lighter";
    const g = c.createRadialGradient(sx, by - 12, 2, sx, by - 12, 34);
    g.addColorStop(0, "rgba(150,220,140,0.16)");
    g.addColorStop(1, "rgba(150,220,140,0)");
    c.fillStyle = g;
    c.beginPath(); c.arc(sx, by - 12, 34, 0, TAU); c.fill();
    c.restore();
    // robe: tall tattered column
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(sx - 12, by + 16);
    c.lineTo(sx - 9, by - 2);
    c.quadraticCurveTo(sx - 11, by - 18, sx, by - 24);
    c.quadraticCurveTo(sx + 11, by - 18, sx + 9, by - 2);
    c.lineTo(sx + 12, by + 16);
    // tattered hem
    c.lineTo(sx + 7, by + 11); c.lineTo(sx + 4, by + 17);
    c.lineTo(sx, by + 12); c.lineTo(sx - 4, by + 17);
    c.lineTo(sx - 7, by + 11);
    c.closePath(); c.fill();
    // robe shading
    c.strokeStyle = "rgba(0,0,0,0.35)";
    c.lineWidth = 1.3;
    c.beginPath();
    c.moveTo(sx - 4, by - 6); c.quadraticCurveTo(sx, by + 2, sx + 4, by - 6);
    c.moveTo(sx - 5, by + 4); c.quadraticCurveTo(sx, by + 9, sx + 5, by + 4);
    c.stroke();
    // hood (dark) + face void
    c.fillStyle = "#141a12";
    c.beginPath();
    c.moveTo(sx - 8, by - 14);
    c.quadraticCurveTo(sx, by - 30, sx + 8, by - 14);
    c.quadraticCurveTo(sx, by - 8, sx - 8, by - 14);
    c.closePath(); c.fill();
    // many eyes — glow when awake
    c.fillStyle = awake ? "#b8ffb0" : "rgba(120,160,110,0.6)";
    const eyes = [[-3.4, -17], [0, -19], [3.4, -17], [-1.8, -14.4], [1.8, -14.4]];
    for (const e of eyes) {
      c.beginPath(); c.arc(sx + e[0], by + e[1], 1.1, 0, TAU); c.fill();
    }
    // drifting sleeve tendrils
    c.strokeStyle = col;
    c.lineWidth = 2;
    const tw = Math.sin(m.wobble * 2.4) * 3;
    c.beginPath();
    c.moveTo(sx - 10, by - 4); c.quadraticCurveTo(sx - 17, by + 2 + tw, sx - 15, by + 10 + tw);
    c.moveTo(sx + 10, by - 4); c.quadraticCurveTo(sx + 17, by + 2 - tw, sx + 15, by + 10 - tw);
    c.stroke();
  } else {
    // --- The Ashen King: crowned ember regal figure with pauldrons and cape ---
    // ember aura glow
    c.save();
    c.globalCompositeOperation = "lighter";
    const g = c.createRadialGradient(sx, by - 8, 3, sx, by - 8, 40);
    g.addColorStop(0, "rgba(255,150,60,0.2)");
    g.addColorStop(1, "rgba(255,150,60,0)");
    c.fillStyle = g;
    c.beginPath(); c.arc(sx, by - 8, 40, 0, TAU); c.fill();
    c.restore();
    // cape
    c.fillStyle = "#3a1408";
    c.beginPath();
    c.moveTo(sx - 13, by - 8);
    c.quadraticCurveTo(sx - 18, by + 8, sx - 10, by + 17);
    c.lineTo(sx + 10, by + 17);
    c.quadraticCurveTo(sx + 18, by + 8, sx + 13, by - 8);
    c.closePath(); c.fill();
    // torso (armored)
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(sx - 9, by - 8);
    c.lineTo(sx + 9, by - 8);
    c.lineTo(sx + 7, by + 14);
    c.lineTo(sx - 7, by + 14);
    c.closePath(); c.fill();
    // belt + chest ridge
    c.strokeStyle = "rgba(0,0,0,0.4)";
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(sx - 8, by + 3); c.lineTo(sx + 8, by + 3);
    c.moveTo(sx, by - 8); c.lineTo(sx, by + 3);
    c.stroke();
    // pauldrons
    c.fillStyle = col;
    c.beginPath(); c.ellipse(sx - 11, by - 8, 5, 3.6, -0.3, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(sx + 11, by - 8, 5, 3.6, 0.3, 0, TAU); c.fill();
    c.strokeStyle = "#ffd27a";
    c.lineWidth = 1;
    c.beginPath(); c.ellipse(sx - 11, by - 8, 5, 3.6, -0.3, 0, TAU); c.stroke();
    c.beginPath(); c.ellipse(sx + 11, by - 8, 5, 3.6, 0.3, 0, TAU); c.stroke();
    // head
    c.fillStyle = "#241008";
    c.beginPath(); c.arc(sx, by - 15, 5.4, 0, TAU); c.fill();
    // eyes
    c.fillStyle = awake ? "#ffd27a" : "rgba(200,140,70,0.6)";
    c.fillRect(sx - 3, by - 16.4, 2, 2);
    c.fillRect(sx + 1, by - 16.4, 2, 2);
    // crown: three gold spikes
    c.fillStyle = "#e8c34d";
    c.beginPath();
    c.moveTo(sx - 6, by - 19);
    c.lineTo(sx - 6, by - 25); c.lineTo(sx - 3.4, by - 20.6);
    c.lineTo(sx, by - 27); c.lineTo(sx + 3.4, by - 20.6);
    c.lineTo(sx + 6, by - 25); c.lineTo(sx + 6, by - 19);
    c.closePath(); c.fill();
    // B-081: the enraged rising embers are NOT emitted here — the render path
    // must not mutate the simulation. updateBossAI's dt-scaled system owns
    // the effect (single owner; frame-rate honest; pause-safe).
  }
  c.restore();

  // name + title label (hp lives in the DOM boss bar)
  c.save();
  c.textAlign = "center";
  c.shadowColor = "rgba(0,0,0,0.9)";
  c.shadowBlur = 4;
  c.font = "700 12px Georgia, serif";
  c.fillStyle = def.id === "king" ? "#ffd27a" : "#b8ffb0";
  c.fillText(def.name, sx, sy - 64);
  c.font = "italic 600 9px Georgia, serif";
  c.fillStyle = "rgba(216,208,192,0.75)";
  c.fillText(def.title, sx, sy - 53);
  c.restore();
}

// ember-rain telegraphs — floor layer, drawn under entities
function drawBossZones(c) {
  for (const z of bossZones) {
    const sx = isoX(z.x, z.y), sy = isoY(z.x, z.y);
    const pr = clamp(1 - z.t / z.maxT, 0, 1); // 0 -> 1 as detonation nears
    const rx = z.r * 45.25, ry = z.r * 22.6;
    c.save();
    // growing fill
    c.fillStyle = "rgba(255,90,30," + (0.08 + pr * 0.24).toFixed(3) + ")";
    c.beginPath(); c.ellipse(sx, sy, rx * (0.35 + pr * 0.65), ry * (0.35 + pr * 0.65), 0, 0, TAU); c.fill();
    // bright rim, skittering faster as it nears detonation
    c.strokeStyle = "rgba(255,140,60," + (0.45 + 0.4 * Math.sin(Render.time * (8 + pr * 14))).toFixed(3) + ")";
    c.lineWidth = 1.6;
    c.beginPath(); c.ellipse(sx, sy, rx, ry, 0, 0, TAU); c.stroke();
    c.restore();
  }
}
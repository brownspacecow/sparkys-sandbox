"use strict";
/* ============================================================
   EMBERFALL — monsters: types, spawning, champions, AI
   ============================================================ */

const MTYPES = {
  husk: {
    n: "Husk", hp: 14, dmg: [3, 6], speed: 1.7, xp: 8, r: 0.36,
    color: "#6a7a5a", melee: true, atkRange: 1.25, atkCd: 1.3, windup: 0.45,
    elem: "fire", // B-098: the emberfall dead burn — fire is the default element
  },
  rattler: {
    n: "Rattler", hp: 10, dmg: [4, 7], speed: 2.3, xp: 10, r: 0.32,
    color: "#c9c2a6", ranged: true, atkRange: 6.5, minRange: 3.5, atkCd: 1.9, windup: 0.55,
    elem: "frost", // B-098: cold-blooded — its spit lands frostbitten
  },
  imp: {
    n: "Cinder Imp", hp: 8, dmg: [2, 5], speed: 3.3, xp: 7, r: 0.28,
    color: "#ff7a45", melee: true, atkRange: 1.15, atkCd: 1.0, windup: 0.3, charger: true,
    elem: "fire", // B-098: the name is the warning — imps ALWAYS chip with fire (elemFracFor)
  },
  brute: {
    n: "Gravebound Brute", hp: 42, dmg: [8, 14], speed: 1.25, xp: 30, r: 0.52,
    color: "#8a5a3a", melee: true, atkRange: 1.6, atkCd: 1.8, windup: 0.7, minDepth: 3,
    elem: "shock", // B-098: the graves hum — brutes land shock damage
  },
};

const CHAMP_PRE = ["Ember-marked", "Grave-bound", "Rot-touched", "Ash-crowned", "Hollow-eyed", "Bone-broken"];
const CHAMP_SUF = ["the Unquiet", "of the Pit", "the Forsaken", "the ravenous", "of the deep dark"];

// B-002: champion affixes — elemental auras (colored danger rings you can read)
// plus stat modifiers. radius = aura tiles (rendered as an iso ellipse).
const CHAMP_AFFIXES = [
  { id: "fire", label: "Ember Aura", color: "#ff8a3d", radius: 1.9 },
  { id: "frost", label: "Frost Aura", color: "#9fd8ff", radius: 2.3 },
  { id: "storm", label: "Storm Aura", color: "#ffe14d", radius: 4.5 },
  { id: "stoneskin", label: "Stoneskin", color: "#b0a58c" },
  { id: "swift", label: "Swift", color: "#e8e2d0" },
];

// B-026: the champion-teaching hint — fires the moment a champion first
// wakes (seer OR pack-woken), once per run (hint() dedupes by id). The
// label above the hp bar and the aura ring are the two readable surfaces;
// this line names them so a fresh player knows to look.
const CHAMP_HINT = "A champion stirs — read the label above it: its aura ring shows the reach of its power";

let monsters = [];
let pathBudget = 0; // per-frame cap on monster A* repaths (perf guard)

// B-012b: difficulty tiers — the endgame multiplier set on depth scaling.
// Normal is the tuned baseline (byte-identical to pre-B-012b balance);
// Torment and Hell multiply monster/boss hp AND damage and pay out more
// xp/gold, so the crueler tiers are also the richer ones. Unlocks are
// victory-gated (onBossDeath): slaying The Whisperer Below opens Torment,
// felling The Ashen King opens Hell. Recorded judgment: damage scales with
// the TIER only — depth never touched monster damage before, and Normal's
// balance stays untouched.
const TIERS = {
  normal: {
    id: "normal", n: "Normal", hp: 1, dmg: 1, xp: 1, gold: 1, elem: 0,
    unlock: null, hint: "", desc: "the tuned baseline",
  },
  torment: {
    id: "torment", n: "Torment", hp: 1.9, dmg: 1.45, xp: 1.5, gold: 1.35, elem: 0.45,
    unlock: "whisperer", hint: "Slay The Whisperer Below (depth 5)",
    desc: "monster life ×1.9 · damage ×1.45 · xp ×1.5 · gold ×1.35 · 45% of damage elemental",
  },
  hell: {
    id: "hell", n: "Hell", hp: 3.1, dmg: 2.1, xp: 2.2, gold: 1.8, elem: 0.75,
    unlock: "king", hint: "Slay The Ashen King (depth 10)",
    desc: "monster life ×3.1 · damage ×2.1 · xp ×2.2 · gold ×1.8 · 75% of damage elemental",
  },
};
const TIER_IDS = ["normal", "torment", "hell"];
// B-037: CROWN OF CINDERS — past Hell there is no higher tier; each King
// felled on Hell REFORGES the crown (GAME.crowns, per run). Every tier
// multiplier compounds +30% per Clock — linear on purpose (compounding
// would run away past clock 3-4). Crowns live on the RUN: a fresh run is
// always crowns 0, so the tuned baseline stays byte-identical.
const CROWN_STEP = 0.30;
const tierOf = (id) => {
  const t = TIERS[id] || TIERS.normal;
  const c = GAME.crowns || 0;
  if (!c) return t; // fast path: no crowns, no allocation, baseline untouched
  const m = 1 + c * CROWN_STEP;
  return {
    id: t.id, n: t.n, unlock: t.unlock, hint: t.hint,
    hp: t.hp * m, dmg: t.dmg * m, xp: t.xp * m, gold: t.gold * m,
    elem: Math.min(0.9, (t.elem || 0) + c * 0.05), // B-098: each Clock leans a little more elemental
    desc: t.desc + " · Clock " + c,
  };
};

function tierUnlocked(id) {
  if (id === "normal") return true;
  if (!TIERS[id]) return false;
  return storeGet("emberfall.unlock." + id) === "1"; // B-108: blocked storage reads as locked, never throws
}

function unlockTier(id) {
  if (TIERS[id] && id !== "normal") storeSet("emberfall.unlock." + id, "1");
}

function scaleForDepth(depth) {
  const t = tierOf(GAME.tier); // B-012b: the tier multiplies the depth curve
  return { hp: (1 + depth * 0.22) * t.hp, dmg: (1 + depth * 0.14) * t.dmg };
}

// B-098: the elemental rider fraction — how much of a monster's damage is
// elemental. The rider SPLITS existing damage (it never adds), so Normal's
// tuned baseline stays byte-identical and resistance only ever REDUCES.
// Torment/Hell lean elemental; resist gear is the counter. Cinder Imps are
// the exception that teaches the mechanic early: they always chip with a
// little fire, even on Normal.
function elemFracFor(m) {
  const f = tierOf(GAME.tier).elem || 0;
  if (m && m.type === "imp") return Math.max(f, 0.25);
  return f;
}

function spawnMonsters(dun, depth) {
  monsters = [];
  const scale = scaleForDepth(depth);
  const tierDmg = tierOf(GAME.tier).dmg; // B-012b: tier damage rides the spawn
  const count = Math.min(8 + depth * 3, 34);
  const pool = ["husk", "husk", "imp"];
  if (depth >= 2 || chance(0.5)) pool.push("rattler");
  if (depth >= 3) pool.push("brute");
  if (depth >= 5) { pool.push("husk", "rattler", "imp"); }

  const entry = dun.entry;
  let guard = 0;
  let placed = 0;
  while (placed < count && guard++ < 2000) {
    const idx = dun.floorTiles[randInt(0, dun.floorTiles.length - 1)];
    const x = (idx % dun.w) + 0.5, y = Math.floor(idx / dun.w) + 0.5;
    if (dist2(x, y, entry.x, entry.y) < 81) continue; // keep 9 tiles from entry
    // B-018: nothing spawns on top of the wandering shrine
    if (dun.shrine && dist2(x, y, dun.shrine.x, dun.shrine.y) < 2.25) continue;
    if (monsters.some((m) => dist2(m.x, m.y, x, y) < 1.2)) continue;
    const type = pick(pool);
    const t = MTYPES[type];
    const m = {
      type, x, y, vx: 0, vy: 0,
      r: t.r,
      moveR: Math.min(t.r, 0.42), // B-039: corridor-fitting MOVE radius — visual/combat r stays for rendering, push-out, attack reach (see spawnBoss)
      hp: Math.round(t.hp * scale.hp), maxHp: Math.round(t.hp * scale.hp),
      dmg: [t.dmg[0] * tierDmg, t.dmg[1] * tierDmg], // B-012b: fresh array — never share the base
      elem: t.elem || null, // B-098: the type's element rides the spawn
      xp: t.xp, speed: t.speed * rand(0.9, 1.1),
      state: "idle", windupT: 0, attackCd: rand(0, 1), dashT: 0, dashVX: 0, dashVY: 0,
      hitFlash: 0, wobble: rand(0, 10), dead: false, champion: null,
      burnT: 0, burnDps: 0,
      path: null, repathT: rand(0, 0.6), alertT: 0, // B-004: pathing + aggro pop
      focusMinion: null, loseT: 0, // B-016: minion focus + de-aggro timer
    };
    // champion roll
    const champChance = 0.06 + depth * 0.012;
    if (chance(champChance) && !(type === "brute" && !chance(0.25))) {
      m.champion = {
        name: pick(CHAMP_PRE) + " " + t.n + " " + pick(CHAMP_SUF),
        affixes: [], // B-002
      };
      m.r *= 1.25; // champions are visibly bigger
      m.hp = Math.round(m.hp * 2.4); m.maxHp = m.hp;
      m.dmg = [m.dmg[0] * 1.5, m.dmg[1] * 1.5];
      m.speed *= 1.15;
      m.xp = Math.round(m.xp * 3);
      m.auraT = rand(0.6, 2.4); // B-002: storm zap timer
      // B-002: champion affixes — 1 early depths, 2 from depth 4 (no duplicates)
      const nAff = depth >= 4 ? 2 : 1;
      const affixPool = CHAMP_AFFIXES.slice();
      for (let i = 0; i < nAff && affixPool.length; i++) {
        const af = affixPool.splice(randInt(0, affixPool.length - 1), 1)[0];
        m.champion.affixes.push(af);
        if (af.id === "stoneskin") { m.hp = Math.round(m.hp * 1.9); m.maxHp = m.hp; }
        if (af.id === "swift") { m.speed *= 1.32; }
      }
    }
    monsters.push(m);
    placed++;
  }
}

function monsterAt(x, y, tol) {
  tol = tol || 0.5;
  // B-067: NEAREST monster wins the hover. The old test (`d2 < bd + rr`)
  // added a linear radius to a SQUARED distance — dimensionally broken —
  // and let a farther (often bigger) monster steal the hover ellipse from
  // a closer one: probe, two husks 0.2/0.6 tiles from the cursor — the FAR
  // one won when it came second in the array, the near one won when it came
  // second (the answer depended on spawn order); a near husk vs a far
  // champion brute always lost. Only drawCursor reads this (the red hover
  // ellipse) — click-to-attack runs its own screen-space nearest test
  // (main.js), so clicks always landed correctly; the indicator lied.
  // Fix: within the monster's generous radius (max(tol, r + 0.25)), the
  // closest squared distance wins; hover reach for a lone monster is
  // unchanged (rr still gates the first pick).
  let best = null, bd = Infinity;
  for (const m of monsters) {
    if (m.dead) continue;
    const d2 = dist2(m.x, m.y, x, y);
    const rr = Math.max(tol, m.r + 0.25);
    if (d2 < rr * rr && d2 < bd) { bd = d2; best = m; }
  }
  return best;
}

// B-004: ray-march line-of-sight check (walls block sight)
function hasLineOfSight(dun, x0, y0, x1, y1) {
  const dx = x1 - x0, dy = y1 - y0;
  const d = Math.hypot(dx, dy);
  if (d < 0.001) return true;
  const steps = Math.ceil(d / 0.24);
  const sx = dx / steps, sy = dy / steps;
  let x = x0, y = y0;
  for (let i = 0; i < steps; i++) {
    x += sx; y += sy;
    if (isSolid(dun, x, y)) return false;
  }
  return true;
}

// B-016: a monster's attention — the skeleton it is fighting, else the player.
// Focus is set when a skeleton strikes the monster or pulls it from idle, and
// clears when the monster de-aggros or the skeleton shatters. Bosses run their
// own targeting layer (updateBossAI): since B-022 they take focus from strikes
// too, but only turn on the choir while the player is out of their reach.
function monsterTarget(m) {
  return (m.focusMinion && !m.focusMinion.dead) ? m.focusMinion : P;
}

// B-004: follow a cached A* path toward the player (used when sight is broken).
// Repaths are throttled per monster and capped globally per frame (pathBudget).
function followMonsterPath(m, dt, dun, tgt) {
  m.repathT -= dt;
  if (!m.path || !m.path.length || m.repathT <= 0) {
    if (pathBudget > 0) {
      pathBudget--;
      m.path = findPath(dun, Math.floor(m.x), Math.floor(m.y), Math.floor(tgt.x), Math.floor(tgt.y));
      m.repathT = m.path.length ? 0.45 + rnd() * 0.3 : 0.9; // nothing found: retry less often
    }
  }
  if (m.path && m.path.length) {
    const wp = m.path[0];
    const tx = wp.x + 0.5, ty = wp.y + 0.5;
    const dx = tx - m.x, dy = ty - m.y;
    const d = Math.hypot(dx, dy);
    if (d < 0.25) { m.path.shift(); }
    else {
      const vx = (dx / d) * m.speed, vy = (dy / d) * m.speed;
      m.vx = lerp(m.vx, vx, 1 - Math.exp(-6 * dt));
      m.vy = lerp(m.vy, vy, 1 - Math.exp(-6 * dt));
      moveWithCollision(m, m.vx * dt, m.vy * dt, m.moveR || m.r, dun);
    }
  } else {
    // no path (blocked or budget spent): drift directly as a last resort
    const dx = tgt.x - m.x, dy = tgt.y - m.y;
    const d = Math.hypot(dx, dy) || 1;
    m.vx = lerp(m.vx, (dx / d) * m.speed * 0.7, 1 - Math.exp(-4 * dt));
    m.vy = lerp(m.vy, (dy / d) * m.speed * 0.7, 1 - Math.exp(-4 * dt));
    moveWithCollision(m, m.vx * dt, m.vy * dt, m.moveR || m.r, dun);
  }
}

function updateMonsters(dt, dun, P) {
  pathBudget = 8; // B-004: max A* repaths per frame across all monsters
  for (const m of monsters) {
    if (m.dead) continue;
    m.hitFlash = Math.max(0, m.hitFlash - dt);
    m.alertT = Math.max(0, m.alertT - dt);
    m.wobble += dt * 3;
    m.attackCd -= dt;

    // B-002: champion auras — danger you can read before it reads you.
    // Only active champions (non-idle) aura; auras never tick through a dead player.
    if (m.champion && m.state !== "idle" && P.alive) {
      const pd2 = dist2(m.x, m.y, P.x, P.y);
      for (const af of m.champion.affixes) {
        if (af.id === "fire") {
          if (pd2 < af.radius * af.radius) {
            P.burnT = Math.max(P.burnT, 1.4);
            // B-012b: the tier bites the aura too; B-098: fire resist softens the burn —
            // the ring you can read is the ring you can resist
            P.burnDps = Math.max(P.burnDps, (2 + GAME.depth * 0.6) * tierOf(GAME.tier).dmg * (1 - Math.min(75, P.stats.resFire || 0) / 100));
            P.burnBy = m; // B-011: the ledger knows whose fire is eating you
            if (Math.random() < dt * 5 && particles.length < 650) {
              particles.push({ x: P.x + mrand(-0.25, 0.25), y: P.y + mrand(-0.25, 0.25), vx: 0, vy: -0.8, life: 0.4, maxLife: 0.4, color: "#ff8a3d", size: 2 });
            }
          }
          // ambient ember shimmer off the champion itself (near-player only)
          if (pd2 < 144 && Math.random() < dt * 3 && particles.length < 650) {
            particles.push({ x: m.x + mrand(-0.3, 0.3), y: m.y + mrand(-0.2, 0.2), vx: mrand(-0.1, 0.1), vy: mrand(-1.2, -0.6), life: 0.7, maxLife: 0.7, color: "#ff8a3d", size: 2.2 });
          }
        } else if (af.id === "frost") {
          if (pd2 < af.radius * af.radius) {
            P.slowT = Math.max(P.slowT, 0.3);
            if (Math.random() < dt * 4 && particles.length < 650) {
              particles.push({ x: P.x + mrand(-0.3, 0.3), y: P.y + mrand(-0.3, 0.3), vx: mrand(-0.2, 0.2), vy: mrand(-0.1, 0.3), life: 0.6, maxLife: 0.6, color: "#9fd8ff", size: 1.8 });
            }
          }
          if (pd2 < 144 && Math.random() < dt * 2.5 && particles.length < 650) {
            particles.push({ x: m.x + mrand(-0.35, 0.35), y: m.y + mrand(-0.25, 0.15), vx: mrand(-0.15, 0.15), vy: mrand(0.05, 0.3), life: 0.9, maxLife: 0.9, color: "#9fd8ff", size: 1.6 });
          }
        } else if (af.id === "storm") {
          m.auraT -= dt;
          if (m.auraT <= 0) {
            m.auraT = 2.4;
            if (pd2 < af.radius * af.radius && hasLineOfSight(dun, m.x, m.y, P.x, P.y)) {
              hurtPlayer(randInt(3, 5) + GAME.depth, m, "shock", 1); // B-098: the storm aura IS shock — fully resistible
              sparkBurst(P.x, P.y, "#ffe14d");
              AudioEngine.sfx.zap();
            }
          }
        }
      }
    }

    // burn DoT
    if (m.burnT > 0) {
      m.burnT -= dt;
      m.hp -= m.burnDps * dt;
      if (Math.random() < dt * 7) {
        particles.push({ x: m.x + mrand(-0.2, 0.2), y: m.y + mrand(-0.2, 0.2), vx: 0, vy: -0.9, life: 0.4, maxLife: 0.4, color: "#ff8a3d", size: 2.2 });
      }
      if (m.hp <= 0) { killMonster(m); continue; }
    }

    // B-005: bosses run their own AI; the shared chase/windup code below is
    // for regular monsters only. (Burn DoT above still applies to bosses.)
    if (m.boss) {
      updateBossAI(m, dt, dun, P);
      continue;
    }

    const t = MTYPES[m.type];
    const aggroR = 8.5;

    if (m.state === "idle") {
      // shamble in place
      m.vx = Math.cos(m.wobble * 0.4) * 0.3;
      m.vy = Math.sin(m.wobble * 0.33) * 0.3;
      // B-004: aggro needs line of sight (or you bumping into us) — no waking through walls
      const pd = Math.hypot(P.x - m.x, P.y - m.y); // the wake check measures the PLAYER
      const sees = pd < 2.4 || (pd < aggroR && hasLineOfSight(dun, m.x, m.y, P.x, P.y));
      // B-016: the choir pulls packs — an idle monster that spots a skeleton
      // wakes on it and focuses it (a tighter pull radius than the player's).
      let pulled = null;
      if (!sees && P.alive) {
        let bd = 42.25; // ~6.5 tiles
        for (const s of minions) {
          if (s.dead) continue;
          const sd2 = dist2(s.x, s.y, m.x, m.y);
          if (sd2 < bd && hasLineOfSight(dun, m.x, m.y, s.x, s.y)) { bd = sd2; pulled = s; }
        }
      }
      if (sees || pulled) {
        m.state = "chase";
        m.alertT = 0.85;
        m.loseT = 0; // B-016: fresh aggro, fresh de-aggro budget
        if (pulled && !sees) m.focusMinion = pulled;
        if (m.champion) { AudioEngine.sfx.champion(); hint("champ", CHAMP_HINT, "#e8c34d"); bestiaryChampion(m); } // B-026 / B-029
        // B-010: the horde stirs — only the seer calls out (pack-woken
        // monsters stay silent), distance- and coin-gated so a waking room
        // doesn't become a growl storm. Math.random, not the seeded RNG.
        else if (pd < 11 && Math.random() < 0.55) AudioEngine.sfx.monsterWake(m.type);
        // pack alert: monsters near an awakened one wake too
        for (const o of monsters) {
          if (o === m || o.dead || o.state !== "idle") continue;
          if (dist2(o.x, o.y, m.x, m.y) < 12.25) { o.state = "chase"; o.alertT = 0.85; o.loseT = 0; if (o.champion) { hint("champ", CHAMP_HINT, "#e8c34d"); bestiaryChampion(o); } else if (o.boss) { bestiaryMark("bosses", o.boss.id); announceWardenWake(o); } } // B-026 / B-029 / B-030: a pack-woken champion or warden still teaches — and is still faced (the warden can wake HERE, before its own AI runs — it spawns last in the array). B-030: the warden announces itself here too — a silent boss wake was unreadable danger; the announcement is the shared one-shot channel, not the horde's growl chain.
        }
      }
      moveWithCollision(m, m.vx * dt * 0.4, m.vy * dt * 0.4, m.moveR || m.r, dun);
      continue;
    }

    // B-016: who is this monster beating on? A focused skeleton, else the player.
    const tgt = monsterTarget(m);
    const los = hasLineOfSight(dun, m.x, m.y, tgt.x, tgt.y); // B-004/B-016: sight to the current target drives steering vs pathing
    // B-016: de-aggro — lose sight of your target for 6 s and you shamble back
    // to idle (focus cleared). Regaining sight resets the clock.
    if (los) {
      m.loseT = 0;
    } else {
      m.loseT = (m.loseT || 0) + dt;
      if (m.loseT > 6) {
        m.state = "idle"; m.focusMinion = null; m.path = null; m.loseT = 0;
        continue;
      }
    }

    const dx = tgt.x - m.x, dy = tgt.y - m.y;
    const d = Math.hypot(dx, dy) || 0.001;
    const nx = dx / d, ny = dy / d;

    // --- windup -> attack (no chase movement while winding up) ---
    if (m.state === "windup") {
      m.windupT -= dt;
      m.vx *= Math.exp(-8 * dt); m.vy *= Math.exp(-8 * dt);
      moveWithCollision(m, m.vx * dt, m.vy * dt, m.moveR || m.r, dun);
      if (m.windupT <= 0) {
        m.state = "chase";
        m.attackCd = t.atkCd * rand(0.85, 1.2);
        if (t.ranged) {
          // fire an arrow at the current target (lead slightly) — B-016: the
          // choir is a valid target now, arrows no longer pass through skeletons
          const a = Math.atan2(tgt.y + (tgt.vy || 0) * 0.15 - m.y, tgt.x + (tgt.vx || 0) * 0.15 - m.x) + rand(-0.05, 0.05);
          projectiles.push({
            x: m.x, y: m.y, vx: Math.cos(a) * 8.5, vy: Math.sin(a) * 8.5,
            r: 0.18, life: 2.2, dmg: randInt(m.dmg[0], m.dmg[1]), from: "monster",
            owner: m, // B-011: arrows remember their archer for death telemetry
            elem: m.elem, ef: elemFracFor(m), // B-098: the spit carries its element
          });
          AudioEngine.sfx.arrowShot();
        } else {
          // melee: hit the current target if still in range — B-016
          if (tgt !== P) {
            if (dist(m.x, m.y, tgt.x, tgt.y) < t.atkRange + 0.4) hurtMinion(tgt, randInt(m.dmg[0], m.dmg[1]));
          } else {
            if (dist(m.x, m.y, P.x, P.y) < t.atkRange + 0.4) {
              // B-098: the elemental rider — harder tiers lean elemental;
              // resist gear is the counter. frac 0 => pure physical (legacy path).
              const ef = elemFracFor(m);
              hurtPlayer(randInt(m.dmg[0], m.dmg[1]), m, ef > 0 ? m.elem : null, ef);
            }
            // B-003: skeletons caught in the swing take the hit too (nearest first)
            let bs = null, bd = 1e9;
            const sr = t.atkRange + 0.5;
            for (const s of minions) {
              if (s.dead) continue;
              const sd2 = dist2(m.x, m.y, s.x, s.y);
              if (sd2 < sr * sr && sd2 < bd) { bd = sd2; bs = s; }
            }
            if (bs) hurtMinion(bs, randInt(m.dmg[0], m.dmg[1]));
          }
          AudioEngine.sfx.swing();
        }
      }
      continue;
    }

    // --- chasing ---
    if (m.dashT > 0) {
      // imp dash burst
      m.dashT -= dt;
      moveWithCollision(m, m.dashVX * dt, m.dashVY * dt, m.moveR || m.r, dun);
    } else if (t.ranged) {
      if (los) {
        // keep distance, strafe
        m.path = null;
        const want = d > t.atkRange * 0.85 ? 1 : d < t.minRange ? -1 : 0;
        const tang = Math.sin(m.wobble * 0.7) * 0.55;
        m.vx = lerp(m.vx, (nx * want - ny * tang) * m.speed, 1 - Math.exp(-4 * dt));
        m.vy = lerp(m.vy, (ny * want + nx * tang) * m.speed, 1 - Math.exp(-4 * dt));
        moveWithCollision(m, m.vx * dt, m.vy * dt, m.moveR || m.r, dun);
      } else if (d < t.minRange) {
        // blind and too close: back away
        m.path = null;
        m.vx = lerp(m.vx, -nx * m.speed, 1 - Math.exp(-4 * dt));
        m.vy = lerp(m.vy, -ny * m.speed, 1 - Math.exp(-4 * dt));
        moveWithCollision(m, m.vx * dt, m.vy * dt, m.moveR || m.r, dun);
      } else {
        // blind: path around walls toward the target
        followMonsterPath(m, dt, dun, tgt);
      }
      // only shoot with sight — no arrows materializing through walls
      if (m.attackCd <= 0 && los && d < t.atkRange && d > 1) {
        m.state = "windup"; m.windupT = t.windup;
      }
    } else {
      // melee chase
      if (t.charger && los && m.attackCd <= 0 && d > 2.5 && d < 7) {
        m.dashT = 0.38;
        m.dashVX = nx * m.speed * 3.2;
        m.dashVY = ny * m.speed * 3.2;
        m.attackCd = t.atkCd + 1.2;
        continue;
      }
      if (los) {
        m.path = null;
        m.vx = lerp(m.vx, nx * m.speed, 1 - Math.exp(-4 * dt));
        m.vy = lerp(m.vy, ny * m.speed, 1 - Math.exp(-4 * dt));
        moveWithCollision(m, m.vx * dt, m.vy * dt, m.moveR || m.r, dun);
      } else {
        followMonsterPath(m, dt, dun, tgt);
      }
      if (d < t.atkRange && m.attackCd <= 0) {
        m.state = "windup"; m.windupT = t.windup;
      }
    }
  }
  // B-004: separation — push overlapping monsters apart so packs don't stack
  for (let i = 0; i < monsters.length; i++) {
    const a = monsters[i];
    if (a.dead) continue;
    for (let j = i + 1; j < monsters.length; j++) {
      const b = monsters[j];
      if (b.dead) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const minD = a.r + b.r + 0.05;
      const dd = dx * dx + dy * dy;
      // NB: !(dd < x) — a NaN-safe overlap test. `dd >= minD*minD` would let
      // NaN-coordinate pairs slip through the guard and poison BOTH monsters
      // (NaN comparisons are always false). Found via B-003 minion testing.
      if (!(dd < minD * minD)) continue;
      if (dd < 1e-9) { moveWithCollision(b, 0.05, 0, b.r, dun); continue; }
      const sep = Math.sqrt(dd);
      const push = (minD - sep) * 0.35; // gentle, split between the pair
      const px = (dx / sep) * push, py = (dy / sep) * push;
      moveWithCollision(a, -px, -py, a.r, dun);
      moveWithCollision(b, px, py, b.r, dun);
    }
  }
  // B-035: monsters respect the player's space — hard, wall-safe push-out so
  // nothing stands ON the player (attacks whiffing from inside the sprite was
  // the symptom). The player still passes THROUGH monsters: kiting stays legal.
  // Exact overlaps nudge deterministically (wobble phase — never the seeded
  // RNG stream, so dungeon rolls stay reproducible).
  for (const m of monsters) {
    if (m.dead) continue;
    const pdx = m.x - P.x, pdy = m.y - P.y;
    const minD = m.r + P.r;
    const pd2 = pdx * pdx + pdy * pdy;
    if (pd2 >= minD * minD) continue;
    let pnx, pny, pd;
    if (pd2 < 1e-9) { const a = (m.wobble * 7) % TAU; pnx = Math.cos(a); pny = Math.sin(a); pd = 0; }
    else { pd = Math.sqrt(pd2); pnx = pdx / pd; pny = pdy / pd; }
    moveWithCollision(m, pnx * (minD - pd + 0.01), pny * (minD - pd + 0.01), m.r, dun);
  }
  // remove dead
  monsters = monsters.filter((m) => !m.dead);
}

function damageMonster(m, dmg, opts) {
  opts = opts || {};
  if (m.dead) return;
  m.hp -= dmg;
  m.hitFlash = 0.15;
  shakeCamera(0.05); // micro-shake per hit
  if (m.state === "idle") { m.state = "chase"; m.alertT = 0.85; m.loseT = 0; // hurt = always aggro, even blind
    // B-029: struck from the dark still counts as faced — the bestiary learns
    // the champion (kind + affixes) or the warden even when the wake skips sight.
    if (m.champion) bestiaryChampion(m); else if (m.boss) bestiaryMark("bosses", m.boss.id); }
  // B-016: the choir draws a fight — a monster struck by a skeleton turns on
  // the skeleton. First-comer keeps focus (no flip-flop mid-brawl); a live
  // focus is never yanked away. B-022: wardens take focus from strikes too —
  // updateBossAI decides when to ACT on it (only while the player is out of
  // the boss's melee reach), so a skeleton can no longer safely DPS a
  // walking-past boss.
  if (opts.byMinion && (!m.focusMinion || m.focusMinion.dead)) {
    m.focusMinion = opts.byMinion;
    m.loseT = 0;
  }
  if (opts.fire) { m.burnT = Math.max(m.burnT, 2); m.burnDps = Math.max(m.burnDps, opts.burnDps || 2); }
  // B-098: elemental hit feedback — frost reads cyan, shock reads yellow
  // (visual only; the element is already baked into the damage number)
  if (opts.frost) sparkBurst(m.x, m.y - 0.2, "#9fd8ff");
  if (opts.shock) sparkBurst(m.x, m.y - 0.2, "#ffe14d");
  bloodBurst(m.x, m.y, opts.crit ? 14 : 8);
  if (opts.crit) AudioEngine.sfx.crit(); else AudioEngine.sfx.hit();
  GAME.combatHeat = Math.max(GAME.combatHeat, 0.85); // B-010: blades connecting = tension
  if (m.hp <= 0) killMonster(m);
  else AudioEngine.sfx.monsterHurt(m.type); // B-010: per-type hurt voices
}

function killMonster(m) {
  if (m.dead) return;
  m.dead = true;
  const big = !!m.champion || m.type === "brute";
  // B-070: the warden's death beat is its OWN — onBossDeath owns bossDie
  // (B-005). The generic collapse stacked a second voice under it on every
  // boss kill (B-010's recorded judgment: bosses "already own bossRoar /
  // bossDie — giving them a type voice would double up"; the fallback path
  // doubled up WITH the signature one). The generic HURT voice stays — a
  // warden under fire has no other per-hit reaction. Regulars keep their
  // per-type voices; skeletons die through summons.js, never here.
  if (!m.boss) AudioEngine.sfx.monsterDie(m.type); // B-010: per-type death voices
  GAME.hitStop = Math.max(GAME.hitStop, big ? 0.06 : 0.038);
  shakeCamera(big ? 0.45 : 0.2);
  bloodDecals.push({
    x: m.x + rand(-0.15, 0.15), y: m.y + rand(-0.15, 0.15),
    r: m.r * (1.5 + rnd() * 0.9), life: 12, maxLife: 12,
  });
  if (bloodDecals.length > 70) bloodDecals.shift();
  // B-015: the corpse stays where it fell — the depths remember the fight
  corpses.push({
    x: m.x, y: m.y, type: m.boss ? "boss" : m.type, r: m.r,
    rot: rnd() * TAU, champion: !!m.champion,
    life: 25, maxLife: 25,
  });
  if (corpses.length > 24) corpses.shift();
  bloodBurst(m.x, m.y, m.champion ? 40 : 20);
  burstParticles(m.x, m.y, MTYPES[m.type] ? MTYPES[m.type].color : "#8a5a3a", 10, 2.2);
  P.kills++;
  // B-012b: the crueler the tier, the richer the xp
  gainXp(Math.round((m.xp + (m.champion ? m.champion.xpBonus || 0 : 0)) * tierOf(GAME.tier).xp), m.x, m.y);
  // B-027: refresh the HUD AFTER gainXp — a kill that levels the player must
  // show the new "Lv N" this very frame (before, the label went stale until
  // the next kill/gold/depth refresh; the banner and unlock toasts were fine)
  UI.updateTop();
  // B-005: bosses have their own death beat + loot; regulars drop normally
  if (m.boss) { bossLoot(m); onBossDeath(m); } else dropLoot(m);
}
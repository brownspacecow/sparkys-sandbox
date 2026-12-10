"use strict";
/* ============================================================
   EMBERFALL — monsters: types, spawning, champions, AI
   ============================================================ */

const MTYPES = {
  husk: {
    n: "Husk", hp: 14, dmg: [3, 6], speed: 1.7, xp: 8, r: 0.36,
    color: "#6a7a5a", melee: true, atkRange: 1.25, atkCd: 1.3, windup: 0.45,
  },
  rattler: {
    n: "Rattler", hp: 10, dmg: [4, 7], speed: 2.3, xp: 10, r: 0.32,
    color: "#c9c2a6", ranged: true, atkRange: 6.5, minRange: 3.5, atkCd: 1.9, windup: 0.55,
  },
  imp: {
    n: "Cinder Imp", hp: 8, dmg: [2, 5], speed: 3.3, xp: 7, r: 0.28,
    color: "#ff7a45", melee: true, atkRange: 1.15, atkCd: 1.0, windup: 0.3, charger: true,
  },
  brute: {
    n: "Gravebound Brute", hp: 42, dmg: [8, 14], speed: 1.25, xp: 30, r: 0.52,
    color: "#8a5a3a", melee: true, atkRange: 1.6, atkCd: 1.8, windup: 0.7, minDepth: 3,
  },
};

const CHAMP_PRE = ["Ember-marked", "Grave-bound", "Rot-touched", "Ash-crowned", "Hollow-eyed", "Bone-broken"];
const CHAMP_SUF = ["the Unquiet", "of the Pit", "the Forsaken", "the ravenous", "of the deep dark"];

let monsters = [];

function scaleForDepth(depth) {
  return { hp: 1 + depth * 0.22, dmg: 1 + depth * 0.14 };
}

function spawnMonsters(dun, depth) {
  monsters = [];
  const scale = scaleForDepth(depth);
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
    if (monsters.some((m) => dist2(m.x, m.y, x, y) < 1.2)) continue;
    const type = pick(pool);
    const t = MTYPES[type];
    const m = {
      type, x, y, vx: 0, vy: 0,
      r: t.r,
      hp: Math.round(t.hp * scale.hp), maxHp: Math.round(t.hp * scale.hp),
      dmg: t.dmg, xp: t.xp, speed: t.speed * rand(0.9, 1.1),
      state: "idle", windupT: 0, attackCd: rand(0, 1), dashT: 0, dashVX: 0, dashVY: 0,
      hitFlash: 0, wobble: rand(0, 10), dead: false, champion: null,
      burnT: 0, burnDps: 0,
    };
    // champion roll
    const champChance = 0.06 + depth * 0.012;
    if (chance(champChance) && !(type === "brute" && !chance(0.25))) {
      m.champion = {
        name: pick(CHAMP_PRE) + " " + t.n + " " + pick(CHAMP_SUF),
      };
      m.r *= 1.25; // champions are visibly bigger
      m.hp = Math.round(m.hp * 2.4); m.maxHp = m.hp;
      m.dmg = [m.dmg[0] * 1.5, m.dmg[1] * 1.5];
      m.speed *= 1.15;
      m.xp = Math.round(m.xp * 3);
    }
    monsters.push(m);
    placed++;
  }
}

function monsterAt(x, y, tol) {
  tol = tol || 0.5;
  let best = null, bd = tol * tol;
  for (const m of monsters) {
    if (m.dead) continue;
    const d2 = dist2(m.x, m.y, x, y);
    const rr = Math.max(tol, m.r + 0.25);
    if (d2 < rr * rr && d2 < bd + rr) { bd = d2; best = m; }
  }
  return best;
}

function updateMonsters(dt, dun, P) {
  for (const m of monsters) {
    if (m.dead) continue;
    m.hitFlash = Math.max(0, m.hitFlash - dt);
    m.wobble += dt * 3;
    m.attackCd -= dt;

    // burn DoT
    if (m.burnT > 0) {
      m.burnT -= dt;
      m.hp -= m.burnDps * dt;
      if (Math.random() < dt * 7) {
        particles.push({ x: m.x + mrand(-0.2, 0.2), y: m.y + mrand(-0.2, 0.2), vx: 0, vy: -0.9, life: 0.4, maxLife: 0.4, color: "#ff8a3d", size: 2.2 });
      }
      if (m.hp <= 0) { killMonster(m); continue; }
    }

    const t = MTYPES[m.type];
    const dx = P.x - m.x, dy = P.y - m.y;
    const d = Math.hypot(dx, dy) || 0.001;
    const nx = dx / d, ny = dy / d;
    const aggroR = 8.5;

    if (m.state === "idle") {
      // shamble in place
      m.vx = Math.cos(m.wobble * 0.4) * 0.3;
      m.vy = Math.sin(m.wobble * 0.33) * 0.3;
      if (d < aggroR) { m.state = "chase"; if (m.champion) AudioEngine.sfx.champion(); }
      moveWithCollision(m, m.vx * dt * 0.4, m.vy * dt * 0.4, m.r, dun);
      continue;
    }

    // --- windup -> attack (no chase movement while winding up) ---
    if (m.state === "windup") {
      m.windupT -= dt;
      m.vx *= Math.exp(-8 * dt); m.vy *= Math.exp(-8 * dt);
      moveWithCollision(m, m.vx * dt, m.vy * dt, m.r, dun);
      if (m.windupT <= 0) {
        m.state = "chase";
        m.attackCd = t.atkCd * rand(0.85, 1.2);
        if (t.ranged) {
          // fire arrow at player (lead slightly)
          const a = Math.atan2(P.y + P.vy * 0.15 - m.y, P.x + P.vx * 0.15 - m.x) + rand(-0.05, 0.05);
          projectiles.push({
            x: m.x, y: m.y, vx: Math.cos(a) * 8.5, vy: Math.sin(a) * 8.5,
            r: 0.18, life: 2.2, dmg: randInt(m.dmg[0], m.dmg[1]), from: "monster",
          });
          AudioEngine.sfx.arrowShot();
        } else {
          // melee: hit if still in range
          if (dist(m.x, m.y, P.x, P.y) < t.atkRange + 0.4) {
            hurtPlayer(randInt(m.dmg[0], m.dmg[1]), m);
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
      moveWithCollision(m, m.dashVX * dt, m.dashVY * dt, m.r, dun);
    } else if (t.ranged) {
      // keep distance, strafe
      const want = d > t.atkRange * 0.85 ? 1 : d < t.minRange ? -1 : 0;
      const tang = Math.sin(m.wobble * 0.7) * 0.55;
      m.vx = lerp(m.vx, (nx * want - ny * tang) * m.speed, 1 - Math.exp(-4 * dt));
      m.vy = lerp(m.vy, (ny * want + nx * tang) * m.speed, 1 - Math.exp(-4 * dt));
      moveWithCollision(m, m.vx * dt, m.vy * dt, m.r, dun);
      if (m.attackCd <= 0 && d < t.atkRange && d > 1) {
        m.state = "windup"; m.windupT = t.windup;
      }
    } else {
      // melee chase
      if (t.charger && m.attackCd <= 0 && d > 2.5 && d < 7) {
        m.dashT = 0.38;
        m.dashVX = nx * m.speed * 3.2;
        m.dashVY = ny * m.speed * 3.2;
        m.attackCd = t.atkCd + 1.2;
        continue;
      }
      m.vx = lerp(m.vx, nx * m.speed, 1 - Math.exp(-4 * dt));
      m.vy = lerp(m.vy, ny * m.speed, 1 - Math.exp(-4 * dt));
      moveWithCollision(m, m.vx * dt, m.vy * dt, m.r, dun);
      if (d < t.atkRange && m.attackCd <= 0) {
        m.state = "windup"; m.windupT = t.windup;
      }
    }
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
  if (m.state === "idle") m.state = "chase";
  if (opts.fire) { m.burnT = Math.max(m.burnT, 2); m.burnDps = Math.max(m.burnDps, opts.burnDps || 2); }
  bloodBurst(m.x, m.y, opts.crit ? 14 : 8);
  if (opts.crit) AudioEngine.sfx.crit(); else AudioEngine.sfx.hit();
  if (m.hp <= 0) killMonster(m);
  else AudioEngine.sfx.monsterHurt();
}

function killMonster(m) {
  if (m.dead) return;
  m.dead = true;
  const big = !!m.champion || m.type === "brute";
  AudioEngine.sfx.monsterDie();
  GAME.hitStop = Math.max(GAME.hitStop, big ? 0.06 : 0.038);
  shakeCamera(big ? 0.45 : 0.2);
  bloodDecals.push({
    x: m.x + rand(-0.15, 0.15), y: m.y + rand(-0.15, 0.15),
    r: m.r * (1.5 + rnd() * 0.9), life: 12, maxLife: 12,
  });
  if (bloodDecals.length > 70) bloodDecals.shift();
  bloodBurst(m.x, m.y, m.champion ? 40 : 20);
  burstParticles(m.x, m.y, MTYPES[m.type].color, 10, 2.2);
  P.kills++;
  gainXp(m.xp + (m.champion ? m.champion.xpBonus || 0 : 0), m.x, m.y);
  dropLoot(m);
}
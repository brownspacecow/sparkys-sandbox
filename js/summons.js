"use strict";
/* ============================================================
   EMBERFALL — B-003 Bone Choir: skeleton minions, bone armor,
   corpse explosion. Minions are a light parallel entity system:
   they hunt monsters, soak melee swings, and follow the player.
   ============================================================ */

let minions = [];

// B-121: the mana costs lived here as module constants — they now read the
// class table through skillMana() (the one rule; the B-112/B-055 divergence
// class). B-123: ARMOR_DURATION joined them — the bone armor's duration reads
// the class table's `duration` field (castBoneArmor below). The desc's "for
// 8 s" copy was the last hand-written table-adjacent number (the cycle-89
// audit's recorded watch item); it is generated from the table now too.

function maxMinions() {
  // Uncapped by design (+1 per 4 levels: 1 @ Lv1-3, 2 @ Lv4-7, 3 @ Lv8-11,
  // 4 @ Lv12-15, ...) — the gentle growth curve is a recorded judgment
  // (cycle-53 classes+skills audit). The old comment ("3 @ Lv8+") read as a
  // hard cap of three; hygiene fix only, no behavior change.
  return 1 + Math.floor(P.level / 4);
}

// ---------- summon skeleton ----------
function castSummon(aimX, aimY) {
  if (!P.alive) return;
  const sk = skillOf(GAME.classId, "summon"); // B-121: the mana cost reads the table (B-112 gate shape — unlock 1, inert today)
  if (!sk || P.level < sk.unlock) { if (sk) UI.toast(sk.name + " unlocks at level " + sk.unlock); return; }
  if (P.summonCd > 0) return;
  const a = Math.atan2(aimY - P.y, aimX - P.x);
  P.faceX = Math.cos(a); P.faceY = Math.sin(a);
  if (minions.length >= maxMinions()) {
    UI.toast("Your choir is at full strength (" + maxMinions() + ")");
    return;
  }
  const v = activeVariant("summon"); // B-019: rune-attuned forms (B-121: hoisted above the cost gate — a pure read)
  const cost = skillMana(sk, v); // B-121: the table is the one rule
  if (P.mp < cost) { UI.toast("Not enough mana"); return; }
  P.mp -= cost;
  P.summonCd = sk.cd; // B-124: the cd reads the class table — the one rule (skillCdOf reads the same field)
  // spawn on a free tile near the player
  let sx = P.x, sy = P.y;
  if (GAME.dun) {
    for (let i = 0; i < 10; i++) {
      const ang = mrand(0, TAU), d = mrand(0.8, 1.6);
      const tx = P.x + Math.cos(ang) * d, ty = P.y + Math.sin(ang) * d;
      if (!isSolid(GAME.dun, tx, ty)) { sx = tx; sy = ty; break; }
    }
  }
  spawnMinion(sx, sy, v); // B-019: rune-attuned forms
  AudioEngine.sfx.summon();
  burstParticles(sx, sy, "#d8d2b8", 18, 2.4);
  addText(sx, sy - 0.8, "rise", "#d8d2b8", false);
}

function spawnMinion(x, y, v) {
  const s = {
    x, y, vx: 0, vy: 0, r: 0.32,
    variant: v ? v.id : null, // B-019: Grave Bulwark tanks / Keen Dead crit
    hp: 1, maxHp: 1, dmgMin: 1, dmgMax: 2, dmgScale: 1, speed: 3.5,
    critChance: v && v.id === "keenDead" ? 0.2 : 0, // B-019
    attackCd: 0.4, hitFlash: 0, dead: false,
    wobble: mrand(0, 10), target: null, path: null, repathT: 0,
    faceX: 1, faceY: 0,
  };
  retuneMinion(s);
  minions.push(s);
}

// B-038: the choir scales with the depths — and the tiers. User report:
// "the summoned skeletons are useless… they should be a little stronger."
// Bones raised at depth 8 hit like depth-8 bones; NG+ tiers harden them too
// (soft sqrt on the tier multipliers — the choir is a screen of skeletons,
// not a raid boss). Called at summon AND on every depth change: the choir
// descends with you (loadDepth) and hardens as it goes.
function retuneMinion(s) {
  const bulwark = s.variant === "graveBulwark";
  const t = tierOf(GAME.tier);
  const newMax = Math.round(
    (22 + P.level * 6) * (1 + GAME.depth * 0.08) * (bulwark ? 2.1 : 1) * Math.sqrt(t.hp));
  if (newMax >= s.maxHp) {
    s.hp += newMax - s.maxHp; // descend: gain the bonus, keep the damage
  } else if (s.maxHp > 0 && s.hp > 0) {
    // B-058: the one case where the max FALLS is an NG+ promotion — the depth
    // factor resets (×1.8 at floor 10 -> ×1.08 at floor 1) and sqrt(tier) does
    // not fully cover it. The old `Math.min(hp, maxHp)` clamp kept hp absolute
    // while the ceiling shrank, so EVERY skeleton gained relative life and the
    // healthiest were topped off to FULL — a silent heal at the exact moment
    // the choir should inherit its crueler context, breaking this function's
    // own "keep the damage" rule. Rescale the wounds by fraction instead:
    // nobody heals, nobody dies on the stair (the fraction is preserved), and
    // the growth path above is byte-identical to before.
    s.hp = Math.round(s.hp * newMax / s.maxHp);
  }
  s.maxHp = newMax;
  s.hp = Math.min(s.hp, s.maxHp); // ceiling guard (unchanged)
  s.dmgMin = 3 + Math.floor(P.level * 0.8);
  s.dmgMax = 5 + Math.floor(P.level * 1.2);
  s.dmgScale = (1 + GAME.depth * 0.06) * Math.sqrt(t.dmg);
  s.speed = bulwark ? 3.0 : 3.5; // B-038: was 2.3/2.7 — the player runs at 4.3; the choir must keep pace
}

function hurtMinion(s, dmg) {
  if (s.dead) return;
  s.hp -= dmg;
  s.hitFlash = 0.15;
  sparkBurst(s.x, s.y - 0.3, "#d8d2b8"); // bone chips, not blood
  addText(s.x, s.y - 0.9, "-" + dmg, "#d8d2b8", false);
  if (s.hp <= 0) {
    s.dead = true;
    AudioEngine.sfx.monsterDie("skeleton"); // B-010: dry bone shatter
    burstParticles(s.x, s.y, "#d8d2b8", 16, 2.6);
    addText(s.x, s.y - 1.1, "shattered", "#9a917c", false);
  }
}

// ---------- minion AI ----------
// Move a minion toward (tx,ty): direct steering with LoS, throttled A* when blind.
function minionSeek(s, dt, dun, tx, ty) {
  if (hasLineOfSight(dun, s.x, s.y, tx, ty)) {
    s.path = null;
    const dx = tx - s.x, dy = ty - s.y;
    const d = Math.hypot(dx, dy) || 0.001;
    s.vx = lerp(s.vx, (dx / d) * s.speed, 1 - Math.exp(-6 * dt));
    s.vy = lerp(s.vy, (dy / d) * s.speed, 1 - Math.exp(-6 * dt));
    moveWithCollision(s, s.vx * dt, s.vy * dt, s.r, dun);
    return true;
  }
  s.repathT -= dt;
  if ((!s.path || !s.path.length || s.repathT <= 0) && pathBudget > 0) {
    pathBudget--;
    s.path = findPath(dun, Math.floor(s.x), Math.floor(s.y), Math.floor(tx), Math.floor(ty));
    s.repathT = 0.5 + mrand(0, 0.3);
  }
  if (s.path && s.path.length) {
    const wp = s.path[0];
    const wx = wp.x + 0.5, wy = wp.y + 0.5;
    const dx = wx - s.x, dy = wy - s.y;
    const d = Math.hypot(dx, dy);
    if (d < 0.25) s.path.shift();
    else {
      s.vx = lerp(s.vx, (dx / d) * s.speed, 1 - Math.exp(-6 * dt));
      s.vy = lerp(s.vy, (dy / d) * s.speed, 1 - Math.exp(-6 * dt));
      moveWithCollision(s, s.vx * dt, s.vy * dt, s.r, dun);
    }
  } else {
    // no path (blocked / budget spent): drift as a last resort
    const dx = tx - s.x, dy = ty - s.y;
    const d = Math.hypot(dx, dy) || 1;
    s.vx = lerp(s.vx, (dx / d) * s.speed * 0.7, 1 - Math.exp(-4 * dt));
    s.vy = lerp(s.vy, (dy / d) * s.speed * 0.7, 1 - Math.exp(-4 * dt));
    moveWithCollision(s, s.vx * dt, s.vy * dt, s.r, dun);
  }
  return false;
}

function updateMinions(dt, dun) {
  if (!minions.length) return;
  pathBudget = Math.max(pathBudget, 4); // guarantee minion repaths even in heavy fights
  minions = minions.filter((s) => !s.dead);
  for (const s of minions) {
    s.hitFlash = Math.max(0, s.hitFlash - dt);
    s.attackCd -= dt;
    s.wobble += dt * 3;
    // pick/keep a target (B-038): acquire 10 tiles, keep 13 — and LoS-first.
    // User report: "they dont really attack monsters." The old scan latched
    // onto the nearest monster even through walls, then ground into the
    // geometry; visible prey now wins over pathable prey.
    if (s.target && (s.target.dead || dist2(s.target.x, s.target.y, s.x, s.y) > 169)) s.target = null;
    if (!s.target) {
      let bd = 100, bestLos = null, bdLos = 100;
      for (const m of monsters) {
        if (m.dead) continue;
        const d2 = dist2(m.x, m.y, s.x, s.y);
        if (d2 < bd) { bd = d2; s.target = m; }
        if (d2 < bdLos && hasLineOfSight(dun, s.x, s.y, m.x, m.y)) { bdLos = d2; bestLos = m; }
      }
      if (bestLos) s.target = bestLos;
    }
    if (s.target) {
      const m = s.target;
      const dx = m.x - s.x, dy = m.y - s.y;
      const d = Math.hypot(dx, dy) || 0.001;
      s.faceX = dx / d; s.faceY = dy / d;
      if (d > 1.15 + m.r) {
        minionSeek(s, dt, dun, m.x, m.y);
      } else {
        s.path = null;
        s.vx *= Math.exp(-8 * dt); s.vy *= Math.exp(-8 * dt);
        moveWithCollision(s, s.vx * dt, s.vy * dt, s.r, dun);
        if (s.attackCd <= 0) {
          s.attackCd = 0.7; // B-038: was 0.9 — quicker swings read as "actually fighting"
          let dmg = Math.max(1, Math.round(randInt(s.dmgMin, s.dmgMax) * (s.dmgScale || 1))); // B-038: depth/tier scaling
          let crit = false;
          if (s.critChance && chance(s.critChance)) { // B-019 Keen Dead
            dmg = Math.round(dmg * 1.8);
            crit = true;
          }
          damageMonster(m, dmg, { byMinion: s, crit }); // B-016: the fight lands on the skeleton — blunt bone damage, no burn
          addText(m.x, m.y - m.r - 0.35, String(dmg), crit ? "#ffe14d" : "#d8d2b8", crit);
          sparkBurst(m.x, m.y, "#d8d2b8");
          const kd = d || 1;
          m.vx += (dx / kd) * 1.6; m.vy += (dy / kd) * 1.6; // small knockback
        }
      }
    } else {
      // no work: hover near the player so the choir never gets left behind
      // (B-038: 3.2 -> 2.4 — user report: "they dont follow close enough")
      const dx = P.x - s.x, dy = P.y - s.y;
      const d = Math.hypot(dx, dy) || 0.001;
      if (d > 2.4) {
        s.faceX = dx / d; s.faceY = dy / d;
        minionSeek(s, dt, dun, P.x, P.y);
      } else {
        s.vx *= Math.exp(-6 * dt); s.vy *= Math.exp(-6 * dt);
        moveWithCollision(s, s.vx * dt, s.vy * dt, s.r, dun);
      }
    }
  }
  // B-110: separation — the choir has volume. The recorded KNOWN_ISSUES
  // lever ("an updateMinions pass mirroring the B-004 loop"): skeletons
  // used to overlap each other and every monster they walked past —
  // B-004/B-035 only ever covered monster-vs-monster and monster-vs-player.
  // The pass mirrors B-004 exactly: the NaN-safe overlap test (`!(dd < x)`,
  // the B-003 lesson), the gentle (minD - sep) * 0.35 push, wall-safe
  // moveWithCollision, and a deterministic exact-overlap nudge (the B-035
  // wobble phase — never the seeded RNG stream; the pass consumes no RNG
  // at all, so dungeon rolls stay reproducible). Two recorded judgment
  // calls: (1) the MINION yields — minion-vs-minion splits the push between
  // the pair, minion-vs-monster moves the skeleton only (it takes both
  // halves, B-004's closure rate), so monster positions — and every AI read
  // of them — stay byte-identical. (2) The player stays pass-through: the
  // choir never pushes its summoner (B-035's convention is about hostile
  // attacks whiffing from inside a sprite — skeletons never attack the
  // player), so kiting with a choir stays legal. Attack cadence is
  // untouched: every separation distance (0.32 + r + 0.05, ~1.02 max for a
  // champion brute) sits well inside the 1.15 + m.r attack stop.
  for (let i = 0; i < minions.length; i++) {
    const a = minions[i];
    if (a.dead) continue;
    for (let j = i + 1; j < minions.length; j++) {
      const b = minions[j];
      if (b.dead) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const minD = a.r + b.r + 0.05;
      const dd = dx * dx + dy * dy;
      if (!(dd < minD * minD)) continue; // NaN-safe (B-003)
      if (dd < 1e-9) {
        const wa = (a.wobble * 7) % TAU; // deterministic nudge, B-035 convention
        moveWithCollision(b, Math.cos(wa) * 0.05, Math.sin(wa) * 0.05, b.r, dun);
        continue;
      }
      const sep = Math.sqrt(dd);
      const push = (minD - sep) * 0.35; // gentle, split between the pair (B-004)
      const px = (dx / sep) * push, py = (dy / sep) * push;
      moveWithCollision(a, -px, -py, a.r, dun);
      moveWithCollision(b, px, py, b.r, dun);
    }
    // the skeleton yields to the beast — the monster half never moves
    for (const m of monsters) {
      if (m.dead) continue;
      const dx = m.x - a.x, dy = m.y - a.y;
      const minD = a.r + m.r + 0.05;
      const dd = dx * dx + dy * dy;
      if (!(dd < minD * minD)) continue;
      if (dd < 1e-9) {
        const wa = (a.wobble * 7) % TAU;
        moveWithCollision(a, -Math.cos(wa) * 0.05, -Math.sin(wa) * 0.05, a.r, dun);
        continue;
      }
      const sep = Math.sqrt(dd);
      const push = (minD - sep) * 0.7; // the skeleton takes both halves — B-004's closure rate
      moveWithCollision(a, -(dx / sep) * push, -(dy / sep) * push, a.r, dun);
    }
  }
}

// ---------- bone armor ----------
function castBoneArmor() {
  if (!P.alive) return;
  const sk = skillOf(GAME.classId, "armor"); // B-112: gate + toast read the class table
  if (!sk || P.level < sk.unlock) { if (sk) UI.toast(sk.name + " unlocks at level " + sk.unlock); return; }
  if (P.armorCd > 0) return;
  // B-019: rune-attuned plates — Ossuary Plate thickens the absorption,
  // Ember Shroud keeps the same plate but burns whoever touches it.
  const v = activeVariant("armor");
  const ossuary = v && v.id === "ossuary";
  const shroud = v && v.id === "emberShroud";
  const cost = skillMana(sk, v); // B-121: the table is the one rule
  if (P.mp < cost) { UI.toast("Not enough mana"); return; }
  P.mp -= cost;
  P.armorCd = sk.cd; // B-124: the cd reads the class table — the one rule (skillCdOf reads the same field)
  P.armorT = sk.duration; // B-123: the duration reads the class table (the one rule)
  P.armorAbsorb = Math.round((25 + P.level * 4) * (ossuary ? 1.6 : 1));
  P.armorVariant = shroud ? "emberShroud" : null; // B-019: read by hurtPlayer
  AudioEngine.sfx.boneArmor();
  burstParticles(P.x, P.y, "#d8d2b8", 22, 2.0);
  UI.toast(shroud
    ? "Ember Shroud — absorbs " + P.armorAbsorb + " · attackers catch fire"
    : "Bone Armor — absorbs " + P.armorAbsorb + " damage");
}

// ---------- corpse explosion ----------
function boneRing(x, y, n) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    particles.push({
      x, y, vx: Math.cos(a) * mrand(2, 4.2), vy: Math.sin(a) * mrand(1.4, 2.8) - 0.5,
      life: mrand(0.4, 0.85), maxLife: 0.85,
      color: Math.random() < 0.6 ? "#d8d2b8" : "#9a917c", size: mrand(2, 3.6),
    });
  }
}

// One detonation at (x,y). `loud` = the cast itself (full sfx/shake/hit-stop);
// chain hops reuse the same blast at lighter volume. B-019.
function corpseBlastAt(x, y, dmg, loud) {
  if (loud) {
    AudioEngine.sfx.corpseExplosion();
    shakeCamera(0.5);
    GAME.hitStop = Math.max(GAME.hitStop, 0.045);
  } else {
    AudioEngine.sfx.hit();
  }
  boneRing(x, y, 26);
  burstParticles(x, y, "#d8d2b8", 26, 3.6);
  burstParticles(x, y, "#8a1622", 12, 2.6);
  const R = 2.7;
  for (const m of monsters) {
    if (m.dead) continue;
    if (dist2(m.x, m.y, x, y) < R * R) {
      damageMonster(m, dmg, {});
      addText(m.x, m.y - m.r - 0.35, String(dmg), "#e8e2d0", false);
      const kd = Math.hypot(m.x - x, m.y - y) || 1;
      m.vx += ((m.x - x) / kd) * 3.5;
      m.vy += ((m.y - y) / kd) * 3.5;
    }
  }
}

function castCorpseExplosion() {
  if (!P.alive) return;
  const sk = skillOf(GAME.classId, "explosion"); // B-112: gate + toast read the class table
  if (!sk || P.level < sk.unlock) { if (sk) UI.toast(sk.name + " unlocks at level " + sk.unlock); return; }
  if (P.explCd > 0) return;
  // nearest corpse within ~5.5 tiles
  let bi = -1, bd = 30.25;
  for (let i = 0; i < corpses.length; i++) {
    const c = corpses[i];
    const d2 = dist2(c.x, c.y, P.x, P.y);
    if (d2 < bd) { bd = d2; bi = i; }
  }
  if (bi < 0) { UI.toast("No corpse in range"); return; }
  const v = activeVariant("explosion"); // B-019: rune-attuned forms (B-121: hoisted above the cost gate — a pure read)
  const cost = skillMana(sk, v); // B-121: the table is the one rule
  if (P.mp < cost) { UI.toast("Not enough mana"); return; }
  const shatter = v && v.id === "shatterBlast";
  const c = corpses[bi];
  corpses.splice(bi, 1);
  P.mp -= cost;
  P.explCd = sk.cd; // B-124: the cd reads the class table — the one rule (skillCdOf reads the same field)
  const dmg = Math.round((10 + P.level * 2.5 + GAME.depth * 1.5) * (shatter ? 1.5 : 1));
  corpseBlastAt(c.x, c.y, dmg, true);
  if (v && v.id === "graveChain") {
    // B-019 Grave Chain: the blast leaps through nearby corpses — each hop
    // detonates the next corpse at 75% damage. Bounded: one corpse consumed
    // per hop, 8 hops max (the corpse cap keeps the whole thing finite).
    let cx = c.x, cy = c.y;
    for (let hop = 0; hop < 8; hop++) {
      let bi2 = -1, bd2 = 12.25; // 3.5 tiles from the previous blast
      for (let i = 0; i < corpses.length; i++) {
        const d2 = dist2(corpses[i].x, corpses[i].y, cx, cy);
        if (d2 < bd2) { bd2 = d2; bi2 = i; }
      }
      if (bi2 < 0) break;
      const cc = corpses[bi2];
      corpses.splice(bi2, 1);
      corpseBlastAt(cc.x, cc.y, Math.round(dmg * 0.75), false);
      cx = cc.x; cy = cc.y;
    }
  }
}
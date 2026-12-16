"use strict";
/* ============================================================
   EMBERFALL — player, combat, projectiles, particles, loot, XP
   ============================================================ */

// B-122: the one rule for the XP curve's base threshold — the curve (gainXp),
// the P initial value and newRun all read it (the B-112/B-121 divergence
// class: the balance pass that reshapes progression edits this number in one
// place instead of desyncing newRun's level-1 threshold from the curve).
const XP_BASE = 40;

const P = {
  x: 2.5, y: 2.5, vx: 0, vy: 0, r: 0.34,
  hp: 1, mp: 1, level: 1, xp: 0, xpNeed: XP_BASE,
  gold: 0, kills: 0,
  potions: { hp: 3, mp: 2 }, potionCd: 0,
  // B-117: per-run attrition telemetry — the v1.0 pillar's "balance via death
  // telemetry" raw material. Every counter is run-scoped (reset in newRun),
  // recorded by logRunEnd, and read by the balance report. Pre-B-117 ledger
  // records carry none of these fields — every reader guards (B-109's rule).
  potsDrunkHp: 0, potsDrunkMp: 0, // potions consumed (drinkPotion — the only drain site)
  potsFoundHp: 0, potsFoundMp: 0, // potions picked up walk-over (updateGround)
  potsBoughtHp: 0, potsBoughtMp: 0, // potions bought at the shrine (buyShopItem — the gold→potion path B-116 measures)
  dmgTaken: 0, // life actually lost to damage — blow + burn DoT, the two sites cross-commented
  mpFloorPct: 1, // lowest fraction of the mana pool seen this run (the C1 "did mana go dry?" question as a number)
  scrolls: 0, pickupItem: null,           // B-007: identify scrolls + walk-to-pickup target
  descendOnArrival: false,                // B-034: walk-to-stair order — arrival descends
  runes: {},                              // B-007b: held runes by id (rune pouch)
  setCounts: {},                          // B-023: worn pieces per set id (recalcStats-owned)
  equip: null, inv: [],
  stats: { maxHp: 55, maxMp: 30, dmgMin: 2, dmgMax: 5, fireMin: 0, fireMax: 0, frostMin: 0, frostMax: 0, shockMin: 0, shockMax: 0, resFire: 0, resFrost: 0, resShock: 0, def: 0, crit: 5, spd: 4.3, lifesteal: 0 },
  path: [], target: null, repathT: 0,
  attackCd: 0, attackCdMax: 0, swingT: 0, swingDir: 1, // attackCdMax: the cd the last swing ACTUALLY used (B-055: Rending Flurry swings faster than the button's base cd — the overlay must read the truth)
  boltCd: 0, novaCd: 0,
  faceX: 1, faceY: 0,
  hitFlash: 0, invulnT: 0, alive: true, moving: false,
  burnT: 0, burnDps: 0, slowT: 0, // B-002: champion aura effects on the player
  lastHurtBy: null, burnBy: null, // B-011: who struck/burned us last — death telemetry
  shopWalk: false, // B-018: walking to the shrine to trade
  summonCd: 0, armorCd: 0, explCd: 0,       // B-003: Bone Choir skill cooldowns
  volleyCd: 0, stepCd: 0, impaleCd: 0,      // B-025: Duskshot skill cooldowns
  armorT: 0, armorAbsorb: 0,                // B-003: Bone Armor buff
  armorVariant: null,                       // B-019: which attuned plate is up (emberShroud burns attackers)
};

let projectiles = [];
let particles = [];
let texts = [];
let groundItems = [];
let groundGold = [];
let bloodDecals = [];
let corpses = []; // B-015: monster corpses as props — linger ~25s, then fade

// ---------- stats ----------
// B-003: base stats live in CLASSES (classes.js); this is the fallback before
// a class is chosen (menu state — recalcStats only runs inside a run).
const BASE = { hp: 55, mp: 30, dmg: [2, 5], crit: 5, spd: 4.3 };

function recalcStats() {
  const cb = classOf(GAME.classId);
  const b = cb.base;
  const eq = P.equip || {};
  let hp = b.hp + (P.level - 1) * b.hpLvl;
  let mp = b.mp + (P.level - 1) * b.mpLvl;
  let dmgMin = b.dmg[0] + (P.level - 1) * b.dmgMinLvl;
  let dmgMax = b.dmg[1] + (P.level - 1) * b.dmgMaxLvl;
  let def = 0, crit = b.crit, spd = b.spd, lifesteal = 0;
  let fireMin = 0, fireMax = 0, dmgP = 0;
  let frostMin = 0, frostMax = 0, shockMin = 0, shockMax = 0; // B-098
  let resFire = 0, resFrost = 0, resShock = 0; // B-098
  for (const slot of EQUIP_SLOTS) {
    const it = eq[slot];
    if (!it) continue;
    const s = it.stats;
    if (s.dmgMin != null) { dmgMin += s.dmgMin; dmgMax += s.dmgMax; }
    if (s.fireMin != null) { fireMin += s.fireMin; fireMax += s.fireMax; }
    if (s.frostMin != null) { frostMin += s.frostMin; frostMax += s.frostMax; } // B-098
    if (s.shockMin != null) { shockMin += s.shockMin; shockMax += s.shockMax; } // B-098
    if (s.resFire) resFire += s.resFire; // B-098
    if (s.resFrost) resFrost += s.resFrost; // B-098
    if (s.resShock) resShock += s.resShock; // B-098
    if (s.def) def += s.def;
    if (s.hp) hp += s.hp;
    if (s.mp) mp += s.mp;
    if (s.crit) crit += s.crit;
    if (s.spd) spd *= 1 + s.spd / 100;
    if (s.lifesteal) lifesteal += s.lifesteal;
    if (s.dmgP) dmgP += s.dmgP;
  }
  // B-023: set bonuses — count worn pieces per set, then apply every bonus
  // tier the count unlocks (tiers stack, D2-style: a 4-piece wears its 2/3/4).
  const setCounts = {};
  for (const slot of EQUIP_SLOTS) {
    const it = eq[slot];
    if (it && it.set) setCounts[it.set] = (setCounts[it.set] || 0) + 1;
  }
  P.setCounts = setCounts;
  for (const sid in setCounts) {
    const set = SETS[sid];
    if (!set) continue;
    for (const bn of set.bonuses) {
      if (setCounts[sid] < bn.at) continue;
      const s = bn.stats;
      if (s.dmgMin != null) { dmgMin += s.dmgMin; dmgMax += s.dmgMax; }
      if (s.fireMin != null) { fireMin += s.fireMin; fireMax += s.fireMax; }
      if (s.frostMin != null) { frostMin += s.frostMin; frostMax += s.frostMax; } // B-098
      if (s.shockMin != null) { shockMin += s.shockMin; shockMax += s.shockMax; } // B-098
      if (s.resFire) resFire += s.resFire; // B-098
      if (s.resFrost) resFrost += s.resFrost; // B-098
      if (s.resShock) resShock += s.resShock; // B-098
      if (s.def) def += s.def;
      if (s.hp) hp += s.hp;
      if (s.mp) mp += s.mp;
      if (s.crit) crit += s.crit;
      if (s.spd) spd *= 1 + s.spd / 100;
      if (s.lifesteal) lifesteal += s.lifesteal;
      if (s.dmgP) dmgP += s.dmgP;
    }
  }
  const mult = 1 + dmgP / 100;
  P.stats = {
    maxHp: Math.round(hp), maxMp: Math.round(mp),
    dmgMin: Math.max(1, Math.round(dmgMin * mult)),
    dmgMax: Math.max(1, Math.round(dmgMax * mult)),
    fireMin, fireMax, def, crit, spd, lifesteal,
    // B-098: frost/shock ride fire's contract (raw — the element is its own
    // payoff, not a dmgP multiplier target); resistances cap at 75% (D2's
    // ceiling — stacking past it is greedy, not smart)
    frostMin, frostMax, shockMin, shockMax,
    resFire: Math.min(75, Math.round(resFire)),
    resFrost: Math.min(75, Math.round(resFrost)),
    resShock: Math.min(75, Math.round(resShock)),
  };
  P.hp = Math.min(P.hp, P.stats.maxHp);
  P.mp = Math.min(P.mp, P.stats.maxMp);
  syncVariantToasts(); // B-009: equip/unequip/socket/level-up all funnel here
  syncSetToasts(); // B-023: the set bond speaks when a tier crosses
}

// ---------- XP / levels ----------
function gainXp(n, x, y) {
  if (n <= 0) return;
  P.xp += n;
  addText(x, y - 0.55, "+" + n + " xp", "#8fa3c8", false);
  // B-071: one arpeggio + one banner per grant, however many levels it spans.
  // A big kill (a warden at an early level, a King at Hell tier) can cross two
  // xpNeed thresholds in one call — the old per-level sfx/banner inside the
  // loop stacked two 4-note arpeggios on the same frame and restarted the
  // banner mid-display. Unlock toasts stay per level (distinct information);
  // the banner shows the FINAL level — the honest summary of what the grant did.
  let leveled = 0;
  while (P.xp >= P.xpNeed) {
    P.xp -= P.xpNeed;
    P.level++;
    leveled++;
    P.xpNeed = Math.floor(XP_BASE * Math.pow(P.level, 1.35)); // B-122: one rule for the curve's base
    recalcStats();
    P.hp = P.stats.maxHp;
    P.mp = P.stats.maxMp;
    // B-003: class-aware unlock toasts
    for (const sk of classOf(GAME.classId).skills) {
      if (sk.unlock === P.level && sk.unlock > 1) {
        UI.toast("Skill unlocked — " + sk.name + " (" + sk.key + ")");
      }
    }
    burstParticles(P.x, P.y, "#ffe14d", 34, 3.2);
  }
  if (leveled) {
    AudioEngine.sfx.levelUp();
    UI.banner("LEVEL " + P.level, 1500);
  }
}

// ---------- B-009: rune-attuned skill variants ----------
// A skill variant is active when (a) the player meets its level gate and
// (b) its rune is socketed in the EQUIPPED weapon — the steel remembers the
// stone (runeword-lite; recorded judgment: weapon-only, never consumed, and
// only one variant per skill — the first listed that qualifies wins). The
// variant data lives in classes.js; the cast functions read it live.
function weaponRunes() {
  const w = P.equip && P.equip.weapon;
  const out = [];
  if (w && !w.unid) for (const rid of w.runes) out.push(rid);
  return out;
}

function activeVariant(skillId) {
  for (const sk of classOf(GAME.classId).skills) {
    if (sk.id !== skillId) continue;
    if (!sk.variants) return null;
    const worn = weaponRunes();
    for (const v of sk.variants) {
      if (P.level >= v.unlock && worn.includes(v.rune)) return v;
    }
    return null;
  }
  return null;
}

// attunement toasts: diff the active variant set on every recalcStats so
// socketing a rune, swapping weapons or hitting a level gate all speak up
let variantSeen = {};
function syncVariantToasts() {
  if (!P.equip || (GAME.state !== "playing" && GAME.state !== "inv")) return;
  for (const sk of classOf(GAME.classId).skills) {
    if (!sk.variants) continue;
    const v = activeVariant(sk.id);
    const seen = variantSeen[sk.id];
    if ((seen && seen.id) !== (v && v.id)) {
      variantSeen[sk.id] = v;
      if (v) {
        UI.toast(RUNES[v.rune].glyph + " " + v.name + " attunes your " + sk.name, RUNES[v.rune].color);
        AudioEngine.sfx.rune();
      } else if (seen) {
        UI.toast(seen.name + " attunement faded — the socket fell silent", "#8a8272");
      }
    }
  }
}

// B-023: set-bond toasts — the same diff pattern as the attunement toasts:
// crossing a set's piece threshold (up or down) speaks up, naming the bonus
// tier gained or lost. Iterates the UNION of current and seen sets, because
// a set that drops to zero pieces loses its key from P.setCounts entirely.
let setSeen = {};
function syncSetToasts() {
  if (!P.equip || (GAME.state !== "playing" && GAME.state !== "inv")) return;
  const counts = P.setCounts || {};
  const ids = new Set(Object.keys(counts).concat(Object.keys(setSeen)));
  for (const sid of ids) {
    const n = counts[sid] || 0;
    const prev = setSeen[sid] || 0;
    if (n === prev) continue;
    setSeen[sid] = n;
    const set = SETS[sid];
    if (!set) continue;
    if (n > prev) {
      const bn = set.bonuses.find((b) => b.at === n);
      if (bn) UI.toast(set.n + " (" + n + ") — " + bn.desc, RARITY_COLOR.set);
    } else {
      const bn = set.bonuses.find((b) => b.at === prev);
      if (bn) UI.toast(set.n + " (" + prev + ") bond frays — " + bn.desc + " lost", "#8a8272");
    }
  }
}

// ---------- B-024: contextual first-run hints ----------
// Every system shipped since cycle 9 (identify, sockets/runes, salvage,
// sets, gold stacks) is invisible to a fresh player — the menu card only
// teaches keys. Each hint fires ONCE PER RUN at the moment its mechanic
// first becomes relevant, as an ordinary toast (no new UI surface). Reset
// in newRun, same pattern as variantSeen/setSeen: every run re-teaches,
// because a short first run may never have lived to see the hint fire.
let hintSeen = {};
function hint(id, text, color) {
  if (hintSeen[id]) return;
  hintSeen[id] = true;
  UI.toast(text, color);
}

// B-119: the pack-open instruction follows the device that CAN open the pack —
// "(I)" on fine pointers, "(BAG)" on pointer:coarse (the sysbox button's own
// label). The B-091/B-118 convention: a persistent hint must never teach a
// control the device does not have. One rule, both sites that teach it (the
// rune hint + the unid hint — the B-074/B-077 diverging-duplicates lesson);
// the B-113 one-shot hold hint and B-118's drop segment keep their own
// pointer-gated reads (different shapes: gesture text vs a parenthetical).
function packOpenHint() {
  return (window.matchMedia && matchMedia("(pointer:coarse)").matches) ? "(BAG)" : "(I)";
}

// ---------- combat ----------
function playerDamageRoll() {
  let dmg = randInt(P.stats.dmgMin, P.stats.dmgMax);
  const crit = chance(P.stats.crit / 100);
  if (crit) dmg = Math.round(dmg * 1.8);
  const fire = P.stats.fireMax > 0 ? randInt(P.stats.fireMin, P.stats.fireMax) : 0;
  const frost = P.stats.frostMax > 0 ? randInt(P.stats.frostMin, P.stats.frostMax) : 0; // B-098
  const shock = P.stats.shockMax > 0 ? randInt(P.stats.shockMin, P.stats.shockMax) : 0; // B-098
  return { total: dmg + fire + frost + shock, phys: dmg, fire, frost, shock, crit };
}

// B-104: the ONE damage-number tint rule — crit is king; otherwise the
// element the hit carries, in the teaching order frost > shock > fire
// (cyan means frost, yellow means shock, orange means fire — the lesson
// hurtPlayer's own numbers teach); otherwise the caller's identity color
// (bone, arrow-silver, bolt-ember). The melee and projectile chains used
// to DISAGREE: melee tinted fire only — frost/shock gear read plain white
// on swings — while projectiles tinted frost first (two consumers of one
// read; the B-074/B-077/B-079 class). Number colors are the B-098 ones.
function hitTint(crit, fire, frost, shock, fallback) {
  return crit ? "#ffe14d" : frost ? "#9fd8ff" : shock ? "#fff2a0" : fire ? "#ff9a4d" : fallback;
}

function tryStrike(dun) {
  if (P.attackCd > 0 || !P.alive) return false;
  const isBone = GAME.classId === "bone"; // B-003: Bone Choir flanks with blunt bone damage
  // B-009/B-019: rune-attuned forms — each class reads its own skill's variants
  const v = activeVariant(isBone ? "rend" : "strike");
  const sear = v && v.id === "sear";
  const cleave = v && v.id === "cleave";
  const crack = v && v.id === "skullCrack"; // B-019: heavy overhead blow
  // B-125: the cd reads the class table through skillCd — the same mapping
  // the literals used (rend's cd for the choir, strike's for everyone else;
  // the flurry variant carries its own 0.24). GAME.classId lookup per the
  // codebase convention (every cast site reads the same way): the class
  // routing (mobileCastSkill's branches, updatePlayer's ranger branch, the
  // class-driven skill bar) keeps this function on ember/bone, so the
  // lookup is always the skill being swung.
  const sk = skillOf(GAME.classId, isBone ? "rend" : "strike");
  P.attackCd = skillCd(sk, v);
  P.attackCdMax = P.attackCd; // B-055: remember the cd actually used — the skill-bar overlay scales against it
  P.swingT = 0.22;
  P.swingDir *= -1;
  AudioEngine.sfx.swing();
  // small forward lunge for presence
  if (dun) moveWithCollision(P, P.faceX * 0.13, P.faceY * 0.13, P.r, dun);
  const range = 1.85;
  const arcCos = Math.cos(sear ? 1.55 : 1.15); // B-009 Sear: near-full half-circle sweep
  let hitAny = false;
  for (const m of monsters) {
    if (m.dead) continue;
    const dx = m.x - P.x, dy = m.y - P.y;
    const d = Math.hypot(dx, dy);
    if (d > range + m.r) continue;
    const dot = (dx * P.faceX + dy * P.faceY) / (d || 1);
    if (!cleave && dot < arcCos) continue; // B-009 Cleave: the sweep is a full circle
    const roll = playerDamageRoll();
    const fire = sear ? Math.round(roll.fire * 1.5) : roll.fire; // B-009 Sear
    // B-104: one fire flag for BOTH masters — the Emberblade's burn (opts)
    // and the number's tint (hitTint). Sear ignites unconditionally (it is
    // the fire-identity form); fire gear tints even on the choir's blunt
    // swings (the bone branch simply carries no burn flag).
    const fireLit = sear || fire > 0;
    let phys = roll.total - roll.fire;
    if (crack) phys = Math.round(phys * 1.6); // B-019 Skull Crack: the staff lands like a siege hammer
    const dealt = phys + fire;
    GAME.hitStop = Math.max(GAME.hitStop, roll.crit ? 0.045 : 0.02);
    damageMonster(m, dealt, isBone
      ? { crit: roll.crit, frost: roll.frost > 0, shock: roll.shock > 0 } // no burn DoT — the choir does blunt damage (B-098: frost/shock still ride the staff as element flags)
      // B-009 Sear ignites unconditionally — it is the fire-identity form and
      // its burns must read true even on a pure-phys blade (fire=0 roll)
      : { crit: roll.crit, fire: fireLit, frost: roll.frost > 0, shock: roll.shock > 0, burnDps: (2 + P.level * 0.5) * (sear ? 2 : 1) });
    addText(m.x, m.y - m.r - 0.35, String(dealt),
      hitTint(roll.crit, fireLit, roll.frost > 0, roll.shock > 0, isBone ? "#d8d2b8" : "#e8e2d0"), roll.crit);
    if (P.stats.lifesteal > 0) {
      const heal = Math.max(1, Math.round(dealt * P.stats.lifesteal / 100));
      P.hp = Math.min(P.stats.maxHp, P.hp + heal);
    }
    const kd = Math.hypot(dx, dy) || 1;
    const kb = cleave ? 5.6 : crack ? 4.8 : 3.2; // B-009 Cleave / B-019 Skull Crack: heavy knockback
    m.vx += (dx / kd) * kb; m.vy += (dy / kd) * kb;
    shakeCamera(roll.crit ? 0.32 : 0.16);
    hitAny = true;
  }
  return hitAny;
}

function castBolt(aimX, aimY) {
  if (!P.alive) return;
  const sk = skillOf(GAME.classId, "bolt"); // B-112: gate + toast read the class table
  if (!sk || P.level < sk.unlock) { if (sk) UI.toast(sk.name + " unlocks at level " + sk.unlock); return; }
  if (P.boltCd > 0) return;
  const v = activeVariant("bolt"); // B-009: rune-attuned forms (B-121: hoisted above the cost gate — a pure read)
  const cost = skillMana(sk, v); // B-121: the table is the one rule
  if (P.mp < cost) { UI.toast("Not enough mana"); return; }
  P.mp -= cost;
  P.boltCd = sk.cd; // B-124: the cd reads the class table — the one rule (skillCdOf reads the same field)
  const a = Math.atan2(aimY - P.y, aimX - P.x);
  P.faceX = Math.cos(a); P.faceY = Math.sin(a);
  AudioEngine.sfx.bolt();
  if (v && v.id === "scatter") {
    // B-009 Scattershot: a fan of three bolts, each carrying 75% of its roll
    for (const off of [-0.26, 0, 0.26]) {
      const aa = a + off;
      const roll = playerDamageRoll();
      projectiles.push({
        x: P.x + Math.cos(aa) * 0.45, y: P.y + Math.sin(aa) * 0.45,
        vx: Math.cos(aa) * 11, vy: Math.sin(aa) * 11,
        r: 0.22, life: 1.4, dmg: Math.max(1, Math.round((roll.total + 2) * 0.75)),
        from: "player", fire: true, crit: roll.crit, // B-064: every bolt carries its own roll's crit
        frost: roll.frost > 0, shock: roll.shock > 0, // B-098: the bolt carries the roll's elements
      });
    }
    return;
  }
  const roll = playerDamageRoll();
  const proj = {
    x: P.x + Math.cos(a) * 0.45, y: P.y + Math.sin(a) * 0.45,
    vx: Math.cos(a) * 11, vy: Math.sin(a) * 11,
    r: 0.22, life: 1.4, dmg: roll.total + 2, from: "player", fire: true,
    frost: roll.frost > 0, shock: roll.shock > 0, // B-098: the bolt carries the roll's elements
    crit: roll.crit, // B-064: the crit roll was always baked into the damage;
    // this is what makes it READ as a crit (crit sfx, fat blood burst, gold pop)
  };
  if (v && v.id === "pierce") {
    // B-009 Threadneedle: the bolt bites through three foes; the Eye rune's
    // precision adds a +10% crit re-roll on top of the base crit chance
    proj.pierce = 3;
    proj.hitSet = new Set();
    // B-064: the re-roll must set the flag too — the ×1.8 landed in the damage
    // but the bolt read as a plain hit (the same wart as the base roll above)
    if (!roll.crit && chance(0.10)) { proj.dmg = Math.round(proj.dmg * 1.8); proj.crit = true; }
  }
  projectiles.push(proj);
}

function castNova() {
  if (!P.alive) return;
  const sk = skillOf(GAME.classId, "nova"); // B-112: gate + toast read the class table
  if (!sk || P.level < sk.unlock) { if (sk) UI.toast(sk.name + " unlocks at level " + sk.unlock); return; }
  if (P.novaCd > 0) return;
  const v = activeVariant("nova"); // B-009: rune-attuned forms
  const pyre = v && v.id === "pyre";
  const wrap = v && v.id === "emberwrap";
  const cost = skillMana(sk, v); // B-121: the table is the one rule (Pyre carries its own 22)
  if (P.mp < cost) { UI.toast("Not enough mana"); return; }
  P.mp -= cost;
  P.novaCd = sk.cd; // B-124: the cd reads the class table — the one rule (skillCdOf reads the same field)
  AudioEngine.sfx.nova();
  shakeCamera(0.6);
  emberRing(P.x, P.y, wrap ? 42 : 30);
  const R = wrap ? 4.2 : 2.9; // B-009 Emberwrap: the ring reaches further
  for (const m of monsters) {
    if (m.dead) continue;
    if (dist2(m.x, m.y, P.x, P.y) < R * R) {
      let dmg = (P.stats.dmgMin + P.stats.dmgMax) + randInt(P.stats.fireMin, Math.max(P.stats.fireMin, P.stats.fireMax)) + 6;
      if (pyre) dmg = Math.round(dmg * 1.5); // B-009 Pyre
      damageMonster(m, dmg, { fire: true, burnDps: (4 + P.level) * (pyre ? 2 : 1) });
      addText(m.x, m.y - m.r - 0.35, String(dmg), "#ff9a4d", false);
      if (wrap) {
        // B-009 Emberwrap: the ring doubles as a shove — control as defense
        const kd = Math.hypot(m.x - P.x, m.y - P.y) || 1;
        m.vx += ((m.x - P.x) / kd) * 4.6;
        m.vy += ((m.y - P.y) / kd) * 4.6;
      }
    }
  }
}

// ---------- B-025: Duskshot — the ranged kit ----------
// The third class fights at arrow length. Her basic attack is a projectile:
// updatePlayer fires fireShot() instead of tryStrike() while a target is
// within bow range. Every effect rides existing mechanics — projectiles
// with pierce/crit re-roll (the B-009 Threadneedle pattern), knockback
// (tryStrike), fan geometry (Scattershot), a dash on the existing invuln
// window — so there are no new status systems to tune or balance.
const ARROW_RANGE = 8; // tiles — the bow's comfortable killing distance

function fireShot(aimX, aimY) {
  if (!P.alive || P.attackCd > 0) return false;
  const v = activeVariant("shot"); // B-009: rune-attuned form (hoisted above the cd read — B-121 pure-read convention)
  // B-125: the cd reads the class table through skillCd — the shot skill's
  // cd. GAME.classId lookup per the convention; both call sites are
  // ranger-gated (updatePlayer's ranger branch + mobileCastSkill's ranger
  // branch), so the lookup is always the shot skill — fireShot IS the shot
  // skill's cast function (B-025).
  const sk = skillOf(GAME.classId, "shot");
  P.attackCd = skillCd(sk, v);
  P.attackCdMax = P.attackCd; // B-055: the shot's cd rides the same overlay contract
  const a = Math.atan2(aimY - P.y, aimX - P.x);
  P.faceX = Math.cos(a); P.faceY = Math.sin(a);
  P.swingT = 0.22; P.swingDir *= -1; // the bow-draw animation
  AudioEngine.sfx.bowShot();
  const roll = playerDamageRoll();
  const proj = {
    x: P.x + Math.cos(a) * 0.45, y: P.y + Math.sin(a) * 0.45,
    vx: Math.cos(a) * 13, vy: Math.sin(a) * 13,
    r: 0.2, life: 0.95, dmg: roll.total + 1,
    from: "player", fire: false, arrow: true, basic: true, crit: roll.crit,
    frost: roll.frost > 0, shock: roll.shock > 0, // B-098: element gear rides the arrow
  };
  if (v && v.id === "keenshot" && !roll.crit && chance(0.15)) {
    // B-025 Keenshot: the Eye's precision re-rolls a crit on top of the
    // base chance (the same contract as B-009 Threadneedle's +10%)
    proj.dmg = Math.round(proj.dmg * 1.8);
    proj.crit = true;
  }
  if (v && v.id === "rendshot") {
    // B-025 Rending Shot: the arrow bites through two foes
    proj.dmg = Math.round(proj.dmg * 1.2);
    proj.pierce = 2;
    proj.hitSet = new Set();
  }
  projectiles.push(proj);
  return true;
}

function castVolley(aimX, aimY) {
  if (!P.alive) return;
  const sk = skillOf(GAME.classId, "volley"); // B-112: gate + toast read the class table
  if (!sk || P.level < sk.unlock) { if (sk) UI.toast(sk.name + " unlocks at level " + sk.unlock); return; }
  if (P.volleyCd > 0) return;
  const v = activeVariant("volley"); // B-121: hoisted above the cost gate — a pure read
  const cost = skillMana(sk, v); // B-121: the table is the one rule
  if (P.mp < cost) { UI.toast("Not enough mana"); return; }
  P.mp -= cost;
  P.volleyCd = sk.cd; // B-124: the cd reads the class table — the one rule (skillCdOf reads the same field)
  const a = Math.atan2(aimY - P.y, aimX - P.x);
  P.faceX = Math.cos(a); P.faceY = Math.sin(a);
  AudioEngine.sfx.volley();
  let n = 5, spread = 0.44, pct = 0.55, kb = 0;
  if (v && v.id === "galestorm") { n = 7; spread = 0.66; } // B-025 Galestorm
  if (v && v.id === "siege") { n = 3; spread = 0.3; pct = 0.85; kb = 3.4; } // B-025 Siege Volley
  for (let i = 0; i < n; i++) {
    const off = n > 1 ? -spread + (2 * spread * i) / (n - 1) : 0;
    const aa = a + off;
    const roll = playerDamageRoll();
    projectiles.push({
      x: P.x + Math.cos(aa) * 0.45, y: P.y + Math.sin(aa) * 0.45,
      vx: Math.cos(aa) * 12.5, vy: Math.sin(aa) * 12.5,
      r: 0.2, life: 0.85,
      dmg: Math.max(1, Math.round((roll.total + 2) * pct)),
      from: "player", fire: false, arrow: true, kb, crit: roll.crit,
      frost: roll.frost > 0, shock: roll.shock > 0, // B-098
    });
  }
}

function castWindstep() {
  if (!P.alive) return;
  const sk = skillOf(GAME.classId, "windstep"); // B-112: gate + toast read the class table
  if (!sk || P.level < sk.unlock) { if (sk) UI.toast(sk.name + " unlocks at level " + sk.unlock); return; }
  if (P.stepCd > 0) return;
  const v = activeVariant("windstep"); // B-121: hoisted above the cost gate — a pure read
  const cost = skillMana(sk, v); // B-121: the table is the one rule
  if (P.mp < cost) { UI.toast("Not enough mana"); return; }
  P.mp -= cost;
  P.stepCd = sk.cd; // B-124: the cd reads the class table — the one rule (skillCdOf reads the same field)
  const reach = v && v.id === "longstep" ? 3.6 : 2.4; // B-025 Longstep: +50%
  // dash where you are already going, else where you are looking
  let dx = P.vx, dy = P.vy;
  if (Math.hypot(dx, dy) < 0.3) { dx = P.faceX; dy = P.faceY; }
  const dm = Math.hypot(dx, dy) || 1;
  dx /= dm; dy /= dm;
  AudioEngine.sfx.windstep();
  const steps = 8;
  for (let i = 0; i < steps; i++) {
    moveWithCollision(P, (dx * reach) / steps, (dy * reach) / steps, P.r, GAME.dun);
  }
  burstParticles(P.x, P.y, "#8fd8ff", 14, 2.6); // the gale-blue trail
  P.invulnT = Math.max(P.invulnT, 0.25); // the dodge window — brief, on a 4 s cd
  if (v && v.id === "breaking") {
    // B-025 Breaking Step: the dash doubles as a panic button
    for (const m of monsters) {
      if (m.dead) continue;
      const d2 = dist2(m.x, m.y, P.x, P.y);
      if (d2 < 4.84) { // 2.2 tiles
        const kd = Math.sqrt(d2) || 1;
        m.vx += ((m.x - P.x) / kd) * 4.2;
        m.vy += ((m.y - P.y) / kd) * 4.2;
      }
    }
  }
}

function castImpale(aimX, aimY) {
  if (!P.alive) return;
  const sk = skillOf(GAME.classId, "impale"); // B-112: gate + toast read the class table
  if (!sk || P.level < sk.unlock) { if (sk) UI.toast(sk.name + " unlocks at level " + sk.unlock); return; }
  if (P.impaleCd > 0) return;
  const v = activeVariant("impale"); // B-121: hoisted above the cost gate — a pure read
  const cost = skillMana(sk, v); // B-121: the table is the one rule
  if (P.mp < cost) { UI.toast("Not enough mana"); return; }
  P.mp -= cost;
  P.impaleCd = sk.cd; // B-124: the cd reads the class table — the one rule (skillCdOf reads the same field)
  const a = Math.atan2(aimY - P.y, aimX - P.x);
  P.faceX = Math.cos(a); P.faceY = Math.sin(a);
  P.swingT = 0.22; P.swingDir *= -1;
  AudioEngine.sfx.impale();
  const roll = playerDamageRoll();
  let mult = 1.8, kb = 5.2, drain = 0;
  if (v && v.id === "skewer") { mult = 2.2; kb = 6.5; } // B-025 Skewer
  if (v && v.id === "soulbrand") drain = 0.3; // B-025 Soulbrand: the arrow pays for itself
  projectiles.push({
    x: P.x + Math.cos(a) * 0.45, y: P.y + Math.sin(a) * 0.45,
    vx: Math.cos(a) * 14, vy: Math.sin(a) * 14,
    r: 0.26, life: 1.0,
    dmg: Math.max(1, Math.round((roll.total + 3) * mult)),
    from: "player", fire: false, arrow: true, kb, drain, crit: roll.crit,
  });
}

function drinkPotion(which) {
  if (!P.alive || P.potionCd > 0) return;
  if (which === "hp") {
    if (P.potions.hp <= 0) return;
    if (P.hp >= P.stats.maxHp) { UI.toast("Life already full"); return; }
    P.potions.hp--;
    P.potsDrunkHp++; // B-117: attrition telemetry
    P.hp = Math.min(P.stats.maxHp, P.hp + Math.round(P.stats.maxHp * 0.4));
    burstParticles(P.x, P.y, "#ff4d6b", 12, 1.6);
  } else {
    if (P.potions.mp <= 0) return;
    if (P.mp >= P.stats.maxMp) { UI.toast("Mana already full"); return; }
    P.potions.mp--;
    P.potsDrunkMp++; // B-117: attrition telemetry
    P.mp = Math.min(P.stats.maxMp, P.mp + Math.round(P.stats.maxMp * 0.5));
    burstParticles(P.x, P.y, "#6f8cff", 12, 1.6);
  }
  P.potionCd = 0.8;
  AudioEngine.sfx.potion();
  UI.updateBelt();
}

function hurtPlayer(dmg, src, elem, elemFrac) {
  if (!P.alive) return;
  if (P.invulnT > 0) {
    // B-035: an absorbed blow still READS as a blow — pale spark + clank so
    // swarm pressure is felt instead of looking like a silent whiff
    sparkBurst(P.x, P.y - 0.4, "#c9d4ff");
    AudioEngine.sfx.boneBlock();
    return;
  }
  // B-098: the elemental split — resistance softens ONLY the elemental
  // portion of a blow; the physical half still answers to Defense. Legacy
  // 2-arg calls (elem undefined) take the pure-physical path, unchanged.
  let physPart = dmg, elemPart = 0;
  if (elem && elemFrac > 0) {
    elemPart = dmg * elemFrac;
    physPart = dmg - elemPart;
  }
  const defRed = 1 - P.stats.def / (P.stats.def + 60);
  let reduced = physPart * defRed;
  if (elemPart > 0) {
    const resKey = elem === "fire" ? "resFire" : elem === "frost" ? "resFrost" : "resShock";
    const res = Math.min(75, P.stats[resKey] || 0) / 100;
    reduced += elemPart * defRed * (1 - res);
  }
  reduced = Math.max(1, Math.round(reduced));
  // B-003: Bone Armor plates absorb damage before life does
  let absorbed = 0;
  // B-065: the shroud's state is captured BEFORE the plate absorbs — the hit
  // that shatters the plate (armorT zeroed below) must still burn its attacker:
  // that is the "even one the armor absorbs completely" case B-019 promised,
  // and the most dramatic touch of the plate — the old ordering skipped it.
  const shroudLive = P.armorT > 0 && P.armorVariant === "emberShroud";
  if (P.armorT > 0 && P.armorAbsorb > 0) {
    absorbed = Math.min(P.armorAbsorb, reduced);
    P.armorAbsorb -= absorbed;
    if (absorbed > 0) {
      addText(P.x, P.y - 1.15, "-" + absorbed + " blocked", "#d8d2b8", false);
      sparkBurst(P.x, P.y - 0.4, "#d8d2b8");
      AudioEngine.sfx.boneBlock();
      if (P.armorAbsorb <= 0) { P.armorT = 0; UI.toast("Bone Armor shattered"); }
    }
  }
  const thru = reduced - absorbed;
  P.invulnT = 0.5;
  // B-019 Ember Shroud: the plate burns whatever touches it — the retaliation
  // lands on every connected hit, even one the armor absorbs completely. The
  // guard keeps it honest: only a live monster in the roster can catch fire
  // (the cycle-6/11 lesson — never trust a damage source's shape).
  if (shroudLive && src && !src.dead && monsters.includes(src)) {
    damageMonster(src, Math.max(1, Math.round(P.level * 0.5)), { fire: true, burnDps: 3 + P.level * 0.8 });
  }
  GAME.combatHeat = 1; // B-010: being hit keeps the tension bed roaring
  if (src) P.lastHurtBy = src; // B-011: remember the blow's author for the ledger
  if (thru > 0) {
    P.hp -= thru;
    P.dmgTaken += thru; // B-117: the blow side of the "life actually lost" rule — the burn DoT's tick in updatePlayer carries the other site (one rule, both damage paths, the B-074/B-077 lesson)
    P.hitFlash = 0.3;
    GAME.hitStop = Math.max(GAME.hitStop, 0.09);
    if (src && GAME.dun && isFinite(src.x) && isFinite(src.y)) { // knockback away from the attacker
      // (B-011 hardening: a source without finite coordinates must never poison P —
      //  the cycle-6 NaN-separation lesson, applied to the hurt path)
      const kdx = P.x - src.x, kdy = P.y - src.y;
      const kd = Math.hypot(kdx, kdy) || 1;
      moveWithCollision(P, (kdx / kd) * 0.34, (kdy / kd) * 0.34, P.r, GAME.dun);
    }
    // B-098: elemental blows read in their own color — the player learns
    // "cyan means frost, yellow means shock" before reading a single tooltip
    const elemCol = elem === "fire" ? "#ff9a4d" : elem === "frost" ? "#9fd8ff" : elem === "shock" ? "#ffe14d" : "#ff4d6b";
    addText(P.x, P.y - 0.9, "-" + thru, elemCol, false);
    if (elemPart > 0) sparkBurst(P.x, P.y - 0.4, elemCol);
    AudioEngine.sfx.playerHurt();
    shakeCamera(0.42);
    bloodBurst(P.x, P.y, 10);
    UI.flashDamage();
    if (P.hp <= 0) {
      P.hp = 0;
      P.alive = false;
      GAME.onPlayerDeath({ how: "hit", src: src || P.lastHurtBy }); // B-011: the ledger learns who ended the run
    }
  }
}

// ---------- equipment ----------
function equipFromInv(i) {
  const it = P.inv[i];
  if (!it) return;
  if (it.unid) { UI.toast("Unidentified — read an Identify Scroll over it first", "#d8d2b8"); return; } // B-007
  let slot = it.slot;
  if (slot === "ring") slot = !P.equip.ringA ? "ringA" : !P.equip.ringB ? "ringB" : "ringA";
  const old = P.equip[slot];
  P.equip[slot] = it;
  P.inv.splice(i, 1);
  if (old) P.inv.push(old);
  recalcStats();
  AudioEngine.sfx.uiClick();
  UI.updateInv();
}

function unequipSlot(slot) {
  const it = P.equip[slot];
  if (!it) return;
  if (P.inv.length >= INV_MAX) { UI.toast("Inventory full"); return; }
  P.equip[slot] = null;
  P.inv.push(it);
  recalcStats();
  AudioEngine.sfx.uiClick();
  UI.updateInv();
}

function dropFromInv(i) {
  const it = P.inv[i];
  if (!it) return;
  P.inv.splice(i, 1);
  // B-084: solidity- AND reachability-aware scatter — the 1.3-tile random
  // drop had NO validation at all (B-076, cycle-58 audit; cycle-64
  // movement-cluster review reproduced it deterministically): the item could
  // land INSIDE a wall tile (sprite rendering in the geometry while the hover
  // still promises "Click to take"), and at the extreme — a sealed pocket
  // within 1.3 tiles — the walk-to-pickup click is a NO-OP (findPath [] to an
  // unreachable tile), leaving the item permanently uncollectable. Fix:
  // re-roll the angle up to 7 more times and keep the first landing that is
  // WALKABLE and REACHABLE (validated with the real findPath — no new geometry
  // code; a landing on the player's own tile is trivially reachable; drops are
  // rare, so up to 8 A* runs on a ≤3600-tile grid is noise). If every attempt
  // fails — a real geometry: the cycle-64 live probe found a 62.5%-solid
  // scatter ring where 0.625^8 of drops fail all 8 (3/200 observed) — the
  // last resort is the PLAYER'S FEET, walkable and reachable by definition,
  // so the guarantee is absolute: a dropped item is never on a solid or
  // unreachable tile. mrand is the unseeded cosmetic
  // stream and findPath consumes no RNG, so the seeded drop stream is
  // untouched; when the original landing was already good (the overwhelming
  // majority) the behavior is byte-identical. The other drop sites
  // (dropLoot/bossLoot/hoard) scatter ≤0.9 from an entity's position, and
  // moveWithCollision's corner probes keep every entity center out of wall
  // tiles (cycle-64 probe, all game radii) — dropFromInv was the only
  // site that could place an item at an arbitrary, unvalidated point.
  const dun = GAME.dun;
  const siteOk = (x, y) => {
    const tx = Math.floor(x), ty = Math.floor(y);
    if (!dun || isSolid(dun, tx, ty)) return !dun; // no dun -> HEAD behavior
    if (tx === Math.floor(P.x) && ty === Math.floor(P.y)) return true;
    return findPath(dun, Math.floor(P.x), Math.floor(P.y), tx, ty).length > 0;
  };
  let a = mrand(0, Math.PI * 2);
  let lx = clamp(P.x + Math.cos(a) * 1.3, 1, 1e9);
  let ly = clamp(P.y + Math.sin(a) * 1.3, 1, 1e9);
  if (dun && !siteOk(lx, ly)) {
    let found = false;
    for (let k = 0; k < 7; k++) {
      a = mrand(0, Math.PI * 2);
      const nx = clamp(P.x + Math.cos(a) * 1.3, 1, 1e9);
      const ny = clamp(P.y + Math.sin(a) * 1.3, 1, 1e9);
      if (siteOk(nx, ny)) { lx = nx; ly = ny; found = true; break; }
    }
    if (!found) { lx = P.x; ly = P.y; } // last resort: the feet are always valid
  }
  groundItems.push({
    x: lx, y: ly,
    kind: "item", item: it, bob: mrand(0, 6), noPickup: 0.9,
  });
  AudioEngine.sfx.uiClick(); // B-113: the drop gets audible confirmation too — a touch hold has no cursor to hover and no right-click convention to lean on; the emptied cell + the ground sprite carry the what, this carries the when (equip/unequip already speak)
  UI.updateInv();
}

// ---------- projectiles ----------
function updateProjectiles(dt, dun) {
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const b = projectiles[i];
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    if (b.fire && Math.random() < 0.7) {
      particles.push({
        x: b.x, y: b.y, vx: mrand(-0.3, 0.3), vy: mrand(-0.7, -0.1),
        life: 0.28, maxLife: 0.28, color: "#ff8a3d", size: 2.6,
      });
    }
    if (b.life <= 0 || isSolid(dun, b.x, b.y)) {
      sparkBurst(b.x, b.y, b.fire ? "#ff8a3d" : "#c9c2a6");
      projectiles.splice(i, 1);
      continue;
    }
    if (b.from === "player") {
      let spent = false;
      for (const m of monsters) {
        if (m.dead) continue;
        if (b.hitSet && b.hitSet.has(m)) continue; // B-009: pierce bolts don't re-hit
        const rr = b.r + m.r;
        if (dist2(b.x, b.y, m.x, m.y) < rr * rr) {
          damageMonster(m, b.dmg, { fire: b.fire, frost: b.frost, shock: b.shock, burnDps: 2 + P.level * 0.4, crit: b.crit });
          // B-025: arrows read silver (gold on crit); fire bolts keep their ember orange
          // B-098: frost/shock gear tints the number (crit stays king)
          // B-104: the shared hitTint rule — identical reads here by
          // construction (bolts carry fire, arrows don't; the fallback is
          // the arrow's silver / the bolt's ember), one rule with melee.
          addText(m.x, m.y - m.r - 0.35, String(b.dmg),
            hitTint(b.crit, b.fire, b.frost, b.shock, b.arrow ? "#cfe0f0" : "#ff9a4d"), !!b.crit);
          if (b.kb) { // B-025: heavy arrows shove — away from the bow
            const kd = Math.hypot(m.x - P.x, m.y - P.y) || 1;
            m.vx += ((m.x - P.x) / kd) * b.kb;
            m.vy += ((m.y - P.y) / kd) * b.kb;
          }
          if (b.drain) { // B-025 Soulbrand: 30% of the damage dealt comes back as life
            P.hp = Math.min(P.stats.maxHp, P.hp + Math.max(1, Math.round(b.dmg * b.drain)));
          }
          if (b.basic && P.stats.lifesteal > 0) {
            // B-025: the basic shot steals life like a melee swing does
            // (marked basic so Cinder Bolt's balance is untouched)
            const heal = Math.max(1, Math.round(b.dmg * P.stats.lifesteal / 100));
            P.hp = Math.min(P.stats.maxHp, P.hp + heal);
          }
          if (b.pierce > 0) {
            // B-009 Threadneedle: one bite per frame, the bolt flies on
            b.hitSet.add(m);
            b.pierce--;
            if (b.pierce <= 0) spent = true;
            break;
          }
          spent = true;
          break;
        }
      }
      if (spent) projectiles.splice(i, 1);
    } else {
      // B-016: monster arrows hit the choir too — skeletons no longer
      // phantom-tank rattler fire (projectile collision was player-only).
      let hit = false;
      if (P.alive) {
        const rr = b.r + P.r;
        if (dist2(b.x, b.y, P.x, P.y) < rr * rr) { hurtPlayer(b.dmg, b.owner, b.elem, b.ef); hit = true; } // B-011: arrows carry their archer; B-098: their element
      }
      if (!hit) {
        for (const s of minions) {
          if (s.dead) continue;
          const rr = b.r + s.r;
          if (dist2(b.x, b.y, s.x, s.y) < rr * rr) { hurtMinion(s, b.dmg); hit = true; break; }
        }
      }
      if (hit) projectiles.splice(i, 1);
    }
  }
}

// ---------- particles & floating text ----------
function bloodBurst(x, y, n) {
  for (let i = 0; i < n; i++) {
    if (particles.length > 700) return;
    const a = mrand(0, Math.PI * 2), s = mrand(0.6, 3.2);
    particles.push({
      x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.65,
      life: mrand(0.3, 0.75), maxLife: 0.75,
      color: Math.random() < 0.3 ? "#5e0f18" : "#8a1622", size: mrand(1.6, 3.6),
    });
  }
}
function burstParticles(x, y, color, n, speed) {
  for (let i = 0; i < n; i++) {
    if (particles.length > 700) return;
    const a = mrand(0, Math.PI * 2), s = mrand(speed * 0.3, speed);
    particles.push({
      x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.7,
      life: mrand(0.35, 0.8), maxLife: 0.8, color, size: mrand(1.8, 3.4),
    });
  }
}
function emberRing(x, y, n) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    particles.push({
      x, y, vx: Math.cos(a) * mrand(3, 5), vy: Math.sin(a) * mrand(2, 3.4) - 0.6,
      life: mrand(0.5, 0.9), maxLife: 0.9,
      color: Math.random() < 0.5 ? "#ff8a3d" : "#ffe14d", size: mrand(2.4, 4),
    });
  }
}
function sparkBurst(x, y, color) {
  for (let i = 0; i < 5; i++) {
    const a = mrand(0, Math.PI * 2), s = mrand(0.5, 2);
    particles.push({
      x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
      life: 0.25, maxLife: 0.25, color, size: mrand(1.2, 2.4),
    });
  }
}
function addText(x, y, str, color, crit) {
  texts.push({ x, y, str, color, crit: !!crit, life: 0.95, maxLife: 0.95 });
}
function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) { particles.splice(i, 1); continue; }
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.vx *= Math.exp(-2.4 * dt); p.vy *= Math.exp(-2.4 * dt);
  }
}
function updateTexts(dt) {
  for (let i = texts.length - 1; i >= 0; i--) {
    const t = texts[i];
    t.life -= dt;
    t.y -= 0.85 * dt;
    if (t.life <= 0) texts.splice(i, 1);
  }
}

function updateDecals(dt) {
  for (let i = bloodDecals.length - 1; i >= 0; i--) {
    bloodDecals[i].life -= dt;
    if (bloodDecals[i].life <= 0) bloodDecals.splice(i, 1);
  }
}

function updateCorpses(dt) {
  for (let i = corpses.length - 1; i >= 0; i--) {
    corpses[i].life -= dt;
    if (corpses[i].life <= 0) corpses.splice(i, 1);
  }
}

// ---------- loot drops ----------
// B-007b: gold drops as stacks — a purse landing near an existing pile merges
// into it (one pile, one amount), so a pack's worth of gold reads as a single
// hoard instead of a scatter of identical little piles.
const GOLD_MERGE_R2 = 0.81; // 0.9 tiles
function dropGoldStack(x, y, amount) {
  for (const g of groundGold) {
    if (dist2(g.x, g.y, x, y) < GOLD_MERGE_R2) {
      g.amount += amount;
      hint("merge", "Nearby gold merges into one hoard — a single pickup takes it all", "#e8c34d"); // B-024
      return g;
    }
  }
  const g = { x, y, amount, bob: rand(0, 6) };
  groundGold.push(g);
  return g;
}

function dropLoot(m) {
  if (chance(m.champion ? 1 : 0.55)) {
    // B-012b: the crueler the tier, the heavier the purse
    const amount = Math.round(randInt(3, 9) * (1 + GAME.depth * 0.35) * (m.champion ? 3 : 1) * tierOf(GAME.tier).gold);
    dropGoldStack(m.x + rand(-0.3, 0.3), m.y + rand(-0.3, 0.3), amount);
  }
  if (chance(m.champion ? 0.5 : 0.14)) {
    groundItems.push({
      x: m.x, y: m.y, kind: "potion",
      potionType: chance(0.62) ? "hp" : "mp", bob: rand(0, 6), noPickup: 0,
    });
  }
  const itemChance = m.champion ? 1 : m.type === "brute" ? 0.22 : 0.09; // B-002: champions always drop an item
  if (chance(itemChance)) {
    let rarity = null;
    // B-002: better odds · B-023: champions also favor set pieces
    if (m.champion) rarity = chance(0.32) ? "unique" : chance(0.2) ? "set" : chance(0.6) ? "rare" : "magic";
    groundItems.push({ x: m.x, y: m.y, kind: "item", item: rollItem(lootDepth(GAME.depth), rarity), bob: rand(0, 6), noPickup: 0 }); // B-037: NG+ loot
  }
  // B-007: identify scrolls — the fuel for the identify loop
  if (chance(m.champion ? 0.3 : 0.06)) {
    groundItems.push({ x: m.x + rand(-0.3, 0.3), y: m.y + rand(-0.3, 0.3), kind: "scroll", bob: rand(0, 6), noPickup: 0 });
  }
  // B-007b: runes — the socket fuel; rarer than scrolls, champions favor them
  // B-040: 0.025→0.04 normal — socket fuel must keep pace with socketed drops
  if (chance(m.champion ? 0.12 : 0.04)) {
    groundItems.push({ x: m.x + rand(-0.3, 0.3), y: m.y + rand(-0.3, 0.3), kind: "rune", rune: pick(RUNE_IDS), bob: rand(0, 6), noPickup: 0 });
  }
}

function updateGround(dt) {
  // B-097: the belt-full refusal's global throttle ages here (once per 3 s)
  if (GAME.beltFullToastT > 0) GAME.beltFullToastT -= dt;
  // B-007: a walk-to-pickup target that left the ground (or the depth) is dropped
  if (P.pickupItem && groundItems.indexOf(P.pickupItem) < 0) P.pickupItem = null;
  for (let i = groundGold.length - 1; i >= 0; i--) {
    const g = groundGold[i];
    g.bob += dt * 3;
    if (dist2(g.x, g.y, P.x, P.y) < 0.55) {
      P.gold += g.amount;
      addText(P.x, P.y - 0.95, "+" + g.amount.toLocaleString() + " gold", "#e8c34d", false);
      // B-007b: the bigger the purse, the heavier the spray of coins
      burstParticles(g.x, g.y, "#e8c34d", 3 + Math.min(9, Math.floor(g.amount / 50)), 2.2);
      AudioEngine.sfx.gold();
      groundGold.splice(i, 1);
      UI.updateTop();
    }
  }
  for (let i = groundItems.length - 1; i >= 0; i--) {
    const g = groundItems[i];
    g.bob += dt * 3;
    if (g.noPickup > 0) { g.noPickup -= dt; continue; }
    if (g.kind === "scroll") {
      // B-007: scrolls are consumables — they ride along on walk-over
      if (dist2(g.x, g.y, P.x, P.y) < 0.45) {
        P.scrolls++;
        AudioEngine.sfx.scroll();
        UI.toast("Identify Scroll", "#d8d2b8");
        UI.updateBelt();
        groundItems.splice(i, 1);
      }
      continue;
    }
    if (g.kind === "rune") {
      // B-007b: runes ride along on walk-over too — the pouch lives in the inventory
      if (dist2(g.x, g.y, P.x, P.y) < 0.45) {
        P.runes[g.rune] = (P.runes[g.rune] || 0) + 1;
        bestiaryMark("runes", g.rune); // B-029: the pouch teaches the codex what the dead have yielded
        AudioEngine.sfx.rune();
        UI.toast(RUNES[g.rune].n + " — " + RUNES[g.rune].desc, RUNES[g.rune].color);
        // B-024: the first rune is when the socket system becomes real —
        // teach the pouch -> seat path and the weapon-attunement payoff
        // (B-119: the pack key follows the pointer — "(I)" / "(BAG)")
        hint("rune", "Runes seat into identified gear — open your pack " + packOpenHint() + "; a socket in your WEAPON attunes skill variants", RUNES[g.rune].color);
        UI.updateBelt();
        groundItems.splice(i, 1);
      }
      continue;
    }
    if (g.kind === "potion") {
      // B-066: the refusal below is per-frame CONTACT, so an unthrottled toast
      // here spammed ~60/sec while the player stood on a full-belt potion.
      // B-097 (user report: "picking up an item with a full potion belt shows
      // the message multiple times"): B-066's per-potion 2 s cooldown still
      // re-spoke every 2 s while standing, and a pile of potions at the feet
      // (the King's hoard re-drops them at the rebirth entry) each spoke their
      // own. Now: ONE message per potion, ever (fullTold), AND one message per
      // 3 s globally (GAME.beltFullToastT) — lingering = a single toast, a
      // hoard pile = a single toast. fullTold gates only the MESSAGE; the
      // refusal itself (item stays, belt untouched) is unchanged, and freeing
      // a slot still lets the next walk-over take the potion.
      if (dist2(g.x, g.y, P.x, P.y) < 0.45) {
        // B-066: SHOP_POTION_CAP is the one belt-cap source of truth (the
        // magic 8 here predated the constant's use at the shop)
        if (P.potions[g.potionType] >= SHOP_POTION_CAP) {
          if (!g.fullTold) {
            g.fullTold = true;
            if (!(GAME.beltFullToastT > 0)) {
              UI.toast("Potion belt full");
              GAME.beltFullToastT = 3;
            }
          }
          continue;
        }
        P.potions[g.potionType]++;
        // B-117: found ≠ bought — the walk-over supply and the shrine's
        // gold→potion conversion (B-116's subject) count separately.
        if (g.potionType === "hp") P.potsFoundHp++; else P.potsFoundMp++;
        AudioEngine.sfx.pickup("common");
        UI.toast((g.potionType === "hp" ? "Health" : "Mana") + " potion");
        UI.updateBelt();
        groundItems.splice(i, 1);
      }
      continue;
    }
    // B-007: gear is NO LONGER auto-picked-up — it is clicked (D2-style).
    // Walking onto a walk-to-pickup target claims it on arrival.
    if (P.pickupItem === g && dist2(g.x, g.y, P.x, P.y) < PICKUP_RANGE * PICKUP_RANGE) {
      pickupGroundItem(g);
    }
  }
}

// B-007: D2-style ground-item control — click to take, or click from afar to
// walk over and claim. Gold and potions stay walk-over (consumable flow).
const PICKUP_RANGE = 1.7;

// B-079: ONE rule for "what does a click at this screen point do to ground
// gear" — shared by the click order (main.js handleInput) and the hover
// indicator (render.js drawGroundItems). The two consumers of this rule had
// diverged (the B-074/B-077 class): the hover tested a 34px radius around the
// BOBBING sprite under shake offsets with NO noPickup gate, the click tested
// 40px around the nominal position under shake-free offsets and SKIPPED
// noPickup — so a freshly dropped item (0.9 s grace; every NG+ hoard's unique
// and scrolls ride 0.4 s at the conqueror's feet) promised "Click to take"
// while the click walked, a pair of items both rang while only the nearer was
// taken, and the 34–40 px band clicked with no indicator at all. The rule:
// the nearest TAKEABLE item (kind "item", grace elapsed) within
// GROUND_CLICK_R of the cursor wins; camera offsets are the click's shake-free
// convention — the same one Input.world aims by (a shake-tracking indicator
// would flicker at the boundary and disagree with the click again).
const GROUND_CLICK_R = 40; // px, screen space — the D2-style generous radius
function groundItemUnderCursor(px, py) {
  const vox = Render.W / 2 - Render.camX, voy = Render.H / 2 - Render.camY;
  let best = null, bd = GROUND_CLICK_R * GROUND_CLICK_R;
  for (const g of groundItems) {
    if (g.kind !== "item" || g.noPickup > 0) continue;
    const gx = isoX(g.x, g.y) + vox, gy = isoY(g.x, g.y) + voy - 5;
    const ddx = gx - px, ddy = gy - py;
    const dd = ddx * ddx + ddy * ddy;
    if (dd < bd) { bd = dd; best = g; }
  }
  return best;
}

function pickupGroundItem(g) {
  const i = groundItems.indexOf(g);
  if (i < 0) return;
  if (P.inv.length >= INV_MAX) {
    if (P.pickupItem === g) P.pickupItem = null;
    UI.toast("Inventory full — item left on the ground");
    return;
  }
  groundItems.splice(i, 1);
  P.inv.push(g.item);
  if (P.pickupItem === g) P.pickupItem = null;
  AudioEngine.sfx.pickup(g.item.rarity);
  // B-040: the socket count rides the pickup toast — the drop moment is when
  // players decide what's worth keeping (user report: sockets went unseen;
  // consistent with the inventory sub-line, which already shows ◊N on unids)
  UI.toast("Picked up: " + dispName(g.item) + (g.item.sockets ? " ◊" + g.item.sockets : ""), RARITY_COLOR[g.item.rarity]);
  // B-024: first-time hints at the moment loot becomes a decision
  if (g.item.unid) hint("unid", "Unidentified gear — open your pack " + packOpenHint() + " and click it to read an Identify Scroll over it", "#d8d2b8");
  if (g.item.rarity === "set") hint("set", "A jade set piece — identify it to learn its set; wearing pieces unlocks set bonuses", RARITY_COLOR.set);
  // B-024: a pack filling up with junk is when salvage becomes relevant —
  // while the shrine still visits (depths 1 & 4), so the hint stays actionable
  if (P.inv.length >= 6 && GAME.depth <= 4) hint("salvage", "Junk piling up? The Wandering Shrine salvages unwanted gear for gold — it visits the shallow depths", "#e8c34d");
  UI.updateInv();
}

// B-029/B-107: a REVEALED set/unique teaches the codex which pieces the player
// has faced — one rule, two consumers: the identify scroll (identifyItem) and
// the Odds Peddler's identified reveal (gambleOnce). Sets mark as "setid:piece
// name", uniques by name (both match the codex keys). The mark used to live
// only inside identifyItem, so a gambled unique/set — which arrives already
// identified and never sees a scroll — never counted toward the codex.
function bestiaryReveal(it) {
  if (it.rarity === "set" && it.set) bestiaryMark("sets", it.set + ":" + it.name);
  else if (it.rarity === "unique") bestiaryMark("uniques", it.name);
}

// B-007: read an Identify Scroll over an unidentified item
function identifyItem(i) {
  const it = P.inv[i];
  if (!it || !it.unid) return;
  if (P.scrolls <= 0) {
    UI.toast("You need an Identify Scroll", "#d8d2b8");
    // B-024: the refusal is the moment to teach where scrolls come from
    hint("scrollsrc", "Identify Scrolls drop from the dead — champions and bosses carry them", "#d8d2b8");
    return;
  }
  P.scrolls--;
  it.unid = false;
  bestiaryReveal(it); // B-029: identification is the true reveal — the codex learns the piece
  AudioEngine.sfx.identify();
  burstParticles(P.x, P.y - 0.4, "#d8d2b8", 16, 2.2);
  UI.toast("Identified: " + it.name, RARITY_COLOR[it.rarity]);
  UI.updateBelt();
  UI.updateInv();
}

// B-007b: seat a held rune into an open socket on inventory gear.
// Socketing is inventory-only (no cube, no socketing worn gear — recorded
// judgment call) and permanent (no un-socket). Rune stats merge straight into
// item.stats, so recalcStats/tooltips/combat pick them up for free.
function socketRuneOnItem(i, runeId) {
  const it = P.inv[i];
  if (!it) return false;
  if (it.unid) { UI.toast("Identify it before socketing", "#d8d2b8"); return false; }
  if (!it.sockets) { UI.toast("This gear has no sockets"); return false; }
  if (it.runes.length >= it.sockets) { UI.toast("No open socket"); return false; }
  if ((P.runes[runeId] || 0) <= 0) { UI.selRune = null; return false; }
  const r = RUNES[runeId];
  P.runes[runeId]--;
  if (P.runes[runeId] <= 0) { delete P.runes[runeId]; UI.selRune = null; }
  it.runes.push(runeId);
  for (const k in r.stats) it.stats[k] = (it.stats[k] || 0) + r.stats[k];
  recalcStats();
  AudioEngine.sfx.socket();
  burstParticles(P.x, P.y - 0.4, r.color, 14, 2.0);
  UI.toast(r.n + " socketed — " + r.desc, r.color);
  UI.updateBelt();
  UI.updateInv();
  return true;
}

// ---------- player update ----------
// B-074: the ONE player-speed rule — the item-blessed base speed, frost-
// slowed to 55% while a frost champion's ring holds you (B-002). Every
// player movement consumer reads it here: the two consumers used to
// disagree — the drag-steer branch (touch B-013 / mouse B-041) was written
// without the slow rule, so drag-steering players moved at FULL speed
// inside a frost ring and the aura read as inert for them.
function playerSpeed() {
  return P.stats.spd * (P.slowT > 0 ? 0.55 : 1);
}

function followPath(dt, dun) {
  if (!P.path.length) return false;
  const wp = P.path[0];
  const tx = wp.x + 0.5, ty = wp.y + 0.5;
  const dx = tx - P.x, dy = ty - P.y;
  const d = Math.hypot(dx, dy);
  if (d < 0.2) { P.path.shift(); return P.path.length > 0; }
  const sp = playerSpeed(); // B-002/B-074: frost aura slow — the one speed rule
  const vx = (dx / d) * sp, vy = (dy / d) * sp;
  moveWithCollision(P, vx * dt, vy * dt, P.r, dun);
  P.vx = vx; P.vy = vy;
  return true;
}

function updatePlayer(dt, dun) {
  if (!P.alive) return;
  // B-018: the shrine announces itself once per run when first approached
  const sh = dun.shrine;
  if (sh && !GAME.shrineSeen && dist2(sh.x, sh.y, P.x, P.y) < 64) {
    GAME.shrineSeen = true;
    UI.toast("A Wandering Shrine glimmers — click it to trade", "#e8c34d");
  }
  // B-024: at the shrine with a junky pack — teach the salvage bench
  if (sh && P.inv.length >= 3 && dist2(sh.x, sh.y, P.x, P.y) < 64) {
    hint("salvage", "The shrine also SALVAGES unwanted gear — click it to break junk into gold", "#e8c34d");
  }
  // B-095: the peddler announces himself once per visit when first approached
  const pd = dun.peddler;
  if (pd && !GAME.peddlerSeen && dist2(pd.x, pd.y, P.x, P.y) < 64) {
    GAME.peddlerSeen = true;
    UI.toast("A hooded figure counts coins in the dark — click to gamble", "#d9a2ff");
  }
  P.attackCd = Math.max(0, P.attackCd - dt);
  P.boltCd = Math.max(0, P.boltCd - dt);
  P.novaCd = Math.max(0, P.novaCd - dt);
  P.summonCd = Math.max(0, P.summonCd - dt); // B-003
  P.armorCd = Math.max(0, P.armorCd - dt);
  P.explCd = Math.max(0, P.explCd - dt);
  P.volleyCd = Math.max(0, P.volleyCd - dt); // B-025
  P.stepCd = Math.max(0, P.stepCd - dt);
  P.impaleCd = Math.max(0, P.impaleCd - dt);
  P.armorT = Math.max(0, P.armorT - dt);
  if (P.armorT <= 0) { P.armorAbsorb = 0; P.armorVariant = null; } // B-019: the shroud fades with the plate
  P.potionCd = Math.max(0, P.potionCd - dt);
  P.invulnT = Math.max(0, P.invulnT - dt);
  P.hitFlash = Math.max(0, P.hitFlash - dt);
  P.swingT = Math.max(0, P.swingT - dt);
  // B-002: champion auras — frost slows, embers burn
  P.slowT = Math.max(0, P.slowT - dt);
  if (P.burnT > 0) {
    P.burnT -= dt;
    const burnHit = P.burnDps * dt;
    P.hp -= burnHit;
    P.dmgTaken += burnHit; // B-117: the burn side of the "life actually lost" rule (the blow site is hurtPlayer's thru branch) — burns bypass hurtPlayer, so an uncounted DoT would understate every attrition death
    if (Math.random() < dt * 7 && particles.length < 650) {
      particles.push({ x: P.x + mrand(-0.2, 0.2), y: P.y + mrand(-0.2, 0.2), vx: 0, vy: -0.8, life: 0.35, maxLife: 0.35, color: "#ff8a3d", size: 2 });
    }
    if (P.hp <= 0) {
      P.hp = 0;
      P.alive = false;
      GAME.onPlayerDeath({ how: "burn", src: P.burnBy }); // B-011: burns remember their author
      return;
    }
  }
  P.mp = Math.min(P.stats.maxMp, P.mp + dt * (1.1 + P.level * 0.12));
  // B-117: mana-floor telemetry — the lowest fraction of the pool this run
  // ever saw (sampled only while alive: updatePlayer returns early on death,
  // and the ledger freezes the value with everything else at the death frame).
  const mpFrac = P.mp / P.stats.maxMp;
  if (mpFrac < P.mpFloorPct) P.mpFloorPct = mpFrac;

  // facing: target, else mouse
  if (P.target && !P.target.dead) {
    const dx = P.target.x - P.x, dy = P.target.y - P.y;
    const d = Math.hypot(dx, dy) || 1;
    P.faceX = dx / d; P.faceY = dy / d;
  } else {
    const dx = Input.world.x - P.x, dy = Input.world.y - P.y;
    const d = Math.hypot(dx, dy) || 1;
    P.faceX = dx / d; P.faceY = dy / d;
  }

  // movement / target chase
  P.moving = false;
  // B-013: touch joystick — screen-space drag steers directly (iso-corrected)
  // B-051: ...but never behind the open automap. handleInput swallows click
  // orders while the map covers the screen (B-008); the joystick is a held
  // STATE, not a click, so it is gated here at the consumer — steering blind
  // behind the 88% opaque map (monsters still swing) contradicts that intent.
  const jm = Math.hypot(Input.joystick.x, Input.joystick.y);
  if (jm > 0.15 && !GAME.mapOpen) {
    P.path = []; P.target = null; P.pickupItem = null; P.descendOnArrival = false; P.shopWalk = false; P.peddlerWalk = false; // B-034/B-053/B-095: steering cancels the stair + shrine + peddler walks
    let wx = (Input.joystick.x / TW2 + Input.joystick.y / TH2) / 2;
    let wy = (Input.joystick.y / TH2 - Input.joystick.x / TW2) / 2;
    const wm = Math.hypot(wx, wy) || 1;
    const sp = playerSpeed() * Math.min(jm * 1.5, 1); // B-074: the frost slow reads here too — drag-steer obeys the ring
    const vx = (wx / wm) * sp, vy = (wy / wm) * sp;
    moveWithCollision(P, vx * dt, vy * dt, P.r, dun);
    P.vx = vx; P.vy = vy; P.moving = true;
  } else if (P.target && !P.target.dead) {
    const tm = P.target;
    const d = dist(P.x, P.y, tm.x, tm.y);
    // B-025: the Duskshot holds bow length instead of closing to melee —
    // she stops at arrow range and fires; farther targets still get closed
    const reach = GAME.classId === "ranger" ? ARROW_RANGE : 1.5 + tm.r;
    // B-032 (soak find): standing-and-firing requires LINE OF SIGHT — a
    // wall-shielded target inside arrow range used to deadlock her (arrows
    // plinked into the wall forever instead of closing the gap). Melee is
    // unaffected: reach there is contact distance, not projectile range.
    const canSee = GAME.classId !== "ranger" || hasLineOfSight(dun, P.x, P.y, tm.x, tm.y);
    if (d > reach || !canSee) {
      P.repathT -= dt;
      if (!P.path.length || P.repathT <= 0) {
        P.path = findPath(dun, Math.floor(P.x), Math.floor(P.y), Math.floor(tm.x), Math.floor(tm.y));
        P.repathT = 0.4;
      }
      P.moving = followPath(dt, dun);
    } else {
      P.path = [];
      P.vx = P.vy = 0;
      if (P.attackCd <= 0) {
        if (GAME.classId === "ranger") fireShot(tm.x, tm.y); // B-025
        else tryStrike(dun);
      }
    }
  } else if (P.path.length) {
    P.moving = followPath(dt, dun);
    if (!P.path.length) {
      P.vx = P.vy = 0;
      // B-018: arriving at the shrine opens its wares
      if (P.shopWalk) {
        P.shopWalk = false;
        if (sh && dist2(sh.x, sh.y, P.x, P.y) <= 2.6 * 2.6) openShop();
      }
      // B-095: arriving at the peddler opens his table
      if (P.peddlerWalk) {
        P.peddlerWalk = false;
        if (pd && dist2(pd.x, pd.y, P.x, P.y) <= 2.6 * 2.6) openGamble();
      }
    }
  } else {
    P.vx *= Math.exp(-10 * dt); P.vy *= Math.exp(-10 * dt);
  }
}

// ---------- A* pathfinding (8-dir grid — B-016) ----------
// Diagonals cost √2 and are only allowed when BOTH orthogonal flank tiles are
// open (no corner cutting), so paths hug open floor instead of boxing around
// walls. The heuristic is octile distance — consistent with these step costs.
const PATH_NEIGHBORS = [
  [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
  [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2],
];
function findPath(dun, sx, sy, tx, ty) {
  if (isSolid(dun, tx, ty)) {
    let found = false;
    for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
      if (!isSolid(dun, tx + ox, ty + oy)) { tx += ox; ty += oy; found = true; break; }
    }
    if (!found) return [];
  }
  const w = dun.w, h = dun.h;
  if (sx < 0 || sy < 0 || sx >= w || sy >= h) return [];
  const start = sy * w + sx, goal = ty * w + tx;
  if (start === goal) return [];
  const N = w * h;
  const g = new Float32Array(N).fill(Infinity);
  const f = new Float32Array(N).fill(Infinity);
  const came = new Int32Array(N).fill(-1);
  const closed = new Uint8Array(N);
  const inOpen = new Uint8Array(N);
  const open = [start];
  inOpen[start] = 1;
  g[start] = 0;
  const hFn = (i) => {
    const x = i % w, y = (i / w) | 0;
    const ax = Math.abs(x - tx), ay = Math.abs(y - ty);
    return Math.max(ax, ay) + (Math.SQRT2 - 1) * Math.min(ax, ay); // octile
  };
  f[start] = hFn(start);
  let iter = 0;
  while (open.length && iter++ < 5000) {
    let bi = 0;
    for (let i = 1; i < open.length; i++) if (f[open[i]] < f[open[bi]]) bi = i;
    const cur = open.splice(bi, 1)[0];
    inOpen[cur] = 0;
    if (cur === goal) {
      const path = [];
      let c = goal;
      let steps = 0;
      while (c !== start && c >= 0 && steps++ < 500) {
        path.push({ x: c % w, y: (c / w) | 0 });
        c = came[c];
      }
      path.reverse();
      return path;
    }
    closed[cur] = 1;
    const cx = cur % w, cy = (cur / w) | 0;
    for (const [ox, oy, cost] of PATH_NEIGHBORS) {
      const nx = cx + ox, ny = cy + oy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const ni = ny * w + nx;
      if (closed[ni] || isSolid(dun, nx, ny)) continue;
      // B-016: no corner cutting — a diagonal step needs both flanks open
      if (ox !== 0 && oy !== 0 && (isSolid(dun, cx + ox, cy) || isSolid(dun, cx, cy + oy))) continue;
      const ng = g[cur] + cost;
      if (ng < g[ni]) {
        came[ni] = cur;
        g[ni] = ng;
        f[ni] = ng + hFn(ni);
        if (!inOpen[ni]) { open.push(ni); inOpen[ni] = 1; }
      }
    }
  }
  return [];
}
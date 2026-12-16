"use strict";
/* ============================================================
   EMBERFALL — main: game states, loop, input, run lifecycle
   ============================================================ */

// B-029 audit guard: a tampered or corrupt best* value used to read as NaN
// and stick forever (5 > NaN is false — no record could ever beat it again,
// and the menu printed "NaN"). Non-finite or negative values fall to 0.
// B-108: the read itself rides storeGet — a blocked store degrades to 0
// instead of killing the boot (the GAME literal below is module-eval code).
function storeNum(k) { const v = +storeGet(k); return Number.isFinite(v) && v >= 0 ? v : 0; }

const GAME = {
  state: "menu", // menu | playing | inv | paused | shop | dead | victory (B-018 added shop; the comment was stale)
  seed: 0, depth: 1, runTime: 0,
  mode: "random", // B-012: run mode — "random" (entropy seed) or "daily" (the day's fixed seed)
  // B-012b: difficulty tier — persisted, validated against the unlock flags
  // on load (a stale flag can never resurrect a locked tier)
  tier: (() => { const t = storeGet("emberfall.tier"); return t && tierUnlocked(t) ? t : "normal"; })(),
  clears: 0, crowns: 0, // B-037: NG+ counters — Kings felled / Crowns reforged this run
  classId: (() => { const c = storeGet("emberfall.class"); return c && CLASSES[c] ? c : "ember"; })(), // B-003/B-025: any class in the table
  warded: false, wardToastT: 0, // B-005: boss depths ward the stair until the warden falls
  beltFullToastT: 0, // B-097: global throttle — the belt-full refusal speaks once per 3 s across all potions
  mapOpen: false, mapOpenT: 0, // B-008: Tab automap (corner minimap is always on)
  combatHeat: 0, // B-010: recent-bloodshed heat (0..1), decays ~3 s — feeds the combat audio bed
  shrineSeen: false, // B-018: the shrine's greeting has fired this run
  peddlerSeen: false, // B-095: the peddler's greeting has fired this visit
  gamblePity: 0, gambleFinds: [], // B-095: dry-streak pity + recent finds (panel display)
  lastRunRec: null, // B-011: the ledger record for the run that just ended
  dun: null,
  fade: null, // {phase:"out"|"in", t, to}
  pendingHoard: null, // B-047: the King's hoard, stashed at his fall and re-dropped at the promotion rebirth entry
  hitStop: 0, // freeze-frame timer for combat impact
  best: {
    depth: storeNum("emberfall.bestDepth"),
    gold: storeNum("emberfall.bestGold"),
    runs: storeNum("emberfall.runs"),
    kings: storeNum("emberfall.kings"), // B-005: Ashen Kings felled
  },
  onPlayerDeath(cause) {
    GAME.state = "dead";
    GAME.mapOpen = false; // B-008: no maps over the death screen
    // B-085: death ABORTS the depth transition. The fade block in frame() runs
    // in ANY state, so a blow (or a burn tick) landing during the 0.385 s
    // fade-out used to let loadDepth(depth+1) fire on a DEAD player: the death
    // screen (shown 1 s later, reading the live GAME.depth) reported the floor
    // they were faded TO instead of the one they died on, the stairs sfx +
    // DEPTH banner played under the death overlay, the corpse was teleported to
    // the new floor's entry, and on a promotion the King's hoard re-dropped at
    // the corpse's feet (lost to the next newRun's ground wipe). Death is the
    // run's terminator, not a pause: the transition dies with the player
    // (quitToMenu's cancel + un-darken pattern).
    if (GAME.fade) { GAME.fade = null; UI.el.fade.style.opacity = 0; }
    AudioEngine.sfx.death();
    AudioEngine.stopAmbient();
    burstParticles(P.x, P.y, "#ff4d6b", 60, 4);
    emberRing(P.x, P.y, 20);
    shakeCamera(0.9);
    const depthRec = GAME.depth > GAME.best.depth;
    const goldRec = P.gold > GAME.best.gold;
    if (depthRec) { GAME.best.depth = GAME.depth; storeSet("emberfall.bestDepth", String(GAME.best.depth)); }
    if (goldRec) { GAME.best.gold = P.gold; storeSet("emberfall.bestGold", String(P.gold)); }
    // B-011: the ledger learns how the run ended — death is informative
    GAME.lastRunRec = logRunEnd("death", cause || { how: "unknown", src: P.lastHurtBy });
    setTimeout(() => UI.showDeath(depthRec || goldRec, GAME.lastRunRec), 1000);
  },
  // B-005/B-037: UNREACHABLE since B-037 — the King's fall promotes the run
  // (promoteDifficulty) instead of ending it. Kept for a future true-ending.
  onVictory() {
    GAME.state = "victory";
    GAME.mapOpen = false; // B-008
    AudioEngine.sfx.victory();
    AudioEngine.stopAmbient();
    GAME.best.kings++;
    storeSet("emberfall.kings", String(GAME.best.kings));
    const depthRec = GAME.depth > GAME.best.depth;
    const goldRec = P.gold > GAME.best.gold;
    if (depthRec) { GAME.best.depth = GAME.depth; storeSet("emberfall.bestDepth", String(GAME.best.depth)); }
    if (goldRec) { GAME.best.gold = P.gold; storeSet("emberfall.bestGold", String(P.gold)); }
    GAME.lastRunRec = logRunEnd("victory", { how: "victory", src: null }); // B-011
    setTimeout(() => UI.showVictory(depthRec || goldRec, GAME.lastRunRec), 1400);
  },
};

// ---------- run lifecycle ----------
function newRun(classId, mode) {
  if (classId) GAME.classId = classId; // B-003: class picked on the menu
  storeSet("emberfall.class", GAME.classId);
  // B-012: a daily run carries the day's fixed seed — the same dungeon for
  // every run started today (pure function of the UTC date); random runs
  // keep the old entropy seed.
  GAME.mode = mode === "daily" ? "daily" : "random";
  GAME.seed = GAME.mode === "daily"
    ? todayDailySeed()
    : (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
  GAME.depth = 1;
  GAME.runTime = 0;
  GAME.clears = 0; GAME.crowns = 0; // B-037: NG+ counters start fresh with every run
  P.level = 1; P.xp = 0; P.xpNeed = XP_BASE; // B-122: the curve's base is the one rule
  P.gold = 0; P.kills = 0;
  P.potsDrunkHp = P.potsDrunkMp = P.potsFoundHp = P.potsFoundMp = 0; // B-117: the attrition counters start clean
  P.potsBoughtHp = P.potsBoughtMp = P.dmgTaken = 0; P.mpFloorPct = 1; // B-117: clean-slate contract (the B-087 lesson — newRun resets every per-run field)
  P.potions = { hp: 3, mp: 2 };
  P.potionCd = 0;
  P.scrolls = 2; // B-007: two scrolls to open with — the identify loop must be teachable
  P.runes = {}; // B-007b: the rune pouch starts empty
  variantSeen = {}; // B-009: attunement toasts start fresh with the run
  setSeen = {}; // B-023: set-bond toasts start fresh with the run
  hintSeen = {}; // B-024: first-run hints start fresh with the run
  P.pickupItem = null; // B-007
  P.equip = starterGear(GAME.classId);
  P.inv = [];
  recalcStats();
  P.hp = P.stats.maxHp;
  P.mp = P.stats.maxMp;
  P.alive = true;
  P.target = null; P.path = [];
  P.attackCd = P.attackCdMax = P.boltCd = P.novaCd = 0; // B-087: attackCdMax rides its sibling — newRun resets every per-run field, the B-055 overlay field was the omission (invisible today: it is paired with attackCd=0 and the sweep only draws while cd > 0, but the clean-slate contract is the contract)
  P.summonCd = P.armorCd = P.explCd = 0; // B-003
  P.volleyCd = P.stepCd = P.impaleCd = 0; // B-025
  P.armorT = 0; P.armorAbsorb = 0; P.armorVariant = null; // B-019
  P.burnT = 0; P.burnDps = 0; P.slowT = 0; // B-002
  P.invulnT = 0; P.hitFlash = 0; // B-075: the death screen stops updatePlayer, so the fatal blow's
  // i-frames (0.5 s, set on the killing frame) and hitFlash FREEZE there — without this reset
  // they ride into the next run: a fresh run started with up to 0.5 s of spawn invulnerability.
  P.lastHurtBy = null; P.burnBy = null; P.shopWalk = false; P.peddlerWalk = false; // B-011/B-018/B-095
  P.descendOnArrival = false; // B-034: a fresh run starts at the entry, not on a stair order
  GAME.shrineSeen = false; GAME.lastRunRec = null; // B-011/B-018
  GAME.peddlerSeen = false; GAME.gamblePity = 0; GAME.gambleFinds = []; // B-095
  GAME.pendingHoard = null; // B-047: hygiene — a hoard stashed mid-promotion can never leak into a fresh run
  projectiles = []; particles = []; texts = []; groundItems = []; groundGold = [];
  bloodDecals = [];
  corpses = [];
  bossZones = []; // B-005
  minions = []; // B-003: the choir starts empty
  GAME.hitStop = 0;
  GAME.warded = false; GAME.wardToastT = 0; // B-005
  GAME.mapOpen = false; GAME.mapOpenT = 0; // B-008
  GAME.combatHeat = 0; // B-010
  GAME.best.runs++;
  storeSet("emberfall.runs", String(GAME.best.runs));
  loadDepth(1);
  GAME.state = "playing";
  UI.showScreen("none");
  UI.buildSkillbar(); // B-003: skill bar matches the chosen class
  UI.updateTop();
  UI.updateBelt();
  UI.updateBest();
  // B-026: the tier's one-line lesson fires as the run starts — the menu
  // row only names the tiers; this says what the chosen one DOES, at the
  // moment its multipliers start biting. (Judgment: a menu toast would
  // fire before newRun resets hintSeen and sit under the menu overlay;
  // run start is the relevance moment and fits the once-per-run model.)
  if (GAME.tier !== "normal") {
    const t = TIERS[GAME.tier];
    hint("tier", t.n + " descent — " + t.desc + " — crueler, and richer", "#ff8a3d");
  }
}

function loadDepth(d) {
  // B-101: the transition closes any NPC panel that opened during its window.
  // openShop/openGamble only guard state === "playing", and the fade block runs
  // in ANY state (the B-085 window), so a click landing inside the 0.385 s
  // fade-out — or a soak-bot NPC order in the same window — used to let
  // loadDepth fire with the shop/gamble state open: the panel then carried onto
  // the new floor and read against the new depth's context (the gamble panel's
  // cost line is depth-priced, so a stale open is also a stale-price surface).
  // The quitToMenu pattern: the transition owns the moment, and the panels
  // close through their own close funnels (state-guarded, so the other call is
  // a no-op; their uiClick sits under the stairs sfx — judgment recorded).
  if (GAME.state === "shop" || GAME.state === "gamble") {
    closeShop();
    closeGamble();
  }
  GAME.depth = d;
  GAME.dun = generateDungeon(d, GAME.seed);
  // B-018/B-021: the Wandering Shrine wanders — it waits at the threshold
  // (depth 1) and returns on the fourth depth, before the first warden, so
  // run-earned gold and unwanted gear always have somewhere to go. There is
  // no stair up, and gold resets each run: a merchant that only ever visits
  // the entry would strand both (salvage would be provably unusable).
  // Deterministic (seeded): 2.5–11 tiles from the entry, clear of the stair.
  GAME.dun.shrine = null;
  if (d === 1 || d === 4) {
    const e = GAME.dun.entry;
    const cands = [];
    for (const idx of GAME.dun.floorTiles) {
      const x = (idx % GAME.dun.w) + 0.5, y = Math.floor(idx / GAME.dun.w) + 0.5;
      const de = dist2(x, y, e.x + 0.5, e.y + 0.5);
      if (de < 6.25 || de > 121) continue; // 2.5..11 tiles from the entry
      if (dist2(x, y, GAME.dun.stairs.x + 0.5, GAME.dun.stairs.y + 0.5) < 9) continue;
      cands.push({ x, y });
    }
    if (cands.length) GAME.dun.shrine = pick(cands);
    // B-021: a returning shrine re-announces itself on the new depth
    if (GAME.dun.shrine && d > 1) GAME.shrineSeen = false;
  }
  // B-095: the Odds Peddler wanders a different beat than the shrine —
  // depths 2 & 6 (found, not fished for). Same placement rules: 2.5-11
  // tiles from the entry, clear of the stair. Re-announces each visit.
  GAME.dun.peddler = null;
  if (d === 2 || d === 6) {
    const e = GAME.dun.entry;
    const cands = [];
    for (const idx of GAME.dun.floorTiles) {
      const x = (idx % GAME.dun.w) + 0.5, y = Math.floor(idx / GAME.dun.w) + 0.5;
      const de = dist2(x, y, e.x + 0.5, e.y + 0.5);
      if (de < 6.25 || de > 121) continue; // 2.5..11 tiles from the entry
      if (dist2(x, y, GAME.dun.stairs.x + 0.5, GAME.dun.stairs.y + 0.5) < 9) continue;
      cands.push({ x, y });
    }
    if (cands.length) GAME.dun.peddler = pick(cands);
    if (GAME.dun.peddler) GAME.peddlerSeen = false;
  }
  AudioEngine.setZone(zoneIndex(d)); // B-006: the ambient drone shifts with the biome
  spawnMonsters(GAME.dun, d);
  // B-005: boss depths — the warden stands upon the stair and the stair is
  // warded until it falls. The King's depth is the run's win condition.
  GAME.warded = false;
  GAME.wardToastT = 0;
  if (BOSS_DEPTH[d]) {
    spawnBoss(GAME.dun, BOSS_DEPTH[d], d);
    GAME.warded = true;
    // B-026: arrival on a warden floor is the moment the seal becomes
    // relevant — teach it before the player ever steps on the stair (the
    // stair toast stays as the in-place confirmation). Once per run.
    hint("warden", "A warden rules this floor — the stair stays sealed until it falls", "#b8ffb0");
  }
  P.x = GAME.dun.entry.x + 0.5;
  P.y = GAME.dun.entry.y + 0.5;
  P.vx = P.vy = 0;
  P.path = []; P.target = null;
  P.pickupItem = null; // B-007: the choir descends; so does the loot order — reset
  P.burnT = 0; P.burnDps = 0; P.slowT = 0; // B-002: fresh depth, clean slate
  P.invulnT = 0; P.hitFlash = 0; // B-075: clean slate — descending mid-i-frame no longer carries the frames onto the new floor
  P.lastHurtBy = null; P.burnBy = null; P.shopWalk = false; P.peddlerWalk = false; // B-011/B-018/B-095
  P.descendOnArrival = false; // B-034: every floor's stair waits for a click
  GAME.combatHeat = 0; // B-010: tension resets with the floor
  // B-003: the choir descends with you — reposition minions around the entry
  for (const s of minions) {
    const a = mrand(0, TAU);
    s.x = P.x + Math.cos(a) * mrand(0.6, 1.2);
    s.y = P.y + Math.sin(a) * mrand(0.6, 1.2);
    if (isSolid(GAME.dun, s.x, s.y)) { s.x = P.x; s.y = P.y; }
    s.vx = s.vy = 0; s.path = null; s.target = null;
    retuneMinion(s); // B-038: the choir descends — and hardens with the depth/tier
    burstParticles(s.x, s.y, "#d8d2b8", 8, 1.6);
  }
  projectiles = []; groundItems = []; groundGold = [];
  particles = []; texts = []; bloodDecals = [];
  corpses = [];
  bossZones = []; // B-005
  // B-047: the King's hoard rides the promotion — re-drop it here, at the
  // rebirth entry, at the conqueror's feet. (bossLoot stashes the FULL warden
  // hoard at the King's fall: promotion fades to this floor ~0.4 s later and
  // the ground wipe above would otherwise destroy it uncollectable — the
  // unique's 0.4 s noPickup outlasted the fade, and the 0.35 s hit-stop froze
  // pickup entirely. Gold/consumables/runes ride walk-over and claim on the
  // first frames; the gear waits for a click, take-me ring and all.) Only a
  // promotion sets pendingHoard — every other loadDepth sees null and is
  // untouched.
  if (GAME.pendingHoard) {
    const hoard = GAME.pendingHoard;
    GAME.pendingHoard = null;
    for (const s of hoard.specs) {
      if (s.kind === "gold") { dropGoldStack(P.x, P.y, s.amount); continue; }
      groundItems.push({ x: P.x, y: P.y, bob: rand(0, 6), ...s });
    }
    UI.toast("The King's hoard marches with you — claim it", "#e8c34d");
  }
  Render.camX = isoX(P.x, P.y);
  Render.camY = isoY(P.x, P.y) - 24;
  updateExplored(GAME.dun, P.x, P.y);
  UI.banner("DEPTH " + d + " — " + zoneName(d), 1900);
  AudioEngine.sfx.stairs();
  UI.updateTop();
}

function descend() {
  if (GAME.fade) return;
  GAME.fade = { phase: "out", t: 0, to: GAME.depth + 1 };
}

// B-034/B-005: the one door through the stair — the warden's ward seals it
// until the warden falls (toast throttled); otherwise descend.
function tryDescend() {
  if (GAME.warded) {
    if (GAME.wardToastT <= 0) {
      UI.toast("A ward seals the stair — slay the warden upon it", "#b8ffb0");
      GAME.wardToastT = 3;
    }
    return;
  }
  descend();
}

function quitToMenu() {
  GAME.state = "menu";
  GAME.dun = null;
  GAME.fade = null;
  UI.el.fade.style.opacity = 0;
  UI.showScreen("menu");
  UI.hideTooltip();
  AudioEngine.stopAmbient();
  AudioEngine.sfx.uiClick();
}

function resumeGame() {
  if (GAME.state === "paused") {
    GAME.state = "playing";
    UI.showScreen("none");
    AudioEngine.sfx.uiClick();
  }
}

function pauseGame() {
  if (GAME.state === "playing") {
    GAME.state = "paused";
    UI.showScreen("pause");
    AudioEngine.sfx.uiClick();
  }
}

// ---------- input ----------
function clickWorld(px, py) {
  const ox = Render.W / 2 - Render.camX, oy = Render.H / 2 - Render.camY;
  return screenToTile(px - ox, py - oy);
}

// B-013: nearest walkable tile to (x,y) within maxR Chebyshev rings —
// clicking a wall/void now walks you to the closest reachable floor.
function nearestWalkable(dun, x, y, maxR) {
  for (let r = 0; r <= maxR; r++) {
    let best = null, bd = 1e9;
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const tx = x + dx, ty = y + dy;
      if (tx < 1 || ty < 1 || tx >= dun.w - 1 || ty >= dun.h - 1) continue;
      if (isSolid(dun, tx, ty)) continue;
      const d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = { x: tx, y: ty }; }
    }
    if (best) return best;
  }
  return null;
}

// B-013 mobile: tap-cast helpers — skill buttons carry no keyboard on touch
function castBoltAuto() {
  if (P.target && !P.target.dead) { castBolt(P.target.x, P.target.y); return; }
  let best = null, bd = 100; // 10 tiles
  for (const m of monsters) {
    if (m.dead) continue;
    const d = dist2(m.x, m.y, P.x, P.y);
    if (d < bd && hasLineOfSight(GAME.dun, P.x, P.y, m.x, m.y)) { bd = d; best = m; }
  }
  if (best) castBolt(best.x, best.y);
  else castBolt(P.x + P.faceX * 6, P.y + P.faceY * 6);
}
function castSummonAuto() {
  let best = null, bd = 64;
  for (const m of monsters) {
    if (m.dead) continue;
    const d = dist2(m.x, m.y, P.x, P.y);
    if (d < bd) { bd = d; best = m; }
  }
  if (best) castSummon(best.x, best.y);
  else castSummon(P.x + P.faceX * 3, P.y + P.faceY * 3);
}
function mobileStrike() {
  if (P.target && !P.target.dead && dist(P.x, P.y, P.target.x, P.target.y) <= 1.5 + P.target.r + 0.3) {
    tryStrike(GAME.dun);
    return;
  }
  let best = null, bd = 36; // 6 tiles — close the gap, swing on arrival
  for (const m of monsters) {
    if (m.dead) continue;
    const d = dist2(m.x, m.y, P.x, P.y);
    if (d < bd) { bd = d; best = m; }
  }
  if (best) { P.target = best; P.path = []; P.pickupItem = null; }
}
// B-025: nearest visible monster within maxD2 (the castBoltAuto contract,
// shared by the Duskshot's tap-cast helpers)
function nearestVisible(maxD2) {
  let best = null, bd = maxD2;
  for (const m of monsters) {
    if (m.dead) continue;
    const d = dist2(m.x, m.y, P.x, P.y);
    if (d < bd && hasLineOfSight(GAME.dun, P.x, P.y, m.x, m.y)) { bd = d; best = m; }
  }
  return best;
}
function castVolleyAuto() {
  const best = nearestVisible(100); // 10 tiles
  if (best) castVolley(best.x, best.y);
  else castVolley(P.x + P.faceX * 6, P.y + P.faceY * 6);
}
function castImpaleAuto() {
  const best = nearestVisible(100);
  if (best) castImpale(best.x, best.y);
  else castImpale(P.x + P.faceX * 6, P.y + P.faceY * 6);
}
function mobileShot() {
  // B-025: tap sets the target (sustained fire while in bow range) and
  // looses one arrow now if the string is free
  const best = nearestVisible(100);
  if (best) { P.target = best; P.path = []; P.pickupItem = null; }
  fireShot(best ? best.x : P.x + P.faceX * 6, best ? best.y : P.y + P.faceY * 6);
}
function mobileCastSkill(id) {
  if (GAME.state !== "playing") return;
  if (GAME.classId === "bone") {
    if (id === "rend") mobileStrike();
    else if (id === "summon") castSummonAuto();
    else if (id === "armor") castBoneArmor();
    else if (id === "explosion") castCorpseExplosion();
  } else if (GAME.classId === "ranger") { // B-025
    if (id === "shot") mobileShot();
    else if (id === "volley") castVolleyAuto();
    else if (id === "windstep") castWindstep();
    else if (id === "impale") castImpaleAuto();
  } else {
    if (id === "strike") mobileStrike();
    else if (id === "bolt") castBoltAuto();
    else if (id === "nova") castNova();
  }
}

function handleInput() {
  const k = Input.keys;
  // B-008: while the automap covers the screen, move/attack orders are
  // swallowed — but belt potions still work (no screen target needed)
  if (GAME.mapOpen) {
    Input.leftClick = null; Input.rightClick = null;
    if (k.Digit1) { k.Digit1 = false; drinkPotion("hp"); }
    if (k.Digit2) { k.Digit2 = false; drinkPotion("mp"); }
    return;
  }
  if (Input.leftClick) {
    // B-114: the monster hit-test runs FIRST — a monster under the cursor owns
    // the click (D2's entity priority: monster > NPC fixture > move). The NPC
    // branches below yield to it, so fighting beside the shrine/peddler no
    // longer opens the panel instead of attacking (the playtest's steal case,
    // recorded 2026-12-15). "An NPC click is never a MOVE order" (B-053) is
    // untouched: with no monster under the cursor the NPC branch still owns
    // the click, and the attack branch it cedes to cancels every walk.
    // screen-space hit test: nearest monster within 52px of the click (D2-style generous radius)
    const ox = Render.W / 2 - Render.camX, oy = Render.H / 2 - Render.camY;
    let bestM = null, bestD = 52 * 52;
    for (const m of monsters) {
      if (m.dead) continue;
      const mx = isoX(m.x, m.y) + ox, my = isoY(m.x, m.y) + oy - 10;
      const ddx = mx - Input.leftClick.px, ddy = my - Input.leftClick.py;
      const dd = ddx * ddx + ddy * ddy;
      if (dd < bestD) { bestD = dd; bestM = m; }
    }
    // B-018: the shrine trades like a D2 vendor — a click on it in reach opens
    // the wares; a far click walks over and opens them on arrival. Hit-tested
    // before ground loot so a click on the shrine is never a move order.
    // B-114: ...but never over a monster under the cursor (the steal case).
    const sh = GAME.dun.shrine;
    if (sh && !bestM) {
      const vox = Render.W / 2 - Render.camX, voy = Render.H / 2 - Render.camY;
      const sx = isoX(sh.x, sh.y) + vox, sy = isoY(sh.x, sh.y) + voy - 16;
      const ddx = sx - Input.leftClick.px, ddy = sy - Input.leftClick.py;
      if (ddx * ddx + ddy * ddy < 46 * 46) {
        Input.leftClick = null;
        if (dist2(sh.x, sh.y, P.x, P.y) <= 2.6 * 2.6) { openShop(); return; }
        P.target = null; P.pickupItem = null; P.descendOnArrival = false; P.shopWalk = false; // B-034/B-053
        const path = findPath(GAME.dun, Math.floor(P.x), Math.floor(P.y), Math.floor(sh.x), Math.floor(sh.y));
        if (path.length) { P.path = path; P.shopWalk = true; }
        return;
      }
    }
    // B-095: the Odds Peddler — same click contract as the shrine (46px
    // screen radius; walk-to when out of reach; act-at-once when on top of him)
    // B-114: ...and likewise never over a monster under the cursor.
    const pd = GAME.dun.peddler;
    if (pd && !bestM) {
      const vox = Render.W / 2 - Render.camX, voy = Render.H / 2 - Render.camY;
      const plx = isoX(pd.x, pd.y) + vox, pdy = isoY(pd.x, pd.y) + voy - 16;
      const ddx = plx - Input.leftClick.px, ddy = pdy - Input.leftClick.py;
      if (ddx * ddx + ddy * ddy < 46 * 46) {
        Input.leftClick = null;
        if (dist2(pd.x, pd.y, P.x, P.y) <= 2.6 * 2.6) { openGamble(); return; }
        P.target = null; P.pickupItem = null; P.descendOnArrival = false;
        P.shopWalk = false; P.peddlerWalk = false; // B-053/B-095: replace any NPC walk
        const path = findPath(GAME.dun, Math.floor(P.x), Math.floor(P.y), Math.floor(pd.x), Math.floor(pd.y));
        if (path.length) { P.path = path; P.peddlerWalk = true; }
        return;
      }
    }
    // B-007: ground gear is click-pickup (D2-style) — hit-test items first,
    // so a click on loot never doubles as a move/attack order
    // B-079: the hit-test is the shared groundItemUnderCursor rule — the hover
    // indicator (render.js) reads the SAME function, so the take-me ring and
    // the "Click to take" promise can never again disagree with the click.
    const bestG = groundItemUnderCursor(Input.leftClick.px, Input.leftClick.py);
    if (bestG) {
      if (dist2(bestG.x, bestG.y, P.x, P.y) <= PICKUP_RANGE * PICKUP_RANGE) {
        pickupGroundItem(bestG); // in reach — take it now
      } else {
        // out of reach — walk over and claim it on arrival
        P.target = null;
        P.descendOnArrival = false; // B-034: a new path order replaces the stair walk
        P.shopWalk = false; P.peddlerWalk = false; // B-053/B-095: ...and the shrine/peddler walks
        const path = findPath(GAME.dun, Math.floor(P.x), Math.floor(P.y), Math.floor(bestG.x), Math.floor(bestG.y));
        if (path.length) { P.pickupItem = bestG; P.path = path; }
        else if (dist2(bestG.x, bestG.y, P.x, P.y) <= PICKUP_RANGE * PICKUP_RANGE) pickupGroundItem(bestG);
      }
      Input.leftClick = null;
      return;
    }
    // B-114: bestM was computed at the top of the block — the click priority
    // now reads: a monster under the cursor cedes the NPC branches; the loot
    // branch (B-007) and the attack branch keep their recorded order.
    const w = clickWorld(Input.leftClick.px, Input.leftClick.py);
    if (bestM) {
      P.target = bestM;
      P.path = [];
      P.pickupItem = null; // B-007: a new order cancels any walk-to-pickup
      P.descendOnArrival = false; // B-034: ...and any walk-to-stair
      P.shopWalk = false; P.peddlerWalk = false; // B-053/B-095: ...and any walk-to-shrine/peddler
    } else if (GAME.dun && tileTypeAt(GAME.dun, Math.floor(w.x), Math.floor(w.y)) === T.STAIRS_DOWN) {
      // B-034: the stair is a CLICK order now — walk over and descend on
      // arrival; standing on it while already there acts at once.
      P.target = null;
      P.pickupItem = null;
      P.descendOnArrival = false;
      P.shopWalk = false; P.peddlerWalk = false; // B-053/B-095: a stair order replaces the NPC walks
      if (tileTypeAt(GAME.dun, Math.floor(P.x), Math.floor(P.y)) === T.STAIRS_DOWN) {
        tryDescend();
      } else {
        const spath = findPath(GAME.dun, Math.floor(P.x), Math.floor(P.y), Math.floor(w.x), Math.floor(w.y));
        if (spath.length) { P.path = spath; P.descendOnArrival = true; }
      }
    } else if (GAME.dun) {
      // B-013: wall/void clicks walk you to the nearest reachable floor tile
      // near the click — clicking scenery is a move order now, not a dead click.
      P.target = null;
      P.pickupItem = null; // B-007
      P.descendOnArrival = false; // B-034: a plain move order replaces the stair walk
      P.shopWalk = false; P.peddlerWalk = false; // B-053/B-095: ...and the shrine/peddler walk
      let dest = { x: Math.floor(w.x), y: Math.floor(w.y) };
      if (isSolid(GAME.dun, dest.x, dest.y)) {
        const near = nearestWalkable(GAME.dun, dest.x, dest.y, 8);
        if (near) dest = near; else dest = null;
      }
      if (dest) P.path = findPath(GAME.dun, Math.floor(P.x), Math.floor(P.y), dest.x, dest.y);
    }
    Input.leftClick = null;
  }
  if (Input.rightClick) {
    const w = clickWorld(Input.rightClick.px, Input.rightClick.py);
    if (GAME.classId === "bone") castSummon(w.x, w.y); // B-003
    else if (GAME.classId === "ranger") castVolley(w.x, w.y); // B-025
    else castBolt(w.x, w.y);
    Input.rightClick = null;
  }
  if (k.KeyQ) {
    k.KeyQ = false;
    if (GAME.classId === "bone") castSummon(Input.world.x, Input.world.y);
    else if (GAME.classId === "ranger") castVolley(Input.world.x, Input.world.y); // B-025
    else castBolt(Input.world.x, Input.world.y);
  }
  if (k.KeyW) {
    k.KeyW = false;
    if (GAME.classId === "bone") castBoneArmor(); // B-003
    else if (GAME.classId === "ranger") castWindstep(); // B-025
    else castNova();
  }
  if (k.KeyE) {
    k.KeyE = false;
    if (GAME.classId === "bone") castCorpseExplosion(); // B-003
    else if (GAME.classId === "ranger") castImpale(Input.world.x, Input.world.y); // B-025
  }
  if (k.Digit1) { k.Digit1 = false; drinkPotion("hp"); }
  if (k.Digit2) { k.Digit2 = false; drinkPotion("mp"); }
}

// keys that must work outside the "playing" state (inventory, pause, mute)
function handleGlobalKeys() {
  const k = Input.keys;
  // B-028: the codex owns the screen while open — Esc/P closes it (back to
  // the pause screen, the run stays frozen), M still mutes, everything else
  // (I/Tab/skills) is swallowed so nothing opens behind the overlay
  if (codexIsOpen()) {
    if (k.KeyM) { k.KeyM = false; AudioEngine.toggleMute(); UI.syncMute(); } // B-070: the indicator follows the M key too
    if (k.Escape || k.KeyP) { k.Escape = false; k.KeyP = false; closeCodex(); }
    k.KeyI = k.Tab = false;
    return;
  }
  // B-018: the shop panel owns the screen — I/esc/P/Tab all close it
  // B-095: ...and so does the peddler's table (same frozen-state contract)
  if (GAME.state === "shop" || GAME.state === "gamble") {
    // B-086: M mutes here too — the HUD (and its mute button) stays visible in
    // the shop (showScreen), and B-070's rule is that EVERY mute path syncs the
    // indicator. Before, the shop branch never consumed KeyM: the flag sat in
    // Input.keys and fired the moment the shop closed — a queued action, the
    // B-050 class — so muting in the shop silently mutated the next state.
    if (k.KeyM) { k.KeyM = false; AudioEngine.toggleMute(); UI.syncMute(); }
    if (k.KeyI || k.Escape || k.KeyP || k.Tab) {
      k.KeyI = k.Escape = k.KeyP = k.Tab = false;
      if (GAME.state === "shop") closeShop(); else closeGamble();
    }
    return;
  }
  if (k.Tab) { k.Tab = false; toggleMap(); } // B-008: automap toggle
  if (k.KeyM) { k.KeyM = false; AudioEngine.toggleMute(); UI.syncMute(); } // B-070: the indicator follows the M key too
  if (k.KeyI) {
    k.KeyI = false;
    if (GAME.state === "inv") toggleInventory(false);
    else toggleInventory(true);
  }
  if (k.Escape || k.KeyP) {
    k.Escape = false; k.KeyP = false;
    if (GAME.state === "playing") pauseGame();
    else if (GAME.state === "paused") resumeGame();
    else if (GAME.state === "inv") toggleInventory(false);
  }
}

// ---------- main loop ----------
// B-010: combat intensity 0..1 — awake monsters within earshot of the player
// plus recent bloodshed (GAME.combatHeat). Drives the tension bed under the
// biome drone: quiet depths stay quiet, a waking pack swells the dread.
function computeCombatIntensity() {
  if (!P.alive || !GAME.dun) return 0;
  let threat = 0;
  for (const m of monsters) {
    if (m.dead || m.state === "idle") continue;
    if (dist2(m.x, m.y, P.x, P.y) < 196) threat += m.boss ? 2.5 : 1; // 14-tile earshot; bosses loom louder
  }
  let v = Math.min(1, threat / 5);
  if (GAME.combatHeat > v) v = Math.min(1, GAME.combatHeat);
  return v;
}
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.05) dt = 0.05;
  if (dt < 0) dt = 0; // B-032: clock-jump insurance (synthetic clocks / handoffs) — a negative dt would run the world backwards for one frame

  // B-050: a click only means something in the playing state. The inventory
  // and shop panels leave the canvas exposed around them, so a click landed
  // there used to stay queued (handleInput never ran) and fire as an order
  // the moment the state returned — an unexpected walk, or worse, a stair
  // descent clicked behind a panel. Discard every frame it cannot be
  // consumed. (Hit-stop is NOT a different state — its short click buffer
  // is intended; the open automap's swallow stays in handleInput.)
  if (GAME.state !== "playing") { Input.leftClick = null; Input.rightClick = null; }

  const c = Render.ctx;

  if (GAME.state === "menu") {
    renderMenuBg(c, dt);
    return;
  }
  if (!GAME.dun) return;

  if (GAME.state === "playing" || GAME.state === "inv" || GAME.state === "paused" || GAME.state === "shop" || GAME.state === "gamble") handleGlobalKeys(); // B-018/B-095: shop and the peddler's table are frozen states too

  if (GAME.state === "playing") {
    if (GAME.hitStop > 0) {
      GAME.hitStop = Math.max(0, GAME.hitStop - dt); // freeze-frame: world pauses, rendering continues
    } else {
      GAME.runTime += dt;
      handleInput();
      updatePlayer(dt, GAME.dun);
      updateMonsters(dt, GAME.dun, P);
      updateMinions(dt, GAME.dun); // B-003: choir fights alongside the player
      updateProjectiles(dt, GAME.dun);
      updateBossZones(dt); // B-005: ember-rain telegraphs
      updateGround(dt);
      updateParticles(dt);
      updateTexts(dt);
      updateDecals(dt);
      updateCorpses(dt);
      updateExplored(GAME.dun, P.x, P.y);
      // B-010: combat audio bed — heat decays ~3 s after the last blow
      GAME.combatHeat = Math.max(0, GAME.combatHeat - dt * 0.3);
      AudioEngine.setCombatIntensity(computeCombatIntensity());
      if (GAME.wardToastT > 0) GAME.wardToastT -= dt; // B-005
      UI.updateFrame();
      // B-005: the boss bar tracks the living boss once it wakes
      let liveBoss = null;
      for (const m of monsters) { if (m.boss && !m.dead) { liveBoss = m; break; } }
      UI.updateBossbar(liveBoss && liveBoss.state !== "idle" ? liveBoss : null);
      // B-034: the stair answers a CLICK, not a footprint — standing on it does
      // nothing; only a descend order (you clicked the stair and arrived) acts.
      // Ward + victory guards carried over from the old step-on trigger (B-005).
      if (GAME.state === "playing" && P.alive && P.descendOnArrival && !P.path.length &&
          tileTypeAt(GAME.dun, P.x, P.y) === T.STAIRS_DOWN) {
        P.descendOnArrival = false;
        tryDescend();
      }
    }
  } else if (GAME.state === "dead" || GAME.state === "victory") {
    updateParticles(dt);
    updateTexts(dt);
  }
  // inv & paused: world frozen, still rendered

  // depth fade transition
  if (GAME.fade) {
    if (GAME.fade.phase === "out") {
      GAME.fade.t += dt * 2.6;
      UI.el.fade.style.opacity = Math.min(1, GAME.fade.t);
      if (GAME.fade.t >= 1) {
        loadDepth(GAME.fade.to);
        GAME.fade = { phase: "in", t: 1 };
      }
    } else {
      GAME.fade.t -= dt * 1.8;
      UI.el.fade.style.opacity = Math.max(0, GAME.fade.t);
      if (GAME.fade.t <= 0) {
        GAME.fade = null;
        UI.el.fade.style.opacity = 0;
      }
    }
  }

  renderGame(GAME.dun, dt);
}

// ---------- boot ----------
const canvas = document.getElementById("game");
Input.init(canvas);
Render.init(canvas);
UI.init();
UI.showScreen("menu");
requestAnimationFrame(frame);
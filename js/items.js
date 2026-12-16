"use strict";
/* ============================================================
   EMBERFALL — items: bases, affixes, rarities, uniques, gear
   ============================================================ */

const RARITY_COLOR = {
  common: "#cfc9ba", magic: "#6f8cff", rare: "#ffe14d", unique: "#c8823a",
  set: "#8fd694", // B-023: jade — distinct from every other rarity on the dark UI
};
const RARITY_LABEL = { common: "", magic: "Magic", rare: "Rare", unique: "Unique", set: "Set" };

const BASES = {
  weapon: [
    { n: "Worn Sword", dmg: [2, 5], minDepth: 1 },
    { n: "Iron Shortsword", dmg: [4, 8], minDepth: 1 },
    { n: "Ashwood Cleaver", dmg: [3, 10], minDepth: 2 },
    { n: "Knight's Blade", dmg: [6, 11], minDepth: 4 },
    { n: "Emberbrand", dmg: [8, 14], fire: [2, 4], minDepth: 6 },
    { n: "Courtexecutioner", dmg: [10, 17], minDepth: 8 },
  ],
  helm: [
    { n: "Leather Cap", def: 2, minDepth: 1 },
    { n: "Scale Helm", def: 4, minDepth: 3 },
    { n: "Plate Visage", def: 7, hp: 8, minDepth: 6 },
  ],
  chest: [
    { n: "Padded Tunic", def: 3, minDepth: 1 },
    { n: "Ring Mail", def: 6, minDepth: 3 },
    { n: "Ember Plate", def: 10, hp: 12, minDepth: 6 },
  ],
  boots: [
    { n: "Wrapped Boots", def: 1, minDepth: 1 },
    { n: "Hard Leathers", def: 3, minDepth: 3 },
    { n: "Striders", def: 5, spd: 6, minDepth: 6 },
  ],
  ring: [
    { n: "Copper Ring", minDepth: 1 },
    { n: "Silver Ring", minDepth: 3 },
    { n: "Emberloop", fire: [1, 3], minDepth: 6 },
  ],
  amulet: [
    { n: "Bone Amulet", minDepth: 2 },
    { n: "Amber Talisman", minDepth: 5 },
  ],
};

// stat affixes: pre = prefix form, suf = suffix form
const AFFIXES = [
  { stat: "dmgP", pre: "Jagged", suf: "of Sharpness", range: [8, 20], minDepth: 1 },
  { stat: "hp", pre: "Stalwart", suf: "of the Ox", range: [8, 22], minDepth: 1 },
  { stat: "mp", pre: "Arcane", suf: "of Focus", range: [6, 16], minDepth: 1 },
  { stat: "def", pre: "Iron", suf: "of the Bear", range: [2, 7], minDepth: 1 },
  { stat: "crit", pre: "Precise", suf: "of Precision", range: [3, 9], minDepth: 2 },
  { stat: "spd", pre: "Swift", suf: "of the Fox", range: [4, 12], minDepth: 2 },
  { stat: "fire", pre: "Ember", suf: "of Cinders", range: [2, 6], minDepth: 3 },
  { stat: "lifesteal", pre: "Vile", suf: "of Leeching", range: [2, 5], minDepth: 4 },
  // B-098: the elemental triad — damage elements (minDepth 3, mirroring fire)
  // and resistance elements (minDepth 2, a little earlier: the defensive answer
  // should be in the pack BEFORE the hard tiers demand it)
  { stat: "frost", pre: "Chilled", suf: "of Rime", range: [2, 6], minDepth: 3 },
  { stat: "shock", pre: "Charged", suf: "of Sparks", range: [2, 6], minDepth: 3 },
  { stat: "resFire", pre: "Tempered", suf: "of the Hearth", range: [8, 20], minDepth: 2 },
  { stat: "resFrost", pre: "Insulated", suf: "of the Glacier", range: [8, 20], minDepth: 2 },
  { stat: "resShock", pre: "Grounded", suf: "of the Storm", range: [8, 20], minDepth: 2 },
];

const UNIQUES = [
  { n: "Kingshatter", slot: "weapon", stats: { dmgMin: 10, dmgMax: 19, crit: 8 }, flavor: "The dwarf-king's regret, in steel." },
  { n: "Whisper of the Hollow", slot: "helm", stats: { def: 5, mp: 18 }, flavor: "It answers questions nobody asks." },
  { n: "Emberheart", slot: "amulet", stats: { fireMin: 4, fireMax: 8, hp: 12 }, flavor: "A coal that refused to die." },
  { n: "Gravebound Chains", slot: "chest", stats: { def: 11, hp: 22, lifesteal: 3 }, flavor: "Woven by the patient dead." },
  { n: "Wanderer's Last Step", slot: "boots", stats: { def: 4, spd: 14 }, flavor: "You were almost across." },
  { n: "The Ashen Vow", slot: "ring", stats: { dmgP: 15, fireMin: 2, fireMax: 5 }, flavor: "Burn them all. Swear it again." },
  // B-098: elemental chase items — one per element, resist-forward
  { n: "The Last Furnace", slot: "chest", stats: { def: 12, resFire: 22, hp: 15 }, flavor: "It burned so you wouldn't have to." },
  { n: "The Frozen Hour", slot: "amulet", stats: { resFrost: 18, frostMin: 3, frostMax: 7 }, flavor: "Time stood still, and it noticed." },
  { n: "Eye of the Tempest", slot: "helm", stats: { crit: 7, resShock: 18, shockMin: 2, shockMax: 6 }, flavor: "It blinks last." },
];

// B-023: set pieces — named gear bound to a set. Fixed stats (no random
// affixes — D2 sets are fixed), drop unidentified like other rare gear, and
// wearing N pieces of one set unlocks the (N) bonus tiers, applied in
// recalcStats. Stats are fixed, so a depth-2 drop is as strong as a depth-9
// one — set pieces stay evergreen hunt targets (recorded judgment call).
const SETS = {
  ashen: {
    n: "The Ashen Court",
    pieces: [
      { n: "Ashen Court Blade", slot: "weapon", base: "Knight's Blade", stats: { dmgMin: 7, dmgMax: 12, fireMin: 2, fireMax: 5 }, flavor: "It signed the King's decrees in cinder." },
      { n: "Ashen Court Visage", slot: "helm", base: "Plate Visage", stats: { def: 6, hp: 10 }, flavor: "The court still holds its sessions." },
      { n: "Ashen Court Plate", slot: "chest", base: "Ember Plate", stats: { def: 9, hp: 14, fireMin: 1, fireMax: 3 }, flavor: "Woven with the court's last decree: burn." },
      { n: "Ashen Court Sigil", slot: "amulet", base: "Amber Talisman", stats: { crit: 6, fireMin: 2, fireMax: 4 }, flavor: "Gold that outlived the goldsmith." },
    ],
    bonuses: [
      { at: 2, stats: { fireMin: 8, fireMax: 14 }, desc: "+8–14 Fire Damage" },
      { at: 3, stats: { dmgP: 15 }, desc: "+15% Damage" },
      { at: 4, stats: { dmgP: 18, crit: 8 }, desc: "+18% Damage, +8% Critical Strike" },
    ],
  },
  choir: {
    n: "The Silent Choir",
    pieces: [
      { n: "Choir Cowl", slot: "helm", base: "Scale Helm", stats: { def: 4, mp: 14 }, flavor: "It hums the notes the choir forgot." },
      { n: "Choir Shroud", slot: "chest", base: "Ring Mail", stats: { def: 6, hp: 18, mp: 8 }, flavor: "Every stitch a held breath." },
      { n: "Choir Greaves", slot: "boots", base: "Hard Leathers", stats: { def: 3, spd: 7, hp: 6 }, flavor: "They carry the weight of the songs." },
    ],
    bonuses: [
      { at: 2, stats: { hp: 20, mp: 12 }, desc: "+20 Life, +12 Mana" },
      { at: 3, stats: { hp: 35, def: 10, lifesteal: 15 }, desc: "+35 Life, +10 Defense, +15% Life Steal" },
    ],
  },
  wanderer: {
    n: "The Wanderer's Fate",
    pieces: [
      { n: "Wanderer's Fang", slot: "weapon", base: "Iron Shortsword", stats: { dmgMin: 5, dmgMax: 9, crit: 5 }, flavor: "It has never seen morning twice." },
      { n: "Wanderer's Loop", slot: "ring", base: "Silver Ring", stats: { spd: 6, crit: 4 }, flavor: "A circle with no destination." },
      { n: "Wanderer's Talisman", slot: "amulet", base: "Bone Amulet", stats: { spd: 5, mp: 8 }, flavor: "The road kept the change." },
    ],
    bonuses: [
      { at: 2, stats: { spd: 10 }, desc: "+10% Movement Speed" },
      { at: 3, stats: { crit: 10, dmgP: 10 }, desc: "+10% Critical Strike, +10% Damage" },
    ],
  },
};
const SET_IDS = Object.keys(SETS);

// B-007b: runes — socketable stat-stones dropped by the dead. Seating a rune
// in an item's open socket merges its stats into the item, permanently.
const RUNES = {
  ember: { n: "Rune of Embers", glyph: "◆", color: "#ff8a3d", stats: { fireMin: 2, fireMax: 5 }, desc: "+2–5 Fire Damage" },
  tooth: { n: "Rune of Teeth", glyph: "▲", color: "#ffe14d", stats: { dmgP: 12 }, desc: "+12% Damage" },
  bone: { n: "Rune of Bone", glyph: "●", color: "#d8d2b8", stats: { hp: 14 }, desc: "+14 Life" },
  gale: { n: "Rune of the Gale", glyph: "✦", color: "#8fd8ff", stats: { spd: 8 }, desc: "+8% Movement Speed" },
  ward: { n: "Rune of Warding", glyph: "■", color: "#9aa7c7", stats: { def: 5 }, desc: "+5 Defense" },
  eye: { n: "Rune of the Eye", glyph: "✚", color: "#c882ff", stats: { crit: 6 }, desc: "+6% Critical Strike" },
  // B-098: the socket stacking game — resistance stones ride the same
  // seat-a-rune mechanic the offense stones use (B-007b)
  rime: { n: "Rune of Rime", glyph: "❄", color: "#9fd8ff", stats: { frostMin: 2, frostMax: 5 }, desc: "+2–5 Frost Damage" },
  spark: { n: "Rune of Sparks", glyph: "↯", color: "#ffe14d", stats: { shockMin: 2, shockMax: 5 }, desc: "+2–5 Shock Damage" },
  hearth: { n: "Rune of the Hearth", glyph: "▓", color: "#e86a3a", stats: { resFire: 12 }, desc: "+12% Fire Resistance" },
  glacier: { n: "Rune of the Glacier", glyph: "❆", color: "#a8d8f0", stats: { resFrost: 12 }, desc: "+12% Frost Resistance" },
  storm: { n: "Rune of the Storm", glyph: "ϟ", color: "#f5e663", stats: { resShock: 12 }, desc: "+12% Shock Resistance" },
};
const RUNE_IDS = Object.keys(RUNES);

let ITEM_UID = 0;

// B-037: loot depth — NG+ pays like the depths it replaced. The tier bonus
// rides every item roll (rarity weights, ilvl affixes, base pool, sockets):
// Torment +3 item levels, Hell +6, each Clock past Hell +2 more. Gold and xp
// already ride the tier multipliers through tierOf (and the CROWN step).
function lootDepth(baseDepth) {
  const ti = TIER_IDS.indexOf(GAME.tier);
  return baseDepth + [0, 3, 6][Math.max(0, ti)] + (GAME.crowns || 0) * 2;
}

function rollRarity(depth) {
  const shift = Math.min(depth * 1.6, 22);
  const wts = [
    ["common", Math.max(18, 55 - shift)],
    ["magic", 30],
    ["rare", 12 + shift * 0.55],
    ["unique", 3 + shift * 0.18],
    ["set", 2 + shift * 0.12], // B-023: rarer than uniques per piece — a set is a hunt
  ];
  let total = 0;
  for (const w of wts) total += w[1];
  let roll = rnd() * total;
  for (const [r, wt] of wts) { roll -= wt; if (roll <= 0) return r; }
  return "common";
}

function applyAffixValue(item, stat, v) {
  const s = item.stats;
  switch (stat) {
    case "fire":
      s.fireMin = (s.fireMin || 0) + v;
      s.fireMax = (s.fireMax || 0) + v + 2;
      break;
    case "frost": // B-098
      s.frostMin = (s.frostMin || 0) + v;
      s.frostMax = (s.frostMax || 0) + v + 2;
      break;
    case "shock": // B-098
      s.shockMin = (s.shockMin || 0) + v;
      s.shockMax = (s.shockMax || 0) + v + 2;
      break;
    default:
      s[stat] = (s[stat] || 0) + v;
  }
}

function rollItem(depth, forceRarity) {
  const slotPool = ["weapon", "weapon", "helm", "chest", "boots", "ring", "ring", "amulet"];
  const slot = pick(slotPool);
  let bases = BASES[slot].filter((b) => (b.minDepth || 1) <= depth + 1);
  if (!bases.length) bases = BASES[slot];
  const base = pick(bases);
  const rarity = forceRarity || rollRarity(depth);
  const ilvl = depth + randInt(0, 2);

  const item = {
    id: ++ITEM_UID, slot, rarity, ilvl,
    base: base.n, name: base.n, stats: {}, affixes: [], flavor: "",
    unid: rarity !== "common", // B-007: non-common drops land unidentified
    sockets: 0, runes: [], // B-007b: rune sockets (uniques stay socket-less)
  };
  if (base.dmg) { item.stats.dmgMin = base.dmg[0]; item.stats.dmgMax = base.dmg[1]; }
  if (base.fire) { item.stats.fireMin = base.fire[0]; item.stats.fireMax = base.fire[1]; }
  if (base.def) item.stats.def = base.def;
  if (base.hp) item.stats.hp = base.hp;
  if (base.spd) item.stats.spd = base.spd;

  if (rarity === "unique") {
    const pool = UNIQUES.filter((u) => u.slot === slot);
    const u = pool.length ? pick(pool) : UNIQUES[0];
    item.name = u.n;
    item.stats = Object.assign({}, u.stats);
    item.flavor = u.flavor;
    // uniques still get one bonus affix at depth
    if (depth >= 4) {
      const a = pick(AFFIXES);
      const v = Math.round(rand(a.range[0], a.range[1]) * (1 + ilvl * 0.05));
      applyAffixValue(item, a.stat, v);
      item.affixes.push({ a, v });
    }
    return item;
  }

  if (rarity === "set") {
    // B-023: set pieces — fixed stats, no random affixes. Uniform pick across
    // sets and pieces (dupes happen — D2-faithful; no missing-piece bias).
    const setId = pick(SET_IDS);
    const set = SETS[setId];
    const piece = pick(set.pieces);
    item.set = setId;
    item.slot = piece.slot; // the rolled slotPool pick is overwritten — a piece IS its slot
    item.base = piece.base; // unid display shows the base type, not the set name
    item.name = piece.n;
    item.stats = Object.assign({}, piece.stats);
    item.flavor = piece.flavor;
    // sets are farmable gear (not one-of-a-kind uniques like the socket-less
    // fixed items) — stones fit them too
    item.sockets = rollSockets(depth);
    return item;
  }

  if (rarity !== "common") {
    const nAff = rarity === "magic" ? randInt(1, 2) : randInt(3, 4);
    const pool = AFFIXES.filter((a) => (a.minDepth || 1) <= ilvl);
    let tries = 0;
    while (item.affixes.length < nAff && pool.length && tries++ < 30) {
      const a = pick(pool);
      if (item.affixes.some((f) => f.a.stat === a.stat)) continue;
      const scale = 1 + ilvl * 0.06;
      const v = Math.max(1, Math.round(rand(a.range[0], a.range[1]) * scale));
      applyAffixValue(item, a.stat, v);
      item.affixes.push({ a, v });
    }
    // naming: prefix on first affix, suffix on last (D2 style)
    const first = item.affixes[0], last = item.affixes[item.affixes.length - 1];
    if (first) {
      const usePre = rarity === "magic" ? chance(0.5) : true;
      if (usePre) item.name = first.a.pre + " " + base.n;
      else item.name = base.n;
      if (last !== first || !usePre) item.name += " " + last.a.suf;
      if (!usePre && last === first) item.name = base.n + " " + first.a.suf;
    }
  }
  // B-007b: sockets roll for non-unique gear only (the unique branch returned early)
  item.sockets = rollSockets(depth);
  return item;
}

// B-007b: socket roll — deeper gear sockets slightly more often (ilvl-ish
// scaling); 1 socket is ~2x as common as 2.
// B-040: floor 0.28→0.34, double 0.3→0.35 — sockets must be FOUND, not just
// rolled (user report: "never found an item with sockets" across several runs).
function rollSockets(depth) {
  if (!chance(Math.min(0.5, 0.34 + depth * 0.02))) return 0;
  return chance(0.35) ? 2 : 1;
}

// B-007b: one-line socket summary for inventory cells
function socketSummary(it) {
  if (!it || !it.sockets) return "";
  const empty = it.sockets - it.runes.length;
  if (empty > 0) return "◊ " + empty + " open socket" + (empty > 1 ? "s" : "");
  return "◊ " + it.runes.map((id) => RUNES[id].glyph).join("") + " socketed";
}

// B-007: display name — unidentified gear shows its base type only (D2 style),
// so affix names never leak before a scroll is read over the item.
function dispName(it) {
  return it.unid ? it.base : it.name;
}

// tooltip lines for an item
function itemStatLines(it) {
  const s = it.stats, lines = [];
  if (s.dmgMin != null) lines.push(`+${s.dmgMin}–${s.dmgMax} Damage`);
  if (s.fireMin != null) lines.push(`+${s.fireMin}–${s.fireMax} Fire Damage`);
  if (s.frostMin != null) lines.push(`+${s.frostMin}–${s.frostMax} Frost Damage`); // B-098
  if (s.shockMin != null) lines.push(`+${s.shockMin}–${s.shockMax} Shock Damage`); // B-098
  if (s.dmgP) lines.push(`+${s.dmgP}% Damage`);
  if (s.def) lines.push(`+${s.def} Defense`);
  if (s.hp) lines.push(`+${s.hp} Life`);
  if (s.mp) lines.push(`+${s.mp} Mana`);
  if (s.crit) lines.push(`+${s.crit}% Critical Strike`);
  if (s.spd) lines.push(`+${s.spd}% Movement Speed`);
  if (s.lifesteal) lines.push(`+${s.lifesteal}% Life Steal`);
  // B-098: resistances — the hard-tier counter, readable on every piece
  if (s.resFire) lines.push(`+${s.resFire}% Fire Resistance`);
  if (s.resFrost) lines.push(`+${s.resFrost}% Frost Resistance`);
  if (s.resShock) lines.push(`+${s.resShock}% Shock Resistance`);
  // B-040: sockets belong in the tooltip — the surface players actually read.
  // (User report: "never found an item with sockets" — the rolls were fine;
  // the only surface showing them was the tiny inventory sub-line.)
  if (it.sockets) {
    const empty = it.sockets - it.runes.length;
    if (empty > 0) lines.push("◊ " + empty + " open socket" + (empty > 1 ? "s" : ""));
    else lines.push("◊ " + it.runes.map((id) => RUNES[id].glyph).join("") + " socketed");
  }
  return lines;
}

const EQUIP_SLOTS = ["weapon", "helm", "chest", "boots", "ringA", "ringB", "amulet"];
const SLOT_LABEL = {
  weapon: "Weapon", helm: "Helm", chest: "Armor", boots: "Boots",
  ringA: "Ring", ringB: "Ring", amulet: "Amulet",
};
// B-007 fix: dropped rings carry slot "ring" until equipped — SLOT_LABEL has
// no "ring" key, so every direct SLOT_LABEL[it.slot] lookup read "undefined"
function slotLabelOf(it) {
  return SLOT_LABEL[it.slot === "ring" ? "ringA" : it.slot] || it.slot;
}

function starterGear(classId) {
  // B-003: each class opens with its own worn weapon; B-025: the Duskshot's bow
  const wpn = classId === "bone"
    ? { base: "Cracked Bone Staff", stats: { dmgMin: 1, dmgMax: 4 } }
    : classId === "ranger"
      ? { base: "Notched Shortbow", stats: { dmgMin: 2, dmgMax: 4 } }
      : { base: "Worn Sword", stats: { dmgMin: 2, dmgMax: 5 } };
  return {
    weapon: { id: ++ITEM_UID, slot: "weapon", rarity: "common", ilvl: 1, base: wpn.base, name: wpn.base, stats: wpn.stats, affixes: [], flavor: "", sockets: 0, runes: [] },
    helm: null, chest: null, boots: null, ringA: null, ringB: null, amulet: null,
  };
}

const INV_MAX = 24;

// ---------- B-018: the Wandering Shrine — gold sink ----------
// A merchant at the threshold (depth 1 only): gold earned by the blade buys
// the fuel for the next descents. Consumables only — gear and runes stay
// drop-only, so the shrine never competes with the loot loop, it closes it.
// Prices are tuned against depth-1 gold income (~4–8 gold per kill, ~50 gold
// per full clear): a potion is a few kills, a scroll is a good hunt.
const SHOP_STOCK = [
  { id: "hp", glyph: "✚", color: "#ff5d78", name: "Health Potion", desc: "Restores 40% of maximum life", price: 25 },
  { id: "mp", glyph: "❖", color: "#6f8cff", name: "Mana Potion", desc: "Restores 50% of maximum mana", price: 20 },
  { id: "scroll", glyph: "✎", color: "#d8d2b8", name: "Identify Scroll", desc: "Reads unidentified gear", price: 40 },
];
const SHOP_POTION_CAP = 8; // the belt cap — one source of truth: the shop
// refuses at this cap AND the walk-over potion pickup in updateGround
// (js/world.js) refuses at it (B-066 replaced the magic 8 there)

function buyShopItem(id) {
  const row = SHOP_STOCK.find((s) => s.id === id);
  if (!row) return false;
  if (P.gold < row.price) { UI.toast("Not enough gold", "#e8c34d"); return false; }
  if (id === "scroll") {
    P.gold -= row.price;
    P.scrolls++;
  } else {
    if (P.potions[id] >= SHOP_POTION_CAP) { UI.toast("Potion belt is full"); return false; }
    P.gold -= row.price;
    P.potions[id]++;
    // B-117: bought ≠ found — the shrine's gold→potion conversion path counts
    // separately from the walk-over drop supply (B-116's compensation question).
    if (id === "hp") P.potsBoughtHp++; else P.potsBoughtMp++;
  }
  AudioEngine.sfx.gold();
  UI.toast("Bought " + row.name, "#e8c34d");
  UI.updateTop();
  UI.updateBelt();
  UI.updateShop();
  return true;
}

// ---------- B-021: salvage — unwanted gear broken down for gold ----------
// The shrine's other half of the loot loop: everything the identify→equip
// pipeline rejects still has a use. Values scale with rarity and item level
// (deeper finds pay more), tuned against the shop: a magic is half a potion,
// a rare is a few potions, a unique is a good hunt's ransom.
// Judgment calls (recorded): unidentified gear pays as COMMON — the shrine
// hedges its bet, so identifying is what reveals true worth; rune-bound gear
// is refused outright — runes are permanent and the shrine will not unmake
// them by accident (the un-socket follow-up, if playtests want it, is gold).
const SALVAGE_BASE = { common: 4, magic: 14, rare: 40, set: 70, unique: 130 };
// B-023: set pieces sit between rare and unique — harder to find than a rare,
// a full set is worth more than one unique, but a single piece is a hunt, not
// a jackpot. Unid set gear still pays as common (the shrine hedges its bet).

function salvageValue(it) {
  const base = it.unid ? SALVAGE_BASE.common : (SALVAGE_BASE[it.rarity] || SALVAGE_BASE.common);
  return Math.max(1, Math.round(base * (1 + Math.max(0, it.ilvl - 1) * 0.12)));
}

// why the item cannot be salvaged, or null when it can
function salvageBlock(it) {
  if (it.runes && it.runes.length) return "Runes seated — the shrine will not unmake them";
  return null;
}

function salvageShopItem(id) {
  const i = P.inv.findIndex((x) => x && x.id === id);
  if (i < 0) return false;
  const it = P.inv[i];
  const block = salvageBlock(it);
  if (block) { UI.toast(block, "#e8c34d"); return false; }
  const v = salvageValue(it);
  P.inv.splice(i, 1);
  P.gold += v;
  UI.salvageArm = null;
  AudioEngine.sfx.gold();
  UI.toast("Salvaged " + dispName(it) + " for " + v + " gold", "#e8c34d");
  UI.updateTop();
  UI.updateShop();
  return true;
}
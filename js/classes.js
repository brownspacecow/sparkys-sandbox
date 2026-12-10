"use strict";
/* ============================================================
   EMBERFALL — classes: base stats, growth, skill metadata (B-003)
   Two original classes; skill bars, unlock toasts and the menu
   controls card are all generated from this table.
   ============================================================ */

const CLASSES = {
  ember: {
    id: "ember",
    name: "Emberblade",
    glyph: "⚔",
    tagline: "Fire in the vein, steel in the hand.",
    blurb: "Straightforward violence: a burning blade, a bolt of cinders, a nova of ruin.",
    // base = level-1 stats; *Lvl = per-level growth (matches the original v0.1 curve)
    base: { hp: 55, mp: 30, dmg: [2, 5], crit: 5, spd: 4.3, hpLvl: 9, mpLvl: 5, dmgMinLvl: 1, dmgMaxLvl: 2 },
    skills: [
      { id: "strike", glyph: "⚔", key: "LMB", name: "Strike", unlock: 1, cd: 0.42, desc: "melee arc that ignites burns" },
      { id: "bolt", glyph: "☄", key: "Q / RMB", name: "Cinder Bolt", unlock: 2, cd: 0.55, desc: "burning projectile · 8 mana" },
      { id: "nova", glyph: "✹", key: "W", name: "Immolate Nova", unlock: 4, cd: 5, desc: "ring of ruin around you · 16 mana" },
    ],
  },
  bone: {
    id: "bone",
    name: "Bone Choir",
    glyph: "☠",
    tagline: "The dead remember your name.",
    blurb: "Weak of hand, rich of choir: raise skeletons, plate yourself in bone, detonate the fallen.",
    base: { hp: 62, mp: 48, dmg: [2, 4], crit: 4, spd: 4.1, hpLvl: 11, mpLvl: 8, dmgMinLvl: 1, dmgMaxLvl: 1 },
    skills: [
      { id: "rend", glyph: "⚔", key: "LMB", name: "Bone Rend", unlock: 1, cd: 0.38, desc: "quick staff strike" },
      { id: "summon", glyph: "☠", key: "Q / RMB", name: "Summon Skeleton", unlock: 1, cd: 1.2, desc: "raise a skeleton servant · 12 mana" },
      { id: "armor", glyph: "🛡", key: "W", name: "Bone Armor", unlock: 2, cd: 12, desc: "absorbing plate for 8 s · 20 mana" },
      { id: "explosion", glyph: "💥", key: "E", name: "Corpse Explosion", unlock: 4, cd: 3, desc: "blast the nearest corpse · 14 mana" },
    ],
  },
};

function classOf(id) {
  return CLASSES[id] || CLASSES.ember;
}
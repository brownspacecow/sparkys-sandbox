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
      // B-009: skills may carry `variants` — rune-attuned forms. A variant is
      // active when the player meets its level gate AND its rune is socketed
      // in the equipped weapon (runeword-lite; first qualifying variant wins).
      // Effects are read by the cast functions in world.js.
      { id: "strike", glyph: "⚔", key: "LMB", name: "Strike", unlock: 1, cd: 0.42, desc: "melee arc that ignites burns",
        variants: [
          { id: "sear", rune: "ember", unlock: 3, name: "Sear", desc: "wider arc · +50% fire · burns ×2" },
          { id: "cleave", rune: "tooth", unlock: 6, name: "Cleave", desc: "full-circle sweep · heavy knockback" },
        ] },
      { id: "bolt", glyph: "☄", key: "Q / RMB", name: "Cinder Bolt", unlock: 2, cd: 0.55, desc: "burning projectile · 8 mana",
        variants: [
          { id: "scatter", rune: "gale", unlock: 3, name: "Scattershot", desc: "three bolts in a spread · 8 mana" },
          { id: "pierce", rune: "eye", unlock: 6, name: "Threadneedle", desc: "pierces 3 foes · +10% crit · 8 mana" },
        ] },
      { id: "nova", glyph: "✹", key: "W", name: "Immolate Nova", unlock: 4, cd: 5, desc: "ring of ruin around you · 16 mana",
        variants: [
          { id: "emberwrap", rune: "ward", unlock: 5, name: "Emberwrap", desc: "wider ring · hurls foes back · 16 mana" },
          { id: "pyre", rune: "bone", unlock: 7, name: "Pyre", desc: "+50% damage · burns ×2 · 22 mana" },
        ] },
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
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
      // B-019: the choir attunes too — the attunement system (world.js) is
      // class-agnostic, so the variants below light up the same badges,
      // toasts and telemetry as the Emberblade's. The runes pair into class
      // builds: ▲+✦ offense (Skull Crack / Shatter Blast), ●+✚ the tanky
      // crit choir (Grave Bulwark / Keen Dead), ■+◆ the guarded choir
      // (Ossuary Plate / Ember Shroud). Effects are read by the cast
      // functions in world.js (rend) and summons.js (the other three).
      { id: "rend", glyph: "⚔", key: "LMB", name: "Bone Rend", unlock: 1, cd: 0.38, desc: "quick staff strike",
        variants: [
          { id: "skullCrack", rune: "tooth", unlock: 3, name: "Skull Crack", desc: "heavy blow · +60% damage · heavy knockback" },
          { id: "flurry", rune: "gale", unlock: 6, name: "Rending Flurry", desc: "swings 60% faster" },
        ] },
      { id: "summon", glyph: "☠", key: "Q / RMB", name: "Summon Skeleton", unlock: 1, cd: 1.2, desc: "raise a skeleton servant · 12 mana",
        variants: [
          { id: "graveBulwark", rune: "bone", unlock: 3, name: "Grave Bulwark", desc: "skeletons rise with double life · slower" },
          { id: "keenDead", rune: "eye", unlock: 6, name: "Keen Dead", desc: "skeletons strike critical (20% · ×1.8)" },
        ] },
      { id: "armor", glyph: "🛡", key: "W", name: "Bone Armor", unlock: 2, cd: 12, desc: "absorbing plate for 8 s · 20 mana",
        variants: [
          { id: "ossuary", rune: "ward", unlock: 3, name: "Ossuary Plate", desc: "+60% absorption" },
          { id: "emberShroud", rune: "ember", unlock: 6, name: "Ember Shroud", desc: "attackers catch fire while plated" },
        ] },
      { id: "explosion", glyph: "💥", key: "E", name: "Corpse Explosion", unlock: 4, cd: 3, desc: "blast the nearest corpse · 14 mana",
        variants: [
          { id: "shatterBlast", rune: "tooth", unlock: 5, name: "Shatter Blast", desc: "+50% damage" },
          { id: "graveChain", rune: "gale", unlock: 7, name: "Grave Chain", desc: "the blast leaps through nearby corpses" },
        ] },
    ],
  },
};

function classOf(id) {
  return CLASSES[id] || CLASSES.ember;
}
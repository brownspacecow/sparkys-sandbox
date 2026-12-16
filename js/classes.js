"use strict";
/* ============================================================
   EMBERFALL — classes: base stats, growth, skill metadata (B-003)
   Three original classes (B-025 adds the Duskshot); skill bars,
   unlock toasts and the menu controls card are all generated
   from this table.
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
      { id: "bolt", glyph: "☄", key: "Q / RMB", name: "Cinder Bolt", unlock: 2, cd: 0.55, mana: 8, desc: "burning projectile",
        variants: [
          { id: "scatter", rune: "gale", unlock: 3, name: "Scattershot", mana: 8, desc: "three bolts in a spread" },
          { id: "pierce", rune: "eye", unlock: 6, name: "Threadneedle", mana: 8, desc: "pierces 3 foes · +10% crit" },
        ] },
      { id: "nova", glyph: "✹", key: "W", name: "Immolate Nova", unlock: 4, cd: 5, mana: 16, desc: "ring of ruin around you",
        variants: [
          { id: "emberwrap", rune: "ward", unlock: 5, name: "Emberwrap", mana: 16, desc: "wider ring · hurls foes back" },
          { id: "pyre", rune: "bone", unlock: 7, name: "Pyre", mana: 22, desc: "+50% damage · burns ×2" },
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
          { id: "flurry", rune: "gale", unlock: 6, name: "Rending Flurry", cd: 0.24, desc: "swings 60% faster" },
        ] },
      { id: "summon", glyph: "☠", key: "Q / RMB", name: "Summon Skeleton", unlock: 1, cd: 1.2, mana: 12, desc: "raise a skeleton servant",
        variants: [
          { id: "graveBulwark", rune: "bone", unlock: 3, name: "Grave Bulwark", desc: "skeletons rise with double life · slower" },
          { id: "keenDead", rune: "eye", unlock: 6, name: "Keen Dead", desc: "skeletons strike critical (20% · ×1.8)" },
        ] },
      { id: "armor", glyph: "🛡", key: "W", name: "Bone Armor", unlock: 2, cd: 12, mana: 20, duration: 8, desc: "absorbing plate",
        variants: [
          { id: "ossuary", rune: "ward", unlock: 3, name: "Ossuary Plate", desc: "+60% absorption" },
          { id: "emberShroud", rune: "ember", unlock: 6, name: "Ember Shroud", desc: "attackers catch fire while plated" },
        ] },
      { id: "explosion", glyph: "💥", key: "E", name: "Corpse Explosion", unlock: 4, cd: 3, mana: 14, desc: "blast the nearest corpse",
        variants: [
          { id: "shatterBlast", rune: "tooth", unlock: 5, name: "Shatter Blast", desc: "+50% damage" },
          { id: "graveChain", rune: "gale", unlock: 7, name: "Grave Chain", desc: "the blast leaps through nearby corpses" },
        ] },
    ],
  },
  // B-025: the third archetype — precision/ranged. The Duskshot is the
  // roster's first ranged class: her basic attack IS a projectile
  // (updatePlayer fires fireShot instead of tryStrike while a target is
  // within bow range), and every skill rides existing mechanics only —
  // projectiles with pierce/knockback/drain (the B-009 patterns), fan
  // geometry (Scattershot), a dash on the existing invuln window. No new
  // status systems, no new entity types. The attunement system is
  // class-agnostic, so the variants below light up the same badges,
  // toasts, tooltips and telemetry as the other two classes' — the runes
  // pair into builds: ✚▲ the piercing marksman (Keenshot/Rending Shot),
  // ✦▲ the arrow storm (Galestorm/Siege Volley), ✦■ the slippery step
  // (Longstep/Breaking Step), ▲● the draining finisher (Skewer/Soulbrand).
  ranger: {
    id: "ranger",
    name: "Duskshot",
    glyph: "➹",
    tagline: "Sight before strike. Silence after.",
    blurb: "A hunter of the dusk depths: she kills at arrow length, reads the room, and is never where the blow lands.",
    // Frail but precise: the highest crit and the fastest feet on the
    // roster, no fire scaling and no choir — everything rides the quiver
    // and the wind. Growth is between the Emberblade and the Choir.
    base: { hp: 56, mp: 36, dmg: [2, 5], crit: 9, spd: 4.5, hpLvl: 8, mpLvl: 6, dmgMinLvl: 1, dmgMaxLvl: 2 },
    skills: [
      { id: "shot", glyph: "➹", key: "LMB", name: "Duskshot", unlock: 1, cd: 0.5, mana: 0, desc: "ranged arrow",
        variants: [
          { id: "keenshot", rune: "eye", unlock: 3, name: "Keenshot", desc: "+15% crit on the shot" },
          { id: "rendshot", rune: "tooth", unlock: 6, name: "Rending Shot", desc: "pierces 2 foes · +20% damage" },
        ] },
      { id: "volley", glyph: "⁂", key: "Q / RMB", name: "Gale Volley", unlock: 2, cd: 2.2, mana: 10, desc: "fan of five arrows",
        variants: [
          { id: "galestorm", rune: "gale", unlock: 5, name: "Galestorm", desc: "seven arrows, wider fan" },
          { id: "siege", rune: "tooth", unlock: 7, name: "Siege Volley", desc: "three heavy arrows · knockback" },
        ] },
      { id: "windstep", glyph: "≋", key: "W", name: "Windstep", unlock: 3, cd: 4, mana: 6, desc: "dash on the wind · brief invulnerability",
        variants: [
          { id: "longstep", rune: "gale", unlock: 4, name: "Longstep", desc: "the dash reaches 50% further" },
          { id: "breaking", rune: "ward", unlock: 6, name: "Breaking Step", desc: "the dash shoves nearby foes back" },
        ] },
      { id: "impale", glyph: "↟", key: "E", name: "Impaling Arrow", unlock: 4, cd: 6, mana: 14, desc: "heavy shot · heavy damage",
        variants: [
          { id: "skewer", rune: "tooth", unlock: 5, name: "Skewer", desc: "+22% damage · heavier knockback" },
          { id: "soulbrand", rune: "bone", unlock: 7, name: "Soulbrand", desc: "heals 30% of the damage dealt" },
        ] },
    ],
  },
};

function classOf(id) {
  return CLASSES[id] || CLASSES.ember;
}

// B-112: the one rule for skill level-gates. Cast functions and their refusal
// toasts read the class table through this helper instead of hardcoding a
// copy of its numbers — the B-055 class of bug is a duplicated constant
// silently diverging from the table it copies (the skill bar, the unlock
// toast and the variant gates already read the table; the seven cast-site
// gates were the last hardcoded copies).
function skillOf(classId, skillId) {
  const cls = CLASSES[classId];
  if (!cls) return null;
  return cls.skills.find(s => s.id === skillId) || null;
}

// B-121: the one rule for skill mana costs — the class table is the single
// source. The cast gates CHARGE it (skillMana: a variant may carry its own
// mana — nova's Pyre is the one case today; otherwise the skill's cost
// applies) and the skill bar + menu controls card DISPLAY it (skillCostText).
// Before, every cost lived twice: as a literal or constant inside the cast
// function and as hand-written "· N mana" text inside the desc — the B-055/
// B-112 divergence class, and the KNOWN_ISSUES B-116 lever ("the bolt cost —
// js/classes.js + its cast gate") names the pair the next balance pass would
// edit. Melee skills (strike, rend) carry no mana field: no cost concept, no
// suffix. The Duskshot's arrow is mana: 0 — "no mana" is identity, and zero
// renders as its own text. The suffixes are byte-identical to the desc text
// they replace (33/33 A/B-proven — every skill + variant, the B-112 pattern).
function skillMana(sk, v) {
  if (!sk) return null;
  if (v && v.mana != null) return v.mana;
  return sk.mana != null ? sk.mana : null;
}

function skillCostText(sk, v) {
  // B-126: the display rule resolves EXACTLY like the charge rule — it goes
  // through skillMana (a variant may carry its own mana, otherwise the
  // skill's applies). Before, the variant badge title read the variant entry
  // ALONE (skillCostText(v)), so every variant WITHOUT its own mana field
  // rendered no cost text while the cast gate still charged the skill's base
  // cost: all twelve Bone Choir + Duskshot variants (the B-019/B-025 descs
  // never carried mana copy — B-121's single-sourcing preserved the ember
  // half's byte-identity via explicit variant mana fields and left the
  // omission standing; the attuned tooltip went silent about the very cost
  // the cast was charging). One rule, one resolution: displayed cost ===
  // charged cost for every skill+variant pair, by construction. The base
  // sites call it with (sk) alone — v undefined falls through to sk.mana,
  // byte-identical to the legacy read.
  const m = skillMana(sk, v);
  if (m == null) return "";
  return m === 0 ? " · no mana" : " · " + m + " mana";
}

// B-123: the one rule for skill duration copy — the sibling of skillCostText.
// Bone Armor's "for 8 s" was the last hand-written copy of a table-adjacent
// number (the cycle-89 named-constant sweep's recorded watch item; the same
// B-121/B-122 divergence class). The class table now carries `duration`, the
// cast site reads it (summons.js castBoneArmor), and this renders it. The
// phrase is byte-identical to the desc text it replaces — "absorbing plate"
// + " for 8 s" === the legacy "absorbing plate for 8 s" (the desc field drops
// the number; the display re-appends it from the table). A skill without a
// duration field renders nothing, so every other skill's text is untouched.
function skillDurationText(sk, v) {
  // B-126: the sibling's same fix — the variant badge read the variant entry
  // alone, so the attuned Bone Armor forms (Ossuary Plate / Ember Shroud)
  // dropped the enforced "for 8 s" while castBoneArmor still ran the plate
  // for the skill's duration. The fallback mirrors skillCd's shape (a variant
  // may carry its own duration — none does today — otherwise the skill's
  // applies); the base sites call it with (sk) alone, byte-identical.
  const d = (v && v.duration != null) ? v.duration : (sk && sk.duration != null ? sk.duration : null);
  if (d == null) return "";
  return " for " + d + " s";
}

// B-125: the one rule for skill cooldowns — the sibling of skillMana. The
// class table is the single source: a variant may carry its own `cd`
// (Rending Flurry's 0.24 is the one case today — the faster-swing form),
// otherwise the skill's cd applies. Used at the TWO melee cast sites
// (tryStrike, fireShot), where the variant branch is SAFE by the B-055
// convention: the skill-bar sweep scales against attackCdMax — the cd the
// swing ACTUALLY used — so a variant's faster cd reads correctly with no
// sweep change. The eight non-melee cast sites keep reading sk.cd directly
// (cycle 91's recorded judgment): their sweep denominator reads the same
// field and no variant carries a cd there — the day one does, the cast
// site AND the sweep denominator must move together (this helper is then
// the shared rule). Null-safe like skillMana: no skill, no cd.
function skillCd(sk, v) {
  if (!sk) return null;
  if (v && v.cd != null) return v.cd;
  return sk.cd != null ? sk.cd : null;
}
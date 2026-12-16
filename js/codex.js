"use strict";
/* ============================================================
   EMBERFALL — the Codex (B-028, cycle 29; seen/unseen layer
   B-029, cycle 30)
   A data-driven reference screen: every number and name here is
   rendered from the LIVE game tables (RARITY_COLOR, CHAMP_AFFIXES,
   RUNES, SETS, TIERS, zoneName, BOSS_DEFS, UNIQUES, MTYPES), so
   the codex can never drift from the game it describes. The few
   effect texts that quote inline constants (stoneskin ×1.9 hp,
   swift ×1.32 speed, frost ×0.55 slow, storm zap cadence) are
   deliberately qualitative — the comment at each row names the
   source constant.
   Since B-029 the codex is also a COLLECTION: every encounter
   trackable from the live tables (runes, set pieces, uniques,
   champion kinds + affixes, wardens) carries a ✓ seen / · not
   yet mark fed by js/bestiary.js, and each section header counts
   progress. Judgment call (cycle 30): unseen entries stay fully
   readable — no ??? hiding — because the codex's mid-run value is
   reading up BEFORE a fight; the collection state rides the marks
   and counters, not concealment.
   Opened from the menu (btn-codex) or mid-run from the pause screen
   (btn-codex-pause); the back button returns to whichever opened it,
   and Esc closes it while a run is paused (handleGlobalKeys).
   ============================================================ */

let codexFrom = "menu"; // which screen the back button returns to

function codexIsOpen() {
  const el = document.getElementById("codex");
  return !!el && !el.classList.contains("hidden");
}

function openCodex(from) {
  codexFrom = from === "pause" ? "pause" : "menu";
  renderCodex();
  const back = document.getElementById("btn-codex-back");
  if (back) back.textContent = codexFrom === "pause" ? "Back to the pause" : "Back to the menu";
  UI.showScreen("codex");
  AudioEngine.sfx.uiClick();
}

function closeCodex() {
  UI.showScreen(codexFrom); // "pause" keeps the run frozen; "menu" is the menu again
  AudioEngine.sfx.uiClick();
}

// ---------- B-029: seen/unseen rendering helpers ----------

// A section header with an optional progress counter. `suffix` names the
// unit when the bare fraction would read wrong ("2 / 4 kinds"). Complete
// sections light up jade — the collection pays you back for checking.
function cxHead(title, seen, total, suffix) {
  let cnt = "";
  if (total > 0 && seen !== undefined) {
    const full = seen >= total;
    cnt = ' <span class="cx-count' + (full ? " cx-full" : "") + '">' +
      (suffix ? suffix + " " : "") + seen + " / " + total + "</span>";
  }
  return '<div class="cx-h">' + title + cnt + "</div>";
}

// The per-row encounter tag. Seen = jade ✓ (the codex's "you have this"
// color, same as the set-bonus marks used to wear); unseen = a dim tag —
// present, readable, and honest about what has not been faced yet.
function cxSeen(seen) {
  return seen
    ? '<span class="cx-status cx-got">✓ seen</span>'
    : '<span class="cx-status cx-no">· not yet</span>';
}

const cxSlot = (s) => s.charAt(0).toUpperCase() + s.slice(1);

function renderCodex() {
  const body = document.getElementById("codex-body");
  if (!body) return;
  const B = bestiaryLoad(); // B-029: the seen/unseen layer (js/bestiary.js)
  let h = "";

  // ---------- the descent ----------
  h += cxHead("The Descent");
  h += '<div class="cx-p">Ten depths down, the Ashen King waits. The dungeon runs in four bands — ' +
    zoneName(2) + " (1–3), " + zoneName(5) + " (4–6), " + zoneName(8) + " (7–9), " + zoneName(10) + ". ";
  h += "Two wardens seal the stair — see below. Death ends the run: gear, gold and levels do not carry out. ";
  h += "Only the Chronicle remembers.</div>";

  // ---------- the wardens (B-029: faced-or-not) ----------
  // Depths + names + titles all come from BOSS_DEFS / BOSS_DEPTH.
  const wardenIds = [BOSS_DEPTH[5], BOSS_DEPTH[10]];
  h += cxHead("The Wardens", bestiaryProgress("bosses", wardenIds), wardenIds.length);
  for (const dn of [5, 10]) {
    const def = BOSS_DEFS[BOSS_DEPTH[dn]];
    h += '<div class="cx-row"><span class="cx-glyph" style="color:' + def.glow + '">⚔</span>' +
      '<span class="cx-name" style="color:' + def.glow + '">' + def.name + "</span>" +
      '<span class="cx-desc">depth ' + dn + " — " + def.title +
      (def.id === "king" ? "; his fall PROMOTES the run — floor 1 again, crueler and richer" : "") + "</span>" +
      cxSeen(!!B.bosses[def.id]) + "</div>";
  }

  // ---------- the rarity ladder ----------
  // affix counts from rollItem (js/items.js): common 0, magic randInt(1,2),
  // rare randInt(3,4), unique fixed + 1 bonus affix at depth ≥ 4, set fixed.
  h += cxHead("The Rarity Ladder");
  const rarityRows = [
    ["common", "No affixes — the measure of all things."],
    ["magic", "1–2 random affixes."],
    ["rare", "3–4 random affixes."],
    ["unique", "One fixed fate — plus a bonus affix from depth 4."],
    ["set", "Jade: fixed stats, part of a named set (below). Socketable."],
  ];
  for (const [rid, desc] of rarityRows) {
    h += '<div class="cx-row"><span class="cx-glyph" style="color:' + RARITY_COLOR[rid] + '">◆</span>' +
      '<span class="cx-name" style="color:' + RARITY_COLOR[rid] + '">' + rid.charAt(0).toUpperCase() + rid.slice(1) + "</span>" +
      '<span class="cx-desc">' + desc + "</span></div>";
  }
  h += '<div class="cx-p">Anything beyond common drops <b>unidentified</b> — click it with a scroll of ' +
    "identification read to reveal its stats. Gear can carry sockets (◊): seat runes into them (below).</div>";

  // ---------- the uniques (B-029: faced-or-not) ----------
  // Names, slots and flavors all come from the UNIQUES table; the mark
  // keys on the name (identifyItem stamps exactly what the table holds).
  // B-130: the count line derives from the table too — the "six fixed
  // fates" prose went stale the moment B-098 added three elemental chase
  // uniques (nine now), and the stale line sat right under the section
  // header's own live "0 / 9" counter contradicting it (the header's
  // promise: every number rendered from the live tables).
  h += cxHead("The Uniques", bestiaryProgress("uniques", UNIQUES.map((u) => u.n)), UNIQUES.length);
  const uSlotCounts = {};
  for (const u of UNIQUES) uSlotCounts[u.slot] = (uSlotCounts[u.slot] || 0) + 1;
  const uSlotKinds = Object.keys(uSlotCounts).length;
  const uMaxPerSlot = Math.max(...Object.values(uSlotCounts));
  h += '<div class="cx-p">' + UNIQUES.length + " fixed fates across " + uSlotKinds + " kinds of greed" +
    (uMaxPerSlot > 1 ? " — some kinds wear up to " + uMaxPerSlot + " names" : "") +
    ". They fall under their base type until a scroll reads the name.</div>";
  for (const u of UNIQUES) {
    h += '<div class="cx-row"><span class="cx-glyph" style="color:' + RARITY_COLOR.unique + '">◆</span>' +
      '<span class="cx-name" style="color:' + RARITY_COLOR.unique + '">' + u.n + "</span>" +
      '<span class="cx-desc">' + cxSlot(u.slot) + " — " + u.flavor + "</span>" +
      cxSeen(!!B.uniques[u.n]) + "</div>";
  }

  // ---------- champions ----------
  // Ring radii come from CHAMP_AFFIXES.radius (js/monsters.js). The effect
  // texts quote inline constants: burn dps (2 + depth×0.6)×tier and the 1.4 s
  // linger (aura tick), frost slow ×0.55 (movePlayer, js/world.js), storm zap
  // every 2.4 s for randInt(3,5)+depth with LoS, stoneskin hp ×1.9 and swift
  // speed ×1.32 (spawnMonsters) — kept qualitative on purpose.
  const champKinds = Object.keys(MTYPES);
  const champAffixIds = CHAMP_AFFIXES.map((a) => a.id);
  h += cxHead("Champions", bestiaryProgress("champs", champKinds), champKinds.length, "kinds");
  h += '<div class="cx-p">A champion wears its power on the outside: its name floats above the health bar and ' +
    "its aura draws a colored ring on the ground — danger you can read before it reads you. " +
    "One affix in the shallow depths, two from depth 4. Champions always drop better loot.</div>";
  const champEffects = {
    // fire/storm resist lines ride B-098: the ring you can read is the ring
    // you can resist (fire softens the burn; storm zaps are fully resistible)
    fire: "Standing in the ring sets you burning — fire damage over time; deeper depths burn hotter, and fire resist softens it.",
    frost: "The ring slows your feet to a crawl while you stand in it. Break the ring, or break the champion.",
    storm: "Every few seconds, if the storm can see you, lightning cracks you — fully resistible shock, and the blow grows with the depth.",
    stoneskin: "No ring — but nearly double the life of its kind. Kill it fast, or not at all.",
    swift: "No ring — but a third faster than its kind. It will not wait for you.",
  };
  for (const af of CHAMP_AFFIXES) {
    const ring = af.radius ? " aura reach ~" + af.radius + " tiles" : "";
    h += '<div class="cx-row"><span class="cx-glyph" style="color:' + af.color + '">✧</span>' +
      '<span class="cx-name" style="color:' + af.color + '">' + af.label + "</span>" +
      '<span class="cx-desc">' + champEffects[af.id] + (ring ? " (" + ring.trim() + ")" : "") + "</span>" +
      cxSeen(!!B.affixes[af.id]) + "</div>";
  }
  // B-029: the kinds line + the affix tally — any of the four kinds can wear
  // the crowns above; which ones you have actually faced is the collection.
  h += '<div class="cx-p">Kinds faced as champion: ' +
    champKinds.map((k) => {
      const seen = !!B.champs[k];
      return MTYPES[k].n + ' <span class="' + (seen ? "cx-got" : "cx-no") + '">' + (seen ? "✓" : "·") + "</span>";
    }).join(" · ") +
    " &nbsp;·&nbsp; affixes faced " + bestiaryProgress("affixes", champAffixIds) + " / " + champAffixIds.length + ".</div>";

  // ---------- runes ----------
  // Names, glyphs, colors and stat descs all come from the RUNES table.
  h += cxHead("Runes", bestiaryProgress("runes", RUNE_IDS), RUNE_IDS.length);
  h += '<div class="cx-p">Runes fall from the dead — more often from champions, and every warden\u2019s hoard ' +
    "carries one. Click a rune chip in your pouch to hold it, then click identified gear with an open socket " +
    "to seat it. A rune seated in your <b>weapon</b> attunes your skills: each skill hides a stronger attuned " +
    "form — watch for the glyph badge on the skill bar. Weapon-only, never consumed, one attunement per skill.</div>";
  for (const rid of RUNE_IDS) {
    const r = RUNES[rid];
    h += '<div class="cx-row"><span class="cx-glyph" style="color:' + r.color + '">' + r.glyph + "</span>" +
      '<span class="cx-name" style="color:' + r.color + '">' + r.n + "</span>" +
      '<span class="cx-desc">' + r.desc + " when seated</span>" +
      cxSeen(!!B.runes[rid]) + "</div>";
  }

  // ---------- set pieces ----------
  // Set names, piece lists and bonus tiers all come from the SETS table.
  // B-029: every piece now has its own row (the hunt is per-piece), keyed
  // "setid:piece name" — the same key identifyItem stamps into the store.
  const setPieceIds = [];
  for (const sid of SET_IDS) for (const p of SETS[sid].pieces) setPieceIds.push(sid + ":" + p.n);
  h += cxHead("Set Pieces", bestiaryProgress("sets", setPieceIds), setPieceIds.length);
  h += '<div class="cx-p">Jade is the color of the set pieces — fixed gear from three lost orders. Wear pieces ' +
    "of one set to wake its bonuses (the tooltip on a worn piece counts them). Champions favor sets, and a " +
    "warden\u2019s hoard sometimes carries one.</div>";
  for (const sid of SET_IDS) {
    const s = SETS[sid];
    const found = s.pieces.filter((p) => B.sets[sid + ":" + p.n]).length;
    h += '<div class="cx-row" style="margin-top:6px"><span class="cx-name" style="color:' + RARITY_COLOR.set + '">' + s.n + "</span>" +
      '<span class="cx-desc">' + s.pieces.length + " pieces · " + found + " found</span></div>";
    for (const p of s.pieces) {
      h += '<div class="cx-row"><span class="cx-glyph" style="color:' + RARITY_COLOR.set + '">◆</span>' +
        '<span class="cx-name" style="color:' + RARITY_COLOR.set + '">' + p.n + "</span>" +
        '<span class="cx-desc">' + cxSlot(p.slot) + "</span>" +
        cxSeen(!!B.sets[sid + ":" + p.n]) + "</div>";
    }
    for (const b of s.bonuses) {
      // the glyph was ✓ pre-B-029 — moved to ◆ so ✓ only ever means "encountered"
      h += '<div class="cx-row"><span class="cx-glyph" style="color:' + RARITY_COLOR.set + '">◆</span>' +
        '<span class="cx-desc" style="padding-left:28px">' + b.at + " pieces — " + b.desc + "</span></div>";
    }
  }

  // ---------- the elements (B-098's triad; section added cycle 75) ----------
  // The reference the gear affixes, runes, monster types and tier riders all
  // quote — and the one system the codex never mentioned (B-054's lesson:
  // the reference must cover every hidden system). Everything quotable IS
  // data: the tier fractions come from TIERS, the bearers from MTYPES +
  // BOSS_DEFS, the colors from the champion aura table (the rings the player
  // already reads). The 75% cap and the 35% warden floor are prose keyed to
  // recalcStats/hurtPlayer and wardenFrac() (js/bosses.js) — the codex's
  // standing convention for inline constants.
  const elemColor = (id) => {
    const af = CHAMP_AFFIXES.find((a) => a.id === (id === "shock" ? "storm" : id));
    return af ? af.color : "#e8e2d0";
  };
  const bearersOf = (e) => {
    const out = [];
    for (const k in MTYPES) if (MTYPES[k].elem === e) out.push(MTYPES[k].n);
    for (const k in BOSS_DEFS) if (BOSS_DEFS[k].elem === e) out.push(BOSS_DEFS[k].name);
    return out.join(", ");
  };
  h += cxHead("The Elements");
  h += '<div class="cx-p">Every blow carries physical damage — and on the crueler tiers, elemental damage too. ' +
    "The tier decides the share: on " + TIERS.torment.n + ", " + Math.round(TIERS.torment.elem * 100) +
    "% of monster damage arrives elemental; on " + TIERS.hell.n + ", " + Math.round(TIERS.hell.elem * 100) +
    "%; each Clock past Hell leans a little further. The wardens always lean (floor 35%) — the first boss " +
    "teaches resistance. Resistance softens ONLY the elemental portion of a blow; Defense still answers the rest.</div>";
  for (const em of [{ id: "fire", n: "Fire" }, { id: "frost", n: "Frost" }, { id: "shock", n: "Shock" }]) {
    h += '<div class="cx-row"><span class="cx-glyph" style="color:' + elemColor(em.id) + '">✦</span>' +
      '<span class="cx-name" style="color:' + elemColor(em.id) + '">' + em.n + "</span>" +
      '<span class="cx-desc">Carried by ' + bearersOf(em.id) + " — answerable by " + em.n.toLowerCase() + " resistance.</span></div>";
  }
  h += '<div class="cx-p">Resist gear stacks across affixes, uniques and runes up to <b>75%</b>, the old ceiling — ' +
    "on the hard tiers it IS the counter. The damage numbers teach the triad: cyan is frost, yellow is shock, " +
    "orange is fire. And the name is the warning: Cinder Imps always chip with a little fire, even on Normal.</div>";

  // ---------- the tiers ----------
  // Names, multipliers and unlock hints all come from the TIERS table.
  // B-054: the promotion is spelled out — the codex said nothing about it
  // while the King's row still claimed the run ends where he falls (stale
  // since B-037 turned his fall into the promotion).
  h += cxHead("The Tiers");
  h += '<div class="cx-p">Choose your cruelty at the menu. Slaying a warden unlocks the next tier — and the ' +
    "crueller the tier, the richer the xp and gold it pays. The King's fall goes further: it PROMOTES the run — " +
    "the same character descends again from floor 1 at the next tier, and past Hell the Crown reforges, each " +
    "Clock compounding the Hell multipliers. The run ends only in death.</div>";
  for (const tid of TIER_IDS) {
    const t = TIERS[tid];
    const unlocked = tierUnlocked(tid);
    h += '<div class="cx-row"><span class="cx-glyph" style="color:' + (unlocked ? "var(--ember)" : "#57506a") + '">⚔</span>' +
      '<span class="cx-name" style="color:' + (unlocked ? "var(--text)" : "#57506a") + '">' + t.n + "</span>" +
      '<span class="cx-desc">' + t.desc + (unlocked ? "" : " · locked — " + t.hint) + "</span></div>";
  }

  body.innerHTML = h;
}
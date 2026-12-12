"use strict";
/* ============================================================
   EMBERFALL — the Codex (B-028, cycle 29)
   A data-driven reference screen: every number and name here is
   rendered from the LIVE game tables (RARITY_COLOR, CHAMP_AFFIXES,
   RUNES, SETS, TIERS, zoneName), so the codex can never drift from
   the game it describes. The few effect texts that quote inline
   constants (stoneskin ×1.9 hp, swift ×1.32 speed, frost ×0.55 slow,
   storm zap cadence) are deliberately qualitative — the comment at
   each row names the source constant.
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

function renderCodex() {
  const body = document.getElementById("codex-body");
  if (!body) return;
  let h = "";

  // ---------- the descent ----------
  h += '<div class="cx-h">The Descent</div>';
  h += '<div class="cx-p">Ten depths down, the Ashen King waits. The dungeon runs in four bands — ';
  h += zoneName(2) + " (1–3), " + zoneName(5) + " (4–6), " + zoneName(8) + " (7–9), " + zoneName(10) + ". ";
  h += "Two wardens seal the stair: The Whisperer Below at depth 5, The Ashen King at depth 10 — ";
  h += "the stairs stay warded until a warden falls. Death ends the run: gear, gold and levels do not carry out. ";
  h += "Only the Chronicle remembers.</div>";

  // ---------- the rarity ladder ----------
  // affix counts from rollItem (js/items.js): common 0, magic randInt(1,2),
  // rare randInt(3,4), unique fixed + 1 bonus affix at depth ≥ 4, set fixed.
  h += '<div class="cx-h">The Rarity Ladder</div>';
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

  // ---------- champions ----------
  // Ring radii come from CHAMP_AFFIXES.radius (js/monsters.js). The effect
  // texts quote inline constants: burn dps (2 + depth×0.6)×tier and the 1.4 s
  // linger (aura tick), frost slow ×0.55 (movePlayer, js/world.js), storm zap
  // every 2.4 s for randInt(3,5)+depth with LoS, stoneskin hp ×1.9 and swift
  // speed ×1.32 (spawnMonsters) — kept qualitative on purpose.
  h += '<div class="cx-h">Champions</div>';
  h += '<div class="cx-p">A champion wears its power on the outside: its name floats above the health bar and ' +
    "its aura draws a colored ring on the ground — danger you can read before it reads you. " +
    "One affix in the shallow depths, two from depth 4. Champions always drop better loot.</div>";
  const champEffects = {
    fire: "Standing in the ring sets you burning — fire damage over time, and deeper depths burn hotter.",
    frost: "The ring slows your feet to a crawl while you stand in it. Break the ring, or break the champion.",
    storm: "Every few seconds, if the storm can see you, lightning cracks you — the blow grows with the depth.",
    stoneskin: "No ring — but nearly double the life of its kind. Kill it fast, or not at all.",
    swift: "No ring — but a third faster than its kind. It will not wait for you.",
  };
  for (const af of CHAMP_AFFIXES) {
    const ring = af.radius ? " aura reach ~" + af.radius + " tiles" : "";
    h += '<div class="cx-row"><span class="cx-glyph" style="color:' + af.color + '">✧</span>' +
      '<span class="cx-name" style="color:' + af.color + '">' + af.label + "</span>" +
      '<span class="cx-desc">' + champEffects[af.id] + (ring ? " (" + ring.trim() + ")" : "") + "</span></div>";
  }

  // ---------- runes ----------
  // Names, glyphs, colors and stat descs all come from the RUNES table.
  h += '<div class="cx-h">Runes</div>';
  h += '<div class="cx-p">Runes fall from the dead — more often from champions, and every warden\u2019s hoard ' +
    "carries one. Click a rune chip in your pouch to hold it, then click identified gear with an open socket " +
    "to seat it. A rune seated in your <b>weapon</b> attunes your skills: each skill hides a stronger attuned " +
    "form — watch for the glyph badge on the skill bar. Weapon-only, never consumed, one attunement per skill.</div>";
  for (const rid of RUNE_IDS) {
    const r = RUNES[rid];
    h += '<div class="cx-row"><span class="cx-glyph" style="color:' + r.color + '">' + r.glyph + "</span>" +
      '<span class="cx-name" style="color:' + r.color + '">' + r.n + "</span>" +
      '<span class="cx-desc">' + r.desc + " when seated</span></div>";
  }

  // ---------- set pieces ----------
  // Set names, piece counts and bonus tiers all come from the SETS table.
  h += '<div class="cx-h">Set Pieces</div>';
  h += '<div class="cx-p">Jade is the color of the set pieces — fixed gear from three lost orders. Wear pieces ' +
    "of one set to wake its bonuses (the tooltip on a worn piece counts them). Champions favor sets, and a " +
    "warden\u2019s hoard sometimes carries one.</div>";
  for (const sid of Object.keys(SETS)) {
    const s = SETS[sid];
    h += '<div class="cx-row" style="margin-top:6px"><span class="cx-name" style="color:' + RARITY_COLOR.set + '">' + s.n + "</span>" +
      '<span class="cx-desc">' + s.pieces.length + " pieces</span></div>";
    for (const b of s.bonuses) {
      h += '<div class="cx-row"><span class="cx-glyph" style="color:' + RARITY_COLOR.set + '">✓</span>' +
        '<span class="cx-desc" style="padding-left:28px">' + b.at + " pieces — " + b.desc + "</span></div>";
    }
  }

  // ---------- the tiers ----------
  // Names, multipliers and unlock hints all come from the TIERS table.
  h += '<div class="cx-h">The Tiers</div>';
  h += '<div class="cx-p">Choose your cruelty at the menu. Slaying a warden unlocks the next tier — and the ' +
    "crueller the tier, the richer the xp and gold it pays.</div>";
  for (const tid of TIER_IDS) {
    const t = TIERS[tid];
    const unlocked = tierUnlocked(tid);
    h += '<div class="cx-row"><span class="cx-glyph" style="color:' + (unlocked ? "var(--ember)" : "#57506a") + '">⚔</span>' +
      '<span class="cx-name" style="color:' + (unlocked ? "var(--text)" : "#57506a") + '">' + t.n + "</span>" +
      '<span class="cx-desc">' + t.desc + (unlocked ? "" : " · locked — " + t.hint) + "</span></div>";
  }

  body.innerHTML = h;
}
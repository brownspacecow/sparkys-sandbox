"use strict";
/* ============================================================
   EMBERFALL — chronicle (B-012): the daily seed, the hall of
   fame, and the run history — the ledger's player-facing face.
   The daily seed is a pure function of the UTC date (FNV-1a),
   so every browser descends the same dungeon on the same day.
   Hall-of-fame bests persist in their own store — the run
   ledger is a rolling 60-record window and must not be the
   only home of a record.
   ============================================================ */

// localStorage key, assembled from fragments (same pipeline note as the ledger)
const HOF_STORE = ["emberfall", "chronicle"].join(".");
const CHRON_RECENT = 12; // rows in the recent-runs table

// ---------- the daily seed ----------
function utcDayKey(d) {
  const t = d || new Date();
  return t.getUTCFullYear() + "-" +
    String(t.getUTCMonth() + 1).padStart(2, "0") + "-" +
    String(t.getUTCDate()).padStart(2, "0");
}

// FNV-1a over "emberfall.daily." + the day key — deterministic across
// browsers and machines (no Date.now(), no Math.random, no locale).
function dailySeedFor(dayKey) {
  const s = "emberfall.daily." + dayKey;
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}
const todayDailySeed = () => dailySeedFor(utcDayKey());

// ---------- formatting ----------
const CHRON_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function chronDate(ts) {
  const d = new Date(ts);
  return CHRON_MONTHS[d.getMonth()] + " " + d.getDate();
}
function chronTime(sec) {
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  return m + ":" + String(s).padStart(2, "0");
}
function chronClass(rec) {
  const c = classOf(rec.class);
  return c.glyph + " " + c.name;
}
// A record's daily badge (ledger records from before B-012 carry no mode).
function chronDailyChip(rec) {
  return rec.mode === "daily" ? ' <span class="daily-chip">· daily</span>' : "";
}
// A record's difficulty badge (ledger records from before B-012b carry no tier).
function chronTierChip(rec) {
  return rec.tier && rec.tier !== "normal" ? ' <span class="tier-chip">· ' + rec.tier + "</span>" : "";
}
// A record's NG+ badge (B-060): kings felled in THIS run before it ended —
// a depth-7 death after two promotions is not a first-descent depth-7 death.
// Pre-B-037 ledger records carry no clears field and get no chip.
function chronKingsChip(rec) {
  return rec.clears > 0
    ? ' <span class="tier-chip">· ×' + rec.clears + " king" + (rec.clears === 1 ? "" : "s") + "</span>"
    : "";
}

// ---------- hall of fame (persistent — outlives the ledger window) ----------
function loadHof() {
  try {
    const v = JSON.parse(storeGet(HOF_STORE)); // B-108: the read rides the shared rule (blocked -> null -> {})
    return v && typeof v === "object" && !Array.isArray(v) ? v : {};
  } catch (e) { return {}; }
}

// Fold one finished run into the hall of fame. Records are kept whole
// (the ledger record itself) so the cards can show class/date/mode.
// B-059: promoteDifficulty also folds a "promotion" FEAT record here —
// the King's fall no longer ends the run (B-037), so the feat has no
// finished-run record of its own; the rolling ledger never sees it.
function updateHallOfFame(rec) {
  try {
    const h = loadHof();
    const first = (a, b) => (a.ts || 0) <= (b.ts || 0); // ties: first to do it
    const d = h.deepest;
    if (!d || rec.depth > d.depth ||
        (rec.depth === d.depth && (rec.kills > d.kills || (rec.kills === d.kills && first(rec, d))))) h.deepest = rec;
    if (!h.mostKills || rec.kills > h.mostKills.kills) h.mostKills = rec;
    if (!h.mostGold || rec.gold > h.mostGold.gold) h.mostGold = rec;
    // B-059: "promotion" is the B-037 successor to "victory" — the King's
    // fall promotes instead of ending the run, so the feat arrives as a
    // promotion record; both outcomes feed the card.
    if ((rec.outcome === "victory" || rec.outcome === "promotion") &&
        (!h.swiftKing || rec.time < h.swiftKing.time)) h.swiftKing = rec;
    storeSet(HOF_STORE, JSON.stringify(h)); // B-108: best-effort, like the ledger
  } catch (e) { /* the hall of fame is best-effort, like the ledger */ }
}

// One-time migration: players with ledger runs but no chronicle store
// (pre-B-012) get their hall of fame seeded from the ledger's bests, so
// past deeds are not invisible just because the store is new.
function backfillHof(log) {
  try {
    const h = loadHof();
    if (Object.keys(h).length || !log.length) return;
    for (const r of log) updateHallOfFame(r);
  } catch (e) { /* best-effort */ }
}

// ---------- the chronicle screen ----------
function hofCard(label, val, sub) {
  return '<div class="hof-card"><div class="hof-label">' + label + "</div>" +
    '<div class="hof-val">' + val + "</div>" +
    '<div class="hof-sub">' + (sub || "&nbsp;") + "</div></div>";
}

function renderChronicle() {
  const body = document.getElementById("chronicle-body");
  if (!body) return;
  const log = loadRunLog();
  backfillHof(log); // B-012: seed the hall of fame from pre-existing ledger runs
  const hof = loadHof();
  let html = "";

  // hall of fame — persisted bests, outliving the 60-run ledger window
  const dash = "—";
  html += '<div class="hof-grid">' +
    hofCard("Deepest descent", hof.deepest ? "Depth " + hof.deepest.depth : dash,
      hof.deepest ? chronClass(hof.deepest) + " · " + chronDate(hof.deepest.ts) + chronDailyChip(hof.deepest) : "no deeds yet") +
    hofCard("Most slain", hof.mostKills ? hof.mostKills.kills + " kills" : dash,
      hof.mostKills ? chronClass(hof.mostKills) + " · " + chronDate(hof.mostKills.ts) + chronDailyChip(hof.mostKills) : "no deeds yet") +
    hofCard("Most gold", hof.mostGold ? hof.mostGold.gold.toLocaleString() + " g" : dash,
      hof.mostGold ? chronClass(hof.mostGold) + " · " + chronDate(hof.mostGold.ts) + chronDailyChip(hof.mostGold) : "no deeds yet") +
    hofCard("Swiftest King", hof.swiftKing ? chronTime(hof.swiftKing.time) : dash,
      hof.swiftKing ? chronClass(hof.swiftKing) + " · " + chronDate(hof.swiftKing.ts) + chronDailyChip(hof.swiftKing) : "the King still stands") +
    "</div>";

  if (!log.length) {
    body.innerHTML = html + '<div class="chron-empty">The ledger is empty — no run has ended yet. The dark awaits.</div>';
    return;
  }

  // summary — the ledger window's counts (labelled as recent: the window rolls).
  // B-131: the kings count rides ledgerKings (telemetry.js) — the
  // outcome-victory feeder died at B-037 (promotions replaced the victory),
  // so the summary's "kings felled" read a counter that could never move
  // again; clears (B-060) + legacy victory records are the honest feeders.
  const kings = ledgerKings(log);
  const dailies = log.filter((r) => r.mode === "daily").length;
  html += '<div id="chronicle-summary">the ledger remembers the last ' + log.length + " run" + (log.length === 1 ? "" : "s") +
    " · " + kings + " king" + (kings === 1 ? "" : "s") + " felled · " + dailies + " daily descent" + (dailies === 1 ? "" : "s") + "</div>";

  // recent runs — newest first
  const rows = log.slice(-CHRON_RECENT).reverse();
  html += '<table class="chron-table"><thead><tr>' +
    "<th>When</th><th>Class</th><th>Depth</th><th>Lv</th><th>Kills</th><th>Gold</th><th>Time</th><th>The end</th><th>Seed</th>" +
    "</tr></thead><tbody>";
  for (const r of rows) {
    const end = r.outcome === "victory"
      ? '<td class="gold">👑 The King falls</td>'
      : '<td class="dim">💀 ' + causeLine(r) + "</td>";
    html += "<tr>" +
      '<td class="dim">' + chronDate(r.ts) + "</td>" +
      "<td>" + chronClass(r) + "</td>" +
      "<td>" + r.depth + "</td>" +
      "<td>" + r.level + "</td>" +
      "<td>" + r.kills + "</td>" +
      '<td class="gold">' + (r.gold || 0).toLocaleString() + "</td>" +
      '<td class="dim">' + chronTime(r.time || 0) + "</td>" +
      end +
      '<td class="dim">' + (r.seed || "?") + chronDailyChip(r) + chronTierChip(r) + chronKingsChip(r) + "</td>" +
      "</tr>";
  }
  html += "</tbody></table>";
  body.innerHTML = html;
}

window.EmberfallChronicle = { utcDayKey, dailySeedFor, todayDailySeed, loadHof, updateHallOfFame, renderChronicle };
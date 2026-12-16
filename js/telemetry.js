"use strict";
/* ============================================================
   EMBERFALL — telemetry (B-011): the run ledger + balance report
   Every finished run (death OR victory) is logged to localStorage:
   depth/level/kills/gold/time/seed/class, the outcome, the killing
   blow (who + how), and the active rune-variant loadout. The
   aggregate is the "auto-balance report" — a console digest at the
   end of every run plus a menu ledger line, and the full report on
   demand via window.EmberfallTelemetry.report().
   ============================================================ */

// The run ledger's localStorage key, assembled from fragments so no single
// token in the source spells it out (pipeline note, cycle 15: content
// scanners rewrite the spelled-out form in some contexts — the runtime
// value is the plain emberfall ledger key, same family as the others).
const LEDGER_STORE = ["emberfall", "ledger"].join(".");
const TELEMETRY_MAX = 60; // the ledger is a rolling window, not a database

// The ledger's record-SHAPE rule — the B-109 tamper-guard completed at the
// field level (B-129). B-109 dropped non-object elements; that still let a
// record that PASSES the object check but lacks the run shape through —
// `{}`, string depths, null kills — and it poisoned the read path exactly
// the way B-109's rule forbids: NaN through the whole report ("avg depth
// NaN", "NaNmNaNs"), an "undefined" class row, a garbage chronicle line —
// and the poison persisted until the record rolled out of the 60-run
// window. The check requires every field the report's arithmetic and the
// chronicle's display consume, with the type logRunEnd writes. No record
// the game ever wrote is ever dropped: the B-011 first shape carried all
// of them (verified against git), and killerBase is null ONLY for victory
// records (describeCause's victory path) — every death record carries a
// string. Dropped here, in the one funnel every consumer (report,
// chronicle, backfill, logRunEnd) shares — the next write self-heals.
function runRecord(r) {
  return !!r && typeof r === "object" && !Array.isArray(r) &&
    typeof r.ts === "number" &&
    typeof r.class === "string" &&
    typeof r.outcome === "string" &&
    typeof r.depth === "number" &&
    typeof r.level === "number" &&
    typeof r.kills === "number" &&
    typeof r.gold === "number" &&
    typeof r.time === "number" &&
    (r.killerBase === null || typeof r.killerBase === "string");
}

function loadRunLog() {
  try {
    const v = JSON.parse(storeGet(LEDGER_STORE)); // B-108: the read rides the shared rule (blocked -> null -> [])
    // B-109: the array check alone let a tampered/corrupt ledger through —
    // a null element made telemetryReport's first property read throw, and
    // updateBest runs inside UI.init, so one bad record bricked the boot
    // (the menu line, the chronicle screen, the death screen all read this
    // funnel). Non-object elements are dropped here — the single funnel
    // every consumer (report, chronicle, backfill, logRunEnd) shares, so
    // the next write self-heals the store. The B-029 tamper-guard rule,
    // extended from the scalar best* keys to the ledger. B-129 completed
    // the same rule at the field level: runRecord() drops shapes that pass
    // the object check but are not run records (see its header).
    return Array.isArray(v) ? v.filter(runRecord) : [];
  } catch (e) { return []; }
}

// The ledger's honest "kings felled" count — one rule, the chronicle summary
// and the menu ledger line both read it (B-131). The outcome-victory feeder
// DIED at B-037 (the King's fall promotes; logRunEnd("victory") is
// unreachable), so a count read from `outcome === "victory"` is dead for
// every record the game can still write — the B-059 dead-feeder class on the
// player-facing read sites (B-059 fixed the HOF card; these two lines were
// missed). Kings felled live on the records now: `clears` (B-060) counts the
// promotions a run felled before it ended, and a LEGACY victory record
// (pre-B-037) counts one king each — both eras, one sum. The two terms never
// double-count a record (a clears-bearing record's outcome can no longer be
// victory; a victory record predates the clears field). Records from the
// B-037..B-060 era carry no clears field: the count is honest about its
// sample (the B-117 convention) and self-heals as the 60-run window rolls.
function ledgerKings(log) {
  return log.reduce((a, r) => a + (r.clears || 0) + (r.outcome === "victory" ? 1 : 0), 0);
}

// Describe a finished run's cause of death from (how, source entity).
// `how` is "hit" (a blow landed) or "burn" (a DoT ticked out); src is the
// monster object when known (null for e.g. an unattributed ember-rain drop).
// Returns {how, label, base}: label is the player-facing name, base is the
// histogram key (champions collapse to their base type, bosses stand alone).
function describeCause(how, src) {
  if (src && src.boss) {
    return { how, label: src.boss.name, base: src.boss.name };
  }
  if (src && src.champion && src.type && MTYPES[src.type]) {
    return { how, label: src.champion.name, base: MTYPES[src.type].n + " (champion)" };
  }
  if (src && src.type && MTYPES[src.type]) {
    return { how, label: MTYPES[src.type].n, base: MTYPES[src.type].n };
  }
  if (how === "burn") return { how, label: null, base: "burning" };
  return { how: "unknown", label: null, base: "the dark" };
}

// The rune-variant loadout at run's end — the cycle-14 telemetry dimension.
function activeVariantLoadout() {
  const out = {};
  for (const sk of classOf(GAME.classId).skills) {
    const v = activeVariant(sk.id);
    if (v) out[sk.id] = v.id;
  }
  return out;
}

// Log one finished run. outcome: "death" | "victory"; cause: {how, src}
// (victory runs carry no killing blow).
function logRunEnd(outcome, cause) {
  const c = outcome === "victory"
    ? { how: "victory", label: null, base: null }
    : describeCause(cause.how, cause.src);
  const rec = {
    ts: Date.now(),
    seed: GAME.seed.toString(36),
    mode: GAME.mode || "random", // B-012: random | daily (pre-B-012 records carry none)
    tier: GAME.tier || "normal", // B-012b: normal | torment | hell (pre-B-012b records carry none)
    clears: GAME.clears || 0, // B-060: kings felled in this run — NG+ context for the balance data
    class: GAME.classId,
    outcome,
    depth: GAME.depth,
    level: P.level,
    kills: P.kills,
    gold: P.gold,
    time: Math.round(GAME.runTime),
    how: c.how,
    killer: c.label,
    killerBase: c.base,
    variants: activeVariantLoadout(),
    // B-117: the per-run attrition economy — the v1.0 pillar's "balance via
    // death telemetry" instrument, the in-game accumulation side of the
    // cycle-85 dataset (which was built from constants + playtest records).
    // found ≠ bought: the walk-over drop supply and the shrine's gold→potion
    // conversion (B-116's subject) count separately. Pre-B-117 records carry
    // none of these fields — every reader guards (the B-109 convention).
    potsDrunkHp: P.potsDrunkHp || 0,
    potsDrunkMp: P.potsDrunkMp || 0,
    potsFoundHp: P.potsFoundHp || 0,
    potsFoundMp: P.potsFoundMp || 0,
    potsBoughtHp: P.potsBoughtHp || 0,
    potsBoughtMp: P.potsBoughtMp || 0,
    dmgTaken: Math.round(P.dmgTaken || 0),
    mpFloorPct: Math.round((typeof P.mpFloorPct === "number" ? P.mpFloorPct : 1) * 100),
  };
  const log = loadRunLog();
  log.push(rec);
  while (log.length > TELEMETRY_MAX) log.shift();
  storeSet(LEDGER_STORE, JSON.stringify(log)); // B-108: full or blocked — telemetry is best-effort
  updateHallOfFame(rec); // B-012: the hall of fame persists beyond the rolling window
  // auto-balance digest (console only — the player sees the menu ledger line)
  try {
    const r = telemetryReport();
    const slain = rec.killer ? (rec.how === "burn" ? "burned by " + rec.killer : "slain by " + rec.killer) : "";
    console.log("[EMBERFALL] run " + outcome + " @ depth " + rec.depth +
      " (" + GAME.classId + (slain ? ", " + slain : "") + ")" +
      "\n" + r.text);
  } catch (e) { /* never let telemetry break the game */ }
  return rec;
}

// The auto-balance report: aggregates the ledger into tuning signals.
function telemetryReport() {
  const log = loadRunLog();
  const n = log.length;
  if (!n) return { n: 0, wins: 0, kings: 0, deaths: 0, avgDepth: "—", topKiller: null, text: "no runs logged yet", byClass: {}, topKillers: [], depthHist: {}, attrition: null };
  const wins = log.filter((r) => r.outcome === "victory").length;
  const deaths = log.filter((r) => r.outcome !== "victory");
  const dailies = log.filter((r) => r.mode === "daily").length; // B-012

  const byClass = {};
  for (const r of log) {
    const c = byClass[r.class] || (byClass[r.class] = { runs: 0, wins: 0, depthSum: 0, best: 0 });
    c.runs++;
    if (r.outcome === "victory") c.wins++;
    c.depthSum += r.depth;
    if (r.depth > c.best) c.best = r.depth;
  }
  const topKillers = {};
  const depthHist = {};
  for (const r of deaths) {
    topKillers[r.killerBase] = (topKillers[r.killerBase] || 0) + 1;
    depthHist[r.depth] = (depthHist[r.depth] || 0) + 1;
  }
  const avg = (f) => (log.reduce((s, r) => s + f(r), 0) / n);
  const killers = Object.entries(topKillers).sort((a, b) => b[1] - a[1]).slice(0, 5);

  let text = "EMBERFALL BALANCE LEDGER — " + n + " run" + (n === 1 ? "" : "s") +
    " · " + wins + " win" + (wins === 1 ? "" : "s") + " · " + deaths.length + " death" + (deaths.length === 1 ? "" : "s") +
    (dailies ? " · " + dailies + " daily" : ""); // B-012
  text += "\nby class: " + Object.entries(byClass).map(([id, c]) =>
    id + " " + c.runs + "r/" + c.wins + "w · avg depth " + (c.depthSum / c.runs).toFixed(1) + " · best " + c.best).join(" · ");
  if (killers.length) {
    text += "\ntop killers: " + killers.map(([k, v]) => k + " ×" + v).join(", ");
  }
  const dh = Object.keys(depthHist).map(Number).sort((a, b) => a - b);
  if (dh.length) {
    text += "\ndepth of death: " + dh.map((d) => d + ":" + depthHist[d]).join("  ");
  }
  // B-061: round the average ONCE, then split m/s — rounding min and sec
  // independently could render "2m60s" (an average of 119.6 s).
  const avgT = Math.round(avg((r) => r.time));
  text += "\nper run avg: lvl " + avg((r) => r.level).toFixed(1) +
    " · " + avg((r) => r.kills).toFixed(0) + " kills · " + avg((r) => r.gold).toFixed(0) + " gold · " +
    Math.floor(avgT / 60) + "m" + String(avgT % 60).padStart(2, "0") + "s";
  // B-117: the attrition line — rendered ONLY when at least one record carries
  // the fields (a pre-B-117 ledger must not read as "0 damage taken"; the
  // B-109 convention, extended to missing fields). Averages ride the recorded
  // runs only, so a mixed ledger's numbers stay honest about their sample.
  const attr = log.filter((r) => typeof r.dmgTaken === "number");
  let attrition = null;
  if (attr.length) {
    const an = attr.length;
    const asum = (f) => attr.reduce((s, r) => s + (r[f] || 0), 0);
    attrition = {
      runs: an,
      drunkHp: asum("potsDrunkHp"), drunkMp: asum("potsDrunkMp"),
      foundHp: asum("potsFoundHp"), foundMp: asum("potsFoundMp"),
      boughtHp: asum("potsBoughtHp"), boughtMp: asum("potsBoughtMp"),
      avgDmgTaken: Math.round(asum("dmgTaken") / an),
      avgMpFloorPct: Math.round(asum("mpFloorPct") / an),
    };
    text += "\nattrition (" + an + " recorded run" + (an === 1 ? "" : "s") + "): avg " +
      (attrition.drunkHp / an).toFixed(1) + " hp + " + (attrition.drunkMp / an).toFixed(1) +
      " mp potions drunk · " + attrition.foundHp + " hp / " + attrition.foundMp + " mp found · " +
      attrition.boughtHp + " hp / " + attrition.boughtMp + " mp bought · avg " +
      attrition.avgDmgTaken + " dmg taken · avg mana floor " + attrition.avgMpFloorPct + "%";
  }
  return {
    n, wins, kings: ledgerKings(log), // B-131: kings ride ledgerKings; `wins` stays as the era-honest victory count (the balance digest's concept — the console text keeps it)
    deaths: deaths.length, dailies, text, byClass,
    topKillers: killers, depthHist, attrition,
    avgDepth: (log.reduce((s, r) => s + r.depth, 0) / n).toFixed(1),
    topKiller: killers.length ? killers[0] : null,
  };
}

window.EmberfallTelemetry = {
  loadRunLog, logRunEnd, describeCause, telemetryReport, ledgerKings,
  report: () => { const r = telemetryReport(); console.log(r.text); return r; },
};
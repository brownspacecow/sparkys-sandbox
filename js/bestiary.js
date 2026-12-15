"use strict";
/* ============================================================
   EMBERFALL — the bestiary (B-029, cycle 30): the seen/unseen
   layer under the Codex. Tracks what the player has ACTUALLY
   encountered across every run — runes picked up, set pieces
   and uniques identified, champion kinds and affixes woken,
   wardens faced — persisted in its own store. The Codex marks
   each entry (✓ seen / · not yet) and counts progress per
   section, so the reference screen doubles as a collection.
   Best-effort by design: a corrupt or blocked store falls back
   to empty and never breaks a run (the ledger's rule).
   ============================================================ */

// localStorage key, assembled from fragments (same pipeline note as the
// ledger and the hall of fame — cycle 15).
const BESTIARY_STORE = ["emberfall", "bestiary"].join(".");

// The six collections. Ids inside a category are validated against the
// live game tables at RENDER time (codex.js counts only ids that still
// exist), so stale ids from removed content can never inflate progress.
const BESTIARY_CATS = ["runes", "sets", "uniques", "champs", "affixes", "bosses"];

let _bestiary = null; // lazy cache — loaded once, saved on every new mark

function bestiaryLoad() {
  if (_bestiary) return _bestiary;
  _bestiary = {};
  for (const cat of BESTIARY_CATS) _bestiary[cat] = {};
  try {
    const v = JSON.parse(storeGet(BESTIARY_STORE)); // B-108: the read rides the shared rule (blocked -> null -> {})
    if (v && typeof v === "object" && !Array.isArray(v)) {
      for (const cat of BESTIARY_CATS) {
        const c = v[cat];
        if (c && typeof c === "object" && !Array.isArray(c)) {
          for (const k in c) if (c[k] === true) _bestiary[cat][String(k)] = true;
        }
      }
    }
  } catch (e) { /* corrupt or blocked — start empty; the next mark overwrites */ }
  return _bestiary;
}

// Record one encounter. Cheap no-op when known or bogus — the hot paths
// (wake checks, pickups, identifies) call this freely. Never throws: the
// bestiary is best-effort, like the ledger — a checklist never breaks a run.
function bestiaryMark(cat, id) {
  try {
    if (typeof id !== "string" || !id) return;
    const b = bestiaryLoad();
    const box = b[cat];
    if (!box || box[id]) return; // known, or a category/name that cannot exist
    box[id] = true;
    storeSet(BESTIARY_STORE, JSON.stringify(b)); // B-108: full or blocked — telemetry of the soul is best-effort too
  } catch (e) { /* corrupt mid-write or blocked — the next mark retries */ }
}

// A champion first stirs: its kind AND its affixes are encountered together.
function bestiaryChampion(m) {
  if (!m || !m.champion) return;
  bestiaryMark("champs", m.type);
  for (const af of m.champion.affixes) bestiaryMark("affixes", af.id);
}

// Progress for a section: how many of `ids` (the live table's ids) are seen.
function bestiaryProgress(cat, ids) {
  const b = bestiaryLoad();
  const box = b[cat] || {};
  let n = 0;
  for (const id of ids) if (box[id]) n++;
  return n;
}

window.EmberfallBestiary = { load: bestiaryLoad, mark: bestiaryMark, progress: bestiaryProgress };
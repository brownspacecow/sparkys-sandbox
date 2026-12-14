"use strict";
/* ============================================================
   EMBERFALL — B-008: corner minimap + full automap (Tab)
   North-up orthographic maps (D2 style). Fog-of-war memory
   (dun.explored) is the source of truth: the map only remembers
   what the player has seen. Drawn in screen space on the main
   canvas after lighting + vignette — no DOM, no second canvas.
   ============================================================ */

const MAP_R = 16;      // corner minimap: tiles of visibility around the player
const MAP_PANEL = 148; // corner minimap panel size (px)

function toggleMap() {
  if (GAME.state !== "playing") return; // Tab is a playing-state key
  GAME.mapOpen = !GAME.mapOpen;
  GAME.mapOpenT = 0;
  AudioEngine.sfx.uiClick();
  // B-026: first open teaches what the automap is for (the legend already
  // lists the markers; the hint names the map itself). Opening only —
  // closing must not re-fire (the id dedupes anyway, but this is cleaner).
  if (GAME.mapOpen) hint("map", "The automap — your explored depths; stairs, shrine and warden are marked", "#d8d2b8");
}

function mapRoundedRect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

// Explored terrain as flat rects: (ox, oy) = screen position of grid tile
// (0,0), s = px per tile. Explored floors get a faint checker; seen wall
// blocks read as darker masses; anything unexplored stays black.
// B-077: wall visibility is wallVisible (the tile itself explored OR an
// explored ORTHOGONAL neighbour) — the same rule drawDepthSorted applies in
// the main view. The old leading `!e[i] continue` guard ran before this
// branch and made the wallVisible call unreachable: walls beside explored
// floor never drew, and the map's explored edge lost its wall line. Each
// tile class now carries its own visibility test.
function drawMapTerrain(c, dun, ox, oy, s) {
  const e = dun.explored, tiles = dun.tiles;
  for (let y = 0; y < dun.h; y++) {
    for (let x = 0; x < dun.w; x++) {
      const i = y * dun.w + x;
      const t = tiles[i];
      let col;
      if (t === T.VOID) {
        if (!wallVisible(dun, x, y)) continue; // never-seen wall stays hidden
        col = "#241d2e"; // wall block, seen from above
      } else {
        if (!e[i]) continue; // floor memory: the tile itself must be explored
        if (t === T.STAIRS_DOWN || t === T.STAIRS_UP) {
          col = "#4a4152"; // stair tiles read as floor; markers go on top
        } else {
          col = ((x + y) & 1) ? "#443c50" : "#3e3648";
        }
      }
      c.fillStyle = col;
      c.fillRect(ox + x * s, oy + y * s, s + 0.5, s + 0.5); // +0.5 hides seams
    }
  }
}

// Markers: stairs down (gold diamond, once seen), entry (dim square),
// awake boss (pulsing red — readable danger on the map, Pillar 3),
// player (pulsing ember dot).
function drawMapMarkers(c, dun, ox, oy, s) {
  const st = dun.stairs;
  if (dun.stairsRevealed !== false && dun.explored[st.y * dun.w + st.x]) { // B-036: sealed stair stays off the map
    const mx = ox + (st.x + 0.5) * s, my = oy + (st.y + 0.5) * s;
    const r = Math.max(2.4, s * 0.44);
    c.fillStyle = "#e8c34d";
    c.beginPath();
    c.moveTo(mx, my - r); c.lineTo(mx + r, my);
    c.lineTo(mx, my + r); c.lineTo(mx - r, my);
    c.closePath(); c.fill();
  }
  const en = dun.entry;
  if (dun.explored[en.y * dun.w + en.x]) {
    const r = Math.max(1.4, s * 0.22);
    c.fillStyle = "rgba(170,160,140,0.55)";
    c.fillRect(ox + (en.x + 0.5) * s - r, oy + (en.y + 0.5) * s - r, r * 2, r * 2);
  }
  // B-018: the Wandering Shrine — a warm gold diamond, once seen
  const sh = dun.shrine;
  if (sh && dun.explored[Math.floor(sh.y) * dun.w + Math.floor(sh.x)]) {
    const mx = ox + sh.x * s, my = oy + sh.y * s;
    const r = Math.max(2.4, s * 0.44);
    c.fillStyle = "#ffd9a0";
    c.beginPath();
    c.moveTo(mx, my - r); c.lineTo(mx + r, my);
    c.lineTo(mx, my + r); c.lineTo(mx - r, my);
    c.closePath(); c.fill();
  }
  // B-095: the Odds Peddler — an amethyst diamond, once seen
  const pd = dun.peddler;
  if (pd && dun.explored[Math.floor(pd.y) * dun.w + Math.floor(pd.x)]) {
    const mx = ox + pd.x * s, my = oy + pd.y * s;
    const r = Math.max(2.4, s * 0.44);
    c.fillStyle = "#d9a2ff";
    c.beginPath();
    c.moveTo(mx, my - r); c.lineTo(mx + r, my);
    c.lineTo(mx, my + r); c.lineTo(mx - r, my);
    c.closePath(); c.fill();
  }
  for (const m of monsters) {
    if (!m.boss || m.dead || m.state === "idle") continue;
    const mx = ox + m.x * s, my = oy + m.y * s;
    const r = Math.max(2.6, s * 0.5) * (1 + 0.18 * Math.sin(Render.time * 6));
    c.fillStyle = "#ff4d6b";
    c.beginPath(); c.arc(mx, my, r, 0, TAU); c.fill();
  }
  const pu = 0.7 + 0.3 * Math.sin(Render.time * 4);
  const px = ox + P.x * s, py = oy + P.y * s;
  c.fillStyle = "rgba(255,138,61," + (0.3 * pu).toFixed(3) + ")";
  c.beginPath(); c.arc(px, py, Math.max(4.5, s * 0.95), 0, TAU); c.fill();
  c.fillStyle = "#ffd9a0";
  c.beginPath(); c.arc(px, py, Math.max(1.8, s * 0.34), 0, TAU); c.fill();
}

// ---------- corner minimap (always on during play) ----------
function drawMapCorner(c) {
  const dun = GAME.dun;
  if (!dun) return;
  const span = MAP_R * 2 + 1;
  const inner = MAP_PANEL - 10;
  const s = inner / span;
  // window clamped to the map so the panel never shows empty margin
  const x0 = clamp(Math.floor(P.x) - MAP_R, 0, Math.max(0, dun.w - span));
  const y0 = clamp(Math.floor(P.y) - MAP_R, 0, Math.max(0, dun.h - span));
  // B-094: the corner map clears the boss bar's band at every breakpoint.
  // Above 490px the bar sits at top:54px (bottom ≈86) and py=96 clears it.
  // At ≤490px — the B-088 wrap breakpoint — the bar moves to top:100px and
  // its worst case (a name wrapped to two lines, measured at 320px) reaches
  // y≈150, so on phones the map's home is 156: below the bar band, clear of
  // the wrapped topbar rows, and still far above the bottom bar (the tightest
  // real viewport, 568×320 landscape, keeps a 2px gap at py=96; portrait
  // heights ≥568 leave ≥150px). Static rule keyed to the same breakpoint the
  // CSS uses (exact at 490/491); no per-frame DOM reads, no movement.
  const px = Render.W - MAP_PANEL - 14;
  const py = Render.W <= 490 ? 156 : 96;
  const tox = px + 5 - x0 * s, toy = py + 5 - y0 * s;
  c.save();
  mapRoundedRect(c, px, py, MAP_PANEL, MAP_PANEL, 9);
  c.fillStyle = "rgba(10,8,14,0.78)";
  c.fill();
  c.save();
  mapRoundedRect(c, px, py, MAP_PANEL, MAP_PANEL, 9);
  c.clip();
  drawMapTerrain(c, dun, tox, toy, s);
  drawMapMarkers(c, dun, tox, toy, s);
  c.restore();
  mapRoundedRect(c, px, py, MAP_PANEL, MAP_PANEL, 9);
  c.strokeStyle = "#2a2233";
  c.lineWidth = 1;
  c.stroke();
  c.restore();
}

// ---------- full automap (Tab overlay) ----------
function drawMapFull(c, dt) {
  const dun = GAME.dun;
  if (!dun) return;
  GAME.mapOpenT = Math.min(1, GAME.mapOpenT + dt * 7); // quick fade-in
  c.save();
  c.globalAlpha = GAME.mapOpenT;
  c.fillStyle = "rgba(5,4,9,0.88)";
  c.fillRect(0, 0, Render.W, Render.H);

  // title block (top band, clear of the topbar pills)
  const titleY = Math.min(64, Render.H * 0.09);
  c.textAlign = "center";
  c.fillStyle = "#c8a660";
  c.font = "700 22px Georgia, serif";
  c.fillText("DEPTH " + dun.depth + " \u2014 " + zoneName(dun.depth), Render.W / 2, titleY);
  c.font = "italic 12px Georgia, serif";
  c.fillStyle = "#6a6252";
  c.fillText("the map remembers only what you have seen", Render.W / 2, titleY + 21);

  // legend row (stays in the top band — the bottom HUD owns the screen's floor)
  const legendY = titleY + 47;
  const entries = [
    { dot: true, color: "#ffd9a0", label: "you" },
    { dot: false, color: "#e8c34d", label: "stairs down" },
  ];
  if (dun.shrine) entries.push({ dot: false, color: "#ffd9a0", label: "shrine" }); // B-018
  if (dun.peddler) entries.push({ dot: false, color: "#d9a2ff", label: "peddler" }); // B-095
  if (BOSS_DEPTH[dun.depth]) entries.push({ dot: true, color: "#ff4d6b", label: "warden" });
  c.font = "12.5px Georgia, serif";
  c.textAlign = "left";
  const gap = 150;
  let lx = Render.W / 2 - ((entries.length - 1) * gap) / 2 - 40;
  for (const en of entries) {
    if (en.dot) {
      c.fillStyle = en.color;
      c.beginPath(); c.arc(lx, legendY - 4, 3.6, 0, TAU); c.fill();
    } else {
      c.fillStyle = en.color;
      c.beginPath();
      c.moveTo(lx, legendY - 8.4); c.lineTo(lx + 4.4, legendY - 4);
      c.lineTo(lx, legendY + 0.4); c.lineTo(lx - 4.4, legendY - 4);
      c.closePath(); c.fill();
    }
    c.fillStyle = "#9a917c";
    c.fillText(en.label, lx + 10, legendY);
    lx += gap;
  }
  c.fillStyle = "#57506a";
  c.fillText("TAB \u2014 close", lx + 6, legendY);

  // map panel: the whole middle band between title block and bottom HUD
  const topM = legendY + 20, botM = 138;
  const boxW = Math.min(Render.W * 0.78, 1020);
  const boxH = Math.max(120, Render.H - topM - botM);
  const s = Math.min(boxW / dun.w, boxH / dun.h);
  const ox = (Render.W - dun.w * s) / 2;
  const oy = topM + (boxH - dun.h * s) / 2;
  c.fillStyle = "rgba(12,9,17,0.65)";
  c.fillRect(ox - 10, oy - 10, dun.w * s + 20, dun.h * s + 20);
  c.strokeStyle = "#2a2233";
  c.lineWidth = 1;
  c.strokeRect(ox - 10.5, oy - 10.5, dun.w * s + 21, dun.h * s + 21);
  drawMapTerrain(c, dun, ox, oy, s);
  drawMapMarkers(c, dun, ox, oy, s);
  c.restore();
}

// ---------- dispatcher (called at the end of renderGame) ----------
function drawMaps(c, dt) {
  if (!GAME.dun) return;
  if (GAME.state === "playing" && GAME.mapOpen) { drawMapFull(c, dt); return; }
  if (GAME.state === "playing" || GAME.state === "inv" || GAME.state === "shop") drawMapCorner(c); // B-018: the shop keeps the corner map, like the inventory
}
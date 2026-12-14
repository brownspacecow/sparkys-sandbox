"use strict";
/* ============================================================
   EMBERFALL — isometric renderer
   ============================================================ */

const Render = {
  canvas: null, ctx: null, W: 0, H: 0, DPR: 1,
  camX: 0, camY: 0,
  shakeT: 0, shakeAmp: 0,
  time: 0,
  mask: null, maskCtx: null,
  vignette: null,
  pal: null,
  zone: 0,
  // B-014: performance pass state
  maxDPR: 2,        // adaptive ceiling — the frame-time governor steps it down
  lowEnd: false,    // weak-device flag (cores/memory heuristic) — clamps to 1×
  baseDpr: 1,       // B-062: native device ratio (after the low-end clamp) —
                    // the governor steps against this, not against maxDPR alone
  qAcc: 0, qN: 0, qCooldown: 0, // frame-time governor accumulators
  init(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.resize();
    window.addEventListener("resize", () => this.resize());
  },
  resize() {
    // B-014: low-end clamp — machines with few cores / little memory render at
    // 1× pixels. (B-062 note: at that floor the governor has nothing left to
    // step — it only moves the effective scale, and 1× is its floor too.)
    const hc = navigator.hardwareConcurrency || 8;
    const dm = navigator.deviceMemory || 8;
    this.lowEnd = hc <= 4 || dm <= 4;
    let dpr = window.devicePixelRatio || 1;
    if (this.lowEnd) dpr = Math.min(dpr, 1);
    this.baseDpr = dpr; // B-062: the native ratio the governor must respect
    this.DPR = Math.max(0.5, Math.min(dpr, this.maxDPR));
    this.W = window.innerWidth;
    this.H = window.innerHeight;
    this.canvas.width = this.W * this.DPR;
    this.canvas.height = this.H * this.DPR;
    this.canvas.style.width = this.W + "px";
    this.canvas.style.height = this.H + "px";
    if (!this.mask) this.mask = document.createElement("canvas");
    // B-014: the lighting mask is a soft darkness overlay — render it at half
    // resolution and upscale on composite. Visually identical (smooth
    // gradients, no hard edges), ~4× less fill per frame: the mask pass was
    // the renderer's biggest cost (measured ~6 ms/frame in the CPU-rasterized
    // test browser at 1440×740).
    this.mask.width = Math.max(2, Math.ceil(this.W * this.DPR / 2));
    this.mask.height = Math.max(2, Math.ceil(this.H * this.DPR / 2));
    this.maskCtx = this.mask.getContext("2d");
    const g = this.ctx.createRadialGradient(
      this.W / 2, this.H / 2, Math.min(this.W, this.H) * 0.34,
      this.W / 2, this.H / 2, Math.max(this.W, this.H) * 0.74);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, "rgba(0,0,0,0.55)");
    this.vignette = g;
  },
  shake(amp) {
    this.shakeAmp = Math.min(1, this.shakeAmp + amp);
    this.shakeT = 0.4;
  },
  // B-014: frame-time governor — sustained slowness steps the render scale
  // down (never up; oscillation is worse than a soft image). 120-frame
  // window (~2 s), 6 s cooldown between steps, floor at 1×. (B-062: a step
  // only happens when it ACTUALLY lowers the effective scale — on a device
  // already at or below the floor there is nothing to step.)
  qualityTick(dt) {
    if (this.qCooldown > 0) { this.qCooldown -= dt; return; }
    this.qAcc += dt; this.qN++;
    if (this.qN < 120) return;
    const avg = this.qAcc / this.qN;
    this.qAcc = 0; this.qN = 0;
    if (avg <= 0.026) return; // ~38 fps sustained
    // B-062: the old test (DPR > 1) burned its most valuable steps on no-ops:
    // on a device with devicePixelRatio 1.5 (Windows 150% scaling — common),
    // the first two "step-downs" logged a change while the effective scale
    // stayed min(1.5, 1.75) = min(1.5, 2) = 1.5 — nothing moved, and the 6 s
    // cooldown bought no relief while the frame rate stayed low. The step now
    // targets the next EFFECTIVE notch directly: cur = min(baseDpr, maxDPR)
    // is the scale the frame actually uses; drop it one 0.25 notch (floor 1×)
    // and set maxDPR to that value — one step, one cooldown, an honest log.
    // (A naive "only step if maxDPR - 0.25 < cur" test would deadlock the
    // governor on exactly those devices: maxDPR could never start falling.
    // Devices already at the 1× floor — low-end clamp or stepped down —
    // never step, same as before, now without the misleading log.)
    const cur = Math.min(this.baseDpr, this.maxDPR);
    const target = Math.max(1, cur - 0.25);
    if (target < cur - 1e-9) {
      this.maxDPR = target;
      this.qCooldown = 6;
      this.resize(); // moves DPR to target; log the scale the frame now uses
      console.info("[EMBERFALL] frame rate low (avg " + (avg * 1000).toFixed(1) +
        " ms/frame) — render scale stepped down to " + this.DPR + "×");
    }
  },
};
function shakeCamera(amp) { Render.shake(amp); }

// B-006: depth-band biomes — each band has its own stone, decor and mood.
// [Catacombs, Ashen Halls, Ember Keep, King's Court]
const ZONE_PALS = [
  { // Catacombs — cold grey-brown bone stone
    floor: ["#1b1712", "#1f1a14", "#171310"],
    wallTop: ["#332a1f", "#2c241a", "#3a3024"],
    wallL: ["#191309", "#150f07", "#1d160b"],
    wallR: ["#241b10", "#1f1709", "#2a2013"],
    // B-017: dressed stone for the door frames — a shade brighter than the
    // rough walls so the frames read as worked architecture
    frame: { S: "#2b2315", E: "#382e1d", T: "#4a3c28", trim: "rgba(219,208,180,0.13)" },
  },
  { // Ashen Halls — ashen grey, fires long dead
    floor: ["#1c1a16", "#211e19", "#181612"],
    wallTop: ["#3b372f", "#332f28", "#423d34"],
    wallL: ["#161310", "#121009", "#1a1712"],
    wallR: ["#221e18", "#1d1a15", "#27231c"],
    frame: { S: "#332f27", E: "#423d33", T: "#565043", trim: "rgba(200,199,192,0.11)" },
  },
  { // Ember Keep — charred red brick, heat still in the walls
    floor: ["#251410", "#2a1712", "#1f100c"],
    wallTop: ["#47251a", "#3d1f16", "#502b1e"],
    wallL: ["#22100a", "#1c0c07", "#27130b"],
    wallR: ["#321a10", "#2b150d", "#381e12"],
    frame: { S: "#391d11", E: "#4a2718", T: "#5f3322", trim: "rgba(255,110,40,0.20)" },
  },
  { // King's Court — black stone threaded with gold
    floor: ["#1e1910", "#231e13", "#1a150d"],
    wallTop: ["#4a3a17", "#413212", "#53411b"],
    wallL: ["#1f170a", "#1a1207", "#241b0c"],
    wallR: ["#312510", "#2a1f0d", "#372a13"],
    frame: { S: "#342910", E: "#463715", T: "#5c4a1e", trim: "rgba(232,195,77,0.20)" },
  },
];
function zoneIndex(depth) {
  return clamp(Math.floor((depth - 1) / 3), 0, 3);
}

function diamond(c, sx, sy) {
  c.beginPath();
  c.moveTo(sx, sy - TH2);
  c.lineTo(sx + TW2, sy);
  c.lineTo(sx, sy + TH2);
  c.lineTo(sx - TW2, sy);
  c.closePath();
}

function wallVisible(dun, x, y) {
  const e = dun.explored;
  if (e[y * dun.w + x]) return true;
  return (x > 0 && e[y * dun.w + x - 1]) || (x < dun.w - 1 && e[y * dun.w + x + 1]) ||
    (y > 0 && e[(y - 1) * dun.w + x]) || (y < dun.h - 1 && e[(y + 1) * dun.w + x]);
}

// ---------- floor ----------
// B-014: the static per-tile floor paint — shared by the direct path and the
// offscreen cache so the two can never drift. `noSeam` skips the Keep's
// ember seam (it pulses with Render.time; the cache path draws it in a
// small per-frame dynamic pass instead).
function floorTileStatic(c, dun, x, y, sx, sy, noSeam) {
  const pal = Render.pal;
  const t = dun.tiles[y * dun.w + x];
  const hv = tileHash(x, y);
  c.fillStyle = pal.floor[hv < 0.33 ? 0 : hv < 0.66 ? 1 : 2];
  diamond(c, sx, sy);
  c.fill();
  c.strokeStyle = "rgba(0,0,0,0.22)";
  c.lineWidth = 1;
  c.stroke();
  // B-015: per-tile wear / staining — flagstones sink, damp leaves moss
  const h2 = tileHash(x * 7 + 3, y * 5 + 11);
  if (h2 > 0.82) { // worn, sunken flagstone with inset seam
    c.fillStyle = "rgba(0,0,0,0.10)";
    diamond(c, sx, sy);
    c.fill();
    c.strokeStyle = "rgba(0,0,0,0.30)";
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(sx, sy - TH2 * 0.62);
    c.lineTo(sx + TW2 * 0.62, sy);
    c.lineTo(sx, sy + TH2 * 0.62);
    c.lineTo(sx - TW2 * 0.62, sy);
    c.closePath();
    c.stroke();
  } else if (h2 > 0.72) { // damp / moss stain
    c.fillStyle = "rgba(96,112,62,0.07)";
    c.beginPath();
    c.ellipse(sx + (h2 - 0.77) * 60, sy + 2, TW2 * 0.55, TH2 * 0.55, 0, 0, TAU);
    c.fill();
  }
  if (hv > 0.93) { // crack detail
    c.strokeStyle = "rgba(0,0,0,0.4)";
    c.beginPath();
    c.moveTo(sx - 12 + hv * 24, sy - 5);
    c.lineTo(sx + 4 - hv * 10, sy + 7);
    c.stroke();
  } else if (hv > 0.88) { // B-015: jagged hairline crack variant
    c.strokeStyle = "rgba(0,0,0,0.3)";
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(sx - 10, sy - 3 + hv * 8);
    c.lineTo(sx - 2, sy + 2);
    c.lineTo(sx + 9, sy - 1);
    c.stroke();
  }
  if (hv < 0.04) { // rare bone/rubble speck
    c.fillStyle = "rgba(190,180,150,0.10)";
    c.fillRect(sx - 4 + hv * 80, sy - 2, 3, 1.5);
  }
  // B-006: zone-specific floor character (deterministic overlays)
  const hz = tileHash(x * 29 + 7, y * 31 + 13);
  if (Render.zone === 1) {
    if (hz < 0.10) { // ash drift — pale wind-laid smudge
      c.fillStyle = "rgba(158,152,140,0.055)";
      c.beginPath();
      c.ellipse(sx + (hz - 0.05) * 50, sy + 1, TW2 * 0.6, TH2 * 0.55, 0, 0, TAU);
      c.fill();
    } else if (hz < 0.14) { // soot scorch — old fire left its mark
      c.fillStyle = "rgba(10,8,6,0.16)";
      c.beginPath();
      c.ellipse(sx, sy, TW2 * 0.5, TH2 * 0.5, 0, 0, TAU);
      c.fill();
    }
  } else if (Render.zone === 2) {
    if (hz < 0.07) {
      // glowing ember seam — the keep still burns below (pulsing; drawn
      // inline here, and shared by any future cached-floor experiment)
      if (!noSeam) floorTileSeam(c, sx, sy, hz);
    } else if (hz < 0.13) { // scorch mark
      c.fillStyle = "rgba(12,8,5,0.18)";
      c.beginPath();
      c.ellipse(sx, sy + 1, TW2 * 0.55, TH2 * 0.5, 0, 0, TAU);
      c.fill();
    }
  } else if (Render.zone === 3) {
    if (hz < 0.06) { // gold-inlaid diamond — royal floorwork
      c.strokeStyle = "rgba(232,195,77,0.11)";
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(sx, sy - TH2 * 0.6);
      c.lineTo(sx + TW2 * 0.6, sy);
      c.lineTo(sx, sy + TH2 * 0.6);
      c.lineTo(sx - TW2 * 0.6, sy);
      c.closePath();
      c.stroke();
    } else if (hz < 0.09) { // crimson banner remnant
      c.fillStyle = "rgba(122,30,36,0.12)";
      c.fillRect(sx - 5, sy - 2 + hz * 30, 10, 3.2);
    }
  }
  // B-015: static floor props — skull / rubble / bones on ~5% of tiles
  // (B-006: prop set swaps per biome)
  const h3 = tileHash(x * 13 + 5, y * 17 + 2);
  if (h3 < 0.05 && t !== T.STAIRS_DOWN && t !== T.STAIRS_UP) {
    drawFloorProp(c, sx, sy, h3 * 20, Render.zone);
  }
}

// B-014: the pulsing ember seam of the Keep — animated, so it lives outside
// the floor cache and is drawn per frame over the visible tiles.
function floorTileSeam(c, sx, sy, hz) {
  const pu = 0.5 + 0.5 * Math.sin(Render.time * 2.2 + hz * 90);
  c.save();
  c.globalCompositeOperation = "lighter";
  c.strokeStyle = "rgba(255,120,40," + (0.10 + pu * 0.10).toFixed(3) + ")";
  c.lineWidth = 1.2;
  c.beginPath();
  c.moveTo(sx - TW2 * 0.5, sy);
  c.lineTo(sx - TW2 * 0.1, sy + TH2 * 0.18);
  c.lineTo(sx + TW2 * 0.25, sy - TH2 * 0.12);
  c.lineTo(sx + TW2 * 0.5, sy + TH2 * 0.05);
  c.stroke();
  c.restore();
}

// B-014: direct path — the floor renderer. The per-tile paint lives in
// floorTileStatic (shared with the animated seam pass below). NOTE: an
// offscreen floor cache was built and verified pixel-perfect this cycle, but
// measured SLOWER than direct drawing in the CPU-rasterized test browser
// (fixed blit cost > variable tile cost at these viewport sizes); it was
// reverted on the data — see DEVELOPMENT_LOG cycle 17. Re-evaluate only on
// GPU-composited hardware where the blit is a free textured quad.
function drawFloor(c, dun, baseOx, baseOy) {
  const e = dun.explored;
  for (let y = 0; y < dun.h; y++) {
    for (let x = 0; x < dun.w; x++) {
      const i = y * dun.w + x;
      if (!e[i]) continue;
      const t = dun.tiles[i];
      if (t === T.VOID) continue;
      const sx = isoX(x + 0.5, y + 0.5), sy = isoY(x + 0.5, y + 0.5);
      if (sx + baseOx < -80 || sx + baseOx > Render.W + 80 ||
          sy + baseOy < -120 || sy + baseOy > Render.H + 120) continue;
      floorTileStatic(c, dun, x, y, sx, sy, false);
      // B-036: a sealed stair (warden's arena) reads as plain floor until the
      // warden falls; only a revealed stair draws the pit + glow
      if (t === T.STAIRS_DOWN && dun.stairsRevealed !== false) drawStairsDown(c, sx, sy);
      else if (t === T.STAIRS_UP) drawStairsUp(c, sx, sy);
    }
  }
}

// B-015: deterministic small floor props (no state — pure tile hash)
// B-006: prop set swaps per biome — catacomb bone, hall ash, keep ember,
// court gold.
function drawFloorProp(c, sx, sy, v, zone) {
  const kind = Math.floor(v * 60) % 3;
  if (zone === 1) {
    if (kind === 0) {
      // ash drift pile — wind-laid grey mound
      c.fillStyle = "rgba(150,144,132,0.20)";
      c.beginPath(); c.ellipse(sx, sy + 1, 5.5, 2.4, 0, 0, TAU); c.fill();
      c.fillStyle = "rgba(120,114,104,0.16)";
      c.beginPath(); c.ellipse(sx - 2, sy, 3, 1.5, 0, 0, TAU); c.fill();
    } else if (kind === 1) {
      // charred stake — a burning post, long dead
      c.strokeStyle = "rgba(30,24,18,0.65)";
      c.lineWidth = 2;
      c.beginPath(); c.moveTo(sx - 1, sy + 2); c.lineTo(sx + 1.5, sy - 7); c.stroke();
      c.fillStyle = "rgba(20,16,12,0.5)";
      c.beginPath(); c.ellipse(sx + 1.5, sy - 7, 1.6, 1.1, 0.4, 0, TAU); c.fill();
    } else {
      // bone shards — the hall's dead left fragments
      c.strokeStyle = "rgba(170,160,138,0.32)";
      c.lineWidth = 1.3;
      c.beginPath();
      c.moveTo(sx - 5, sy + 1); c.lineTo(sx - 1, sy - 1.5);
      c.moveTo(sx + 2, sy + 2); c.lineTo(sx + 5, sy - 0.5);
      c.stroke();
    }
    return;
  }
  if (zone === 2) {
    if (kind === 0) {
      // ember vent — heat breathing up through the flagstones
      c.save();
      c.globalCompositeOperation = "lighter";
      c.fillStyle = "rgba(255,120,40,0.30)";
      c.beginPath(); c.arc(sx - 2, sy, 1.2, 0, TAU); c.fill();
      c.fillStyle = "rgba(255,160,60,0.22)";
      c.beginPath(); c.arc(sx + 2, sy + 1.4, 0.9, 0, TAU); c.fill();
      c.fillStyle = "rgba(255,90,30,0.16)";
      c.beginPath(); c.arc(sx + 0.5, sy - 1.6, 0.7, 0, TAU); c.fill();
      c.restore();
    } else if (kind === 1) {
      // slag chunk — glassed stone with a hot edge
      c.fillStyle = "rgba(38,28,22,0.6)";
      c.beginPath();
      c.moveTo(sx - 4, sy + 1.5); c.lineTo(sx - 1, sy - 2.5); c.lineTo(sx + 3, sy + 0.5);
      c.closePath(); c.fill();
      c.strokeStyle = "rgba(255,110,40,0.30)";
      c.lineWidth = 1;
      c.beginPath(); c.moveTo(sx - 1, sy - 2.5); c.lineTo(sx + 3, sy + 0.5); c.stroke();
    } else {
      // charred ribcage — a fire that took the bones with it
      c.strokeStyle = "rgba(44,34,26,0.6)";
      c.lineWidth = 1.4;
      for (let i = 0; i < 3; i++) {
        c.beginPath();
        c.arc(sx - 4 + i * 4, sy + 1, 3, Math.PI * 1.15, Math.PI * 1.85);
        c.stroke();
      }
    }
    return;
  }
  if (zone === 3) {
    if (kind === 0) {
      // gold glint — the court still pays its debts
      c.save();
      c.globalCompositeOperation = "lighter";
      c.strokeStyle = "rgba(232,195,77,0.4)";
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(sx - 3, sy); c.lineTo(sx + 3, sy);
      c.moveTo(sx, sy - 2); c.lineTo(sx, sy + 2);
      c.stroke();
      c.fillStyle = "rgba(255,225,120,0.5)";
      c.beginPath(); c.arc(sx, sy, 0.9, 0, TAU); c.fill();
      c.restore();
    } else if (kind === 1) {
      // tattered banner scrap — royal crimson, half burned away
      c.fillStyle = "rgba(122,30,36,0.4)";
      c.beginPath();
      c.moveTo(sx - 4, sy - 2); c.lineTo(sx + 3, sy - 3);
      c.lineTo(sx + 4, sy + 1); c.lineTo(sx - 1, sy + 2.5);
      c.closePath(); c.fill();
      c.strokeStyle = "rgba(232,195,77,0.25)";
      c.lineWidth = 1;
      c.beginPath(); c.moveTo(sx - 4, sy - 2); c.lineTo(sx + 3, sy - 3); c.stroke();
    } else {
      // ivory shard + fallen coin
      c.strokeStyle = "rgba(196,186,158,0.35)";
      c.lineWidth = 1.3;
      c.beginPath(); c.moveTo(sx - 4, sy + 1.5); c.lineTo(sx + 1, sy - 1.5); c.stroke();
      c.fillStyle = "rgba(232,195,77,0.4)";
      c.beginPath(); c.arc(sx + 3, sy + 1.5, 1.4, 0, TAU); c.fill();
    }
    return;
  }
  // zone 0 — Catacombs: the original bone-and-rubble set
  if (kind === 0) {
    // a skull, jaw askew
    c.fillStyle = "rgba(196,186,158,0.5)";
    c.beginPath(); c.arc(sx - 2, sy, 2.6, 0, TAU); c.fill();
    c.fillStyle = "rgba(10,8,6,0.8)";
    c.fillRect(sx - 3.2, sy - 0.6, 1.4, 1.4);
    c.fillRect(sx - 1, sy - 0.6, 1.4, 1.4);
    c.fillStyle = "rgba(196,186,158,0.35)";
    c.fillRect(sx + 3, sy + 1, 4, 1.2); // stray bone beside it
  } else if (kind === 1) {
    // rubble cluster — collapsed masonry
    c.fillStyle = "rgba(120,108,88,0.30)";
    c.beginPath();
    c.moveTo(sx - 5, sy + 1); c.lineTo(sx - 2, sy - 2.4); c.lineTo(sx + 1, sy + 1);
    c.closePath(); c.fill();
    c.beginPath();
    c.moveTo(sx + 1, sy + 2); c.lineTo(sx + 4, sy - 1); c.lineTo(sx + 6, sy + 2);
    c.closePath(); c.fill();
    c.fillStyle = "rgba(60,52,40,0.35)";
    c.fillRect(sx - 1, sy + 2.4, 5, 1.4);
  } else {
    // crossed bones
    c.strokeStyle = "rgba(196,186,158,0.4)";
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(sx - 5, sy - 2); c.lineTo(sx + 5, sy + 2);
    c.moveTo(sx - 4, sy + 2.6); c.lineTo(sx + 4, sy - 2.6);
    c.stroke();
    c.fillStyle = "rgba(196,186,158,0.4)";
    c.beginPath(); c.arc(sx - 5, sy - 2, 1.3, 0, TAU); c.fill();
    c.beginPath(); c.arc(sx + 5, sy + 2, 1.3, 0, TAU); c.fill();
  }
}

function drawStairsDown(c, sx, sy) {
  // dark pit with descending steps + ember glow
  c.fillStyle = "#05040a";
  diamond(c, sx, sy);
  c.fill();
  for (let i = 0; i < 3; i++) {
    const s = 1 - i * 0.26;
    c.strokeStyle = "rgba(200,130,58," + (0.5 - i * 0.13) + ")";
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(sx, sy - TH2 * s + i * 3);
    c.lineTo(sx + TW2 * s, sy + i * 3);
    c.lineTo(sx, sy + TH2 * s + i * 3);
    c.lineTo(sx - TW2 * s, sy + i * 3);
    c.closePath();
    c.stroke();
  }
  const pu = 0.5 + 0.5 * Math.sin(Render.time * 3);
  c.save();
  c.globalCompositeOperation = "lighter";
  const g = c.createRadialGradient(sx, sy, 0, sx, sy, 30);
  g.addColorStop(0, "rgba(255,140,50," + (0.16 + pu * 0.1) + ")");
  g.addColorStop(1, "rgba(255,140,50,0)");
  c.fillStyle = g;
  c.beginPath(); c.arc(sx, sy, 30, 0, TAU); c.fill();
  c.restore();
}

function drawStairsUp(c, sx, sy) {
  c.fillStyle = "#060509";
  diamond(c, sx, sy);
  c.fill();
  c.strokeStyle = "rgba(90,120,180,0.35)";
  c.lineWidth = 1.5;
  diamond(c, sx, sy);
  c.stroke();
}

// ---------- walls ----------
function drawWall(c, wall) {
  const pal = Render.pal;
  const sx = isoX(wall.x + 0.5, wall.y + 0.5), sy = isoY(wall.x + 0.5, wall.y + 0.5);
  const h = WALL_H;
  const vi = wall.v < 0.33 ? 0 : wall.v < 0.66 ? 1 : 2;
  // left (SW) face
  c.fillStyle = pal.wallL[vi];
  c.beginPath();
  c.moveTo(sx - TW2, sy); c.lineTo(sx, sy + TH2);
  c.lineTo(sx, sy + TH2 - h); c.lineTo(sx - TW2, sy - h);
  c.closePath(); c.fill();
  // right (SE) face
  c.fillStyle = pal.wallR[vi];
  c.beginPath();
  c.moveTo(sx + TW2, sy); c.lineTo(sx, sy + TH2);
  c.lineTo(sx, sy + TH2 - h); c.lineTo(sx + TW2, sy - h);
  c.closePath(); c.fill();
  // top face
  c.fillStyle = pal.wallTop[vi];
  c.beginPath();
  c.moveTo(sx, sy - TH2 - h); c.lineTo(sx + TW2, sy - h);
  c.lineTo(sx, sy + TH2 - h); c.lineTo(sx - TW2, sy - h);
  c.closePath(); c.fill();
  c.strokeStyle = "rgba(210,180,130,0.06)";
  c.lineWidth = 1;
  c.stroke();
  // masonry line on right face
  c.strokeStyle = "rgba(0,0,0,0.25)";
  c.beginPath();
  c.moveTo(sx, sy + TH2 - h * 0.5);
  c.lineTo(sx + TW2, sy - h * 0.5);
  c.stroke();
  // B-015: brick courses, joints, stains — gated to walls near the player (perf)
  if (dist2(wall.x + 0.5, wall.y + 0.5, P.x, P.y) < 260) {
    c.strokeStyle = "rgba(0,0,0,0.26)";
    c.lineWidth = 1;
    // horizontal courses on both faces (f = fraction up the face)
    for (const f of [0.34, 0.68]) {
      c.beginPath(); // left face course
      c.moveTo(sx - TW2, sy - h * f);
      c.lineTo(sx, sy + TH2 - h * f);
      c.stroke();
      c.beginPath(); // right face course
      c.moveTo(sx, sy + TH2 - h * f);
      c.lineTo(sx + TW2, sy - h * f);
      c.stroke();
    }
    // staggered vertical joints (hashed per wall so they never repeat)
    const u1 = 0.22 + wall.v * 0.24, u2 = 0.58 + (1 - wall.v) * 0.24;
    c.beginPath();
    // left face joints (between courses, and course-to-floor)
    let jx = sx - TW2 + u1 * TW2;
    c.moveTo(jx, sy - h * 0.34 + u1 * TH2); c.lineTo(jx, sy - h * 0.68 + u1 * TH2);
    jx = sx - TW2 + u2 * TW2;
    c.moveTo(jx, sy + u2 * TH2); c.lineTo(jx, sy - h * 0.34 + u2 * TH2);
    // right face joints
    jx = sx + u1 * TW2;
    c.moveTo(jx, sy + TH2 - h * 0.34 - u1 * TH2); c.lineTo(jx, sy + TH2 - h * 0.68 - u1 * TH2);
    jx = sx + u2 * TW2;
    c.moveTo(jx, sy + TH2 - u2 * TH2); c.lineTo(jx, sy + TH2 - h * 0.34 - u2 * TH2);
    c.stroke();
    // B-006: wall accents swap per biome — moss (catacombs), soot (halls),
    // ember seam (keep), gold vein (court)
    if (wall.v > 0.86) {
      if (Render.zone === 2) {
        // ember seam — heat glowing through the mortar of the right face
        c.save();
        c.globalCompositeOperation = "lighter";
        c.strokeStyle = "rgba(255,110,40,0.16)";
        c.lineWidth = 1.5;
        c.beginPath();
        c.moveTo(sx + 0.2 * TW2, sy + TH2 - h * 0.78 - 0.2 * TH2);
        c.lineTo(sx + 0.55 * TW2, sy + TH2 - h * 0.34 - 0.55 * TH2);
        c.stroke();
        c.restore();
      } else {
        // dark damp drip down the right face
        const dx = sx + 0.45 * TW2;
        c.strokeStyle = "rgba(0,0,0,0.22)";
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(dx, sy + TH2 - h * 0.85 - 0.45 * TH2);
        c.lineTo(dx, sy + TH2 - h * 0.3 - 0.45 * TH2);
        c.stroke();
      }
    } else if (wall.v < 0.1) {
      if (Render.zone === 1) {
        // soot streak — smoke that once rose and stained the left face
        c.fillStyle = "rgba(22,20,18,0.24)";
        c.beginPath();
        c.ellipse(sx - TW2 * 0.55, sy + TH2 * 0.5 - h * 0.62, 7, h * 0.26, 0.3, 0, TAU);
        c.fill();
      } else if (Render.zone === 3) {
        // gold vein inlay — the court's wealth threaded through the stone
        c.strokeStyle = "rgba(232,195,77,0.14)";
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(sx - TW2 * 0.85, sy + TH2 * 0.85 - h * 0.15);
        c.lineTo(sx - TW2 * 0.2, sy + TH2 * 0.2 - h * 0.55);
        c.stroke();
      } else {
        // moss creeping at the base of the left face
        c.fillStyle = "rgba(88,104,58,0.13)";
        c.beginPath();
        c.ellipse(sx - TW2 * 0.5, sy + TH2 * 0.5 - 3, 9, 3.6, 0, 0, TAU);
        c.fill();
      }
    }
    // brighter top rim where close (catches torchlight)
    c.strokeStyle = "rgba(210,180,130,0.10)";
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(sx - TW2, sy - h); c.lineTo(sx, sy + TH2 - h); c.lineTo(sx + TW2, sy - h);
    c.stroke();
  }
}

// ---------- torches ----------
function drawTorch(c, tr) {
  const sx = isoX(tr.x, tr.y), sy = isoY(tr.x, tr.y);
  const fl = Math.sin(Render.time * 13 + tr.phase) * 0.5 + Math.sin(Render.time * 29 + tr.phase * 2) * 0.5;
  // bracket
  c.strokeStyle = "#2a2018";
  c.lineWidth = 3;
  c.beginPath(); c.moveTo(sx, sy + 2); c.lineTo(sx, sy - 16); c.stroke();
  c.save();
  c.globalCompositeOperation = "lighter";
  // halo
  const g = c.createRadialGradient(sx, sy - 20, 0, sx, sy - 20, 22);
  g.addColorStop(0, "rgba(255,120,30,0.4)");
  g.addColorStop(1, "rgba(255,120,30,0)");
  c.fillStyle = g;
  c.beginPath(); c.arc(sx, sy - 20, 22, 0, TAU); c.fill();
  // flame layers
  const fh = 10 + fl * 2.5;
  c.fillStyle = "#ff8a3d";
  c.beginPath(); c.ellipse(sx, sy - 20, 3.6, fh * 0.5, 0, 0, TAU); c.fill();
  c.fillStyle = "#ffe14d";
  c.beginPath(); c.ellipse(sx, sy - 21, 2, fh * 0.32, 0, 0, TAU); c.fill();
  c.fillStyle = "#fff6d8";
  c.beginPath(); c.ellipse(sx, sy - 22, 1, fh * 0.16, 0, 0, TAU); c.fill();
  c.restore();
}

// ---------- monsters ----------
// B-002: hex color + alpha helper (for aura rings)
function withAlpha(hex, a) {
  return "rgba(" + parseInt(hex.slice(1, 3), 16) + "," + parseInt(hex.slice(3, 5), 16) + "," + parseInt(hex.slice(5, 7), 16) + "," + a + ")";
}
function drawMonster(c, m) {
  // B-082: the dead are not drawn — the corpse prop (drawCorpses) speaks for
  // them. The monsters array only sheds the dead inside updateMonsters, which
  // the boss's 0.35 s death hit-stop freezes (world updates paused, rendering
  // continues): the dead warden used to keep rendering — hitFlash frozen at
  // the killing blow's white, name label and all — for ~21 frames under his
  // own death FX, then pop out of existence when the filter finally ran.
  if (m.dead) return;
  // B-005: bosses have their own body renderer (js/bosses.js)
  if (m.boss) { drawBoss(c, m); return; }
  const t = MTYPES[m.type];
  const sx = isoX(m.x, m.y), sy = isoY(m.x, m.y);
  const bob = Math.sin(m.wobble * 2) * 1.6;
  const by = sy - 10 + bob;
  // shadow
  c.fillStyle = "rgba(0,0,0,0.35)";
  c.beginPath(); c.ellipse(sx, sy + 3, m.r * 34, m.r * 17, 0, 0, TAU); c.fill();
  // champion ring (double, pulsing)
  if (m.champion) {
    c.save();
    const ra = 0.5 + 0.35 * Math.sin(Render.time * 4);
    c.strokeStyle = "rgba(232,195,77," + ra + ")";
    c.lineWidth = 2.5;
    c.beginPath(); c.ellipse(sx, sy + 2, m.r * 58, m.r * 29, 0, 0, TAU); c.stroke();
    c.lineWidth = 1.2;
    c.beginPath(); c.ellipse(sx, sy + 2, m.r * 42, m.r * 21, 0, 0, TAU); c.stroke();
    c.restore();
    // B-002: elemental aura rings — the danger radius, readable at a glance
    for (const af of m.champion.affixes || []) {
      if (!af.radius) continue;
      const rx = af.radius * 45.25, ry = af.radius * 22.6; // √2 · TW2 / √2 · TH2
      const pulse = 0.5 + 0.5 * Math.sin(Render.time * (af.id === "storm" ? 7 : 3) + m.wobble);
      c.save();
      if (af.id === "storm") {
        // Storm: the 4.5-tile zap range shows as a faint rim ONLY while the
        // player is inside it ("you are in range" warning); the body crackle
        // is always on so it reads as discharge, not stray lines.
        const inRange = dist2(P.x, P.y, m.x, m.y) < af.radius * af.radius;
        if (inRange) {
          c.strokeStyle = withAlpha(af.color, 0.14 + pulse * 0.12);
          c.lineWidth = 1.4;
          c.beginPath(); c.ellipse(sx, sy + 2, rx, ry, 0, 0, TAU); c.stroke();
        }
        const bodyR = m.r * 58;
        const seed = Math.floor(Render.time * 9);
        c.strokeStyle = withAlpha("#fff6d8", 0.5 + pulse * 0.3);
        c.lineWidth = 1.2;
        for (let k = 0; k < 3; k++) {
          const a0 = ((seed * 37 + k * 131) % 628) / 100;
          c.beginPath();
          c.moveTo(sx + Math.cos(a0) * bodyR * 0.4, by + Math.sin(a0) * bodyR * 0.2);
          for (let s2 = 1; s2 <= 3; s2++) {
            const a1 = a0 + (s2 / 3) * 0.9;
            const rr = bodyR * (0.4 + s2 * 0.22);
            c.lineTo(
              sx + Math.cos(a1) * rr,
              by + Math.sin(a1) * rr * 0.5 + (((seed + k * 7 + s2) % 5) - 2)
            );
          }
          c.stroke();
        }
      } else {
        // area auras (fire/frost): soft filled disc + bright rim
        c.fillStyle = withAlpha(af.color, 0.06 + pulse * 0.04);
        c.beginPath(); c.ellipse(sx, sy + 2, rx, ry, 0, 0, TAU); c.fill();
        c.strokeStyle = withAlpha(af.color, 0.3 + pulse * 0.25);
        c.lineWidth = 1.8;
        c.beginPath(); c.ellipse(sx, sy + 2, rx, ry, 0, 0, TAU); c.stroke();
      }
      c.restore();
    }
  }
  // windup telegraph
  if (m.state === "windup") {
    const pu = 0.5 + 0.5 * Math.sin(Render.time * 22);
    c.save();
    c.strokeStyle = "rgba(255,80,80," + (0.35 + pu * 0.5) + ")";
    c.lineWidth = 2;
    c.beginPath(); c.ellipse(sx, sy + 2, m.r * 48, m.r * 24, 0, 0, TAU); c.stroke();
    c.restore();
  }
  const col = m.hitFlash > 0 ? "#ffffff" : t.color;
  c.save();
  c.strokeStyle = col;
  c.fillStyle = col;
  if (m.type === "husk") {
    // B-015: tattered robe hem
    c.beginPath();
    c.moveTo(sx - 9, by + 2);
    c.lineTo(sx - 7, by + 11); c.lineTo(sx - 4, by + 5);
    c.lineTo(sx - 1, by + 12); c.lineTo(sx + 2, by + 5);
    c.lineTo(sx + 6, by + 11); c.lineTo(sx + 9, by + 2);
    c.closePath(); c.fill();
    // hunched torso + shoulder hump
    c.beginPath(); c.ellipse(sx, by, 9, 12, 0, 0, TAU); c.fill();
    c.beginPath();
    c.moveTo(sx - 9, by - 4);
    c.quadraticCurveTo(sx, by - 13, sx + 9, by - 4);
    c.closePath(); c.fill();
    // sunken ribs
    c.strokeStyle = "rgba(0,0,0,0.35)";
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(sx - 5, by - 1); c.quadraticCurveTo(sx, by + 1.5, sx + 5, by - 1);
    c.moveTo(sx - 4, by + 3); c.quadraticCurveTo(sx, by + 5.5, sx + 4, by + 3);
    c.stroke();
    // dangling arms + claw tips
    c.strokeStyle = col;
    c.lineWidth = 2.5;
    c.beginPath();
    c.moveTo(sx - 8, by - 4); c.lineTo(sx - 12, by + 8);
    c.moveTo(sx + 8, by - 4); c.lineTo(sx + 12, by + 8);
    c.stroke();
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(sx - 12, by + 8); c.lineTo(sx - 14, by + 11);
    c.moveTo(sx + 12, by + 8); c.lineTo(sx + 14, by + 11);
    c.stroke();
    // head + jaw shadow
    c.fillStyle = col;
    c.beginPath(); c.arc(sx, by - 14, 5, 0, TAU); c.fill();
    c.fillStyle = "rgba(0,0,0,0.4)";
    c.fillRect(sx - 2, by - 12, 4, 1.6);
    if (m.state !== "idle") {
      c.fillStyle = "#ff3b30";
      c.fillRect(sx - 3, by - 15, 2, 2);
      c.fillRect(sx + 1, by - 15, 2, 2);
    }
  } else if (m.type === "rattler") {
    // B-015: skeleton archer — spine, ribcage, pelvis, hooded skull, bow + string
    c.lineWidth = 2;
    c.beginPath(); c.moveTo(sx, by - 16); c.lineTo(sx, by + 9); c.stroke();
    for (let i = 0; i < 3; i++) {
      c.beginPath(); c.arc(sx, by - 8 + i * 5, 6 - i, Math.PI * 0.15, Math.PI * 0.85); c.stroke();
    }
    c.beginPath(); c.ellipse(sx, by + 9, 3.4, 2.2, 0, 0, TAU); c.fill();
    // hood
    c.fillStyle = "#171310";
    c.beginPath();
    c.moveTo(sx - 6, by - 16);
    c.quadraticCurveTo(sx, by - 27, sx + 6, by - 16);
    c.quadraticCurveTo(sx, by - 12, sx - 6, by - 16);
    c.closePath(); c.fill();
    // skull in the hood's shadow
    c.fillStyle = col;
    c.beginPath(); c.arc(sx, by - 18, 4, 0, TAU); c.fill();
    c.fillStyle = "#0c0a12";
    c.fillRect(sx - 2.5, by - 19, 2, 2);
    c.fillRect(sx + 0.5, by - 19, 2, 2);
    // bow limb + string
    c.strokeStyle = col;
    c.lineWidth = 2;
    c.beginPath(); c.arc(sx + 11, by - 6, 9, -Math.PI / 2.2, Math.PI / 2.2); c.stroke();
    const ba = Math.PI / 2.2;
    c.strokeStyle = "rgba(216,207,184,0.8)";
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(sx + 11 + Math.cos(-ba) * 9, by - 6 + Math.sin(-ba) * 9);
    c.lineTo(sx + 11 + Math.cos(ba) * 9, by - 6 + Math.sin(ba) * 9);
    c.stroke();
    // quiver arrows on the back
    c.strokeStyle = "rgba(0,0,0,0.45)";
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(sx - 7, by - 10); c.lineTo(sx - 10, by - 16);
    c.moveTo(sx - 5, by - 9); c.lineTo(sx - 8, by - 15);
    c.stroke();
  } else if (m.type === "imp") {
    // B-015: winged fire imp — membrane wings, curling tail, horns
    const flap = Math.sin(m.wobble * 9) * 0.6;
    c.beginPath();
    c.moveTo(sx - 3, by - 6);
    c.quadraticCurveTo(sx - 14, by - 14 - flap * 6, sx - 16, by - 2 - flap * 4);
    c.quadraticCurveTo(sx - 9, by - 2, sx - 3, by - 2);
    c.fill();
    c.beginPath();
    c.moveTo(sx + 3, by - 6);
    c.quadraticCurveTo(sx + 14, by - 14 - flap * 6, sx + 16, by - 2 - flap * 4);
    c.quadraticCurveTo(sx + 9, by - 2, sx + 3, by - 2);
    c.fill();
    // wing membrane veins
    c.strokeStyle = "rgba(0,0,0,0.3)";
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(sx - 4, by - 5); c.quadraticCurveTo(sx - 10, by - 8 - flap * 3, sx - 14, by - 3 - flap * 3);
    c.moveTo(sx + 4, by - 5); c.quadraticCurveTo(sx + 10, by - 8 - flap * 3, sx + 14, by - 3 - flap * 3);
    c.stroke();
    // tail with a flick
    c.strokeStyle = col;
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(sx, by + 4);
    c.quadraticCurveTo(sx - 7, by + 9, sx - 5 + Math.sin(m.wobble * 6) * 2, by + 12);
    c.stroke();
    // body
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(sx, by - 12); c.lineTo(sx + 6, by + 4); c.lineTo(sx - 6, by + 4);
    c.closePath(); c.fill();
    // horns
    c.beginPath();
    c.moveTo(sx - 3, by - 11); c.lineTo(sx - 5, by - 16); c.lineTo(sx - 1.4, by - 12);
    c.moveTo(sx + 3, by - 11); c.lineTo(sx + 5, by - 16); c.lineTo(sx + 1.4, by - 12);
    c.closePath(); c.fill();
    c.fillStyle = "#ffe14d";
    c.fillRect(sx - 2.5, by - 7, 2, 2);
    c.fillRect(sx + 0.5, by - 7, 2, 2);
  } else if (m.type === "brute") {
    // B-015: gravebound brute — spiked shoulders, heavy arms, low head, stitched belly
    c.beginPath();
    c.moveTo(sx - 14, by + 10); c.lineTo(sx - 16, by - 8);
    c.quadraticCurveTo(sx, by - 20, sx + 16, by - 8);
    c.lineTo(sx + 14, by + 10);
    c.closePath(); c.fill();
    // shoulder spikes
    c.beginPath();
    c.moveTo(sx - 16, by - 8); c.lineTo(sx - 20, by - 16); c.lineTo(sx - 11, by - 11);
    c.moveTo(sx + 16, by - 8); c.lineTo(sx + 20, by - 16); c.lineTo(sx + 11, by - 11);
    c.closePath(); c.fill();
    // thick arms + fists
    c.strokeStyle = col;
    c.lineWidth = 4.5;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(sx - 15, by - 4); c.lineTo(sx - 19, by + 8);
    c.moveTo(sx + 15, by - 4); c.lineTo(sx + 19, by + 8);
    c.stroke();
    c.lineCap = "butt";
    c.fillStyle = col;
    c.beginPath(); c.arc(sx - 19, by + 10, 3.4, 0, TAU); c.fill();
    c.beginPath(); c.arc(sx + 19, by + 10, 3.4, 0, TAU); c.fill();
    // head, low between the shoulders
    c.beginPath(); c.arc(sx, by - 16, 5.5, 0, TAU); c.fill();
    // belly stitch + belt line
    c.strokeStyle = "rgba(0,0,0,0.4)";
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(sx, by - 6); c.lineTo(sx, by + 8);
    for (let i = 0; i < 3; i++) {
      c.moveTo(sx - 3, by - 3 + i * 4); c.lineTo(sx + 3, by - 4 + i * 4);
    }
    c.moveTo(sx - 14, by + 2); c.lineTo(sx + 14, by + 2);
    c.stroke();
    if (m.state !== "idle") {
      c.fillStyle = "#ff3b30";
      c.fillRect(sx - 3, by - 17, 2, 2);
      c.fillRect(sx + 1, by - 17, 2, 2);
    }
  }
  c.restore();
  // hp bar
  if (m.hp < m.maxHp) {
    const w = 30, frac = clamp(m.hp / m.maxHp, 0, 1);
    const bx = sx - w / 2, byy = sy - 34;
    c.fillStyle = "rgba(0,0,0,0.6)";
    c.fillRect(bx - 1, byy - 1, w + 2, 5);
    c.fillStyle = m.champion ? "#e8c34d" : "#b03040";
    c.fillRect(bx, byy, w * frac, 3);
  }
  // champion name + affix labels (B-002: stack above the hp bar)
  if (m.champion) {
    c.save();
    c.textAlign = "center";
    c.shadowColor = "rgba(0,0,0,0.9)";
    c.shadowBlur = 3;
    c.font = "600 10px Georgia, serif";
    c.fillStyle = "#e8c34d";
    c.fillText(m.champion.name, sx, sy - 48);
    const afs = m.champion.affixes || [];
    if (afs.length) {
      c.font = "600 8.5px Georgia, serif";
      c.fillStyle = afs[0].color;
      c.fillText(afs.map((a) => a.label).join(" · "), sx, sy - 39);
    }
    c.restore();
  }
  // B-004: aggro alert pop — readable "this one just noticed you"
  if (m.alertT > 0) {
    const a = clamp(m.alertT / 0.35, 0, 1);
    c.save();
    c.font = "700 15px Georgia, serif";
    c.textAlign = "center";
    c.fillStyle = "rgba(255,96,64," + a.toFixed(3) + ")";
    c.shadowColor = "rgba(0,0,0,0.9)";
    c.shadowBlur = 3;
    c.fillText("!", sx, sy - 56 - (0.85 - m.alertT) * 12);
    c.restore();
  }
}

// ---------- player ----------
// B-003: skeleton minion — ivory bones, choir-glow eyes, rusty sword
function drawSkeleton(c, s) {
  // B-083: the dead are not drawn — the mirror of B-082's drawMonster guard.
  // The minions array only sheds the dead inside updateMinions, which runs
  // BEFORE updateProjectiles in the frame (a rattler arrow kills a skeleton
  // after this frame's filter already ran) and is FROZEN by any hit-stop the
  // same frame sets (player crit/kill 0.02-0.06 s; a warden's death 0.35 s —
  // routine while the choir brawls beside the boss). A shattered skeleton
  // used to keep rendering — hitFlash frozen at the killing blow's white —
  // under its own bone-burst for those frames, then pop out when the filter
  // finally ran. The bone burst + "shattered" text are the death beat.
  if (s.dead) return;
  const sx = isoX(s.x, s.y), sy = isoY(s.x, s.y);
  c.save();
  c.fillStyle = "rgba(0,0,0,0.35)";
  c.beginPath(); c.ellipse(sx, sy + 3, 11, 5.5, 0, 0, TAU); c.fill();
  const bob = Math.sin(s.wobble * 2.2) * 1.2;
  const py = sy - 12 + bob;
  const flash = s.hitFlash > 0;
  const bone = flash ? "#ffffff" : "#d8d2b8";
  const boneDim = flash ? "#efe8d8" : "#a89f84";
  c.lineCap = "round";
  // leg bones
  c.strokeStyle = boneDim; c.lineWidth = 2;
  c.beginPath();
  c.moveTo(sx - 3, py + 6); c.lineTo(sx - 4.5, py + 12);
  c.moveTo(sx + 3, py + 6); c.lineTo(sx + 4.5, py + 12);
  c.stroke();
  // pelvis
  c.fillStyle = boneDim;
  c.beginPath(); c.ellipse(sx, py + 5, 4.5, 2.6, 0, 0, TAU); c.fill();
  // spine
  c.strokeStyle = bone; c.lineWidth = 2;
  c.beginPath(); c.moveTo(sx, py + 5); c.lineTo(sx, py - 6); c.stroke();
  // ribs
  c.lineWidth = 1.4;
  for (let i = 0; i < 3; i++) {
    const ry = py - 4 + i * 3;
    c.beginPath();
    c.moveTo(sx - 4.5 + i * 0.7, ry);
    c.quadraticCurveTo(sx, ry + 2.4, sx + 4.5 - i * 0.7, ry);
    c.stroke();
  }
  // arm bones
  c.lineWidth = 1.8;
  c.beginPath();
  c.moveTo(sx - 4, py - 5); c.lineTo(sx - 7.5, py + 1);
  c.moveTo(sx + 4, py - 5); c.lineTo(sx + 7.5, py + 1);
  c.stroke();
  // rusty sword in the right hand
  c.strokeStyle = "#8a6a4a"; c.lineWidth = 2;
  c.beginPath(); c.moveTo(sx + 7.5, py + 1); c.lineTo(sx + 10.5, py - 6); c.stroke();
  // skull + jaw
  c.fillStyle = bone;
  c.beginPath(); c.arc(sx, py - 10, 4.6, 0, TAU); c.fill();
  c.beginPath(); c.ellipse(sx, py - 6.4, 2.6, 1.6, 0, 0, TAU); c.fill();
  // eye sockets with a faint choir-glow
  c.fillStyle = "#14101c";
  c.fillRect(sx - 2.8, py - 11.6, 2, 2.2);
  c.fillRect(sx + 0.8, py - 11.6, 2, 2.2);
  c.fillStyle = "rgba(168,232,160,0.85)";
  c.shadowColor = "rgba(168,232,160,0.8)"; c.shadowBlur = 4;
  c.fillRect(sx - 2.3, py - 11.1, 1, 1);
  c.fillRect(sx + 1.3, py - 11.1, 1, 1);
  c.shadowBlur = 0;
  // hp bar (only when hurt — matches monster bar styling)
  if (s.hp < s.maxHp) {
    const w = 24, frac = clamp(s.hp / s.maxHp, 0, 1);
    const bx = sx - w / 2, byy = py - 22;
    c.fillStyle = "rgba(0,0,0,0.6)";
    c.fillRect(bx - 1, byy - 1, w + 2, 5);
    c.fillStyle = "#8fd8a0";
    c.fillRect(bx, byy, w * frac, 3);
  }
  c.restore();
}

function drawWeapon(c, sx, py) {
  const dxs = (P.faceX - P.faceY) * TW2;
  const dys = (P.faceX + P.faceY) * TH2;
  let a = Math.atan2(dys, dxs);
  if (P.swingT > 0) {
    const t = 1 - P.swingT / 0.22;
    a += (t - 0.5) * 2.2 * P.swingDir;
    c.save();
    c.strokeStyle = "rgba(255,220,160,0.3)";
    c.lineWidth = 3;
    c.beginPath();
    c.arc(sx, py, 26, a - 0.9 * P.swingDir, a, P.swingDir < 0);
    c.stroke();
    c.restore();
  }
  // B-025: the Duskshot carries a bow — limbs bulging toward the aim, the
  // string strung between the tips; the nocked arrow leaves with the first
  // half of the swing (the projectile itself takes over after that)
  if (GAME.classId === "ranger") {
    const gx = sx + Math.cos(a) * 8, gy = py + Math.sin(a) * 8 - 2;
    const R = 10;
    c.save();
    c.lineCap = "round";
    c.strokeStyle = "#8a6d4a";
    c.lineWidth = 2;
    c.beginPath();
    c.arc(gx, gy, R, a - 1.25, a + 1.25);
    c.stroke();
    const t1x = gx + Math.cos(a - 1.25) * R, t1y = gy + Math.sin(a - 1.25) * R;
    const t2x = gx + Math.cos(a + 1.25) * R, t2y = gy + Math.sin(a + 1.25) * R;
    c.strokeStyle = "rgba(216,210,184,0.75)";
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(t1x, t1y);
    c.lineTo(t2x, t2y);
    c.stroke();
    if (P.swingT > 0.11) {
      c.strokeStyle = "#c9c2b0";
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(gx - Math.cos(a) * 4, gy - Math.sin(a) * 4);
      c.lineTo(gx + Math.cos(a) * (R + 3), gy + Math.sin(a) * (R + 3));
      c.stroke();
    }
    c.restore();
    return;
  }
  const len = P.swingT > 0 ? 30 : 14;
  c.save();
  c.strokeStyle = "#c9c2b0";
  c.lineWidth = 2.5;
  c.lineCap = "round";
  if (P.swingT > 0) { c.shadowColor = "rgba(255,200,120,0.6)"; c.shadowBlur = 8; }
  c.beginPath();
  c.moveTo(sx + Math.cos(a) * 6, py + Math.sin(a) * 6 - 2);
  c.lineTo(sx + Math.cos(a) * (6 + len), py + Math.sin(a) * (6 + len) - 2);
  c.stroke();
  c.restore();
}

function drawPlayer(c) {
  const sx = isoX(P.x, P.y), sy = isoY(P.x, P.y);
  c.save();
  c.fillStyle = "rgba(0,0,0,0.4)";
  c.beginPath(); c.ellipse(sx, sy + 4, 14, 7, 0, 0, TAU); c.fill();
  if (P.invulnT > 0 && Math.floor(Render.time * 16) % 2 === 0) c.globalAlpha = 0.45;
  const bob = P.moving ? Math.sin(Render.time * 12) * 1.5 : Math.sin(Render.time * 2) * 0.8;
  const py = sy - 14 + bob;
  // B-003: Bone Armor — ground ring + bone shards orbiting the body (split
  // front/back so the orbit reads in iso depth)
  const shards = [];
  if (P.armorT > 0) {
    c.save();
    c.globalAlpha = 0.22 + 0.08 * Math.sin(Render.time * 6);
    c.strokeStyle = "#d8d2b8";
    c.lineWidth = 2;
    c.beginPath(); c.ellipse(sx, sy + 2, 17, 8.5, 0, 0, TAU); c.stroke();
    c.restore();
    for (let i = 0; i < 3; i++) {
      const a = Render.time * 2.4 + (i * TAU) / 3;
      shards.push({ a, bx: sx + Math.cos(a) * 15, by: py - 4 + Math.sin(a) * 7, back: Math.sin(a) < 0 });
    }
    for (const sh of shards) if (sh.back) drawBoneShard(c, sh);
  }
  // cloak
  c.fillStyle = P.hitFlash > 0 ? "#7a2030" : "#2b2438";
  c.strokeStyle = "#4a3f66";
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(sx, py - 16);
  c.quadraticCurveTo(sx + 12, py - 4, sx + 9, py + 12);
  c.lineTo(sx - 9, py + 12);
  c.quadraticCurveTo(sx - 12, py - 4, sx, py - 16);
  c.closePath();
  c.fill(); c.stroke();
  // hood + face
  c.fillStyle = "#0c0a12";
  c.beginPath(); c.ellipse(sx, py - 9, 5, 6, 0, 0, TAU); c.fill();
  // ember eyes
  c.fillStyle = "#ff8a3d";
  c.shadowColor = "#ff8a3d";
  c.shadowBlur = 6;
  c.fillRect(sx - 3, py - 10, 2, 2);
  c.fillRect(sx + 1, py - 10, 2, 2);
  c.shadowBlur = 0;
  drawWeapon(c, sx, py);
  for (const sh of shards) if (!sh.back) drawBoneShard(c, sh);
  c.restore();
}

function drawBoneShard(c, sh) {
  c.save();
  c.translate(sh.bx, sh.by);
  c.rotate(sh.a + Math.PI / 2);
  c.fillStyle = "#d8d2b8";
  c.shadowColor = "rgba(216,210,184,0.6)"; c.shadowBlur = 5;
  c.beginPath();
  c.moveTo(0, -4.5); c.lineTo(1.7, 0); c.lineTo(0, 4.5); c.lineTo(-1.7, 0);
  c.closePath(); c.fill();
  c.restore();
}

// ---------- projectiles ----------
function drawProjectiles(c) {
  for (const b of projectiles) {
    const sx = isoX(b.x, b.y), sy = isoY(b.x, b.y) - 10;
    if (b.from === "player" && !b.arrow) {
      // B-025: fire bolts glow; the Duskshot's arrows join the arrow branch below
      c.save();
      c.globalCompositeOperation = "lighter";
      const g = c.createRadialGradient(sx, sy, 0, sx, sy, 10);
      g.addColorStop(0, "rgba(255,240,200,0.95)");
      g.addColorStop(0.4, "rgba(255,138,61,0.8)");
      g.addColorStop(1, "rgba(255,80,20,0)");
      c.fillStyle = g;
      c.beginPath(); c.arc(sx, sy, 10, 0, TAU); c.fill();
      c.restore();
    } else if (b.orb) {
      // B-005: boss whisper-nova — a pale glowing orb instead of an arrow
      c.save();
      c.globalCompositeOperation = "lighter";
      const g = c.createRadialGradient(sx, sy, 0, sx, sy, 9);
      g.addColorStop(0, "rgba(240,255,235,0.95)");
      g.addColorStop(0.45, withAlpha(b.color || "#b8ffb0", 0.75));
      g.addColorStop(1, "rgba(120,200,120,0)");
      c.fillStyle = g;
      c.beginPath(); c.arc(sx, sy, 9, 0, TAU); c.fill();
      c.restore();
    } else {
      const dxs = (b.vx - b.vy) * TW2 * 0.02, dys = (b.vx + b.vy) * TH2 * 0.02;
      const d = Math.hypot(dxs, dys) || 1;
      const ux = dxs / d, uy = dys / d;
      c.strokeStyle = "#d8cfb8";
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(sx - ux * 12, sy - uy * 12);
      c.lineTo(sx + ux * 4, sy + uy * 4);
      c.stroke();
      c.fillStyle = "#9a917c";
      c.beginPath();
      c.moveTo(sx + ux * 8, sy + uy * 8);
      c.lineTo(sx - uy * 3, sy + ux * 3);
      c.lineTo(sx + uy * 3, sy - ux * 3);
      c.closePath(); c.fill();
    }
  }
}

// ---------- ground loot ----------
function lootLabel(c, x, y, text, color) {
  c.save();
  c.font = "600 11px Georgia, serif";
  c.textAlign = "center";
  c.shadowColor = "rgba(0,0,0,0.95)";
  c.shadowBlur = 4;
  c.fillStyle = color;
  c.fillText(text, x, y);
  c.restore();
}

// B-007b: a purse reads by its weight — the pile is a MOUND of coins whose
// width, height, coin count and glow all scale with the amount, so a boss
// hoard heaps up into a fortune and a husk's change is just a few coins.
// Layout is a deterministic function of the stack (amount + position), so
// piles never shimmer between frames. dx/dy are baked into px here.
const GOLD_TIERS = [
  { max: 20,   coins: 4,  r: 2.6, spread: 5.5,  height: 3,  glow: 7 },   // a few coins
  { max: 80,   coins: 9,  r: 3.0, spread: 8.5,  height: 7,  glow: 9 },   // a small pile
  { max: 250,  coins: 15, r: 3.4, spread: 12,   height: 12, glow: 11 },  // a heap
  { max: Infinity, coins: 24, r: 3.8, spread: 15, height: 18, glow: 13 }, // a fortune
];
function goldPileTier(amount) {
  for (let i = 0; i < GOLD_TIERS.length; i++) if (amount < GOLD_TIERS[i].max) return i;
  return GOLD_TIERS.length - 1;
}
// A mound: coins fill a disc (sqrt-biased so it reads solid), and the centre
// coins stack higher than the rim — a dome that grows with `height`.
function goldPileLayout(seed, n, spread, height) {
  const out = [];
  let h = (seed >>> 0) || 1;
  const next = () => (h = (Math.imul(h, 1664525) + 1013904223) >>> 0);
  for (let i = 0; i < n; i++) {
    const a = ((next() & 8191) / 8192) * TAU;
    const rf = Math.sqrt((next() & 2047) / 2048);          // fill the disc
    const dx = Math.cos(a) * rf * spread;
    const dyFlat = Math.sin(a) * rf * spread * 0.5;        // iso ground plane
    const mound = (1 - rf) * height * (0.45 + 0.55 * ((next() & 2047) / 2048));
    out.push({ dx, dy: dyFlat - mound });                  // screen up = -y
  }
  return out;
}

// B-079: the (ox, oy) camera-offset params came off this signature with the
// hover fix — the old per-item hover test was their only consumer; the shared
// groundItemUnderCursor rule resolves screen positions from Render.camX/Y
// itself (the click's shake-free convention).
function drawGroundItems(c, list) {
  // B-079: the hover indicator reads the click's OWN hit-test — one rule, one
  // place (the two consumers had diverged: 34px vs 40px, bobbing vs nominal
  // center, shake offsets vs shake-free, and the hover ignored the noPickup
  // grace the click enforces). The item the ring marks is exactly the item a
  // click would take; grace-period gear makes no promise it cannot keep.
  const hovG = groundItemUnderCursor(Input.mouse.x, Input.mouse.y);
  for (const g of groundGold) {
    const sx = isoX(g.x, g.y), sy = isoY(g.x, g.y) - 4 + Math.sin(g.bob) * 1.5;
    const tier = goldPileTier(g.amount);
    const T = GOLD_TIERS[tier];
    const seed = (Math.imul(g.amount | 0, 2654435761) ^ (Math.round(g.x * 37) * 97) ^ (Math.round(g.y * 37) * 131)) >>> 0;
    const coins = goldPileLayout(seed, T.coins, T.spread, T.height);
    list.push({
      k: g.x + g.y + 0.1,
      f: () => {
        c.save();
        if (tier === 3) {
          // fortune halo — a soft pulsing glow so a hoard reads across the room
          const hr = T.spread * 1.5 + Math.sin(g.bob * 0.7) * 2.5;
          const grad = c.createRadialGradient(sx, sy - T.height * 0.4, 2, sx, sy - T.height * 0.4, hr);
          grad.addColorStop(0, "rgba(232,195,77,0.34)");
          grad.addColorStop(1, "rgba(232,195,77,0)");
          c.fillStyle = grad;
          c.beginPath(); c.arc(sx, sy - T.height * 0.4, hr, 0, TAU); c.fill();
        }
        c.shadowColor = "rgba(232,195,77,0.7)";
        c.shadowBlur = T.glow;
        c.fillStyle = "#e8c34d";
        for (const o of coins) {
          c.beginPath();
          c.arc(sx + o.dx, sy + o.dy, T.r, 0, TAU);
          c.fill();
        }
        if (tier >= 2) {
          // a crowning coin catches the light at the apex of the bigger piles
          c.fillStyle = "#ffe9a3";
          c.beginPath();
          c.arc(sx, sy - T.height - T.r * 0.5, T.r * 0.8, 0, TAU);
          c.fill();
        }
        c.restore();
        if (dist2(g.x, g.y, P.x, P.y) < 9) lootLabel(c, sx, sy - 14 - T.height, g.amount.toLocaleString() + " gold", "#e8c34d");
      },
    });
  }
  for (const g of groundItems) {
    const sx = isoX(g.x, g.y), sy = isoY(g.x, g.y) - 5 + Math.sin(g.bob) * 2;
    if (g.kind === "potion") {
      const col = g.potionType === "hp" ? "#ff4d6b" : "#6f8cff";
      const nm = g.potionType === "hp" ? "Health Potion" : "Mana Potion";
      list.push({
        k: g.x + g.y + 0.1,
        f: () => {
          c.save();
          c.shadowColor = col;
          c.shadowBlur = 9;
          c.fillStyle = col;
          c.beginPath(); c.arc(sx, sy, 5, 0, TAU); c.fill();
          c.fillStyle = "rgba(255,255,255,0.5)";
          c.fillRect(sx - 1.5, sy - 9, 3, 4);
          c.restore();
          if (dist2(g.x, g.y, P.x, P.y) < 9) lootLabel(c, sx, sy - 14, nm, col);
        },
      });
    } else if (g.kind === "rune") {
      // B-007b: a rune — a chipped stone tablet carrying its glyph, walk-over
      const rune = RUNES[g.rune];
      list.push({
        k: g.x + g.y + 0.1,
        f: () => {
          c.save();
          c.shadowColor = rune.color;
          c.shadowBlur = 10;
          c.fillStyle = "#241f2e";
          c.beginPath();
          c.moveTo(sx, sy - 7); c.lineTo(sx + 5.5, sy - 2); c.lineTo(sx + 3.5, sy + 6);
          c.lineTo(sx - 3.5, sy + 6); c.lineTo(sx - 5.5, sy - 2);
          c.closePath();
          c.fill();
          c.strokeStyle = rune.color;
          c.lineWidth = 1;
          c.stroke();
          c.shadowBlur = 6;
          c.fillStyle = rune.color;
          c.font = "bold 9px Georgia, serif";
          c.textAlign = "center";
          c.textBaseline = "middle";
          c.fillText(rune.glyph, sx, sy);
          c.restore();
          if (dist2(g.x, g.y, P.x, P.y) < 9) lootLabel(c, sx, sy - 14, rune.n, rune.color);
        },
      });
    } else if (g.kind === "scroll") {
      // B-007: identify scroll — a rolled parchment, walk-over consumable
      list.push({
        k: g.x + g.y + 0.1,
        f: () => {
          c.save();
          c.shadowColor = "rgba(216,210,184,0.75)";
          c.shadowBlur = 8;
          c.fillStyle = "#d8d2b8";
          c.fillRect(sx - 4, sy - 5, 8, 10);
          c.shadowBlur = 0;
          c.fillStyle = "#8a7f5c";
          c.fillRect(sx - 5.5, sy - 6.5, 11, 2.2);
          c.fillRect(sx - 5.5, sy + 4.3, 11, 2.2);
          c.strokeStyle = "rgba(70,58,34,0.65)";
          c.lineWidth = 1;
          c.beginPath();
          c.moveTo(sx - 2, sy - 2); c.lineTo(sx + 2, sy - 2);
          c.moveTo(sx - 2, sy); c.lineTo(sx + 2, sy);
          c.moveTo(sx - 2, sy + 2); c.lineTo(sx + 1, sy + 2);
          c.stroke();
          c.restore();
          if (dist2(g.x, g.y, P.x, P.y) < 9) lootLabel(c, sx, sy - 14, "Identify Scroll", "#d8d2b8");
        },
      });
    } else {
      const col = RARITY_COLOR[g.item.rarity];
      // B-007/B-079: hover hit-test via the shared click rule — hovered gear
      // gets a hint line and a brighter ring; nearby gear keeps its name label
      // as before (the proximity rule is information; the ring is a click
      // promise, and only the shared rule may make the promise)
      const hov = g === hovG;
      list.push({
        k: g.x + g.y + 0.1,
        f: () => {
          c.save();
          c.shadowColor = col;
          c.shadowBlur = hov ? 18 : 12;
          c.strokeStyle = col;
          c.fillStyle = col;
          c.lineWidth = 1.5;
          c.beginPath();
          c.moveTo(sx, sy - 7); c.lineTo(sx + 6, sy);
          c.lineTo(sx, sy + 7); c.lineTo(sx - 6, sy);
          c.closePath();
          c.globalAlpha = 0.35; c.fill();
          c.globalAlpha = 1; c.stroke();
          if (hov) { // take-me ring
            c.strokeStyle = "rgba(255,255,255,0.55)";
            c.lineWidth = 1;
            c.beginPath();
            c.ellipse(sx, sy + 2, 11, 6, 0, 0, TAU);
            c.stroke();
          }
          c.restore();
          const near = dist2(g.x, g.y, P.x, P.y) < 14;
          // B-079: the promise tracks the REAL claim range — "Click to take"
          // only inside PICKUP_RANGE (1.7 tiles, the instant-claim test the
          // click runs); beyond it the click walks over first. The old `near`
          // flag measured 3.74 tiles (dist2 < 14) — more than twice the claim
          // range — so mid-band items were told to take what would walk.
          // (`near` itself stays the label-proximity rule: nearby loot
          // announces its name — information, not a promise.)
          const inReach = dist2(g.x, g.y, P.x, P.y) <= PICKUP_RANGE * PICKUP_RANGE;
          if (hov || near) {
            lootLabel(c, sx, sy - 15, dispName(g.item), col);
            let ly = sy - 27;
            if (g.item.unid) {
              lootLabel(c, sx, ly, "Unidentified", "#9a8f78");
              ly -= 12;
            } else if (g.item.rarity !== "common") {
              lootLabel(c, sx, ly, RARITY_LABEL[g.item.rarity] + " · iLvl " + g.item.ilvl, "#9a8f78");
              ly -= 12;
            }
            // B-043: sockets at the pick-up decision point — the ground hover
            // label is where "is this worth a bag slot?" actually happens;
            // B-040 put sockets in the inventory tooltip, but the decision
            // moment still hid them. Unid teases the count D2-style (the
            // inventory unid sub-line does the same); identified gear reuses
            // socketSummary verbatim — open sockets or rune glyphs, because
            // dropped gear keeps its seated runes (dropFromInv). Any rarity
            // can socket (rollSockets covers commons too).
            if (g.item.sockets) {
              lootLabel(c, sx, ly, g.item.unid
                ? "◊ " + g.item.sockets + " socket" + (g.item.sockets > 1 ? "s" : "")
                : socketSummary(g.item), "#9a8f78");
              ly -= 12;
            }
            if (hov) {
              lootLabel(c, sx, ly, inReach ? "Click to take" : "Click — walk over & take", "#cfc9ba");
            }
          }
        },
      });
    }
  }
}

// ---------- particles / texts / cursor ----------
function drawDecals(c) {
  c.save();
  for (const d of bloodDecals) {
    const a = clamp(d.life / d.maxLife, 0, 1) * 0.45;
    c.globalAlpha = a;
    c.fillStyle = "#3a0a10";
    const sx = isoX(d.x, d.y), sy = isoY(d.x, d.y);
    c.beginPath();
    c.ellipse(sx, sy, d.r * TW2 * 0.9, d.r * TH2 * 0.9, 0, 0, TAU);
    c.fill();
  }
  c.restore();
}

// B-015: corpse props — the fight's aftermath lingers on the floor
const CORPSE_COL = { husk: "#39412f", rattler: "#6e6a55", imp: "#6e3520", brute: "#4c3220", boss: "#5a4438" };
function drawCorpses(c) {
  for (const cp of corpses) {
    const a = clamp(cp.life / 7, 0, 1) * 0.9; // hold ~18s, fade over last 7s
    const sx = isoX(cp.x, cp.y), sy = isoY(cp.x, cp.y);
    const s = (cp.r || 0.35) * 30;
    c.save();
    c.globalAlpha = a;
    // pool of dried blood beneath
    c.fillStyle = "rgba(46,8,14,0.55)";
    c.beginPath(); c.ellipse(sx, sy + 1, s * 1.15, s * 0.55, 0, 0, TAU); c.fill();
    // collapsed body, flattened into the iso plane and randomly rotated
    c.translate(sx, sy);
    c.scale(1, 0.5);
    c.rotate(cp.rot);
    const col = CORPSE_COL[cp.type] || "#3a3a3a";
    c.fillStyle = col;
    c.beginPath(); c.ellipse(0, 0, s * 0.75, s * 0.42, 0, 0, TAU); c.fill();
    // skull at one end
    c.fillStyle = "rgba(200,190,160,0.75)";
    c.beginPath(); c.arc(s * 0.62, 0, s * 0.24, 0, TAU); c.fill();
    // rib / limb shading
    c.strokeStyle = "rgba(0,0,0,0.4)";
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(-s * 0.5, -s * 0.2); c.lineTo(s * 0.2, -s * 0.28);
    c.moveTo(-s * 0.45, s * 0.15); c.lineTo(s * 0.25, s * 0.1);
    c.stroke();
    // splayed limbs
    c.strokeStyle = col;
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-s * 0.3, -s * 0.3); c.lineTo(-s * 0.75, -s * 0.55);
    c.moveTo(-s * 0.2, s * 0.35); c.lineTo(-s * 0.6, s * 0.6);
    c.stroke();
    c.restore();
  }
}

function drawParticlesWorld(c) {
  c.save();
  c.globalCompositeOperation = "lighter";
  for (const p of particles) {
    const a = clamp(p.life / p.maxLife, 0, 1);
    c.globalAlpha = a * 0.85;
    c.fillStyle = p.color;
    const sx = isoX(p.x, p.y), sy = isoY(p.x, p.y) - 8;
    c.beginPath();
    c.arc(sx, sy, p.size * (0.4 + a * 0.6), 0, TAU);
    c.fill();
  }
  c.restore();
}

function drawTextsWorld(c) {
  c.save();
  c.textAlign = "center";
  for (const t of texts) {
    const a = clamp(t.life / t.maxLife, 0, 1);
    c.globalAlpha = a;
    c.font = (t.crit ? "800 " + Math.round(16 + 9 * (t.life / t.maxLife)) + "px " : "700 13px ") + "Georgia, serif";
    c.fillStyle = t.color;
    c.shadowColor = "rgba(0,0,0,0.9)";
    c.shadowBlur = 4;
    const sx = isoX(t.x, t.y), sy = isoY(t.x, t.y) - 26;
    c.fillText(t.str, sx, sy);
  }
  c.restore();
}

function drawCursor(c) {
  const wx = Input.world.x, wy = Input.world.y;
  const m = monsterAt(wx, wy, 0.7);
  if (m) {
    const sx = isoX(m.x, m.y), sy = isoY(m.x, m.y);
    c.strokeStyle = "rgba(255,70,70,0.8)";
    c.lineWidth = 1.5;
    c.beginPath();
    c.ellipse(sx, sy + 2, m.r * 44, m.r * 22, 0, 0, TAU);
    c.stroke();
  } else if (GAME.dun && !isSolid(GAME.dun, wx, wy)) {
    const tx = Math.floor(wx), ty = Math.floor(wy);
    const sx = isoX(tx + 0.5, ty + 0.5), sy = isoY(tx + 0.5, ty + 0.5);
    c.strokeStyle = "rgba(220,200,160,0.22)";
    c.lineWidth = 1;
    diamond(c, sx, sy);
    c.stroke();
  }
}

function drawStairsHint(c) {
  if (!GAME.dun) return;
  if (GAME.dun.stairsRevealed === false) return; // B-036: no hint while the stair is sealed
  const st = GAME.dun.stairs;
  if (dist2(P.x, P.y, st.x + 0.5, st.y + 0.5) < 10) {
    const sx = isoX(st.x + 0.5, st.y + 0.5), sy = isoY(st.x + 0.5, st.y + 0.5);
    const pu = 0.55 + 0.45 * Math.sin(Render.time * 5);
    c.save();
    c.font = "700 13px Georgia, serif";
    c.textAlign = "center";
    c.fillStyle = "rgba(255,170,80," + pu + ")";
    c.shadowColor = "rgba(0,0,0,0.9)";
    c.shadowBlur = 4;
    c.fillText("\u25BC CLICK TO DESCEND \u25BC", sx, sy - 44);
    c.restore();
  }
}

// ---------- ambient motes (screen-space drift) ----------
// B-006: motes take on the biome's character — catacomb dust, hall ash,
// keep embers rising, court gold-fleck.
let dustMotes = [];
let dustZone = -1;
function newDustMote(anywhere) {
  const z = Render.zone;
  const m = {
    x: mrand(0, Render.W),
    y: anywhere ? mrand(0, Render.H) : Render.H + 8,
    vx: mrand(-4, 4),
    vy: z === 2 ? mrand(-16, -7) : mrand(-9, -3), // keep embers rise faster
    size: z === 2 ? mrand(0.5, 1.4) : mrand(0.6, 1.8),
    a: z === 2 ? mrand(0.10, 0.22) : mrand(0.04, 0.12),
    life: mrand(6, 14), phase: mrand(0, 10),
    color: z === 1 ? "#9a958c" : z === 2 ? "#ff8a3d" : z === 3 ? "#e8c34d" : "#cbb894",
  };
  return m;
}
function drawDust(c, dt) {
  if (dustZone !== Render.zone) { // biome changed — fresh motes immediately
    dustMotes.length = 0;
    dustZone = Render.zone;
  }
  if (dustMotes.length === 0) {
    for (let i = 0; i < 42; i++) dustMotes.push(newDustMote(true));
  }
  c.save();
  if (Render.zone === 2) c.globalCompositeOperation = "lighter"; // embers glow
  for (let i = 0; i < dustMotes.length; i++) {
    const d = dustMotes[i];
    d.x += (d.vx + Math.sin(Render.time * 0.6 + d.phase) * 3) * dt;
    d.y += d.vy * dt;
    d.life -= dt;
    if (d.life <= 0 || d.x < -20 || d.x > Render.W + 20 || d.y < -20 || d.y > Render.H + 20) {
      dustMotes[i] = newDustMote(false);
      continue;
    }
    c.globalAlpha = clamp(Math.min(d.life, 1.5) / 1.5, 0, 1) * d.a;
    c.fillStyle = d.color;
    c.beginPath(); c.arc(d.x, d.y, d.size, 0, TAU); c.fill();
  }
  c.restore();
}

// ---------- B-018: the Wandering Shrine ----------
// A merchant at the threshold: stone pedestal, floating gold oracle-orb.
// It carries its own light (drawLighting) so it glimmers in the dark, and
// names itself when the player is within trading reach.
function drawShrine(c, sh) {
  const sx = isoX(sh.x, sh.y), sy = isoY(sh.x, sh.y);
  const bob = Math.sin(Render.time * 1.8) * 2.5;
  c.save();
  // ground shadow
  c.fillStyle = "rgba(0,0,0,0.4)";
  c.beginPath(); c.ellipse(sx, sy + 3, 17, 8, 0, 0, TAU); c.fill();
  // pedestal — two-tier stone
  c.fillStyle = "#2c2438";
  c.beginPath(); c.ellipse(sx, sy, 15, 7.5, 0, 0, TAU); c.fill();
  c.fillStyle = "#3a3048";
  c.fillRect(sx - 10, sy - 14, 20, 14);
  c.fillStyle = "#4a3f5c";
  c.fillRect(sx - 10, sy - 14, 20, 3);
  c.fillStyle = "#241d30";
  c.fillRect(sx - 10, sy - 4, 20, 4);
  // the floating oracle-orb — gold light with a slow pulse
  const oy = sy - 26 + bob;
  const g = c.createRadialGradient(sx, oy, 1, sx, oy, 12);
  g.addColorStop(0, "rgba(255,235,170,0.95)");
  g.addColorStop(0.45, "rgba(232,195,77,0.55)");
  g.addColorStop(1, "rgba(232,195,77,0)");
  c.fillStyle = g;
  c.beginPath(); c.arc(sx, oy, 12, 0, TAU); c.fill();
  c.fillStyle = "#ffe9a8";
  c.beginPath(); c.arc(sx, oy, 3.6 + Math.sin(Render.time * 3.2) * 0.5, 0, TAU); c.fill();
  // three motes orbiting the orb
  for (let i = 0; i < 3; i++) {
    const a = Render.time * 1.6 + (i * TAU) / 3;
    c.fillStyle = "rgba(255,225,140," + (0.5 + 0.4 * Math.sin(Render.time * 4 + i)).toFixed(2) + ")";
    c.beginPath(); c.arc(sx + Math.cos(a) * 9, oy + Math.sin(a) * 4, 1.3, 0, TAU); c.fill();
  }
  // trading-range label — the shrine only speaks when you can act on it
  if (P.alive && dist2(sh.x, sh.y, P.x, P.y) <= 2.6 * 2.6) {
    c.font = "italic 700 12px Georgia, serif";
    c.textAlign = "center";
    c.fillStyle = "rgba(0,0,0,0.7)";
    c.fillText("Wandering Shrine — click to trade", sx + 1, sy - 43);
    c.fillStyle = "#e8c34d";
    c.fillText("Wandering Shrine — click to trade", sx, sy - 44);
  }
  c.restore();
}

// ---------- B-095: The Odds Peddler ----------
// A second wanderer (depths 2 & 6): a hooded figure with coins in the air.
// Same contract as the shrine: own light, explored-gated, depth-sorted,
// names himself within reach. Clicking opens the gamble table.
function drawPeddler(c, p) {
  const sx = isoX(p.x, p.y), sy = isoY(p.x, p.y);
  const bob = Math.sin(Render.time * 1.5) * 1.5;
  c.save();
  // ground shadow
  c.fillStyle = "rgba(0,0,0,0.4)";
  c.beginPath(); c.ellipse(sx, sy + 3, 15, 7, 0, 0, TAU); c.fill();
  // robe — tapered column, amethyst dark
  c.fillStyle = "#241d30";
  c.beginPath();
  c.moveTo(sx - 11, sy + 2);
  c.lineTo(sx - 7, sy - 20 + bob);
  c.quadraticCurveTo(sx, sy - 30 + bob, sx + 7, sy - 20 + bob);
  c.lineTo(sx + 11, sy + 2);
  c.closePath(); c.fill();
  // lit face of the robe (east light, same convention as walls)
  c.fillStyle = "#332947";
  c.beginPath();
  c.moveTo(sx + 2, sy - 26 + bob);
  c.lineTo(sx + 7, sy - 20 + bob);
  c.lineTo(sx + 11, sy + 2);
  c.lineTo(sx + 4, sy + 2);
  c.closePath(); c.fill();
  // hood + face void
  c.fillStyle = "#1a1524";
  c.beginPath(); c.ellipse(sx, sy - 22 + bob, 6.5, 7.5, 0, 0, TAU); c.fill();
  // two coin-glint eyes
  c.fillStyle = "rgba(232,195,77," + (0.55 + 0.35 * Math.sin(Render.time * 2.6)).toFixed(2) + ")";
  c.fillRect(sx - 3, sy - 23 + bob, 1.6, 1.6);
  c.fillRect(sx + 1.4, sy - 23 + bob, 1.6, 1.6);
  // three coins orbiting the head — the pitch never stops (spinning ellipses)
  for (let i = 0; i < 3; i++) {
    const a = Render.time * 2.1 + (i * TAU) / 3;
    const cx2 = sx + Math.cos(a) * 12, cy2 = sy - 26 + bob + Math.sin(a) * 5;
    c.fillStyle = "#e8c34d";
    c.beginPath(); c.ellipse(cx2, cy2, 2.6, 2.6 * Math.abs(Math.cos(a * 1.7)) + 0.6, 0, 0, TAU); c.fill();
    c.fillStyle = "rgba(255,240,190,0.8)";
    c.beginPath(); c.arc(cx2 - 0.7, cy2 - 0.7, 0.7, 0, TAU); c.fill();
  }
  // trading-range label — the peddler only speaks when you can act on it
  if (P.alive && dist2(p.x, p.y, P.x, P.y) <= 2.6 * 2.6) {
    c.font = "italic 700 12px Georgia, serif";
    c.textAlign = "center";
    c.fillStyle = "rgba(0,0,0,0.7)";
    c.fillText("The Odds Peddler — click to gamble", sx + 1, sy - 41);
    c.fillStyle = "#d9a2ff";
    c.fillText("The Odds Peddler — click to gamble", sx, sy - 42);
  }
  c.restore();
}

// ---------- B-017: corridor-mouth door frames ----------
// Posts + lintel at every room-corridor opening (dun.frames, computed in
// dungeon.js). Pure decoration: no collision, no gameplay. The visible
// faces of this projection are the south (+y) and east (+x) faces plus the
// top — the same convention drawWall uses. The lintel is drawn as TWO
// halves sorted separately (the cycle-6 bone-shard trick) so a player
// walking through the doorway is occluded correctly: the back half renders
// behind them, the front half in front.
const FRAME_SHAFT = 0.11;  // post half-footprint (world units)
const FRAME_CAP = 0.145;   // capital half-footprint
const FRAME_Z1 = 30, FRAME_Z2 = 34, FRAME_Z3 = 42; // shaft top / capital top / lintel top

// The scene is drawn under a canvas translate(ox, oy) (see renderGame), so
// these helpers work in raw world-iso coordinates — never add the camera
// offset here (that was this cycle's first bug: double-offset frames).
function isoBox(c, x0, y0, z0, x1, y1, z1, colS, colE, colT) {
  const px = (x, y) => isoX(x, y);
  const py = (x, y, z) => isoY(x, y) - z;
  // top face
  c.fillStyle = colT;
  c.beginPath();
  c.moveTo(px(x0, y0), py(x0, y0, z1));
  c.lineTo(px(x1, y0), py(x1, y0, z1));
  c.lineTo(px(x1, y1), py(x1, y1, z1));
  c.lineTo(px(x0, y1), py(x0, y1, z1));
  c.closePath(); c.fill();
  // south (+y) face
  c.fillStyle = colS;
  c.beginPath();
  c.moveTo(px(x0, y1), py(x0, y1, z0));
  c.lineTo(px(x1, y1), py(x1, y1, z0));
  c.lineTo(px(x1, y1), py(x1, y1, z1));
  c.lineTo(px(x0, y1), py(x0, y1, z1));
  c.closePath(); c.fill();
  // east (+x) face
  c.fillStyle = colE;
  c.beginPath();
  c.moveTo(px(x1, y0), py(x1, y0, z0));
  c.lineTo(px(x1, y1), py(x1, y1, z0));
  c.lineTo(px(x1, y1), py(x1, y1, z1));
  c.lineTo(px(x1, y0), py(x1, y0, z1));
  c.closePath(); c.fill();
}

function frameGeom(fr) {
  const x = fr.x, y = fr.y;
  if (fr.dir === "n") return { axis: "x", pa: { x: x + 0.16, y: y + 0.18 }, pb: { x: x + 0.84, y: y + 0.18 } };
  if (fr.dir === "s") return { axis: "x", pa: { x: x + 0.16, y: y + 0.82 }, pb: { x: x + 0.84, y: y + 0.82 } };
  if (fr.dir === "e") return { axis: "y", pa: { x: x + 0.82, y: y + 0.16 }, pb: { x: x + 0.82, y: y + 0.84 } };
  return { axis: "y", pa: { x: x + 0.18, y: y + 0.16 }, pb: { x: x + 0.18, y: y + 0.84 } };
}

function pushDoorFrame(c, fr, list) {
  const fp = Render.pal.frame;
  const g = frameGeom(fr);
  // posts (shaft + capital), depth-sorted at their own world position
  for (const pc of [g.pa, g.pb]) {
    const k = pc.x + pc.y;
    list.push({ k, f: () => {
      isoBox(c, pc.x - FRAME_SHAFT, pc.y - FRAME_SHAFT, 0,
        pc.x + FRAME_SHAFT, pc.y + FRAME_SHAFT, FRAME_Z1, fp.S, fp.E, fp.T);
      isoBox(c, pc.x - FRAME_CAP, pc.y - FRAME_CAP, FRAME_Z1,
        pc.x + FRAME_CAP, pc.y + FRAME_CAP, FRAME_Z2, fp.S, fp.E, fp.T);
    } });
  }
  // lintel — two halves, sorted separately so the doorway occludes a player
  // passing through (back half behind, front half in front)
  const spanA = g.axis === "x" ? g.pa.x : g.pa.y;
  const spanB = g.axis === "x" ? g.pb.x : g.pb.y;
  const mid = (spanA + spanB) / 2;
  const lo = Math.min(spanA, spanB) - 0.07, hi = Math.max(spanA, spanB) + 0.07;
  for (const seg of [[lo, mid], [mid, hi]]) {
    const s0 = seg[0], s1 = seg[1];
    const ctr = (s0 + s1) / 2;
    const k = g.axis === "x" ? ctr + g.pa.y : g.pa.x + ctr;
    list.push({ k, f: () => {
      let x0, y0, x1, y1;
      if (g.axis === "x") { x0 = s0; x1 = s1; y0 = g.pa.y - 0.075; y1 = g.pa.y + 0.075; }
      else { y0 = s0; y1 = s1; x0 = g.pa.x - 0.075; x1 = g.pa.x + 0.075; }
      isoBox(c, x0, y0, FRAME_Z2, x1, y1, FRAME_Z3, fp.S, fp.E, fp.T);
      // per-band trim line along the visible long face (B-006 pairing)
      c.strokeStyle = fp.trim;
      c.lineWidth = 1.2;
      c.beginPath();
      if (g.axis === "x") {
        c.moveTo(isoX(s0, y1), isoY(s0, y1) - (FRAME_Z2 + 1.6));
        c.lineTo(isoX(s1, y1), isoY(s1, y1) - (FRAME_Z2 + 1.6));
      } else {
        c.moveTo(isoX(x1, s0), isoY(x1, s0) - (FRAME_Z2 + 1.6));
        c.lineTo(isoX(x1, s1), isoY(x1, s1) - (FRAME_Z2 + 1.6));
      }
      c.stroke();
    } });
  }
}

// ---------- depth-sorted scene ----------
function drawDepthSorted(c, dun, ox, oy) {
  const list = [];
  for (const wall of dun.walls) {
    if (!wallVisible(dun, wall.x, wall.y)) continue;
    const sx = isoX(wall.x + 0.5, wall.y + 0.5) + ox;
    const sy = isoY(wall.x + 0.5, wall.y + 0.5) + oy;
    if (sx < -90 || sx > Render.W + 90 || sy < -140 || sy > Render.H + 140) continue;
    list.push({ k: wall.x + wall.y, f: () => drawWall(c, wall) });
  }
  for (const tr of dun.torches) {
    if (!dun.explored[Math.floor(tr.y) * dun.w + Math.floor(tr.x)]) continue;
    // k biased above neighbouring wall blocks so the flame is never buried
    list.push({ k: tr.x + tr.y + 1.25, f: () => drawTorch(c, tr) });
  }
  // B-018: the shrine is a floor fixture — depth-sorted like a monster
  if (dun.shrine && dun.explored[Math.floor(dun.shrine.y) * dun.w + Math.floor(dun.shrine.x)]) {
    list.push({ k: dun.shrine.x + dun.shrine.y + 0.15, f: () => drawShrine(c, dun.shrine) });
  }
  // B-095: the peddler is a floor fixture too
  if (dun.peddler && dun.explored[Math.floor(dun.peddler.y) * dun.w + Math.floor(dun.peddler.x)]) {
    list.push({ k: dun.peddler.x + dun.peddler.y + 0.15, f: () => drawPeddler(c, dun.peddler) });
  }
  // B-017: corridor-mouth door frames — explored-gated like walls, drawn
  // as separate depth-sorted parts (posts, then lintel halves)
  for (const fr of dun.frames || []) {
    if (!wallVisible(dun, fr.x, fr.y)) continue;
    const fsx = isoX(fr.x + 0.5, fr.y + 0.5) + ox;
    const fsy = isoY(fr.x + 0.5, fr.y + 0.5) + oy;
    if (fsx < -90 || fsx > Render.W + 90 || fsy < -140 || fsy > Render.H + 140) continue;
    pushDoorFrame(c, fr, list);
  }
  drawGroundItems(c, list);
  for (const m of monsters) {
    if (!dun.explored[Math.floor(m.y) * dun.w + Math.floor(m.x)]) continue;
    list.push({ k: m.x + m.y + 0.2, f: () => drawMonster(c, m) });
  }
  for (const s of minions) { // B-003: the choir is depth-sorted with everything else
    if (!dun.explored[Math.floor(s.y) * dun.w + Math.floor(s.x)]) continue;
    list.push({ k: s.x + s.y + 0.25, f: () => drawSkeleton(c, s) });
  }
  if (P.alive) list.push({ k: P.x + P.y + 0.3, f: () => drawPlayer(c) });
  list.push({ k: 1e9, f: () => drawProjectiles(c) });
  list.sort((a, b) => a.k - b.k);
  for (const it of list) it.f();
}

// ---------- lighting ----------
function lightHole(m, x, y, R) {
  m.save();
  m.translate(x, y);
  m.scale(1, 0.5); // world-space circle -> iso ellipse
  const g = m.createRadialGradient(0, 0, 0, 0, 0, R);
  g.addColorStop(0, "rgba(0,0,0,1)");
  g.addColorStop(0.5, "rgba(0,0,0,0.92)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  m.fillStyle = g;
  m.beginPath();
  m.arc(0, 0, R, 0, TAU);
  m.fill();
  m.restore();
}

function drawLighting(c, dun, ox, oy) {
  const m = Render.maskCtx;
  // B-014: the mask runs at half resolution (see Render.resize) — the
  // transform keeps every draw call in CSS-pixel coordinates as before
  const ms = Render.DPR / 2;
  m.setTransform(ms, 0, 0, ms, 0, 0);
  m.clearRect(0, 0, Render.W, Render.H);
  m.fillStyle = "rgba(3,2,8,0.84)";
  m.fillRect(0, 0, Render.W, Render.H);
  m.globalCompositeOperation = "destination-out";
  // player torch
  const pFl = 1 + 0.03 * Math.sin(Render.time * 11) + 0.02 * Math.sin(Render.time * 23);
  lightHole(m, isoX(P.x, P.y) + ox, isoY(P.x, P.y) + oy, 430 * pFl);
  // wall torches
  for (const tr of dun.torches) {
    if (!dun.explored[Math.floor(tr.y) * dun.w + Math.floor(tr.x)]) continue;
    const fl = 1 + 0.07 * Math.sin(Render.time * 13 + tr.phase) + 0.05 * Math.sin(Render.time * 29 + tr.phase * 2);
    lightHole(m, isoX(tr.x, tr.y) + ox, isoY(tr.x, tr.y) + oy, 230 * fl);
  }
  // B-018: the shrine carries its own light — a glimmer you can find in the dark
  if (dun.shrine && dun.explored[Math.floor(dun.shrine.y) * dun.w + Math.floor(dun.shrine.x)]) {
    const fl = 1 + 0.05 * Math.sin(Render.time * 2.3);
    lightHole(m, isoX(dun.shrine.x, dun.shrine.y) + ox, isoY(dun.shrine.x, dun.shrine.y) + oy, 170 * fl);
  }
  // B-095: the peddler's coins glint — a small amber light in the dark
  if (dun.peddler && dun.explored[Math.floor(dun.peddler.y) * dun.w + Math.floor(dun.peddler.x)]) {
    const fl = 1 + 0.08 * Math.sin(Render.time * 3.1);
    lightHole(m, isoX(dun.peddler.x, dun.peddler.y) + ox, isoY(dun.peddler.x, dun.peddler.y) + oy, 130 * fl);
  }
  // B-005: the Ashen King carries his own light — you see the crown before the fight
  for (const mb of monsters) {
    if (!mb.boss || mb.dead || mb.boss.id !== "king") continue;
    if (!dun.explored[Math.floor(mb.y) * dun.w + Math.floor(mb.x)]) continue;
    lightHole(m, isoX(mb.x, mb.y) + ox, isoY(mb.x, mb.y) + oy, 210);
  }
  m.globalCompositeOperation = "source-over";
  c.drawImage(Render.mask, 0, 0, Render.W, Render.H);
  // warm additive glow near torches
  c.save();
  c.globalCompositeOperation = "lighter";
  for (const tr of dun.torches) {
    if (!dun.explored[Math.floor(tr.y) * dun.w + Math.floor(tr.x)]) continue;
    const sx = isoX(tr.x, tr.y) + ox, sy = isoY(tr.x, tr.y) + oy;
    if (sx < -100 || sx > Render.W + 100 || sy < -100 || sy > Render.H + 100) continue;
    const g = c.createRadialGradient(sx, sy - 16, 0, sx, sy - 16, 90);
    g.addColorStop(0, "rgba(255,130,40,0.09)");
    g.addColorStop(1, "rgba(255,130,40,0)");
    c.fillStyle = g;
    c.beginPath(); c.arc(sx, sy - 16, 90, 0, TAU); c.fill();
  }
  // B-018: the shrine's gold shimmer
  if (dun.shrine && dun.explored[Math.floor(dun.shrine.y) * dun.w + Math.floor(dun.shrine.x)]) {
    const sx = isoX(dun.shrine.x, dun.shrine.y) + ox, sy = isoY(dun.shrine.x, dun.shrine.y) + oy;
    if (sx > -120 && sx < Render.W + 120 && sy > -120 && sy < Render.H + 120) {
      const g = c.createRadialGradient(sx, sy - 24, 0, sx, sy - 24, 110);
      g.addColorStop(0, "rgba(232,195,77,0.10)");
      g.addColorStop(1, "rgba(232,195,77,0)");
      c.fillStyle = g;
      c.beginPath(); c.arc(sx, sy - 24, 110, 0, TAU); c.fill();
    }
  }
  c.restore();
}

// ---------- B-013: player x-ray when a wall block hides the sprite ----------
function playerOccluded(dun) {
  const tx = Math.floor(P.x), ty = Math.floor(P.y);
  const pk = P.x + P.y;
  const px = isoX(P.x, P.y), py = isoY(P.x, P.y);
  // wall blocks one step toward the camera can cover the sprite
  for (const off of [[1, 0], [0, 1], [1, 1]]) {
    const wx = tx + off[0], wy = ty + off[1];
    if (wx < 0 || wy < 0 || wx >= dun.w || wy >= dun.h) continue;
    if (dun.tiles[wy * dun.w + wx] !== T.VOID) continue; // must be solid rock
    if (wx + wy <= pk) continue; // depth-sorted before the player — cannot occlude
    const bx = isoX(wx + 0.5, wy + 0.5), by = isoY(wx + 0.5, wy + 0.5);
    // rough screen overlap: the block spans ±TW2 around its centre, WALL_H tall
    if (Math.abs(bx - px) < TW2 + 16 && by - WALL_H < py + TH2 && by > py - 44) return true;
  }
  return false;
}

function drawPlayerGhost(c) {
  const sx = isoX(P.x, P.y), sy = isoY(P.x, P.y);
  const py = sy - 14;
  c.save();
  c.globalAlpha = 0.42;
  c.fillStyle = "#8f7fd8";
  c.strokeStyle = "#c9b8ff";
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(sx, py - 16);
  c.quadraticCurveTo(sx + 12, py - 4, sx + 9, py + 12);
  c.lineTo(sx - 9, py + 12);
  c.quadraticCurveTo(sx - 12, py - 4, sx, py - 16);
  c.closePath();
  c.fill(); c.stroke();
  c.restore();
  // the ember eyes stay bright — your beacon in the dark
  c.save();
  c.fillStyle = "#ff8a3d";
  c.shadowColor = "#ff8a3d";
  c.shadowBlur = 12;
  c.fillRect(sx - 5, py - 11, 3, 3);
  c.fillRect(sx + 2, py - 11, 3, 3);
  c.restore();
}

// ---------- main render ----------
function renderGame(dun, dt) {
  const c = Render.ctx;
  Render.time += dt;
  Render.qualityTick(dt); // B-014: frame-time governor (may resize the canvas)
  const k = 1 - Math.exp(-7 * dt);
  Render.camX = lerp(Render.camX, isoX(P.x, P.y), k);
  Render.camY = lerp(Render.camY, isoY(P.x, P.y) - 24, k);
  Render.shakeT = Math.max(0, Render.shakeT - dt);
  Render.shakeAmp *= Math.exp(-5.5 * dt);
  const sh = Render.shakeT > 0 ? Render.shakeAmp * 13 : 0;
  const baseOx = Render.W / 2 - Render.camX, baseOy = Render.H / 2 - Render.camY;
  const ox = baseOx + mrand(-sh, sh), oy = baseOy + mrand(-sh, sh);
  Input.world = screenToTile(Input.mouse.x - baseOx, Input.mouse.y - baseOy);

  c.setTransform(Render.DPR, 0, 0, Render.DPR, 0, 0);
  c.fillStyle = "#07060a";
  c.fillRect(0, 0, Render.W, Render.H);
  Render.pal = ZONE_PALS[Render.zone = zoneIndex(dun.depth)];

  c.save();
  c.translate(ox, oy);
  drawFloor(c, dun, baseOx, baseOy);
  drawDecals(c);
  drawCorpses(c);
  drawBossZones(c); // B-005: ember-rain telegraphs sit on the floor layer
  drawDepthSorted(c, dun, ox, oy);
  if (P.alive && playerOccluded(dun)) drawPlayerGhost(c); // B-013: x-ray beacon behind walls
  drawParticlesWorld(c);
  drawTextsWorld(c);
  drawCursor(c);
  drawStairsHint(c);
  c.restore();

  drawDust(c, dt);
  drawLighting(c, dun, ox, oy);
  c.fillStyle = Render.vignette;
  c.fillRect(0, 0, Render.W, Render.H);
  drawMaps(c, dt); // B-008: corner minimap + Tab automap (screen space, on top)
}

// ---------- menu background (drifting embers) ----------
let menuEmbers = [];
function renderMenuBg(c, dt) {
  Render.time += dt;
  c.setTransform(Render.DPR, 0, 0, Render.DPR, 0, 0);
  c.fillStyle = "#07060a";
  c.fillRect(0, 0, Render.W, Render.H);
  if (menuEmbers.length < 60 && Math.random() < 0.6) {
    menuEmbers.push({
      x: Math.random() * Render.W, y: Render.H + 10,
      vy: -(12 + Math.random() * 32), vx: (Math.random() - 0.5) * 12,
      life: mrand(4, 9), maxLife: 9,
      size: mrand(1, 2.6),
      hue: Math.random() < 0.3 ? "#ffe14d" : "#ff8a3d",
    });
  }
  c.save();
  c.globalCompositeOperation = "lighter";
  for (let i = menuEmbers.length - 1; i >= 0; i--) {
    const e = menuEmbers[i];
    e.life -= dt;
    e.x += e.vx * dt + Math.sin(Render.time * 2 + i) * 0.3;
    e.y += e.vy * dt;
    if (e.life <= 0 || e.y < -10) { menuEmbers.splice(i, 1); continue; }
    c.globalAlpha = clamp(e.life / e.maxLife, 0, 1) * 0.7;
    c.fillStyle = e.hue;
    c.beginPath(); c.arc(e.x, e.y, e.size, 0, TAU); c.fill();
  }
  c.restore();
  c.fillStyle = Render.vignette;
  c.fillRect(0, 0, Render.W, Render.H);
}
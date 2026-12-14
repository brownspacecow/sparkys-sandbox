"use strict";
/* ============================================================
   EMBERFALL — dungeon generation (rooms + corridors, seeded)
   ============================================================ */

const T = { VOID: 0, FLOOR: 1, STAIRS_DOWN: 2, STAIRS_UP: 3 };

function generateDungeon(depth, seed) {
  seedRng((seed ^ Math.imul(depth, 2654435761)) >>> 0);
  const size = 40 + Math.min(depth, 10) * 2;
  const w = size, h = size;
  const tiles = new Uint8Array(w * h); // all VOID
  const rooms = [];

  const tileAt = (x, y) =>
    x < 0 || y < 0 || x >= w || y >= h ? T.VOID : tiles[y * w + x];
  const carve = (x, y) => {
    if (x > 0 && y > 0 && x < w - 1 && y < h - 1 && tiles[y * w + x] === T.VOID)
      tiles[y * w + x] = T.FLOOR;
  };

  // --- place non-overlapping rooms ---
  const roomTarget = randInt(8, 11);
  let guard = 0;
  while (rooms.length < roomTarget && guard++ < 500) {
    const rw = randInt(5, 10), rh = randInt(5, 10);
    const rx = randInt(2, w - rw - 3), ry = randInt(2, h - rh - 3);
    let ok = true;
    for (const o of rooms) {
      if (rx < o.x + o.w + 2 && rx + rw + 2 > o.x &&
          ry < o.y + o.h + 2 && ry + rh + 2 > o.y) { ok = false; break; }
    }
    if (!ok) continue;
    rooms.push({ x: rx, y: ry, w: rw, h: rh, cx: rx + (rw >> 1), cy: ry + (rh >> 1) });
    for (let y = ry; y < ry + rh; y++)
      for (let x = rx; x < rx + rw; x++)
        tiles[y * w + x] = T.FLOOR;
  }

  // --- connect rooms with L corridors (chain + a couple of loops) ---
  const connect = (a, b) => {
    let x = a.cx, y = a.cy;
    const goX = () => { while (x !== b.cx) { x += Math.sign(b.cx - x); carve(x, y); } };
    const goY = () => { while (y !== b.cy) { y += Math.sign(b.cy - y); carve(x, y); } };
    if (chance(0.5)) { goX(); goY(); } else { goY(); goX(); }
  };
  for (let i = 1; i < rooms.length; i++) connect(rooms[i - 1], rooms[i]);
  const extra = randInt(1, 2);
  for (let i = 0; i < extra; i++) {
    const a = pick(rooms), b = pick(rooms);
    if (a !== b) connect(a, b);
  }

  // --- entry (room 0) and stairs down (farthest room) ---
  const entry = { x: rooms[0].cx, y: rooms[0].cy };
  tiles[entry.y * w + entry.x] = T.STAIRS_UP;
  let far = rooms[0], fd = -1;
  for (const r of rooms) {
    const d = dist2(r.cx, r.cy, entry.x, entry.y);
    if (d > fd) { fd = d; far = r; }
  }
  const stairs = { x: far.cx, y: far.cy };
  tiles[stairs.y * w + stairs.x] = T.STAIRS_DOWN;

  // --- B-036: the warden's arena. On a boss depth the far room is carved
  // into a wide open circle (no interior walls to fight around, room to
  // dodge novas/ember-rain/dashes) and the stair is SEALED — it surfaces
  // only when the warden falls (onBossDeath reveals it). arena = the room
  // rect + radius, kept for the boss spawn and the render gate. ---
  let arena = null;
  if (BOSS_DEPTH[depth]) {
    const R = Math.min(11, Math.max(7, Math.floor(Math.min(far.w, far.h) / 2) + 3));
    const cx = far.cx, cy = far.cy;
    for (let dy = -R; dy <= R; dy++) {
      for (let dx = -R; dx <= R; dx++) {
        if (dx * dx + dy * dy > R * R) continue;
        const tx = cx + dx, ty = cy + dy;
        if (tx <= 0 || ty <= 0 || tx >= w - 1 || ty >= h - 1) continue;
        tiles[ty * w + tx] = T.FLOOR; // carve the arena (overwrites any wall)
      }
    }
    arena = { cx, cy, r: R };
    tiles[stairs.y * w + stairs.x] = T.FLOOR; // sealed until the warden falls
  }

  // --- renderable wall blocks: VOID tiles touching floor (8-way) ---
  const walls = [];
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      if (tiles[y * w + x] !== T.VOID) continue;
      let near = false;
      for (let dy = -1; dy <= 1 && !near; dy++)
        for (let dx = -1; dx <= 1; dx++)
          if (tileAt(x + dx, y + dy) !== T.VOID) { near = true; break; }
      if (near) walls.push({ x, y, v: tileHash(x, y) });
    }
  }

  // --- B-017: corridor-mouth door frames ---
  // A "mouth" is a corridor tile (floor outside every room rect) that
  // touches a room tile 4-way — a genuine opening in the room's wall.
  // Each mouth gets ONE frame (first side wins in N/E/S/W scan order, so
  // the data is deterministic): posts stand on the mouth tile hugging the
  // edge that faces the room, flanking the passage; the lintel spans their
  // tops. Pure render data — no collision, no gameplay hooks.
  const frames = [];
  const inRoom = (x, y) => {
    for (const r of rooms)
      if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return true;
    return false;
  };
  const framed = new Set();
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      if (tiles[y * w + x] === T.VOID || inRoom(x, y)) continue;
      // B-048: the warden's arena (B-036) carves the far room's wall ring
      // away, so a "mouth" inside the arena circle stands on open floor
      // marking no wall — a freestanding frame in the lair (cycle-45 probe:
      // ~34 per boss floor; vision-confirmed as clutter cutting across the
      // arena). A mouth only exists where a wall does: skip everything the
      // arena circle covers (the same test the carve itself uses). Corridor
      // mouths in every other room are untouched (arena is null there, and
      // no far-room-adjacent tile lies outside the circle — R covers the
      // room's full half-diagonal for every room size).
      if (arena) {
        const adx = x - arena.cx, ady = y - arena.cy;
        if (adx * adx + ady * ady <= arena.r * arena.r) continue;
      }
      const key = y * w + x;
      if (framed.has(key)) continue;
      let dir = null;
      if (inRoom(x, y - 1)) dir = "n";
      else if (inRoom(x + 1, y)) dir = "e";
      else if (inRoom(x, y + 1)) dir = "s";
      else if (inRoom(x - 1, y)) dir = "w";
      if (!dir) continue;
      // B-069: a frame only stands where a wall does — B-048's own principle,
      // generalized beyond the arena. A wall block exists exactly at an
      // in-bounds VOID tile; the posts stand ON the mouth tile's edge, so the
      // frame only reads as a doorway when a wall block shares that edge —
      // i.e. an ORTHOGONAL (4-way) VOID neighbour. A diagonal wall block is
      // a full tile away and the posts read as freestanding in open floor
      // (cycle-56 vision check: "a clear gap of one or more floor tiles").
      // The two defect classes, measured over 3000 floors: 1011 frames with
      // NO void anywhere in the 8-neighbourhood (corridor crossings / wide
      // junctions eating every flank — a doorway through a wall that was
      // never there) and 2859 with only diagonal voids (2.8%). Both are
      // skipped; frames with an orthogonal wall neighbour — the corridor-
      // along-a-wall rows cycle 20 vision-verified as clean (wall block
      // behind/beside every post) — are untouched. The arena-circle skip
      // above is the arena variant of the same rule and stays. Pure render
      // data; the scan consumes no RNG, so seeds and every downstream pass
      // are untouched.
      let wallNear = false;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue; // OOB is not a wall
        if (tiles[ny * w + nx] === T.VOID) { wallNear = true; break; }
      }
      if (!wallNear) continue;
      framed.add(key);
      frames.push({ x, y, dir });
    }
  }

  // --- torches: room-edge floor tiles adjacent to walls ---
  const torches = [];
  for (const r of rooms) {
    const cand = [];
    for (let y = r.y; y < r.y + r.h; y++)
      for (let x = r.x; x < r.x + r.w; x++)
        if (tileAt(x, y - 1) === T.VOID || tileAt(x - 1, y) === T.VOID ||
            tileAt(x + 1, y) === T.VOID || tileAt(x, y + 1) === T.VOID)
          cand.push({ x, y });
    const n = Math.min(cand.length, randInt(1, 2));
    for (let i = 0; i < n && cand.length; i++) {
      const c = cand.splice(randInt(0, cand.length - 1), 1)[0];
      torches.push({ x: c.x + 0.5, y: c.y + 0.5, phase: rnd() * 10 });
    }
  }

  // --- B-044: arena rim torches. The warden lair (B-036) is carved OUTSIDE
  // the far room's rect, so the room-edge torches above never reach it — the
  // arena was lit by the player's light + the warden's glow alone and read
  // as a void. Ring the rim instead: up to one torch per 45° sector, each
  // sector keeping its OUTERMOST VOID-adjacent arena tile, so the lair reads
  // as a place and the danger ring is legible before the warden is (pillar
  // 3). Doorways (corridor-adjacent tiles) stay torch-free by construction —
  // the rim test needs a VOID neighbour. Pure render data: no collision, no
  // gameplay hooks; the sprite/glow/light passes read dun.torches directly. ---
  if (arena) {
    const SECTORS = 8;
    const best = new Array(SECTORS).fill(null);
    const R2 = arena.r * arena.r;
    for (let y = arena.cy - arena.r; y <= arena.cy + arena.r; y++) {
      for (let x = arena.cx - arena.r; x <= arena.cx + arena.r; x++) {
        const dx = x - arena.cx, dy = y - arena.cy;
        const dd = dx * dx + dy * dy;
        if (dd > R2) continue;
        if (tileAt(x, y) !== T.FLOOR) continue; // arena floor only (the sealed stair reads FLOOR, but it sits at the centre, never VOID-adjacent)
        // rim = an arena tile touching the outside dark
        if (!(tileAt(x - 1, y) === T.VOID || tileAt(x + 1, y) === T.VOID ||
              tileAt(x, y - 1) === T.VOID || tileAt(x, y + 1) === T.VOID)) continue;
        let s = Math.floor((Math.atan2(dy, dx) + Math.PI) / TAU * SECTORS);
        if (s >= SECTORS) s = SECTORS - 1; // atan2 returns +PI exactly on the -x axis
        if (!best[s] || dd > best[s].dd) best[s] = { x, y, dd };
      }
    }
    for (const b of best)
      if (b) torches.push({ x: b.x + 0.5, y: b.y + 0.5, phase: rnd() * 10, rim: true });
  }

  // --- list of all walkable tile indices (for spawning) ---
  const floorTiles = [];
  for (let i = 0; i < w * h; i++) if (tiles[i] !== T.VOID) floorTiles.push(i);

  return {
    w, h, tiles, rooms, entry, stairs, walls, torches, depth,
    floorTiles, frames, arena, stairsRevealed: !arena,
    explored: new Uint8Array(w * h),
  };
}

function isSolid(dun, x, y) {
  const tx = Math.floor(x), ty = Math.floor(y);
  if (tx < 0 || ty < 0 || tx >= dun.w || ty >= dun.h) return true;
  return dun.tiles[ty * dun.w + tx] === T.VOID;
}

function tileTypeAt(dun, x, y) {
  const tx = Math.floor(x), ty = Math.floor(y);
  if (tx < 0 || ty < 0 || tx >= dun.w || ty >= dun.h) return T.VOID;
  return dun.tiles[ty * dun.w + tx];
}

// mark tiles near the player as explored (fog of war memory)
function updateExplored(dun, px, py, radius) {
  radius = radius || 6.5;
  const r2 = radius * radius;
  const x0 = Math.max(0, Math.floor(px - radius)), x1 = Math.min(dun.w - 1, Math.ceil(px + radius));
  const y0 = Math.max(0, Math.floor(py - radius)), y1 = Math.min(dun.h - 1, Math.ceil(py + radius));
  let marked = 0;
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const dx = x + 0.5 - px, dy = y + 0.5 - py;
      if (dx * dx + dy * dy < r2) {
        const i = y * dun.w + x;
        if (!dun.explored[i]) { dun.explored[i] = 1; marked++; }
      }
    }
  // B-014: fog-of-war change tracking — the version counts newly marked
  // tiles (hook for the cycle-17 floor-cache experiment and any future
  // tile-change-aware system; cheap: one compare per frame at worst)
  if (marked) dun.exploredVersion = (dun.exploredVersion || 0) + marked;
}

// circle-vs-grid collision: try to move, slide along walls
function moveWithCollision(pos, dx, dy, r, dun) {
  const blocked = (x, y) =>
    isSolid(dun, x - r, y - r) || isSolid(dun, x + r, y - r) ||
    isSolid(dun, x - r, y + r) || isSolid(dun, x + r, y + r);
  if (!blocked(pos.x + dx, pos.y)) pos.x += dx;
  if (!blocked(pos.x, pos.y + dy)) pos.y += dy;
}
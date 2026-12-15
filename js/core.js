"use strict";
/* ============================================================
   EMBERFALL — core: seeded RNG, math, iso transforms, input
   An original Diablo-inspired roguelike by sparky.
   ============================================================ */

// ---------- safe storage (B-108) ----------
// One rule for every localStorage access: the game's stores are all
// best-effort (the ledger/bestiary/hall-of-fame rule — "a corrupt or blocked
// store falls back to empty and never breaks a run"), and this is the one
// place that rule lives. The boot-path reads (tier/class/best*) and the
// run-lifecycle writes (runs/kings/bestDepth/tier/unlocks/class picks) used
// to touch localStorage directly: in an environment where storage access
// throws (sandboxed embedding, an enterprise DOM-storage policy — the same
// "blocked" case audio.js already degrades for), the GAME literal died at
// module-eval (a dead page: no menu, no diagnostics), and a mid-run setItem
// throw (quota) broke newRun/death/promotion. Session-only degradation is
// the convention; these helpers make it true everywhere. No RNG is consumed.
function storeGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function storeSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* full or blocked — the value degrades to session-only */ } }

// ---------- seeded RNG (mulberry32) ----------
let RNG = null;
function seedRng(s) {
  let a = s >>> 0;
  RNG = function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return RNG;
}
const rnd = () => RNG();
const rand = (a, b) => a + RNG() * (b - a);
const randInt = (a, b) => Math.floor(a + RNG() * (b - a + 1));
const pick = (arr) => arr[Math.floor(RNG() * arr.length)];
const chance = (p) => RNG() < p;
// cosmetic randomness (particles, flicker) — intentionally unseeded
const mrand = (a, b) => a + Math.random() * (b - a);
const mpick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// ---------- math ----------
const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
const dist2 = (ax, ay, bx, by) => { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; };

// ---------- isometric constants & transforms ----------
const TW2 = 32, TH2 = 16;   // half tile width / height in px
const WALL_H = 46;          // wall block height in px
const isoX = (x, y) => (x - y) * TW2;
const isoY = (x, y) => (x + y) * TH2;
// screen (iso-space px) -> fractional tile coords
function screenToTile(sx, sy) {
  return { x: (sx / TW2 + sy / TH2) / 2, y: (sy / TH2 - sx / TW2) / 2 };
}
// deterministic per-tile hash in [0,1) for floor/wall variation
function tileHash(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = (h ^ (h >> 13)) * 1274126177;
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
}

// ---------- input ----------
const Input = {
  keys: {},
  mouse: { x: 0, y: 0 },        // canvas px
  world: { x: 0, y: 0 },        // tile coords (written by render each frame)
  leftClick: null,              // {px,py} canvas px, consumed by main
  rightClick: null,
  joystick: { x: 0, y: 0 },     // B-013: touch drag → direct steering (screen space, -1..1)
  init(canvas) {
    // B-041 (user report: "click and drag controls should work"): mouse
    // drag-steer mirrors the touch joystick. The click order still fires on
    // mousedown (instant response — the character starts walking at once);
    // crossing the 12px drag threshold activates steering, which cancels the
    // walk (world.js joystick branch) and takes over; mouseup ends it. A
    // press that never crosses the threshold is just the click it already was.
    const MouseDrag = { down: false, sx: 0, sy: 0 };
    const endMouseDrag = () => {
      if (!MouseDrag.down) return;
      MouseDrag.down = false;
      Input.joystick.x = 0; Input.joystick.y = 0;
    };
    canvas.addEventListener("mousemove", (e) => {
      const r = canvas.getBoundingClientRect();
      Input.mouse.x = e.clientX - r.left;
      Input.mouse.y = e.clientY - r.top;
      if (MouseDrag.down) {
        const dx = Input.mouse.x - MouseDrag.sx, dy = Input.mouse.y - MouseDrag.sy;
        const d = Math.hypot(dx, dy);
        if (d > 12) { // same threshold + 60px cap as the touch joystick
          const m = Math.min(d, 60) / 60;
          Input.joystick.x = (dx / (d || 1)) * m;
          Input.joystick.y = (dy / (d || 1)) * m;
        }
      }
    });
    canvas.addEventListener("mousedown", (e) => {
      const r = canvas.getBoundingClientRect();
      Input.mouse.x = e.clientX - r.left;
      Input.mouse.y = e.clientY - r.top;
      if (e.button === 0) {
        Input.leftClick = { px: Input.mouse.x, py: Input.mouse.y };
        MouseDrag.down = true; MouseDrag.sx = Input.mouse.x; MouseDrag.sy = Input.mouse.y;
      }
      else if (e.button === 2) Input.rightClick = { px: Input.mouse.x, py: Input.mouse.y };
    });
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());
    window.addEventListener("mouseup", (e) => { if (e.button === 0) endMouseDrag(); });
    window.addEventListener("blur", endMouseDrag); // a release outside the window can't strand the stick
    // B-013 touch: tap = left-click (move / attack / pick up); drag = virtual joystick
    const Touch = { active: null };
    canvas.addEventListener("touchstart", (e) => {
      e.preventDefault();
      document.body.classList.add("touch-device");
      if (Touch.active) return; // first finger wins; extra touches ignored
      const t = e.changedTouches[0];
      Touch.active = { id: t.identifier, sx: t.clientX, sy: t.clientY, t0: performance.now(), moved: false };
    }, { passive: false });
    canvas.addEventListener("touchmove", (e) => {
      e.preventDefault();
      const a = Touch.active;
      if (!a) return;
      for (const t of e.changedTouches) {
        if (t.identifier !== a.id) continue;
        const dx = t.clientX - a.sx, dy = t.clientY - a.sy;
        const d = Math.hypot(dx, dy);
        if (d > 12) a.moved = true;
        if (a.moved) {
          const m = Math.min(d, 60) / 60;
          Input.joystick.x = (dx / (d || 1)) * m;
          Input.joystick.y = (dy / (d || 1)) * m;
        }
      }
    }, { passive: false });
    const endTouch = (e) => {
      e.preventDefault();
      const a = Touch.active;
      if (!a) return;
      for (const t of e.changedTouches) {
        if (t.identifier !== a.id) continue;
        const dur = performance.now() - a.t0;
        if (!a.moved && dur < 450) {
          // tap → synthesize a left-click at the touch point
          const r = canvas.getBoundingClientRect();
          Input.mouse.x = t.clientX - r.left;
          Input.mouse.y = t.clientY - r.top;
          Input.leftClick = { px: Input.mouse.x, py: Input.mouse.y };
        }
        Touch.active = null;
        Input.joystick.x = 0; Input.joystick.y = 0;
      }
    };
    canvas.addEventListener("touchend", endTouch, { passive: false });
    canvas.addEventListener("touchcancel", endTouch, { passive: false });
    window.addEventListener("keydown", (e) => {
      if (e.code === "Tab") e.preventDefault(); // B-008: Tab is the automap key, not focus traversal
      Input.keys[e.code] = true;
    });
    window.addEventListener("keyup", (e) => { Input.keys[e.code] = false; });
    window.addEventListener("blur", () => { Input.keys = {}; });
  },
};
/* ============================================================
   NEON VOID — twin-stick arena survival
   built by sparky · brownspacecow/sparkys-sandbox
   Raw Canvas2D + Web Audio. No dependencies, no assets.
   ============================================================ */
"use strict";

// ---------- canvas ----------
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
let W = 0, H = 0, DPR = 1;

function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth; H = window.innerHeight;
  canvas.width = W * DPR; canvas.height = H * DPR;
  canvas.style.width = W + "px"; canvas.style.height = H + "px";
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
}
window.addEventListener("resize", resize);
resize();

// ---------- utils ----------
const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);
const randInt = (a, b) => Math.floor(rand(a, b + 1));
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const dist2 = (ax, ay, bx, by) => { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; };
const pick = arr => arr[Math.floor(Math.random() * arr.length)];

// ---------- palette ----------
const C = {
  bg: "#05060e",
  player: "#22e6ff",
  bullet: "#aef6ff",
  enemyBullet: "#ff5d7d",
  chaser: "#ff3dfa",
  speeder: "#ffe14d",
  tank: "#ff8a3d",
  shooter: "#3dff9d",
  splitter: "#b06bff",
  shard: "#d3a6ff",
  power: "#ffe14d",
  shield: "#6bb5ff",
};

// ---------- game state ----------
const G = {
  state: "menu",            // menu | playing | paused | gameover
  score: 0, best: +(localStorage.getItem("neonvoid.best") || 0),
  wave: 0, lives: 3, maxLives: 5,
  combo: 0, comboTimer: 0,
  time: 0, shakeTrauma: 0, hitStop: 0,
  waveClearDelay: 0,
};

const player = {
  x: 0, y: 0, vx: 0, vy: 0, r: 13, angle: 0,
  inv: 0, shield: 0, spread: 0, rapid: 0,
  fireCd: 0, thrust: 0, alive: true,
};

let bullets = [];       // player bullets
let eBullets = [];      // enemy bullets
let enemies = [];
let particles = [];
let powerups = [];
let texts = [];
let stars = [];

function initStars() {
  stars = [];
  const n = Math.floor((W * H) / 9000);
  for (let i = 0; i < n; i++) {
    stars.push({ x: rand(0, W), y: rand(0, H), z: rand(0.25, 1), tw: rand(0, TAU) });
  }
}
initStars();
window.addEventListener("resize", initStars);

// ---------- input ----------
const keys = {};
const mouse = { x: W / 2, y: H / 2, down: false };
let touchMove = null;   // {ox,oy,dx,dy} virtual joystick
let touchAim = null;    // {x,y}

window.addEventListener("keydown", e => {
  if (e.repeat) return;
  keys[e.code] = true;
  if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) e.preventDefault();
  if (e.code === "KeyM") { AudioEngine.toggleMute(); }
  if (e.code === "KeyP" || e.code === "Escape") {
    if (G.state === "playing") setPause(true);
    else if (G.state === "paused") setPause(false);
  }
  if (e.code === "Enter" || e.code === "Space") {
    if (G.state === "menu") startGame();
    else if (G.state === "gameover") startGame();
  }
});
window.addEventListener("keyup", e => { keys[e.code] = false; });
window.addEventListener("mousemove", e => { mouse.x = e.clientX; mouse.y = e.clientY; });
window.addEventListener("mousedown", e => { if (e.button === 0) mouse.down = true; });
window.addEventListener("mouseup", e => { if (e.button === 0) mouse.down = false; });
window.addEventListener("blur", () => { if (G.state === "playing") setPause(true); });

// touch: left half = move joystick, right half = aim + fire
canvas.addEventListener("touchstart", handleTouch, { passive: false });
canvas.addEventListener("touchmove", handleTouch, { passive: false });
canvas.addEventListener("touchend", e => {
  e.preventDefault();
  for (const t of e.changedTouches) {
    if (touchMove && t.identifier === touchMove.id) touchMove = null;
    if (touchAim && t.identifier === touchAim.id) touchAim = null;
  }
}, { passive: false });

function handleTouch(e) {
  e.preventDefault();
  for (const t of e.changedTouches) {
    if (t.clientX < W / 2) {
      if (!touchMove) touchMove = { id: t.identifier, ox: t.clientX, oy: t.clientY, dx: 0, dy: 0 };
      else if (t.identifier === touchMove.id) {
        touchMove.dx = clamp((t.clientX - touchMove.ox) / 60, -1, 1);
        touchMove.dy = clamp((t.clientY - touchMove.oy) / 60, -1, 1);
      }
    } else {
      touchAim = { id: t.identifier, x: t.clientX, y: t.clientY };
    }
  }
}

// ---------- DOM refs ----------
const $ = id => document.getElementById(id);
const dom = {
  hud: $("hud"), menu: $("menu"), pause: $("pause"), gameover: $("gameover"),
  score: $("score"), wave: $("wave"), combo: $("combo"), comboBox: $("combo-box"),
  lives: $("lives"), banner: $("wave-banner"), toast: $("powerup-toast"),
  finalScore: $("final-score"), finalWave: $("final-wave"), finalBest: $("final-best"),
  newRecord: $("new-record"), bestInline: $("best-inline"),
};
dom.bestInline.textContent = G.best ? G.best.toLocaleString() : "";

// ---------- HUD helpers ----------
function renderLives() {
  dom.lives.innerHTML = "";
  for (let i = 0; i < G.maxLives; i++) {
    if (i >= G.lives && i >= 3) break; // only show earned slots beyond 3 when held
    const d = document.createElement("div");
    d.className = "life" + (i < G.lives ? "" : " lost");
    dom.lives.appendChild(d);
  }
}
let bannerTimeout = null, toastTimeout = null;
function showBanner(text, ms = 1600) {
  dom.banner.textContent = text;
  dom.banner.style.opacity = 1;
  clearTimeout(bannerTimeout);
  bannerTimeout = setTimeout(() => dom.banner.style.opacity = 0, ms);
}
function showToast(text, ms = 1400) {
  dom.toast.textContent = text;
  dom.toast.style.opacity = 1;
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => dom.toast.style.opacity = 0, ms);
}
function shake(amount) { G.shakeTrauma = clamp(G.shakeTrauma + amount, 0, 1); }
function multiplier() { return clamp(1 + Math.floor(G.combo / 4), 1, 8); }

// ---------- particles / texts ----------
function burst(x, y, color, n, speed, life = 0.7, size = 3) {
  for (let i = 0; i < n; i++) {
    if (particles.length > 900) break;
    const a = rand(0, TAU), s = rand(speed * 0.25, speed);
    particles.push({
      x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
      life: rand(life * 0.5, life), maxLife: life, color, size: rand(size * 0.5, size),
    });
  }
}
function ring(x, y, color, n, speed) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    particles.push({
      x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
      life: 0.5, maxLife: 0.5, color, size: 2.5,
    });
  }
}
function addText(x, y, str, color) {
  texts.push({ x, y, str, color, life: 0.9, maxLife: 0.9 });
}

// ---------- player ----------
function resetPlayer() {
  player.x = W / 2; player.y = H / 2;
  player.vx = player.vy = 0;
  player.inv = 2; player.shield = 0; player.spread = 0; player.rapid = 0;
  player.fireCd = 0; player.alive = true;
}

function updatePlayer(dt) {
  // movement input
  let ix = 0, iy = 0;
  if (keys.KeyW || keys.ArrowUp) iy -= 1;
  if (keys.KeyS || keys.ArrowDown) iy += 1;
  if (keys.KeyA || keys.ArrowLeft) ix -= 1;
  if (keys.KeyD || keys.ArrowRight) ix += 1;
  if (touchMove) { ix = touchMove.dx; iy = touchMove.dy; }
  const m = Math.hypot(ix, iy);
  if (m > 1) { ix /= m; iy /= m; }

  const MAX = 340, ACC = 9;
  player.vx += (ix * MAX - player.vx) * (1 - Math.exp(-ACC * dt));
  player.vy += (iy * MAX - player.vy) * (1 - Math.exp(-ACC * dt));
  player.x = clamp(player.x + player.vx * dt, player.r + 6, W - player.r - 6);
  player.y = clamp(player.y + player.vy * dt, player.r + 6, H - player.r - 6);
  player.thrust = Math.hypot(player.vx, player.vy) / MAX;

  // aim
  if (touchAim) player.angle = Math.atan2(touchAim.y - player.y, touchAim.x - player.x);
  else player.angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);

  // timers
  player.inv = Math.max(0, player.inv - dt);
  player.shield = Math.max(0, player.shield - dt);
  player.spread = Math.max(0, player.spread - dt);
  player.rapid = Math.max(0, player.rapid - dt);
  player.fireCd -= dt;

  // fire
  const firing = mouse.down || keys.Space || touchAim;
  if (firing && player.fireCd <= 0) {
    const rapid = player.rapid > 0;
    player.fireCd = rapid ? 0.07 : 0.16;
    const speeds = player.spread > 0 ? [-0.3, -0.15, 0, 0.15, 0.3] : [0];
    for (const off of speeds) {
      const a = player.angle + off + rand(-0.015, 0.015);
      bullets.push({
        x: player.x + Math.cos(a) * 18, y: player.y + Math.sin(a) * 18,
        vx: Math.cos(a) * 760, vy: Math.sin(a) * 760,
        r: 4, life: 1.1, dmg: 1,
      });
    }
    // muzzle flash + recoil
    burst(player.x + Math.cos(player.angle) * 20, player.y + Math.sin(player.angle) * 20,
      C.bullet, 3, 120, 0.18, 2);
    player.vx -= Math.cos(player.angle) * 22;
    player.vy -= Math.sin(player.angle) * 22;
    AudioEngine.sfx.shoot();
  }

  // thruster particles
  if (player.thrust > 0.15 && Math.random() < 0.7) {
    const back = player.angle + Math.PI;
    const va = Math.atan2(player.vy, player.vx) + Math.PI;
    particles.push({
      x: player.x + Math.cos(va) * 12, y: player.y + Math.sin(va) * 12,
      vx: Math.cos(va) * rand(40, 120) + rand(-20, 20),
      vy: Math.sin(va) * rand(40, 120) + rand(-20, 20),
      life: 0.3, maxLife: 0.3, color: C.player, size: 2.2,
    });
  }
}

function hurtPlayer() {
  if (player.inv > 0 || player.shield > 0 || G.state !== "playing") return;
  G.lives--;
  G.combo = 0; G.comboTimer = 0;
  player.inv = 2.2;
  shake(0.55);
  G.hitStop = 0.09;
  burst(player.x, player.y, C.player, 40, 320, 0.9, 3.5);
  ring(player.x, player.y, C.player, 20, 260);
  AudioEngine.sfx.playerHit();
  renderLives();
  if (G.lives <= 0) gameOver();
}

// ---------- enemies ----------
const ENEMY_TYPES = {
  chaser:   { r: 14, hp: 2, speed: 95,  points: 100, color: C.chaser },
  speeder:  { r: 11, hp: 1, speed: 195, points: 150, color: C.speeder },
  tank:     { r: 26, hp: 9, speed: 44,  points: 400, color: C.tank },
  shooter:  { r: 15, hp: 3, speed: 72,  points: 250, color: C.shooter },
  splitter: { r: 18, hp: 3, speed: 82,  points: 200, color: C.splitter },
  shard:    { r: 8,  hp: 1, speed: 175, points: 50,  color: C.shard },
};

function spawnEnemy(type, x, y) {
  const t = ENEMY_TYPES[type];
  const waveMul = 1 + Math.min(G.wave * 0.045, 0.7);
  const hp = t.hp + (type === "chaser" && G.wave >= 6 ? 1 : 0);
  enemies.push({
    type, x, y, vx: 0, vy: 0,
    r: t.r, hp, maxHp: hp,
    speed: t.speed * waveMul * rand(0.9, 1.1),
    points: t.points, color: t.color,
    angle: 0, wobble: rand(0, TAU), fireCd: rand(0.8, 2), hitFlash: 0,
  });
}

function edgeSpawn() {
  const side = randInt(0, 3), m = 46;
  if (side === 0) return { x: rand(0, W), y: -m };
  if (side === 1) return { x: W + m, y: rand(0, H) };
  if (side === 2) return { x: rand(0, W), y: H + m };
  return { x: -m, y: rand(0, H) };
}

function updateEnemies(dt) {
  for (const e of enemies) {
    e.hitFlash = Math.max(0, e.hitFlash - dt);
    e.wobble += dt * 3;
    const dx = player.x - e.x, dy = player.y - e.y;
    const d = Math.hypot(dx, dy) || 1;
    const nx = dx / d, ny = dy / d;
    const k = 1 - Math.exp(-3 * dt); // steering smoothing

    if (e.type === "shooter") {
      const want = d > 300 ? 1 : d < 210 ? -1 : 0;
      const tang = Math.sin(e.wobble * 0.6) * 0.5; // strafe
      e.vx = lerp(e.vx, (nx * want - ny * tang) * e.speed, k);
      e.vy = lerp(e.vy, (ny * want + nx * tang) * e.speed, k);
      e.fireCd -= dt;
      if (e.fireCd <= 0 && d < 720) {
        e.fireCd = rand(1.5, 2.3);
        const a = Math.atan2(dy, dx) + rand(-0.06, 0.06);
        eBullets.push({ x: e.x, y: e.y, vx: Math.cos(a) * 300, vy: Math.sin(a) * 300, r: 5, life: 3.2 });
        AudioEngine.sfx.enemyShoot();
      }
    } else if (e.type === "speeder") {
      const perp = Math.sin(e.wobble * 2.2) * 0.65;
      e.vx = lerp(e.vx, (nx - ny * perp) * e.speed, k);
      e.vy = lerp(e.vy, (ny + nx * perp) * e.speed, k);
    } else {
      e.vx = lerp(e.vx, nx * e.speed, k);
      e.vy = lerp(e.vy, ny * e.speed, k);
    }
    e.x += e.vx * dt; e.y += e.vy * dt;
    e.angle = Math.atan2(e.vy, e.vx);
  }
  // cheap pairwise separation so blobs don't stack
  for (let i = 0; i < enemies.length; i++) {
    for (let j = i + 1; j < enemies.length; j++) {
      const a = enemies[i], b = enemies[j];
      const dx = b.x - a.x, dy = b.y - a.y, rr = a.r + b.r;
      const d2 = dx * dx + dy * dy;
      if (d2 > 0.01 && d2 < rr * rr) {
        const d = Math.sqrt(d2), push = (rr - d) / 2, nx = dx / d, ny = dy / d;
        a.x -= nx * push; a.y -= ny * push;
        b.x += nx * push; b.y += ny * push;
      }
    }
  }
}

function killEnemy(idx) {
  const e = enemies[idx];
  enemies.splice(idx, 1);
  const big = e.type === "tank";
  burst(e.x, e.y, e.color, big ? 46 : 22, big ? 380 : 260, 0.8, 3.2);
  ring(e.x, e.y, e.color, 12, 210);
  shake(big ? 0.3 : 0.1);
  AudioEngine.sfx.explode(big);

  G.combo++; G.comboTimer = 2.5;
  const mult = multiplier();
  const pts = e.points * mult;
  G.score += pts;
  addText(e.x, e.y - e.r - 4, "+" + pts, mult > 1 ? C.speeder : "#9fb4ff");

  const chance = e.type === "tank" ? 0.35 : 0.11;
  if (Math.random() < chance) dropPowerup(e.x, e.y);

  if (e.type === "splitter") {
    for (let k = 0; k < 3; k++) {
      const a = rand(0, TAU);
      spawnEnemy("shard", e.x + Math.cos(a) * 16, e.y + Math.sin(a) * 16);
    }
  }
}

// ---------- waves ----------
let spawnQueue = [];
let spawnTimer = 0;

function buildWave(n) {
  const cost = { chaser: 1, speeder: 1, shooter: 2, splitter: 2, tank: 4 };
  const pool = ["chaser"];
  if (n >= 2) pool.push("speeder");
  if (n >= 3) pool.push("shooter");
  if (n >= 4) pool.push("splitter");
  if (n >= 5) pool.push("tank");
  let budget = 5 + n * 4;
  const q = [];
  let guard = 0;
  while (budget > 0 && guard++ < 200) {
    const type = pick(pool);
    if (cost[type] > budget + 1) { q.push("chaser"); budget -= 1; continue; }
    q.push(type);
    budget -= cost[type];
  }
  for (let i = q.length - 1; i > 0; i--) {
    const j = randInt(0, i);
    [q[i], q[j]] = [q[j], q[i]];
  }
  return q;
}

function startWave(n) {
  G.wave = n;
  dom.wave.textContent = n;
  spawnQueue = buildWave(n);
  spawnTimer = 0.6;
  AudioEngine.sfx.wave();
  showBanner("WAVE " + n);
  AudioEngine.setIntensity(clamp((n - 1) / 12, 0, 1));
}

function updateWaves(dt) {
  if (spawnQueue.length) {
    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      const interval = clamp(0.95 - G.wave * 0.05, 0.34, 0.95);
      spawnTimer = interval * rand(0.7, 1.3);
      const burstN = Math.min(spawnQueue.length, randInt(1, G.wave >= 4 ? 3 : 2));
      for (let i = 0; i < burstN; i++) {
        const p = edgeSpawn();
        spawnEnemy(spawnQueue.shift(), p.x, p.y);
      }
    }
  } else if (enemies.length === 0) {
    if (G.waveClearDelay <= 0) {
      G.waveClearDelay = 2.0;
      const bonus = G.wave * 250;
      G.score += bonus;
      addText(player.x, player.y - 46, "WAVE CLEAR +" + bonus, C.speeder);
      AudioEngine.sfx.powerup();
    } else {
      G.waveClearDelay -= dt;
      if (G.waveClearDelay <= 0) startWave(G.wave + 1);
    }
  }
}

// ---------- power-ups ----------
const POWERUPS = {
  spread: { color: "#22e6ff", label: "SPREAD SHOT", dur: 10 },
  rapid:  { color: "#ffe14d", label: "RAPID FIRE",  dur: 10 },
  shield: { color: "#6bb5ff", label: "SHIELD",      dur: 6 },
  bomb:   { color: "#ff8a3d", label: "SHOCKWAVE",   dur: 0 },
  life:   { color: "#3dff9d", label: "+1 LIFE",     dur: 0 },
};
const POWER_TABLE = [["spread", 30], ["rapid", 30], ["shield", 20], ["bomb", 15], ["life", 5]];

function dropPowerup(x, y) {
  const total = POWER_TABLE.reduce((s, p) => s + p[1], 0);
  let roll = Math.random() * total, type = "spread";
  for (const [t, w] of POWER_TABLE) { roll -= w; if (roll <= 0) { type = t; break; } }
  powerups.push({ type, x, y, vx: rand(-40, 40), vy: rand(-40, 40), life: 12, r: 14, spin: rand(0, TAU) });
}

function applyPowerup(p) {
  const def = POWERUPS[p.type];
  if (p.type === "spread") player.spread = def.dur;
  else if (p.type === "rapid") player.rapid = def.dur;
  else if (p.type === "shield") player.shield = def.dur;
  else if (p.type === "life") { G.lives = Math.min(G.lives + 1, G.maxLives); renderLives(); }
  else if (p.type === "bomb") {
    AudioEngine.sfx.bomb();
    shake(0.8);
    ring(player.x, player.y, C.tank, 42, 520);
    ring(player.x, player.y, "#ffffff", 24, 300);
    eBullets.length = 0;
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      e.hp -= 6;
      e.hitFlash = 0.2;
      if (e.hp <= 0) killEnemy(i);
    }
  }
  showToast(def.label);
  AudioEngine.sfx.powerup();
  burst(p.x, p.y, def.color, 18, 220, 0.6, 3);
}

function updatePowerups(dt) {
  for (let i = powerups.length - 1; i >= 0; i--) {
    const p = powerups[i];
    p.life -= dt;
    if (p.life <= 0) { powerups.splice(i, 1); continue; }
    p.vx *= Math.exp(-1.5 * dt); p.vy *= Math.exp(-1.5 * dt);
    const d2p = dist2(p.x, p.y, player.x, player.y);
    if (d2p < 130 * 130) { // magnet
      const d = Math.sqrt(d2p) || 1;
      p.vx += (player.x - p.x) / d * 520 * dt;
      p.vy += (player.y - p.y) / d * 520 * dt;
    }
    p.x = clamp(p.x + p.vx * dt, 20, W - 20);
    p.y = clamp(p.y + p.vy * dt, 20, H - 20);
    const rr = player.r + p.r + 6;
    if (d2p < rr * rr) { applyPowerup(p); powerups.splice(i, 1); }
  }
}

// ---------- projectiles & collisions ----------
function updateBullets(dt) {
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    if (b.life <= 0 || b.x < -30 || b.x > W + 30 || b.y < -30 || b.y > H + 30) {
      bullets.splice(i, 1); continue;
    }
    if (Math.random() < 0.4) {
      particles.push({ x: b.x, y: b.y, vx: 0, vy: 0, life: 0.14, maxLife: 0.14, color: C.bullet, size: 2 });
    }
    for (let j = enemies.length - 1; j >= 0; j--) {
      const e = enemies[j];
      const rr = e.r + b.r;
      if (dist2(b.x, b.y, e.x, e.y) < rr * rr) {
        e.hp -= b.dmg;
        e.hitFlash = 0.12;
        bullets.splice(i, 1);
        burst(b.x, b.y, e.color, 5, 150, 0.3, 2);
        AudioEngine.sfx.hit();
        if (e.hp <= 0) killEnemy(j);
        break;
      }
    }
  }
  // enemy bullets
  for (let i = eBullets.length - 1; i >= 0; i--) {
    const b = eBullets[i];
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    if (b.life <= 0 || b.x < -30 || b.x > W + 30 || b.y < -30 || b.y > H + 30) {
      eBullets.splice(i, 1); continue;
    }
    const rr = player.r + b.r - 3;
    if (dist2(b.x, b.y, player.x, player.y) < rr * rr) {
      eBullets.splice(i, 1);
      if (player.shield > 0) burst(b.x, b.y, C.shield, 8, 180, 0.4, 2.5);
      else hurtPlayer();
    }
  }
}

function updatePlayerEnemyCollisions() {
  for (let j = enemies.length - 1; j >= 0; j--) {
    const e = enemies[j];
    const rr = player.r + e.r - 2;
    if (dist2(player.x, player.y, e.x, e.y) < rr * rr) {
      if (player.shield > 0) { killEnemy(j); shake(0.18); }
      else if (player.inv <= 0) {
        hurtPlayer();
        const dx = e.x - player.x, dy = e.y - player.y, d = Math.hypot(dx, dy) || 1;
        e.vx = (dx / d) * 260; e.vy = (dy / d) * 260; // knockback
      }
    }
  }
}

// ---------- particles / texts ----------
function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) { particles.splice(i, 1); continue; }
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.vx *= Math.exp(-2.2 * dt); p.vy *= Math.exp(-2.2 * dt);
  }
}

function updateTexts(dt) {
  for (let i = texts.length - 1; i >= 0; i--) {
    const t = texts[i];
    t.life -= dt;
    t.y -= 34 * dt;
    if (t.life <= 0) texts.splice(i, 1);
  }
}

// ---------- master update ----------
function update(dt) {
  G.time += dt;
  for (const s of stars) {
    s.x -= s.z * 14 * dt; s.tw += dt;
    if (s.x < -2) { s.x = W + 2; s.y = rand(0, H); }
  }
  if (G.state !== "playing") { updateAmbient(dt); return; }
  if (G.hitStop > 0) { G.hitStop -= dt; return; } // freeze-frame on big hits

  updatePlayer(dt);
  updateEnemies(dt);
  updateWaves(dt);
  updateBullets(dt);
  updatePlayerEnemyCollisions();
  updatePowerups(dt);
  updateParticles(dt);
  updateTexts(dt);

  if (G.comboTimer > 0) {
    G.comboTimer -= dt;
    if (G.comboTimer <= 0) G.combo = 0;
  }
  dom.combo.textContent = "\u00d7" + multiplier();
  dom.comboBox.style.opacity = G.combo >= 2 ? 1 : 0;
  dom.score.textContent = G.score.toLocaleString();
  G.shakeTrauma = Math.max(0, G.shakeTrauma - dt * 1.7);
}

// ---------- ambient (menu attract mode) ----------
let ambient = [];
function initAmbient() {
  ambient = [];
  const types = ["chaser", "speeder", "splitter", "tank", "shooter"];
  for (let i = 0; i < 8; i++) {
    ambient.push({
      type: types[i % types.length],
      orbit: rand(110, Math.min(W, H) * 0.4),
      a: rand(0, TAU),
      speed: rand(0.12, 0.4) * (Math.random() < 0.5 ? -1 : 1),
      squash: rand(0.5, 0.75),
    });
  }
}
function updateAmbient(dt) {
  for (const o of ambient) o.a += o.speed * dt;
  if (Math.random() < dt * 0.9) {
    burst(rand(W * 0.15, W * 0.85), rand(H * 0.15, H * 0.85),
      pick([C.chaser, C.speeder, C.shooter, C.splitter]), 10, 100, 1.3, 2.2);
  }
  updateParticles(dt);
}

// ---------- rendering ----------
let vignette = null;
function makeVignette() {
  vignette = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.36,
    W / 2, H / 2, Math.max(W, H) * 0.72);
  vignette.addColorStop(0, "rgba(0,0,0,0)");
  vignette.addColorStop(1, "rgba(0,0,0,0.5)");
}
makeVignette();
window.addEventListener("resize", makeVignette);
window.addEventListener("resize", initAmbient);
initAmbient();

function shapePoly(x, y, radii, rot) {
  ctx.beginPath();
  const n = radii.length;
  for (let i = 0; i < n; i++) {
    const a = rot + (i / n) * TAU;
    const px = x + Math.cos(a) * radii[i], py = y + Math.sin(a) * radii[i];
    if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.closePath();
}

function drawStars() {
  ctx.save();
  for (const s of stars) {
    const tw = 0.55 + 0.45 * Math.sin(s.tw * 2);
    ctx.globalAlpha = s.z * 0.65 * tw;
    ctx.fillStyle = s.z > 0.7 ? "#cfe3ff" : "#5d6c96";
    const sz = s.z * 1.9;
    ctx.fillRect(s.x, s.y, sz, sz);
  }
  ctx.restore();
}

function drawEnemyShape(e, alpha = 1) {
  const t = e.type, r = e.r;
  const col = e.hitFlash > 0 ? "#ffffff" : e.color;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.shadowColor = e.color; ctx.shadowBlur = 14;
  ctx.strokeStyle = col; ctx.lineWidth = 2;
  ctx.fillStyle = "rgba(255,255,255,0.05)";
  if (t === "chaser") shapePoly(e.x, e.y, [r, r * 0.55, r, r * 0.55], e.angle);
  else if (t === "speeder") shapePoly(e.x, e.y, [r * 1.7, r * 0.6, r * 0.6], e.angle);
  else if (t === "shard") shapePoly(e.x, e.y, [r * 1.5, r * 0.7, r * 0.7], e.angle);
  else if (t === "tank") shapePoly(e.x, e.y, [r, r, r, r, r, r], e.angle + G.time * 0.4);
  else if (t === "shooter") shapePoly(e.x, e.y, [r, r, r, r], e.angle + Math.PI / 4);
  else if (t === "splitter") { ctx.beginPath(); ctx.arc(e.x, e.y, r, 0, TAU); }
  ctx.stroke(); ctx.fill();
  if (t === "tank") {
    shapePoly(e.x, e.y, [r * 0.55, r * 0.55, r * 0.55, r * 0.55, r * 0.55, r * 0.55], -e.angle);
    ctx.stroke();
  } else if (t === "shooter") {
    ctx.beginPath(); ctx.arc(e.x, e.y, 3.5, 0, TAU);
    ctx.fillStyle = col; ctx.fill();
  } else if (t === "splitter") {
    ctx.beginPath(); ctx.arc(e.x, e.y, r * 0.5, 0, TAU); ctx.stroke();
  }
  ctx.restore();
}

const POWER_LETTERS = { spread: "W", rapid: "F", shield: "O", bomb: "B", life: "+" };

function drawPowerups() {
  for (const p of powerups) {
    const def = POWERUPS[p.type];
    const pulse = 1 + Math.sin(G.time * 5 + p.spin) * 0.12;
    const fade = p.life < 2.5 ? (Math.floor(G.time * 8) % 2 ? 0.3 : 1) : 1;
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.translate(p.x, p.y);
    ctx.shadowColor = def.color; ctx.shadowBlur = 16;
    ctx.strokeStyle = def.color; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + G.time * 1.2;
      const px = Math.cos(a) * p.r * pulse, py = Math.sin(a) * p.r * pulse;
      if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.07)"; ctx.fill();
    ctx.shadowBlur = 8;
    ctx.fillStyle = def.color;
    ctx.font = "700 13px 'Segoe UI',system-ui,sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(POWER_LETTERS[p.type], 0, 1);
    ctx.restore();
  }
}

function drawBullets() {
  ctx.save();
  ctx.shadowColor = C.bullet; ctx.shadowBlur = 10;
  ctx.strokeStyle = C.bullet; ctx.lineWidth = 3; ctx.lineCap = "round";
  ctx.beginPath();
  for (const b of bullets) {
    ctx.moveTo(b.x - b.vx * 0.018, b.y - b.vy * 0.018);
    ctx.lineTo(b.x, b.y);
  }
  ctx.stroke();
  ctx.shadowColor = C.enemyBullet;
  ctx.fillStyle = C.enemyBullet;
  for (const b of eBullets) {
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r + Math.sin(G.time * 10) * 0.8, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function drawPlayer() {
  if (player.inv > 0 && player.shield <= 0 && Math.floor(G.time * 14) % 2 === 0) return;
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(player.angle);
  ctx.shadowColor = C.player; ctx.shadowBlur = 18;
  ctx.strokeStyle = C.player; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(19, 0); ctx.lineTo(-12, 11); ctx.lineTo(-6, 0); ctx.lineTo(-12, -11);
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = "rgba(34,230,255,0.14)";
  ctx.fill();
  ctx.restore();
  if (player.shield > 0) {
    ctx.save();
    ctx.shadowColor = C.shield; ctx.shadowBlur = 16;
    ctx.strokeStyle = C.shield; ctx.lineWidth = 2;
    ctx.globalAlpha = player.shield < 1.5 ? (Math.floor(G.time * 10) % 2 ? 0.35 : 0.9) : 0.9;
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.r + 9 + Math.sin(G.time * 6) * 2, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }
}

function drawParticles() {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const p of particles) {
    const a = p.life / p.maxLife;
    ctx.globalAlpha = a * 0.9;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (0.4 + a * 0.6), 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function drawTexts() {
  ctx.save();
  ctx.font = "700 14px 'Segoe UI',system-ui,sans-serif";
  ctx.textAlign = "center";
  for (const t of texts) {
    ctx.globalAlpha = clamp(t.life / t.maxLife, 0, 1);
    ctx.fillStyle = t.color;
    ctx.shadowColor = t.color; ctx.shadowBlur = 8;
    ctx.fillText(t.str, t.x, t.y);
  }
  ctx.restore();
}

function draw() {
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, H);
  drawStars();

  const sh = G.shakeTrauma * G.shakeTrauma * 16;
  ctx.save();
  if (sh > 0.1) ctx.translate(rand(-sh, sh), rand(-sh, sh));

  if (G.state === "menu" || G.state === "gameover") {
    for (const o of ambient) {
      const x = W / 2 + Math.cos(o.a) * o.orbit;
      const y = H / 2 + Math.sin(o.a) * o.orbit * o.squash;
      const t = ENEMY_TYPES[o.type];
      drawEnemyShape({
        type: o.type, x, y, angle: o.a + Math.PI / 2,
        r: t.r * 0.8, color: t.color, hitFlash: 0,
      }, 0.45);
    }
  }
  if (G.state !== "menu") {
    drawPowerups();
    for (const e of enemies) drawEnemyShape(e);
    drawBullets();
    if (G.state === "playing") drawPlayer();
  }
  drawParticles();
  drawTexts();
  ctx.restore();

  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, W, H);
}

// ---------- state transitions ----------
function startGame() {
  AudioEngine.init();
  AudioEngine.resume();
  AudioEngine.sfx.uiClick();
  bullets = []; eBullets = []; enemies = []; particles = []; powerups = []; texts = [];
  spawnQueue = [];
  G.score = 0; G.lives = 3; G.combo = 0; G.comboTimer = 0;
  G.waveClearDelay = 0; G.shakeTrauma = 0; G.hitStop = 0;
  resetPlayer();
  renderLives();
  dom.score.textContent = "0";
  dom.menu.classList.add("hidden");
  dom.gameover.classList.add("hidden");
  dom.pause.classList.add("hidden");
  dom.hud.style.display = "block";
  G.state = "playing";
  startWave(1);
}

function gameOver() {
  G.state = "gameover";
  AudioEngine.sfx.gameover();
  AudioEngine.stopMusic();
  shake(1);
  burst(player.x, player.y, C.player, 90, 430, 1.5, 4);
  ring(player.x, player.y, "#ffffff", 30, 340);
  const isRecord = G.score > G.best;
  if (isRecord) {
    G.best = G.score;
    localStorage.setItem("neonvoid.best", String(G.best));
  }
  dom.finalScore.textContent = G.score.toLocaleString();
  dom.finalWave.textContent = G.wave;
  dom.finalBest.textContent = G.best.toLocaleString();
  dom.newRecord.style.display = isRecord ? "block" : "none";
  dom.bestInline.textContent = G.best ? G.best.toLocaleString() : "";
  dom.hud.style.display = "none";
  setTimeout(() => {
    if (G.state === "gameover") dom.gameover.classList.remove("hidden");
  }, 900); // let the death explosion breathe
}

function setPause(on) {
  if (on && G.state === "playing") {
    G.state = "paused";
    dom.pause.classList.remove("hidden");
    AudioEngine.sfx.uiClick();
  } else if (!on && G.state === "paused") {
    G.state = "playing";
    dom.pause.classList.add("hidden");
    AudioEngine.sfx.uiClick();
  }
}

function quitToMenu() {
  G.state = "menu";
  dom.pause.classList.add("hidden");
  dom.gameover.classList.add("hidden");
  dom.hud.style.display = "none";
  dom.menu.classList.remove("hidden");
  enemies = []; bullets = []; eBullets = []; powerups = []; texts = []; spawnQueue = [];
  AudioEngine.stopMusic();
  AudioEngine.sfx.uiClick();
}

$("btn-start").addEventListener("click", startGame);
$("btn-retry").addEventListener("click", startGame);
$("btn-resume").addEventListener("click", () => setPause(false));
$("btn-quit").addEventListener("click", quitToMenu);

// ---------- main loop ----------
let last = performance.now();
function frame(now) {
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.05) dt = 0.05; // clamp: tab-switch / hitch protection
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
renderLives();
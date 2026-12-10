# DEVELOPMENT_LOG — EMBERFALL

Append-only cycle log. Format per cycle: **Changed / Why / Results / Next**.

---

## Cycle 0 — 2026-12-10 — NEON VOID (pre-pivot)

**Changed:** Built and shipped NEON VOID, a neon twin-stick arena shooter
(Canvas2D + procedural Web Audio, zero assets). Commits `d14b280`, `ea0254f`.
**Why:** User asked for "a high quality game" for the sandbox repo.
**Results:** Shipped live at `/`, verified in production browser (0 JS
errors, full playtest). Proved the push → Pages → live pipeline and the
headless-browser playtest method (including the `Page.bringToFront` trick —
hidden tabs throttle rAF).
**Next:** user redirected — see Cycle 1.

---

## Cycle 1 — 2026-12-10 — PIVOT: EMBERFALL v0.1 vertical slice

**Changed:**
- User direction: "an original Diablo II inspired roguelike" — NEON VOID was
  not the wanted direction.
- Archived NEON VOID to `/neon-void/` (git mv; history preserved; still
  playable, linked from EMBERFALL's menu footer).
- Created management files: ROADMAP.md, BACKLOG.md, DEVELOPMENT_LOG.md,
  KNOWN_ISSUES.md.
- Building **EMBERFALL**: isometric ARPG roguelike. v0.1 scope:
  - Isometric canvas engine (diamond tiles, depth-sorted walls/entities,
    torch lighting, explored-tile fog)
  - Procedural depths (rooms + corridors, seeded RNG, stairs down, scaling)
  - Class: **Emberblade** — Strike (LMB), Cinder Bolt (Q/RMB), Immolate Nova (W)
  - Monsters: Husk, Rattler (archer), Cinder Imp (charger), Gravebound Brute;
    champion variants with gold rings + named labels
  - Loot: 4 rarities (common/magic/rare/unique), affixes, 6 equipment slots,
    list inventory, tooltips, gold, potions + belt (keys 1/2)
  - XP/levels with skill unlocks; permadeath run summary; localStorage bests
  - Procedural dark-fantasy audio (drones, hits, potions, level-up chimes)

**Why:** Direct user request. D2-inspired = isometric + loot + horde combat;
roguelike = procedural depths + permadeath runs. Original classes/names to
avoid copying IP outright.

**Results:**
- Built in ~10 files: core (seeded RNG/iso/input), dungeon (rooms+corridors,
  fog, torches), items (4 rarities, 8 affix types, 6 uniques), audio
  (procedural drones/SFX/bells), monsters (4 types + champions, windup
  telegraphs), world (stats/skills/loot/XP/A*), render (depth-sorted iso,
  torch lighting mask, fog), ui (orbs/belt/inventory/tooltips), main (loop).
- Browser playtest found and fixed 5 real bugs:
  1. Torch placement scanned room interiors (never wall-adjacent) → 0 torches.
  2. mousedown used stale mousemove coords → clicks unreliable.
  3. **Monster windup deadlock**: chase branch re-triggered `windup` every
     frame, resetting the timer — monsters froze on top of the player and
     never attacked. Restructured AI: windup is now an exclusive state.
  4. Key handling (I/Esc/potions) was gated behind the `playing` state →
     inventory couldn't be closed by keyboard. Split into handleGlobalKeys.
  5. `AudioEngine.startAmbient` not exported → "Rise Again" crashed.
- Visual pass (screenshot-reviewed): light radius 290→430px, torch flames
  depth-biased above wall blocks (were buried), champion rings doubled +
  brightened, idle weapon shortened.
- Verified end-to-end in headless browser: click-to-move (A*), click-to-
  attack (screen-space 52px hit radius), kills/XP/level-ups, skill unlocks
  + casts, inventory equip/unequip + tooltips, potions, stairs → depth 2,
  death → summary → Rise Again, champions. Zero JS errors at every step.

**Next priorities:** B-001 combat feel (hit-stop/knockback), B-004 AI v2
(monster stacking during chases confirmed in testing — needs separation +
LoS aggro), B-002 champion affixes/auras.

---

## Cycle 2 — 2026-12-10 — B-001 combat feel pass (+ critical bug found)

**Changed:**
- **B-001 implemented:** hit-stop freeze frames (hit 20ms, crit 45ms, kill
  38–60ms, player-hit 90ms), micro-shake per hit, kill shake tuning (0.2
  normal / 0.45 big), forward lunge on strike (0.13 tiles), player knockback
  when hit (0.34 tiles), blood decals (12s decay, cap 70), crit damage-text
  pop, champions +25% size. hitStop clamped ≥ 0.
- **CRITICAL FIX: monsters had no `r` (radius) field.** `spawnMonsters` never
  set it. One missing field silently broke: player projectile collisions
  (NaN → bolts/bullets never hit monsters), monster contact damage, champion
  rings, windup telegraph rings, monster shadows, enemy hover highlight.
  Melee "worked" only because `d > range + NaN` is false, skipping the range
  check. Found via cycle-2 testing (decal radius serialized as `null` →
  traced to `undefined m.r`).

**Why:** Standing directive: infinite improvement loop, highest-ROI first.
B-001 was backlog #1. The `r` bug surfaced during B-001 verification and was
fixed immediately — it blocked all ranged combat.

**Results:**
- Verified in headless browser: bolt hit on frozen dummy (hp 50 → 39.6 incl.
  burn DoT), contact damage on player (64 → 51), blood decals spawn/decay
  with valid radii, champion ring + name label render (screenshot-confirmed),
  zero JS errors.
- Test-hygiene lessons (false alarms, not game bugs): decals expired between
  test calls; my test script double-applied the champion transform to a
  natural champion (17→41→98 hp); a dead-state freeze invalidated one bolt
  test (re-verified clean). Always check GAME.state before combat probes.

**Next priorities:** B-004 AI v2 (separation force, LoS aggro, monster
pathfinding), then B-015 visual fidelity pass (screenshot review flagged
"prototype-y" visuals), then B-002 champion affixes/auras.
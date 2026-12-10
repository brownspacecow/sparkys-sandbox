# KNOWN_ISSUES — EMBERFALL

Defects and known gaps. Feature requests live in BACKLOG.md.
Format: `[severity] description — context/workaround`. Severity: high/med/low.

## Active

- [med] Monsters stack/overlap while chasing the player (no separation force)
  — cosmetic now, but packs can pile into one tile. Fix = B-004 (separation
  + pack behavior).
- [med] Monster navigation uses direct steering (no pathfinding) — monsters
  can hug walls or get stuck behind obstacles in complex rooms. Fix planned
  as B-004 (grid pathfinding for monsters).
- [low] Monster aggro is distance-only (no line-of-sight) — enemies in the
  next room can wake up. Accepted for v0.1; B-004 adds LoS.
- [low] Loot is auto-picked-up on walk-over (D2 uses click pickup) — v0.1
  simplification; B-007 adds proper ground control.
- [low] Inventory is a list, not D2's grid — deliberate v0.1 simplification.
- [low] Audio starts only after the first user gesture (browser autoplay
  policy) — handled: AudioEngine.init() runs on the Descend click.

## Resolved

- [high] **Monsters had no radius field (`r`)** — one missing field silently
  broke projectile collisions (bolts/bullets never hit), contact damage,
  champion rings, windup telegraphs, and shadows (all NaN geometry). Found
  cycle 2 via decal-radius probe; fixed in spawnMonsters (+ champion size
  bump). Verified: bolt hit, contact damage, rings render.
- [high] Monster windup deadlock — monsters froze in `windup` state on top
  of the player, never attacking (chase branch reset the timer each frame).
  Fixed cycle 1: windup is now an exclusive AI state with `continue`.
- [high] "Rise Again" crashed (`startAmbient` not exported) — fixed cycle 1.
- [med] Torch flames buried under south-side wall blocks — fixed with
  depth-sort bias (+1.25 k) above neighbouring walls.
- [med] Keyboard dead while inventory open — fixed by splitting
  handleGlobalKeys out of the playing-gated handleInput.
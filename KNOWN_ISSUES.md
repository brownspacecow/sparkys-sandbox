# KNOWN_ISSUES — EMBERFALL

Defects and known gaps. Feature requests live in BACKLOG.md.
Format: `[severity] description — context/workaround`. Severity: high/med/low.

## Active

- [low] Monster A* is 4-directional — blind-chase paths can look boxy in
  open areas. Cosmetic; B-016 may add 8-dir smoothing.
- [low] Loot is auto-picked-up on walk-over (D2 uses click pickup) — v0.1
  simplification; B-007 adds proper ground control.
- [low] Inventory is a list, not D2's grid — deliberate v0.1 simplification.
- [low] Audio starts only after the first user gesture (browser autoplay
  policy) — handled: AudioEngine.init() runs on the Descend click.
- [low] Storm-aura zaps route through hurtPlayer's 0.5 s invuln window, so
  overlapping zaps from multiple storm champions partially absorb each other.
  Deliberate (prevents zap-lock); revisit in balance telemetry (B-011).
- [low] Champion affixes are random per spawn — no player-facing "bestiary"
  preview of what a champion's affixes mean yet. Rings/labels teach it
  implicitly; a codex could ride a later UI cycle.

## Resolved

- [med] Monsters stack/overlap while chasing the player (no separation
  force) — fixed cycle 3 (B-004): pairwise separation pass; verified a
  stacked trio spreads to ≥0.687 pairwise distance in 1 s.
- [med] Monster navigation uses direct steering (no pathfinding) — fixed
  cycle 3 (B-004): blind chasers use throttled A* with a per-frame budget;
  verified a monster pathed around a wall and closed 4.47 → 1.91 tiles.
- [low] Monster aggro is distance-only (no line-of-sight) — fixed cycle 3
  (B-004): aggro now requires LoS (or bumping/damage); verified a monster
  4.47 tiles behind a wall stays idle. Pack alert wakes nearby monsters.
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
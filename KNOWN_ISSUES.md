# KNOWN_ISSUES — EMBERFALL

Defects and known gaps. Feature requests live in BACKLOG.md.
Format: `[severity] description — context/workaround`. Severity: high/med/low.

## Active

- [low] Monster A* is 4-directional — blind-chase paths can look boxy in
  open areas. Cosmetic; B-016 may add 8-dir smoothing.
- [low] Inventory is a list, not D2's grid — deliberate v0.1 simplification.
- [low] Audio starts only after the first user gesture (browser autoplay
  policy) — handled: AudioEngine.init() runs on the Descend click.
- [low] Storm-aura zaps route through hurtPlayer's 0.5 s invuln window, so
  overlapping zaps from multiple storm champions partially absorb each other.
  Deliberate (prevents zap-lock); revisit in balance telemetry (B-011).
- [low] Champion affixes are random per spawn — no player-facing "bestiary"
  preview of what a champion's affixes mean yet. Rings/labels teach it
  implicitly; a codex could ride a later UI cycle.
- [low] Minions don't draw monster aggro (B-003 scope): monsters only target
  the player, so skeletons deal damage safely while kiting, and rattler
  arrows pass through them (projectile collision is player-only). Melee
  swings do hit skeletons. Proper minion targeting/aggro → B-016.
- [low] Bone Choir's Corpse Explosion needs a corpse within 5.5 tiles — on a
  fresh depth with nothing dead yet the skill is unusable until the first
  kill. By design (necromancer loop), but a "bone shard" fallback could be
  considered if playtests flag it.
- [low] The Whisperer's nova needs 1.5–10 tiles + line of sight; glued to the
  boss in melee it prioritizes swings and never casts. Deliberate (spacing is
  the counterplay), but worth watching in balance telemetry (B-011) — a boss
  that never uses its signature attack at close range may feel one-note.
- [low] Champion name/affix labels can overlap a boss's name/title labels when
  a champion spawns adjacent to the boss (seen in cycle-7 testing at depth 10).
  Pre-existing stacking behavior; D2 has the same clutter. Cosmetic.
- [low] Audio suite v2 (B-010) is verified structurally, not aurally — headless
  testing confirms the graph builds, values ramp/clamp correctly, and every
  voice path is exception-free, but the *mix* (combat bed level under the
  drone, voice distinctness, ambient-event volume) needs human ears on the
  live site. If the bed reads too loud/quiet, the single knob is the 0.085
  gain ceiling in `setCombatIntensity` (js/audio.js).

## Resolved

- [low] Loot was auto-picked-up on walk-over (D2 uses click pickup) — fixed
  cycle 9 (B-007a): ground gear is now click-pickup (in-reach click takes it,
  far click walks over & claims on arrival, with hover labels + take-me ring);
  gold/potions/identify-scrolls deliberately stay walk-over consumables.
- [low] Ring tooltips/inventory read "undefined · iLvl N" — dropped rings carry
  `slot: "ring"` but SLOT_LABEL has no "ring" key; found cycle 9 via the
  identify tooltip test, fixed with `slotLabelOf()` normalization.
- [low] King's Ember Rain scatter zones could land on wall tiles (wasted
  telegraphs) — fixed cycle 8 (B-006): scatter zones re-roll onto floor tiles
  (up to 8 tries); verified 5/5 zones on floor at depth 10. The first zone
  still lands on the player (dodge mechanic unchanged).

- [med] **Separation pass could poison an entire monster roster with NaN** —
  the overlap guard `dd >= minD*minD` let NaN-coordinate pairs through (NaN
  comparisons are always false), so one NaN entity corrupted every monster
  paired with it in a single frame. Found cycle 6 via B-003 minion testing
  (a probe dummy with a missing field went NaN; all 11 monsters poisoned);
  fixed with a NaN-safe guard `!(dd < minD*minD)`. Verified: a NaN ghost
  injected among 11 real monsters corrupts none of them.
- [low] Kills/level HUD went stale after a kill — refreshed only on gold
  pickup / depth change; fixed cycle 6 (killMonster calls UI.updateTop()).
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
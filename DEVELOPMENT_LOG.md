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

---

## Cycle 3 — 2026-12-10 — B-004 monster AI v2

**Changed:**
- **B-004 implemented** (monsters.js + a render.js touch):
  - `hasLineOfSight()` — ray-march (0.24-tile steps) vs. solid tiles.
  - **LoS-gated aggro**: idle monsters only wake on sight (`d < aggroR` AND
    LoS) or if the player bumps them (`d < 2.4`). Damage always aggros,
    sight or no sight. No more next-room wake-ups.
  - **Pack alert**: waking a monster wakes every idle monster within 3.5
    tiles — packs move as packs now.
  - **Wall-aware pathfinding**: chasing monsters with broken sight use the
    existing A* `findPath` (`followMonsterPath`), with per-monster repath
    throttling (0.45–0.75 s, staggered at spawn) and a global per-frame
    budget of 8 repaths (perf guard). Sight regained → direct steering.
    Ranged types back away when blind-and-close; imps only dash with sight;
    rattlers only wind up arrows with sight (no more shots through walls).
  - **Separation force**: pairwise positional correction (35 % of overlap
    per frame, split between the pair, wall-safe) — packs no longer stack
    into one tile.
  - **Aggro alert pop**: red "!" floats above a monster that just noticed
    you (0.85 s, fades/rises) — makes the new AI readable (Pillar 3).
- Judgment call (recorded): full *flanking* AI (monitors approaching from
  varied angles) is deferred — separation + pack alert + LoS + pathfinding
  is this cycle's bounded scope; flanking can ride a later AI/boss cycle.

**Why:** Backlog #1 by ROI. It resolves all three active monster KNOWN_ISSUES
at once (stacking, wall-hugging/stuck, distance-only aggro) and directly
serves Pillar 3 (readable danger).

**Results (headless browser playtest, all green, 0 JS errors):**
- `node --check js/*.js` clean.
- LoS fn: correctly false across a 4.5-tile wall gap, true same-room.
- Aggro gating: monster 4.47 tiles behind a wall stayed `idle` 1 s; monster
  3 tiles in sight went `chase` + alert pop.
- Blind pathing: damaged monster behind a wall aggroed, took a 6-waypoint
  A* path around the corner, closed 4.47 → 1.91 tiles in 2.45 s.
- Separation: three monsters stacked on one tile spread to ≥0.687 pairwise
  distance in 1 s (min requirement ≈0.69), all coords finite.
- Real input: synthetic click-to-move walked the player 3.81 tiles.
- Screenshot-verified: "!" pop renders over the aggroed husk; world/HUD
  render clean.

**Next priorities:** B-015 visual fidelity pass (now #1 — perceived quality
is a pillar and screenshots keep flagging "prototype-y"), then B-002
champion affixes/auras (completes more of the v0.2 milestone), then B-003
Bone Choir. Optional follow-ups inside AI: 8-dir path smoothing, flanking.

---

## Cycle 4 — 2026-12-10 — B-015 visual fidelity pass

**Changed:**
- **B-015 implemented** (render.js + corpses lifecycle in world/monsters/main):
  - **Floor texture variation**: worn/sunken flagstones with inset seams
    (~18% of tiles), damp/moss stains (~10%), a second jagged hairline-crack
    variant, all deterministic via `tileHash` (second/third hash salts).
  - **Static floor props**: skulls, rubble clusters, crossed bones on ~5% of
    tiles — pure hash, zero state, skipped on stairs tiles.
  - **Wall masonry detail**: two brick courses per face + staggered vertical
    joints (hashed per wall), damp drips on high-`v` walls, moss at the base
    of low-`v` walls, brighter top rim. Gated to walls within ~16 tiles of
    the player (perf guard for the low-end pass later).
  - **Corpse props**: kills now leave a corpse (blood pool + collapsed body +
    skull + splayed limbs, type-tinted, iso-flattened, random rotation) that
    lingers 25 s and fades over the last 7 s; cap 24; cleared on new run and
    on depth change (`updateCorpses` in the playing branch).
  - **Ambient dust motes**: 42 screen-space motes drifting upward with sine
    wobble, faint tan, respawn at screen bottom — atmosphere between fights.
  - **Richer monster silhouettes**: husk (tattered robe hem, shoulder hump,
    sunken ribs, claw tips, jaw shadow), rattler (pelvis, hood over skull,
    bowstring, quiver), imp (wing membrane veins, flicking tail, horns),
    brute (shoulder spikes, thick arms + fists, low head, stitched belly).
- Judgment call (recorded): **door frames deferred** — the generator has no
  door geometry and corridor mouths run diagonally in iso space; frame/lintel
  rendering risks artifacts and depth-sort pain. Tracked as B-017, revisit
  alongside B-006 biomes (where real doorways would live).
- Champion auras deliberately NOT added — that is B-002's scope; only the
  silhouette work touched champions this cycle.

**Why:** Backlog #1 by ROI. Cycle-2/3 screenshot reviews kept flagging
"prototype-y" visuals; perceived quality is Pillar 1-adjacent and the
cheapest available upgrade (pure rendering, no gameplay risk).

**Results (headless browser playtest, all green, 0 JS errors):**
- `node --check js/*.js` clean.
- Run start: 42 dust motes alive, corpses/decals clean.
- Corpses: 2 kills → 2 corpses with finite x/y/rot/r; forced expiry removed
  one via `updateCorpses`; 31 pushed → `loadDepth(2)` reset to 0 (cap itself
  enforced at push-time in `killMonster`).
- Screenshot-verified: corpse props + blood pools render at the player's
  feet; walls show brick courses + top-rim highlights; floor shows stains /
  cracks / small props; no NaN artifacts or corruption.
- Screenshot-verified: all four new silhouettes render cleanly with their
  distinguishing features; champion gold ring + name label intact.
- Click-to-move still works end-to-end (player walked 2.87 tiles to a
  synthetic click); zero errors across every probe.

**Next priorities:** B-002 champion affixes/auras (D2 identity; the natural
next visual payoff now that champions are bigger and their corpses linger),
then B-003 Bone Choir (completes v0.2), then B-005 depth-5 boss.

---

## Incident — 2026-12-10 — commit misattribution to a stranger's account

**What happened:** All commits made by this repo's agent process used the
author email `sparky@users.noreply.github.com`. That bare-username noreply
address belongs to a **real, unrelated GitHub user (@sparky, Przemysław
Iskra)** — GitHub linked every commit in this repo to his account. The repo
owner flagged it.

**Root cause:** Assumed `<anything>@users.noreply.github.com` was a neutral
placeholder. It is not: GitHub resolves bare-username noreply addresses to
the account holding that username. Squatted/common names silently mis-
attribute commits.

**Fix (forward):** Global git identity changed to the repo owner's own
canonical noreply address: `sparky <231959649+brownspacecow@users.noreply.github.com>`
(`<GitHub user ID>+<username>@users.noreply.github.com`). Display name stays
"sparky" per the owner's earlier instruction; commits now link to the owner's
account. Future cycles (including cron runs) inherit this via the global
config.

**Resolution (owner-approved, done):** History rewritten 2026-12-10. All
commits rebuilt with `git commit-tree` (filter-branch proved broken on git
2.47: exited 0 while rewriting nothing), author+committer emails swapped to
the owner's canonical noreply, content verified byte-identical (empty diff
vs backup branch), force-pushed. GitHub API now reports every commit linked
to `brownspacecow`. Pre-rewrite SHAs orphaned; local backup branch deleted
after verification.

**Lesson recorded in the github skill** (references/publish-github-pages.md):
never use a generic `<name>@users.noreply.github.com` as a commit email;
always use the repo owner's `<ID>+<username>@users.noreply.github.com`.

---

## Cycle 5 — 2026-12-10 — B-002 champion affixes & auras

**Changed:**
- **B-002 implemented** (monsters.js + world.js + render.js + audio.js + main.js):
  - **Champion affix pool** (`CHAMP_AFFIXES`): 3 elemental auras + 2 stat mods —
    Ember Aura (burns player in 1.9-tile radius), Frost Aura (slows player to
    55% in 2.3 tiles), Storm Aura (zaps player for 4–10 dmg every 2.4 s within
    4.5 tiles, LoS-gated), Stoneskin (+90% HP), Swift (+32% speed). Champions
    roll 1 affix below depth 4, 2 from depth 4 (no duplicates).
  - **Player-side aura effects**: `P.burnT/burnDps` DoT (ticks in updatePlayer,
    can kill → routes through the normal death path), `P.slowT` (followPath
    speed × 0.55). Both reset on newRun and loadDepth.
  - **Aura visuals**: fire/frost = pulsing filled iso ellipse at the true
    danger radius (√2·TW2/TH2 projected) + ambient ember/frost-mote particles;
    storm = white crackle arcs hugging the body + a faint range rim shown ONLY
    while the player stands inside zap range. Champion label stack: gold name
    (sy−48) + colored affix line (sy−39) above the hp bar; aggro "!" moved up
    to sy−56 so it never collides with the labels.
  - **New sfx**: `zap()` (bandpass noise + square drop) for storm discharges.
  - **Guaranteed champion drops**: item chance 0.5 → 1.0; rarity odds up
    (unique 0.30 → 0.35, then rare 0.50 → 0.55 of the remainder). Gold was
    already guaranteed.
- Judgment calls (recorded):
  - Storm's 4.5-tile rim is drawn only when the player is in range — the first
    screenshot review flagged an always-on 408px-wide ellipse + rim-skittering
    arcs as "stray garbage across the room". Range-conditional rim keeps the
    screen clean while preserving readable danger (Pillar 3).
  - Auras tick only on non-idle champions — no invisible damage through walls
    or from sleeping monsters.
  - Fire aura lethality is intentional (standing in it kills you in ~20 s at
    depth 1) — discovered accidentally when a test left the player parked in
    one; burn DoT + un-clamped real time is handled by the existing 0.05 s
    dt clamp in the main loop.

**Why:** Backlog #1 by ROI. Champions are D2's loot-hunting spice and the
last big piece of v0.2 combat depth; auras also serve Pillar 3 (readable
danger) — you can see the threat radius before you step in it.

**Results (headless browser playtest, all green, 0 JS errors):**
- `node --check js/*.js` clean.
- Spawn (depth 6): every champion got exactly 2 distinct affixes; Stoneskin
  HP math exact (23 base → ×2.4 champ → ×1.9 stone = 105); Swift speed boosted.
- Fire aura: burnT refreshed to 1.4 s at 2.6 dps (depth-1 formula), player HP
  55 → 50.3 while standing in radius; verified lethal over ~20 s (accidental).
- Frost aura: measured move speed 1.97 tiles / 0.9 s (≈ 2.2 t/s) vs 4.3 base
  — matches the 0.55 slow factor; slowT decays correctly after leaving.
- Storm aura: 2 zaps in 2.9 s (8 dmg total = 2 × min roll 4), LoS-gated,
  zap sfx wired, player survived.
- Drops: 5/5 champion kills dropped an item (2 unique, 1 rare, 2 magic) +
  5/5 gold stacks — guarantee + better odds confirmed.
- Screenshot-reviewed twice: first pass flagged oversized storm visuals →
  redesigned (body-hugging crackle + range-conditional rim); second pass
  clean: orange/blue filled auras, single faint yellow rim, legible
  name + affix labels, no stray geometry, no corruption.
- Real-input smoke test: synthetic click-to-attack → target set → kill landed
  (kills 0 → 1), zero errors.

**Next priorities:** B-003 Bone Choir (summoner — completes v0.2), then
B-005 depth-5 boss ("The Whisperer Below"), then B-006 biomes.
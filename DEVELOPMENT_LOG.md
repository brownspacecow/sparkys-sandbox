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

---

## Cycle 6 — 2026-12-10 — B-003 second class: Bone Choir (summoner)

**Changed:**
- **B-003 implemented** — new `js/classes.js` + `js/summons.js`, touches in
  world/main/monsters/items/render/ui/audio/index.html:
  - **Class system**: `CLASSES` table (base stats, per-level growth, skill
    metadata). Emberblade keeps its exact v0.1 curve (55hp/30mp, +9/+5 per
    lvl, 4.3 spd); Bone Choir: 62hp/48mp, +11hp/+8mp per lvl, 4.1 spd, 4%
    crit, weaker staff scaling — mana-hungry, tankier, delegation-focused.
  - **Menu class picker**: two cards (Emberblade / Bone Choir), click to
    select, persisted in localStorage; the menu controls card is now
    generated per class from the skill table.
  - **Bone Choir kit** (4 skills): Bone Rend (LMB — quick blunt staff
    strike, no burn DoT, ivory damage numbers), Summon Skeleton (Q/RMB —
    12 mana, 1.2 s cd, cap 1 + floor(lvl/4)), Bone Armor (W, Lv 2 — 20
    mana, 8 s absorbing plate = 25 + 4×lvl), Corpse Explosion (E, Lv 4 —
    14 mana, 3 s cd, detonates the nearest corpse ≤5.5 tiles for
    10 + 2.5×lvl + 1.5×depth in a 2.7-tile blast, consumes the corpse).
  - **Skeleton minions**: light parallel entity system — hunt nearest
    monster ≤9 tiles (LoS steering + throttled A*, sharing the repath
    budget with a guaranteed floor of 4/frame), melee every 0.9 s with
    knockback, hover near the player when idle, descend with you across
    depths (repositioned at entry). Stats scale with player level
    (16+5×lvl hp, 2+⌊0.7×lvl⌋–4+lvl damage).
  - **Monsters fight back**: melee windups now also hit the nearest
    skeleton within atkRange+0.5 (player still takes its hit if in range).
  - **Bone Armor in hurtPlayer**: absorption happens before defense
    reduction output; "-N blocked" ivory text, clack sfx, shatter toast at
    0; burn DoT deliberately bypasses armor (recorded judgment call).
  - **Dynamic skill bar**: HUD buttons are generated from the class skill
    table (glyph/key/lock/cd) instead of three hardcoded divs; level-up
    unlock toasts are class-aware too.
  - **New sfx**: summon (bone rattle), boneArmor (plates knitting),
    corpseExplosion (thump + shrapnel), boneBlock (dry clack).
  - **New visuals**: skeleton silhouette (ivory bones, choir-glow eyes,
    rusty sword, hurt-only green hp bar), depth-sorted with everything
    else; Bone Armor = ground ring + 3 orbiting bone shards split
    front/back for iso depth.
  - **Bug fix (real, found via testing): separation-pass NaN poisoning.**
    The overlap guard `dd >= minD*minD` let NaN-coordinate pairs through
    (NaN comparisons are always false), so one NaN entity poisoned every
    monster it was paired with — O(n) corruption in a single frame. Guard
    is now NaN-safe: `if (!(dd < minD*minD)) continue;`. Verified: a
    NaN-positioned ghost injected among 11 real monsters no longer
    corrupts any of them (pre-fix: all 11 went NaN within one frame).
  - **Minor fix**: kills/level HUD went stale after a kill (only refreshed
    on gold pickup / depth change) — `killMonster` now calls `UI.updateTop()`.
- Judgment calls (recorded):
  - Monsters still only target the player — skeletons don't draw aggro and
    rattler arrows don't hit them (player-only projectile collision kept).
    Tracked in KNOWN_ISSUES; proper minion aggro/targeting belongs to a
    later AI cycle (B-016).
  - Corpse Explosion consumes the corpse and has no friendly fire (D2
    corpse-explosion behavior); with no corpse in range it toasts instead
    of wasting mana (corpse lookup precedes the mana check).
  - At the summon cap the skill toasts "choir at full strength" rather
    than silently replacing the oldest skeleton — explicit feedback.
  - Skeleton melee knockback is gentle (1.6 impulse) so the choir nudges
    packs without scattering them into the player.

**Why:** Backlog #1 by ROI — class variety is core D2 soul, summoners read
great on screen, and this was the last big piece of the v0.2 milestone
(4/5 now done; only skill variants B-009 remain).

**Results (headless browser playtest, all green, 0 JS errors):**
- `node --check js/*.js` clean.
- Menu: both cards render, selection + controls card swap per class,
  screenshot-verified (Bone Choir highlighted, 4-skill controls list).
- Bone Choir run boots: 62/62 hp, 48/48 mp, dmg 3–8, Cracked Bone Staff,
  4 skill buttons with correct locks.
- Summon via real Q-key path: minion appears (21 hp @ Lv1), mana 48→36,
  cd 1.2 ticking. Minion then **killed a natural husk unaided** (kills 1,
  +8 xp) and a 60-hp test dummy 60→0 over ~15 s.
- Monster→minion damage: invuln-player isolation test — husk swings took
  skeleton 36→23 while the player took 0; skeleton dealt 34 back.
- Bone Armor: cast (20 mana, absorb 33 @ Lv2); 10-dmg hit fully absorbed
  (hp 62→62, absorb 33→23); 100-dmg hit absorbed 23 then leaked 77 →
  death screen rendered correctly (armor death path crash-free).
- Corpse Explosion: corpse consumed, dummy took exactly the formula damage
  (22 = 10 + 4×2.5 + 1×1.5), mana 14, cd 3; second cast during cd is a
  no-op.
- Emberblade regression: identical v0.1 stats (55/30, 4–10 dmg, 4.3 spd,
  5 crit), 3-button bar, Cinder Bolt applies burn (3.6/s @ Lv4) and hits
  for ~18, Immolate Nova lands (~32 on the same dummy), 0 errors.
- Rise Again preserves the chosen class; newRun resets minions/armor/cds.
- Test-harness lessons (not game bugs): a probe dummy missing the `speed`
  field went NaN and — pre-fix — poisoned the whole roster via separation;
  point-only solidity checks can spawn entities in 0.36-radius-unfriendly
  nooks (use corner-aware spot checks). Both fed directly into the
  separation-guard fix above.

**Next priorities:** B-005 depth-5 boss ("The Whisperer Below") + depth-10
win condition (runs need arcs; the natural next payoff), then B-007 loot v2,
then B-006 biomes. B-009 skill variants now doubles in scope (two classes)
— consider a shared rune-mod system when it rises.

---

## Cycle 7 — 2026-12-10 — B-005 bosses: The Whisperer Below + The Ashen King

**Changed:**
- **B-005 implemented** — new `js/bosses.js` (defs, AI, attacks, rendering)
  + touches in monsters/world/main/render/ui/audio/index.html:
  - **Two original bosses**, each standing upon the stair of its depth:
    - **The Whisperer Below** (depth 5, "warden of the fifth dark"): 620 hp,
      a tall hooded wraith with five glowing eyes and drifting sleeve tendrils.
      Attacks: heavy melee windup, **Whisper Nova** (0.9 s channel telegraph →
      a ring of 14 pale orb projectiles), and **summon waves** at 66%/33% hp
      (2 husks + 2 imps). Enrages at 50% ("The Whispers Deepen": +22% speed,
      faster nova).
    - **The Ashen King** (depth 10, "crown of the final depth"): 1350 hp, a
      crowned ember regal figure with cape, pauldrons and his own light source.
      Attacks: melee, **Ember Rain** (5 telegraphed ground zones — the first
      lands on the player, then detonate for ~30 in 1.6 tiles), **Crown Charge**
      (committed dash to close gap), and a summon wave at 50%. Enrages at 50%
      ("The Crown Ignites": +22% speed, faster rain, and a **Crown of Cinders**
      burn aura).
  - **Warded stair**: on a boss depth the down-stair is sealed until the warden
    falls (`GAME.warded`). Standing on it toasts "A ward seals the stair"; on
    boss death the ward shatters (banner + sfx) and the stair opens. The King's
    depth is the run's **win condition** — slaying him ends the run in victory.
  - **Victory state**: new `GAME.state === "victory"` + `GAME.onVictory()` —
    rising-triad sfx, a `kings` counter in localStorage + the menu bests line,
    and a gold-dressed end-of-run overlay ("THE KING FALLS" / "★ The cycle is
    broken ★" / "Descend Again") reusing the death-screen DOM. `showDeath` now
    resets the shared overlay so a later death isn't dressed as a victory.
  - **Boss hp bar**: a DOM bar (name + red fill) under the topbar, shown only
    once the boss wakes (`state !== "idle"`), hidden on death.
  - **Boss AI rides the monster entity system** — bosses are pushed into
    `monsters` with a `boss` def, so damage, separation, player targeting,
    skeletons, burn DoT, corpses and loot all work for free; `updateMonsters`
    dispatches `updateBossAI` for them and `killMonster` routes bosses to
    `bossLoot` + `onBossDeath`.
  - **New sfx**: bossRoar, whisperNova, emberRain, emberBurst, bossDie,
    wardShatter, victory.
  - **New visuals**: whisper-nova orb projectiles (pale glow, not arrows),
    ember-rain floor telegraphs (growing fill + skittering rim), boss name/title
    labels, windup/cast telegraph rings, a `boss` corpse tint, and the King's
    light hole in the lighting pass.
  - **Lore fix**: menu said "the Ember King lies twelve depths down"; corrected
    to "the Ashen King lies ten depths down" to match the real win condition.
- Judgment calls (recorded):
  - **The warden stands ON the stair** and the stair is warded, rather than the
    boss being an optional side-fight — it makes the boss the gate, which reads
    as a run-defining moment and gives depth 5/10 a clear arc (Pillar 4).
  - **The King's death ends the run** (victory) instead of letting the player
    walk past depth 10 — "runs are finite" is a pillar, and a win condition
    needs an endpoint.
  - Bosses reuse the monster pipeline deliberately (bounded scope, no second
    entity system); their distinctness comes from the AI layer + rendering, not
    from new plumbing.

**Why:** Backlog #1 by ROI. Runs needed an arc and a payoff; bosses are the
clip-worthy moment and the natural next milestone after two classes. This also
lands the two boss sub-goals of the v0.4 milestone (biomes still pending).

**Results (headless browser playtest, all green, 0 JS errors):**
- `node --check js/*.js` clean.
- **Whisperer (depth 5):** spawns on the stair, `warded` true, 23 regulars
  intact. Wakes on sight → boss bar + "AWAKENS" banner. Whisper Nova fired 14
  `from:"monster"` orbs (dmg 10). Summon wave 23→27 adds, all coords finite.
  Enrage at 45% → `phase2`, speed 2.0→2.44, "THE WHISPERS DEEPEN" banner.
  Standing on the warded stair toasts and does NOT descend. Kill → "THE WARD
  SHATTERS", ward cleared, dropped a unique (Whisper of the Hollow) + 285 gold
  + 2 potions + a `boss` corpse; the opened stair then descended to depth 6.
- **Ashen King (depth 10):** spawns on the stair in "The King's Court", wakes
  → boss bar. Ember Rain spawned 5 zones (r 1.6, dmg 30) that all detonated
  (player HP dropped). Crown Charge dashed at 3–8.5 tile range. Summon +
  enrage at 49% → 34→38 adds, speed 2.15→2.62, "THE CROWN GUARD RISES". Crown
  of Cinders burned the player inside 2.3 tiles (burnDps 7). Kill →
  `state:"victory"`, gold "THE KING FALLS" overlay, `kings` 0→1, dropped
  Emberheart + 650 gold.
- **Regression:** "Descend Again" starts a clean depth-1 run (bar hidden,
  overlay hidden, HP restored); real synthetic click-to-move walked the player
  and click-to-attack set target + landed a hit; Bone Choir still summons via
  the Q path (1 skeleton, mana 48→36.5); a later death re-dresses the overlay
  as "YOU DIED" (victory class removed); menu bests show "Kings felled: 1".
- Screenshot-reviewed: Whisperer (green wraith + label + bar + ward toast) and
  King (crowned ember figure + aura glow + label) render cleanly; the victory
  overlay is clean and legible. No NaN artifacts or stray geometry.
- Test-hygiene lessons (not game bugs): a boss probe left the player dead, so
  later probes read a frozen world — re-checked `GAME.state` before each
  (re-confirms the cycle-2 lesson). A boss killed *outside* the frame loop left
  its hp bar up, so `onBossDeath` now hides the bar explicitly.

**Next priorities:** B-006 biomes (the four `zoneName` bands now have real
payoff zones and need visual identity — Catacombs → Ashen Halls → Ember Keep →
King's Court; bounded and complements the boss arc), then B-007 loot v2 (the
other half of the D2 soul), then B-008 minimap. B-009 skill variants still
doubles in scope — design a shared rune-mod system first.

---

## Cycle 8 — 2026-12-10 — B-006 biome identity per depth band

**Changed:**
- **B-006 implemented** — the four `zoneName` bands now have distinct looks
  *and* sounds (render.js + audio.js + main.js + bosses.js):
  - **Palettes re-tuned for separation**: Catacombs keep the cold grey-brown
    bone stone; Ashen Halls shift to ashen grey (fires long dead); Ember Keep
    to charred red brick; King's Court to black stone with gold-threaded tops.
    New `zoneIndex(depth)` helper (single source of truth for the band
    mapping, replacing the inline clamp); `zonePalette` removed (unused).
  - **Per-band floor decor** (deterministic `tileHash` overlays, zero state):
    Catacombs keep the B-015 bone/rubble set; Ashen Halls add pale ash drifts
    + soot scorch marks; Ember Keep adds pulsing glowing ember seams
    (additive) + scorch marks; King's Court adds gold-inlaid diamond
    floorwork + crimson banner remnants.
  - **Per-band floor props**: `drawFloorProp` now takes the zone — ash drift
    piles / charred stakes / bone shards (Halls), ember vents / hot-edged slag
    / charred ribcages (Keep), gold glints / tattered banners / ivory+coin
    (Court); the original skull/rubble/crossed-bones stay in the Catacombs.
  - **Per-band wall accents** (inside the near-player perf gate): moss stays
    in the Catacombs; Halls get soot streaks down the left face; Keep gets
    ember seams glowing through the mortar (additive); Court gets gold vein
    inlays. Damp drips remain the high-`v` accent outside the Keep.
  - **Biome-character ambient motes**: dust motes take on the band — tan dust
    (Catacombs), grey ash (Halls), **rising additive embers** (Keep, faster +
    brighter), gold-fleck (Court). Motes reset instantly on a biome change
    (`dustZone` tracker) instead of fading over up to 14 s.
  - **Ambient audio shifts per band**: `AudioEngine.setZone(i)` ramps the
    drone's three oscillators + lowpass cutoff over 2.5 s (Catacombs 55 Hz/210
    → Halls 49 Hz/170 → Keep 61.7 Hz/300 → Court 43.7 Hz + a fifth/240), and
    each band gets its own distant-bell scale. `loadDepth` calls
    `AudioEngine.setZone(zoneIndex(d))`; `startAmbient` builds from the
    current band, so a fresh run/menu re-entry is always in tune.
- **Piggyback fix (KNOWN_ISSUES, assigned to B-006 by the backlog)**: the
  King's Ember Rain scatter zones re-roll onto floor tiles (up to 8 tries) —
  no more wasted telegraphs landing on walls. The first zone still lands on
  the player (the dodge mechanic is untouched).
- Judgment calls (recorded):
  - Decor is **pure hash, no state and no new draw lists** — same perf
    profile as B-015; the additive ember seams/vents are a handful of tiles
    per depth, and the Keep's ember motes reuse the existing 42-mote pool.
  - The King's Court gold is kept **dim** (inlays at 0.11–0.14 alpha) — the
    court should read as decadent, not bright; the torchlight pass does the
    rest. If playtests say "invisible", raise the alphas, not the palette.
  - Door frames (B-017) were NOT bundled — biomes shipped as their own
    bounded cycle; frames remain a separate iso-risk task.

**Why:** Backlog #1 by ROI. The boss arc (cycle 7) gave depths 5/10 real
stakes, but every depth looked and sounded the same — the four named bands
needed identity to make the descent feel like a journey (Pillar 3: readable
danger starts with readable *places*). Also completes the v0.4 milestone.

**Results (headless browser playtest, all green, 0 JS errors):**
- `node --check js/*.js` clean.
- Zone mapping exact: depths 1–11 → `[0,0,0,1,1,1,2,2,2,3,3]`, matching
  `zoneName` band-for-band.
- `AudioEngine.setZone` present and throw-free before/after drone start.
- Screenshot-verified all four bands: Catacombs cold grey-brown + bone props;
  Ashen Halls ashen grey + scorch/ash blotches; Ember Keep charred red +
  glowing seams + ember vents + rising embers; King's Court black stone +
  gold-inlaid diamonds + gold glints + crimson specks. HUD legible in every
  band; no NaN artifacts or biome bleed (returning to depth 1 showed zero
  leftover Court/Halls/Keep geometry).
- **Ember-rain reroll**: fired the King's rain at depth 10 — 5 zones,
  **0 on solid tiles**, all coords finite (zones cleared before detonation
  so the test player survived).
- Regression: frame loop alive (Render.time advances), synthetic
  click-to-move walked the player 1.87 tiles and completed the path, warded
  stair + King spawn intact at depth 10, `GAME.state` playing throughout.
- Test server killed after the run; working tree limited to the 4 changed
  files.

**Next priorities:** B-007 loot v2 (item identification + ground-item click
pickup first — the other half of the D2 soul and the v0.3 milestone opener),
then B-008 minimap/automap (boss depths are the biggest rooms in the game),
then B-010 audio suite v2 (combat intensity layer — the ambient bed is now
biome-aware, so the next audio win is fight-aware).

---

## Cycle 9 — 2026-12-10 — B-007a loot v2 part 1: identification + click pickup

**Changed:**
- **B-007 split and part 1 shipped** (items/world/main/ui/render/audio/
  bosses/index.html). Scope per the backlog note: identification + ground-item
  click pickup first; sockets/runes/salvage/gold-stacks remain as B-007b.
  - **Item identification**: magic/rare/unique gear now drops **unidentified**
    (`item.unid`). Unidentified gear displays its **base type only**
    (`dispName()` — affix names never leak), tooltips hide all properties and
    show "Unidentified · click to read an Identify Scroll over it (N in
    reserve)", inventory cells get a dashed border + "click to read a scroll"
    sub-line, and `equipFromInv` refuses unidentified gear. Clicking an
    unidentified inventory cell reads a scroll: consumes 1, reveals the true
    name/stats, particles + a three-note revelation arpeggio (`sfx.identify`).
  - **Identify Scrolls**: a new belt slot (parchment icon + count, no hotkey —
    they're consumed by clicking gear, not drunk). Runs open with **2 scrolls**
    (teachable economy; menu lore updated). Drops: ~6% of normal kills, 30% of
    champion kills, and every boss hoard drops 2. Scrolls are walk-over
    consumables like potions (`sfx.scroll`, parchment rustle).
  - **Ground-item click pickup (D2-style)**: gear is **no longer auto-picked-up
    on walk-over**. Clicking a ground item within 1.7 tiles takes it instantly;
    clicking from farther walks the path over and claims it on arrival
    (`P.pickupItem`, cancelled by any move/attack order, cleared on depth
    change). Hovering an item brightens it, draws a take-me ring, and shows
    "Click to take" / "Click — walk over & take". Gold, potions and scrolls
    keep walk-over pickup (consumable flow — recorded judgment call).
  - **Ground labels reworked**: nearby/hovered gear shows base-name-or-full-name
    + "Unidentified" or rarity/iLvl line + hover hint, stacked without collision;
    scrolls render as a rolled-parchment sprite with an "Identify Scroll" label.
- **Bug fixed (pre-existing, found by this cycle's tooltip test): ring slot
  labels read "undefined".** Dropped rings carry `slot: "ring"` until equipped,
  but `SLOT_LABEL` has no `"ring"` key — every direct `SLOT_LABEL[it.slot]`
  lookup (tooltips, both rarity branches) printed "undefined · iLvl N". Fixed
  with `slotLabelOf(it)` (normalizes ring → ringA), used in tooltips + inventory.
- Judgment calls (recorded):
  - **Unidentified gear cannot be equipped** (D2 lets you wear unids with hidden
    stats; we can't model "hidden but applied" cleanly in a list inventory, and
    the gate makes scrolls matter). The rarity **color still shows** on ground
    diamonds + inventory borders — the rarity tease survives, the name doesn't.
  - Scrolls are a **counter, not inventory items** — they never eat a grid slot
    (bounded scope; a stackable inventory system is B-007b+ territory).
  - Hover hint text lives in the **canvas label layer**, not the DOM tooltip —
    ground items have no DOM nodes, and the canvas label already tracks them.
  - Label/sprite occlusion (a ground label passing behind the player) is
    unchanged depth-sort behavior — same as D2; not chased this cycle.

**Why:** Backlog #1 by ROI, split as its own note directed. Identification +
click pickup are the two halves of the D2 loot soul that were missing: right
now loot was a walk-over formality; now every non-common drop is a decision
(take it? identify it? it might be great — or you're out of scrolls).

**Results (headless browser playtest, all green, 0 JS errors):**
- `node --check js/*.js` clean.
- Run boots: `P.scrolls` 2, belt slot renders count 2; menu lore updated.
- **No auto-pickup**: magic item placed on the player's feet stayed on the
  ground for 1.6 s of live frames (inv 0); scroll placed on feet WAS collected
  (2 → 3, belt synced) — consumable flow preserved.
- **Click pickup (real mousedown on canvas)**: in-reach item (dist² 0) →
  instant pickup, unid flag intact, ground cleared. Far item (4 tiles, 4-waypoint
  path) → `pickupItem` set, walked to (28.3, 28.5), claimed on arrival, target
  cleared.
- **Identify loop**: inventory shows base names ("Silver Ring", "Bone Amulet")
  + dashed unid cells; click → scroll 2→1, belt synced, full name revealed,
  cell re-rendered. Zero-scroll click → "You need an Identify Scroll" toast,
  item untouched, and direct `equipFromInv` on unids is blocked (no ring
  equipped). Identified item still equips normally (regression).
- **Tooltip fix verified**: ring tooltip now reads "Unidentified · Ring ·
  iLvl 4" — no "undefined" anywhere; identified rare shows "Rare · Weapon ·
  iLvl 4" + stat list.
- **Drop economy**: 200 normal dropLoot rolls → 14 scrolls / 22 items / 27
  potions; 100 champion rolls → 33 scrolls — matches the 6% / 30% design.
- **Boss loot**: fake-warden `bossLoot` → unique Gravebound Chains (**unid**)
  + 2 potions + 2 scrolls.
- **Regression**: plain click-to-move still paths and walks (4 waypoints,
  completed); `GAME.state` playing throughout; error array empty at every step.
- Screenshot-reviewed twice: hover stack ("Click to take" / "Unidentified" /
  gold base name) renders cleanly with the take-me ring; second item shows
  blue name + rarity line; scroll parchment sprite renders; HUD shows the new
  scroll slot. First review pass flagged "label collision" — crop inspection
  showed it was the player sprite occluding a distant label (normal depth
  sorting), not text-on-text; staging had also placed items adjacent.

**Next priorities:** B-008 minimap/automap (small scope, boss depths are the
biggest rooms; now the top of the ranking), then B-010 combat-intensity audio,
then B-007b (sockets + runes, salvage, /gold stacks) — the loot loop's last
mile.

---

## Cycle 10 — 2026-12-10 — B-008 minimap corner + full automap (Tab)

**Changed:**
- **B-008 implemented** — new `js/map.js` (drawn in screen space on the main
  canvas after lighting/vignette — no DOM, no second canvas) + touches in
  main/core/render/ui/index.html:
  - **Corner minimap (always on during play)**: 148 px north-up panel,
    top-right below the topbar (py 96 — clears the topbar and the boss bar
    at every window width). Shows a 33×33-tile window clamped to the map
    bounds, fed by the existing fog-of-war memory (`dun.explored`): explored
    floors get a faint checker, seen wall blocks read darker, unexplored
    stays black. Markers: player (pulsing ember dot), stairs-down (gold
    diamond, once seen), entry (dim square), **awake boss** (pulsing red —
    readable danger on the map, Pillar 3). Idle bosses stay hidden.
  - **Full automap (Tab)**: dimmed full-screen overlay with the depth title,
    an italic "the map remembers only what you have seen" line, a legend row
    (you / stairs down / warden on boss depths / "TAB — close") in the top
    band, and the whole explored map scaled to the middle band between the
    title block and the bottom HUD. Quick fade-in (`GAME.mapOpenT`).
  - **Interaction rules (recorded judgment calls)**:
    - While the automap is open, move/attack/cast clicks are **swallowed**
      (the map owns the screen); belt potions (1/2) still work.
    - **Tab is preventDefaulted** in the input layer (no focus traversal) and
      only toggles in the `playing` state.
    - Opening the inventory **closes** the map (the DOM panel owns the
      screen); the boss hp bar **yields** while the map is open and returns
      when it closes; the depth banner is **suppressed** while the map is
      open (the map's own title states the depth — no banner-on-panel
      collision).
    - Maps persist across depth descents (descending with the map open keeps
      it open on the new depth — verified); `newRun`/death/victory reset it.
  - Menu controls card gained a `Tab — automap` row.
- Judgment calls (recorded):
  - **North-up orthographic, not isometric** — D2's automap is a flat grid
    read; an iso-projected map would fight the 3D view for attention.
  - **No monsters/items on the map** except the awake boss — D2 shows none;
    the warden exception serves Pillar 3 (you can see where the threat is
    before you walk into it).
  - Corner-minimap window is **player-clamped** (never shows empty margin
    beyond map bounds) rather than player-centered-forever.

**Why:** Backlog #1 by ROI (promoted after cycle 9). Boss depths are the
biggest rooms in the game and navigation QoL was the cheapest remaining
win; the automap also completes the v0.5 milestone's navigation sub-goal.

**Results (headless browser playtest, all green, 0 JS errors):**
- `node --check js/*.js` clean (13 files incl. map.js).
- Run start: corner minimap renders the entry room + player dot, crisp
  inside its panel border (screenshot-verified twice: depth 1 sparse,
  depth 2 fuller).
- Tab toggle via synthetic keys: opens (`mapOpenT` ramps to 1), closes;
  title/legend/panel render clean (screenshot-reviewed). **Two layout bugs
  found by screenshot review and fixed in-cycle**: (1) the legend row
  collided with the bottom skill/belt HUD — restructured to title+legend in
  the top band, map in the middle band (`topM/boxH/botM` layout);
  (2) on boss depths the DOM boss hp bar overlapped the canvas title — the
  bar now hides while the map is open and returns on close (verified both
  directions at depth 5 with the warden awake).
- **Click-swallow**: with the map open, a synthetic canvas mousedown left
  `P.path` empty and the map open; with it closed the same click walked the
  player 3.0 tiles (movement regression clean).
- **Inventory interplay**: `I` while mapped → inventory opens, map closes;
  `I` again → back to playing.
- **Boss floor (depth 5)**: warded stair intact; warden on the stair; map
  shows the gold diamond + red warden dot adjacent with the player ~2 tiles
  away; legend gains the "warden" entry (screenshot-verified).
- **Descend with map open**: teleported onto the stair → fade → depth 2
  loads with the map still open and the banner suppressed (opacity 0);
  Tab closes cleanly.
- Test-hygiene lesson (not a game bug): a synthetic keydown+keyup dispatched
  in the same JS turn is consumed by *zero* frames — the key flag is set and
  cleared between rAF ticks. Real key presses span ≥50 ms, so this is
  harness-only; hold keys across frames in probes (same family as the
  cycle-2 "check GAME.state before combat probes" lessons).
- Test server killed after the run; working tree limited to the 5 changed
  files + new map.js.

**Next priorities:** B-010 audio suite v2 (combat-intensity layer under the
biome drones — atmosphere is half of D2's dread), then B-007b (sockets +
runes, salvage, gold stacks — the loot loop's last mile), then B-011
balance telemetry.

---

## Cycle 11 — 2026-12-10 — B-010 audio suite v2: combat bed + voices + ambient events

**Changed:**
- **B-010 implemented** — three additive layers in `js/audio.js` plus small
  hooks in main/world/monsters/summons. No new files; zero assets.
  - **Combat-intensity bed** — a persistent tension layer that rides under
    the biome drone: a sub-bass cluster (55 / 55.7 Hz saw beating + 82.4 Hz
    rough fifth) through a lowpass, with an LFO "heartbeat" on the filter.
    `setCombatIntensity(0..1)` swells gain (→0.085), opens the filter
    (240→1190 Hz), quickens the heartbeat (1.05→3.75 Hz) and deepens it
    (35→205) as danger rises; near-silent when the depths are quiet. All
    ramps are `setTargetAtTime` + a 0.004 change-threshold so a still scene
    costs ~zero param churn. Started in `init()`, torn down in
    `stopAmbient()` (death / victory / quit).
  - **Intensity driver** — `computeCombatIntensity()` in main.js: awake,
    non-dead monsters within a 14-tile earshot (bosses weighted ×2.5) ÷ 5,
    capped at 1, with a floor of `GAME.combatHeat` — recent bloodshed. Heat
    is set to 1 when the player is hit (world.js `hurtPlayer`) and ≥0.85
    when a monster is hit (monsters.js `damageMonster`), and decays 0.3/s in
    the frame loop. Called every playing-frame; exported read-only as
    `AudioEngine.intensity` (B-011 telemetry can ride it).
  - **Monster voice variety** — per-type hurt / die / wake voices for husk
    (wet groan / crumple), rattler (chitter / skittering bones), imp (cackle
    / burst + falling whistle), brute (bellow / heavy collapse), plus a
    dedicated skeleton-shatter for minion deaths. `monsterHurt(type)` /
    `monsterDie(type)` take an optional type and fall through to the old
    generic voices for unknown types (bosses), so existing call sites are
    safe. New `monsterWake(type)` aggro call — fires only for the monster
    that *sees* the player (pack-woken monsters stay silent), gated to
    <11 tiles and a 55% coin using `Math.random` (cosmetic, not the seeded
    RNG) so a waking room doesn't become a growl storm.
  - **Per-biome ambient events** — a quiet one-shot scheduler (8–20 s timer,
    gated on the drone being live) flavored by the B-006 zone: Catacombs get
    water drips / bone creaks, Ashen Halls wind + falling ash-grit, Ember
    Keep coal pops + a heat inhale, King's Court a beating distant choir +
    gilded glints. Sits under the bells, above silence.
- Judgment calls (recorded):
  - **Bosses keep the generic hurt/die voice** — they already own `bossRoar`
    / `bossDie`; giving them a type voice would double up. The fallback path
    makes this automatic.
  - **Wake growl is seer-only + coin-gated** — a 6-monster pack waking at
    once would otherwise stack 6 growls into one frame.
  - **Combat bed is intensity-driven, not event-driven** — a smooth swell
    reads as dread building; per-hit stings would fight the hit SFX.

**Why:** Backlog #1 by ROI (promoted after cycle 10). The ambient bed became
biome-aware in B-006, but the depths were still *static* — nothing reacted
to a waking pack or a near-death. Atmosphere is half of D2's dread (Pillar 1
feel, Pillar 3 readable danger): the player should *hear* danger close before
they see it, and the horde should sound like distinct creatures.

**Results (headless browser playtest, all green, 0 JS errors):**
- `node --check js/*.js` clean (13 files).
- Run start: `intensity 0`, `heat 0`, no errors; `AudioEngine.intensity` and
  `setCombatIntensity` exported and callable.
- **Intensity responds to threat**: damaging a monster flips it idle→chase
  and sets heat 0.85; `intensity` climbs (0.66 observed, decaying with heat)
  and tracks `computeCombatIntensity()` exactly. Waking 3 nearby monsters →
  `intensity 0.6` (3/5); waking 1 → `0.2` (1/5). Clamps verified at both
  ends (`setCombatIntensity(5)`→1, `(-2)`→0).
- **Heat + player hurt**: `hurtPlayer(3)` drops hp and sets `combatHeat 1`.
  In a 25 s free-play soak the player was killed by a pack; `intensity`
  correctly fell to 0 on death (`P.alive` false) while heat held from the
  last blow — the bed dies with the run, as designed.
- **Voice sweep**: every hurt/die/wake entry point exercised for all 4 types
  + `skeleton` + `boss` + `undefined`/`null` fallbacks — no exceptions.
  Kill path confirmed (rattler death → corpse +1, kills +1); skeleton
  summon→shatter uses the bone-shatter voice.
- **Lifecycle**: death → "Rise Again" → fresh run resets heat/intensity/hp;
  the combat layer rebuilds and re-responds to a new aggro (no orphaned
  oscillators, no errors across the whole death→respawn cycle).
- **Ambient scheduler**: ran through multiple soaks without error; gated on
  the drone so it stays silent on the menu / after `stopAmbient`.
- Screenshot-reviewed: isometric room, HUD orbs (55/30), skill bar, corner
  minimap all render clean; no glitches or overlays.
- **Honest limitation:** headless testing verifies the audio *graph* builds
  and every parameter/value path is correct and exception-free — it cannot
  judge the actual **mix or audibility**. Whether the bed sits at the right
  level under the drone, and whether the voices read distinctly, needs human
  ears on the live site. Logged as a low KNOWN_ISSUE.
- Test server killed after the run; working tree limited to the 5 changed
  files (audio/main/world/monsters/summons).

**Next priorities:** B-007b (sockets + runes, salvage, gold stacks — the
loot loop's last mile), then B-011 (balance telemetry — `AudioEngine.intensity`
is now available as a live danger signal to log against deaths), then B-016
(minion aggro/targeting — the summoner-completer).

---

## Cycle 12 — 2026-12-11 — B-016 (scoped): the choir draws a fight

**Changed:**
- **B-016 implemented (scoped)** — three AI upgrades in `js/monsters.js`,
  `js/world.js`, `js/summons.js`, `js/bosses.js` (field consistency only):
  - **Minion aggro/targeting** — monsters now have a *focus*: the skeleton
    they are fighting, else the player (`monsterTarget()`). Focus is set
    (a) when a skeleton **strikes** a monster (`damageMonster` opts.byMinion —
    first-comer keeps focus, a live focus is never yanked away, bosses are
    excluded via `!m.boss`) and (b) when an **idle** monster spots a skeleton
    within ~6.5 tiles with LoS (a tighter pull radius than the player's 8.5 —
    the choir pulls packs). Everything downstream of targeting now runs on
    the focus: chase vectors, LoS steering vs pathing, imp dashes, windup
    triggers, and attack resolution — a focused monster winds up and hits the
    **skeleton** (`hurtMinion`), and rattlers **aim their arrows at it**. The
    B-003 melee-swing skeleton splash still applies when the swing is aimed
    at the player (no double-dip on an already-focused skeleton).
  - **Arrows hit the choir** — monster projectile collision was player-only;
    it now checks the player first, then skeletons (`world.js
    updateProjectiles`). Skeletons no longer phantom-tank rattler fire.
  - **De-aggro timers** — a hunting monster that loses sight of its target
    for 6 continuous seconds shambles back to idle (focus cleared, path
    dropped); regaining sight resets the clock. Aggro transitions (sight,
    pack alert, damage) reset the budget. Bosses are excluded — their arena
    AI owns targeting and they never give up.
  - **8-dir A\*** — `findPath` moved from 4-dir to 8-dir with √2 diagonal
    costs, **no corner cutting** (a diagonal step requires both orthogonal
    flank tiles open) and an octile heuristic (consistent with the step
    costs; the old 1.001 inflation was dropped as slightly inadmissible).
    Paths now hug open floor instead of boxing around walls — the KNOWN
    "boxy blind-chase" issue is resolved for player, monsters, and minions
    alike (all three share findPath).
- Judgment calls (recorded):
  - **Flanking approaches dropped** — the backlog listed them under B-016,
    but with minion focus + the separation force, packs already spread
    around their target; true multi-angle approaches need a playtest signal
    before the added AI complexity is justified. Not implemented.
  - **Bosses keep player-only targeting** — reworking the two boss AIs to
    fight minions is a bigger change than this cycle's scope; the boss
    melee splash already punishes skeletons glued to them. Logged as a
    KNOWN_ISSUE (skeletons can safely DPS a boss that is walking past).
  - **Auras stay player-only** — champion ember/frost/storm auras and the
    King's crown burn do not tick on skeletons; the choir has its own hp
    economy and melee exposure. Deliberate.
  - **De-aggro is LoS-based only** — a monster with sight of its target
    never gives up, however far the chase runs (D2-like). Blind chasers give
    up after 6 s of lost sight; an actively-pathing monster with intermittent
    sight keeps coming. Recorded as intentional.
  - **Promotion over B-007b** — the backlog had B-007b (loot v2 remainder)
    at #1, but it is three systems (sockets+runes, salvage, gold stacks) and
    too big to land safely in one bounded run; its salvage half also lacks a
    gold sink (no vendor exists — new backlog item B-018). B-016's scoped
    slice fixes a live defect in shipped content (Bone Choir skeletons were
    risk-free safe DPS; KNOWN_ISSUES documented it), clears two KNOWN_ISSUES
    entries, and completes the summoner fantasy. Promoted with rationale.

**Why:** Pillar 1 (feel) + Pillar 3 (readable danger): the necromancer
fantasy only works if the choir *matters* — skeletons that draw attacks,
pull packs, and die in the player's place turn summoning into a real
decision instead of a free DPS upgrade. De-aggro fixes the forever-train
(one aggroed monster drags the whole level behind you), and 8-dir paths make
every chase read smoothly.

**Results (headless browser playtest, all green, 0 JS errors):**
- `node --check js/*.js` clean (13 files).
- **Probe A — strike draws the fight**: husk idle, skeleton spawned on top of
  it (player teleported 17 tiles away, both duelists buffed to 500 hp so the
  brawl lasts): after 4 s the husk is `focusMinion === skeleton`, mid-windup
  **hitting the skeleton** (500→486) while taking its own damage (→481).
- **Probe B — sight pulls packs**: idle imp 4.7 tiles from a skeleton, no
  contact, no player proximity: after 1.5 s the imp is `chase` with
  `focusMinion === skeleton`, skeleton untouched — the wake is purely
  sight-driven.
- **Probe C — arrows hit the choir**: a monster projectile fired at a
  skeleton connected (hp 351→340, projectile consumed). (No rattler existed
  on the test floor, so the natural windup→arrow path was verified by
  code-identity with the player-targeted arrow + this collision test.)
- **Probe D — de-aggro**: rattler focused on a skeleton; skeleton shattered,
  player relocated 37.7 tiles away with no LoS: the rattler returned to
  `idle` with focus cleared and loseT reset. First attempt was invalid —
  the husk from Probe A blindly pathed 19 tiles and **killed the
  defenseless player** (blind A* chase works; the death→Rise Again cycle was
  then verified twice). Redo on a fresh run passed.
- **Probe E — 8-dir A\***: on a staged 4×4 diagonal corridor the path is
  **4 diagonal steps, 0 orthogonal, 0 corner cuts** — straight through the
  open floor where 4-dir produced a staircase.
- **Regressions**: click-to-move walked 5.7 tiles to the clicked tile and
  arrived; player melee dealt damage (6); a spawned Whisperer took
  `{byMinion}` damage and **never** gained focus (guard holds) while its AI
  ticked clean for 2 s; Tab automap and I inventory toggles both work;
  `GAME.state` playing throughout the final soak.
- **Soak**: 6+ s of live skeleton-vs-imp combat with the player watching —
  both sides traded damage continuously, minimap/HUD/damage numbers render
  clean (screenshot-reviewed), error array empty at every step.
- Test-hygiene lesson (again): teleporting the player into a corner and
  walking away lets blind-chasing monsters find and kill them — regression
  probes must either neutralize nearby monsters first or keep the player
  fed/hidden. Both mid-run deaths were probe artifacts, not game bugs.
- Test server killed after the run; working tree limited to the 4 changed
  files (monsters/world/summons/bosses) + the four standing docs.

**Next priorities:** B-007b loot v2 remainder, split and ranked internally:
sockets+runes first (unblocks B-009 skill variants), then gold stacks;
salvage waits on a gold sink (B-018 vendor). Then B-011 balance telemetry —
now with more to measure (two classes, two bosses, choir aggro dynamics).

---

## Cycle 13 — 2026-12-11 — B-007b (part 1): sockets + runes

**Changed:**
- **B-007b part 1 implemented** — the loot loop's socket layer (items/world/
  main/ui/render/bosses/audio/index.html):
  - **Six original runes** (`RUNES` in items.js): Ember (◆ +2–5 fire), Teeth
    (▲ +12% dmg), Bone (● +14 life), Gale (✦ +8% move), Warding (■ +5 def),
    Eye (✚ +6% crit). Drops: ~2.5% of normal kills, 12% of champions, and
    every boss hoard carries one — rarer than scrolls, so a rune feels like
    a find. Walk-over pickup into a typed pouch (`P.runes` id→count), with a
    new belt slot showing the total and a toast naming the rune + effect.
  - **Sockets**: common/magic/rare gear rolls 0–2 sockets (`rollSockets`:
    ~30% at depth 1 → ~48% at depth 10, 1-socket three times as common as
    2). **Uniques and starter gear stay socket-less** (fixed items; recorded
    judgment call). Unidentified gear shows its socket count as a D2-style
    tease (tooltip + inventory sub-line) without revealing anything else.
  - **Socketing flow**: the inventory panel gains a **Rune Pouch** — held
    runes render as colored chips; click one to hold it "in hand" (chip
    highlights, toast prompts the target), then click identified gear with an
    open socket to seat it. Seating merges the rune's stats straight into
    `item.stats`, so `recalcStats`, tooltips, combat and the stat sheet pick
    it up with zero new plumbing. Socketed runes are **permanent** (no
    un-socket); the pouch empties auto-deselects; closing the panel puts any
    held rune away. New sfx: `rune()` pickup chime, `socket()` chisel bite.
  - **Display**: inventory cells carry a socket summary ("◊ 1 open socket" /
    "◊ ◆ socketed"); tooltips grow a socket strip (seated runes as colored
    chips, open sockets dashed); ground runes render as chipped stone tablets
    with a glowing glyph + name label; the menu controls card now reads
    "inventory, equipment & rune pouch".
- Judgment calls (recorded):
  - **Socketing is inventory-only** — no Horadric Cube, no socketing worn
    gear (unequip → socket → re-equip works). D2 needs a cube for exactly
    this; building one is a future system, not a rune necessity.
  - **Rune stats merge into item.stats at seat-time** rather than being
    re-summed at recalc — one source of truth, and un-socketing doesn't
    exist to complicate it.
  - **Runes are walk-over consumables** like gold/potions/scrolls (not
    click-pickup gear) — they're fuel, not decisions; the decision is which
    socket gets which rune.
  - **Gold stacks deferred, not dropped** — the current gold already drops
    as scaled stacks with amounts; "/gold stacks" is the lowest-value
    remainder of B-007b and got demoted behind B-011/B-009 (see BACKLOG).

**Why:** Backlog #1 by ROI, per its own split note ("sockets + runes first —
unblocks B-009"). Runes are the prerequisite for skill-variant builds and
the last missing piece of the D2 loot soul: rarity + affixes + identify +
now socketable upgrades. Salvage stays parked until a gold sink exists
(B-018) — unchanged.

**Results (headless browser playtest, all green, 0 JS errors):**
- `node --check js/*.js` clean (13 files).
- Run boots: `P.runes` {}, belt rune slot 0, no errors.
- **Socket distribution** (400 rolls @ depth 6): 222/110/47 zero/one/two —
  44.5% socketed, 1:2 ratio ≈ 2.34:1 as designed; **0/21 uniques** carried
  sockets (exclusion holds).
- **Drop economy**: 400 normal `dropLoot` rolls → 11 runes (2.75% vs 2.5%
  design) + 23 scrolls (6% regression clean); 200 champion rolls → 21 runes
  (10.5% vs 12%, within 1σ). Boss hoard probe: exactly 1 rune + 2 scrolls.
- **Walk-over pickup**: rune on the player's feet collected in <1 frame
  window, pouch +1, belt slot synced, ground cleared.
- **Socket mechanics**: Ember seated (+2–5 fire merged), Teeth seated (+12%
  dmgP), pouch auto-depleted + selRune cleared at zero; refused cleanly on
  full sockets, unidentified gear, and socket-less gear (counts untouched).
- **Equip carries runes**: seating-then-equipping a rune weapon put fire
  2–5 into `P.stats` via recalcStats.
- **UI flow via real DOM events**: pouch chips render with counts (◆×2 ■×1);
  chip click → held-in-hand + `.sel` highlight; cell click → socketed (NOT
  equipped — delegation order verified); sub-line "◊ 1 open socket"; unid
  sub-line "· ◊1 socket"; tooltip shows rune chip + "Empty socket" + merged
  "+2–5 Fire Damage"; unid tooltip teases "1 empty socket" without leaking
  stats. Real KeyI (spanning frames) opens/closes; closing resets selRune.
- **Screenshot-reviewed twice**: ground rune tablets render as glowing stone
  chips with colored glyphs + name labels (no NaN artifacts; label/player
  occlusion is the known depth-sort behavior); the inventory panel shows the
  pouch, the selected chip, the socket summary and the hint line with no
  overlap or clipping.
- **Regressions**: identify flow (scroll consumed, reveal, re-render),
  click-to-equip, click-to-move (walk + path completion), descent (+1 per
  stair crossing, deterministic), depth-5 ward (Whisperer spawns, standing
  on the warded stair does NOT descend). `GAME.state` playing throughout;
  error array empty at every step.
- Test-hygiene note (not a game bug): mid-session depth jumps were probe
  artifacts — synthetic walk orders left the player crossing stairs during
  idle gaps between probes; the deterministic +1-per-teleport check confirmed
  the descent math.
- Test server killed after the run; working tree limited to the 8 changed
  files (items/world/main/ui/render/bosses/audio/index.html).

**Next priorities:** B-009 skill variants (now unblocked — the rune-mod
system exists; design a shared "rune modifies skill" layer, likely a scoped
slice: 2–3 variants for one class first), then B-011 balance telemetry
(`AudioEngine.intensity` is the live danger signal; log death depth/cause/
killer/class), then B-018 gold sink. B-007b remainder (gold stacks) demoted.
## Cycle 14 — 2026-12-11 — B-009: rune-attuned skill variants (Emberblade slice)
**Changed:**
- **B-009 implemented (scoped slice)** — the rune layer finally changes how
  skills play. Classes/world/ui/index.html touched; no new files.
  - **Shared attunement system** (world.js): a skill variant is active when
    (a) the player meets its level gate and (b) its rune is socketed in the
    EQUIPPED weapon (`weaponRunes`/`activeVariant`). Runeword-lite: the stone
    rides in the steel, never consumed, weapon-only, and only one variant per
    skill — the first listed that qualifies wins. Variant data lives in
    classes.js (`variants` arrays), so the system is class-agnostic and Bone
    Choir variants are a data+effects follow-up (B-019).
  - **Six Emberblade variants** (two per skill, one per rune):
    - Strike → **Sear** (◆ Embers, Lv 3): near-full half-circle arc, +50%
      fire, burns ×2 — and ignites unconditionally (see judgment calls).
      → **Cleave** (▲ Teeth, Lv 6): the sweep becomes a full circle with
      heavy knockback (5.6 vs 3.2).
    - Cinder Bolt → **Scattershot** (✦ Gale, Lv 3): a fan of three bolts at
      ±0.26 rad, each carrying 75% of its roll, same 8 mana.
      → **Threadneedle** (✚ Eye, Lv 6): the bolt pierces up to 3 foes (one
      bite per frame, no re-hits — `pierce`/`hitSet` in updateProjectiles)
      with a +10% crit re-roll on top of base crit.
    - Immolate Nova → **Emberwrap** (■ Warding, Lv 5): radius 2.9 → 4.2 and
      the ring shoves foes back (knockback 4.6) — control as defense.
      → **Pyre** (● Bone, Lv 7): +50% damage, burns ×2, mana 16 → 22.
  - **Feedback**: attunement changes toast ("◆ Sear attunes your Strike" /
    "...attunement faded — the socket fell silent") via a diff in
    `syncVariantToasts`, hooked into `recalcStats` — equip, unequip, socket
    and level-up all funnel through it, so every path that can change
    attunement speaks up. The skill button carries the active variant as a
    rune-colored glyph badge (`.var`, tinted by the rune) with a native
    tooltip naming the form, its effect and how to attune it; the menu
    controls card gained the "socket runes in your weapon to attune skill
    variants" line. `variantSeen` resets with the run.
- Judgment calls (recorded):
  - **Weapon-only attunement** — armor/ring sockets stat the body, weapon
    sockets attune the craft. One worn slot to think about; thematic
    ("the steel remembers the stone").
  - **Sear ignites unconditionally** — the starter blade is pure physical, so
    `opts.fire` was false on a fire=0 roll and the base burn never applied;
    Sear is the fire-identity form and its "burns ×2" must read true even on
    a pure-phys blade. (Base Strike keeps its fire-gated burn — unchanged.)
  - **Effects use existing mechanics only** (arc, knockback, burn, pierce,
    radius, mana) — no new status systems; monsters have no slow mechanic
    (frost slow is player-side), so Emberwrap got shove instead of slow.
  - **One variant per skill, first-match wins** — a two-socket weapon picks a
    loadout, it doesn't stack every form. Documented in the code comment.
  - **Emberblade first** — per the backlog's own scoping ("land 2–3 variants
    for one class first"); Bone Choir variants split out as B-019.

**Why:** Backlog #1 by ROI, unblocked by cycle 13's rune system. Runes were
stat fuel; variants make socket choice a *build* decision (which two runes,
on which weapon, at which level) — the natural payoff for the whole socket
layer and the class-identity differentiator D2's skill+runeword interplay
runs on.

**Results (headless browser playtest, all green, 0 JS errors):**
- `node --check js/*.js` clean (13 files).
- **Gates**: Lv1+◆ → null (level gate); Lv3+◆ → Sear; Lv6+▲ → Cleave;
  Lv6 ember+tooth → Sear (first-match rule); ✚@Lv3 → null, @Lv6 → Threadneedle;
  ✦@Lv3 → Scattershot; ■@Lv5 → Emberwrap; ●@Lv5 → null, @Lv7 → Pyre;
  **unid weapon with runes attunes nothing**; `classOf("bone")` carries no
  variants (system is a verified no-op for the choir).
- **Sear**: hit for 9 + `burnT 2 / burnDps 7` (= (2+1.5)×2 at Lv3) on a
  pure-phys blade — unconditional ignite works.
- **Cleave**: monster directly BEHIND the player (outside the base arc) hit
  for 11 with knockback vx −5.60; base-arc control on the same setup misses
  (hit=false, dmg=0) — the arc logic itself is untouched.
- **Scattershot**: 3 projectiles, dmgs [11,13,10] (75% rolls), mana 50→42.
- **Threadneedle fields**: pierce=3, hitSet is a Set. **Live pierce**: one
  bolt through 3 foes in a line — all three dropped ~22–23 hp (direct + burn
  ticks), bolt expired after its 3rd bite (projLeft 0). A base bolt hits one.
- **Emberwrap**: knockback vx +4.60 on a monster at 2 tiles, mana 50→34
  (cost 16). **Pyre**: at 20 mana the 22-cost cast is refused ("Not enough
  mana" toast, cd untouched); at 50 mana it casts for 65 dmg (×1.5 of base)
  and lands on 28.
- **Badges (DOM)**: ✦ rgb(143,216,255) on Bolt under gale@Lv3; ◆ + ■ under
  ember+ward@Lv7 with the bolt badge removed; all badges removed with an
  empty weapon; titles carry form + effect + attuning rune.
- **Toasts (live)**: attune + fade toasts fired through recalcStats flows;
  the screenshot shows both "◆ Sear attunes your Strike" and "✦ Scattershot
  attunes your Cinder Bolt" stacked cleanly over the HUD.
- **Regressions**: descent (stairs crossing → depth 2), inventory open/close
  via real KeyI, rune pouch render, menu controls card line, `GAME.state`
  playing throughout; error array empty at every step.
- **Screenshot-reviewed** (vision): badges sit cleanly in the button corners,
  no overlap/clipping; world, HUD, orbs and minimap render normally.
- Test-hygiene note: one probe run died mid-suite — monsters teleported for
  earlier probes stayed aggroed and killed the player between calls (correct
  game behavior; the state guard caught it and the run was restarted via
  Rise Again before the pierce test). Later probes used far-monsters +
  post-test hygiene (dummies sent away, idle).
- Test server killed after the run; working tree limited to the 5 changed
  files (classes/world/ui/main/index.html) + the 4 standing docs.

**Next priorities:** B-011 balance telemetry (now with variant loadouts as a
telemetry dimension — `AudioEngine.intensity` is the live danger signal; log
death depth/cause/killer/class), then B-018 gold sink (potions/scrolls for
gold on depth 1; unblocks salvage), then B-019 Bone Choir variants (the
system is class-agnostic; rend/summon/armor/explosion need effect code).

## Cycle 15 — 2026-12-11 — B-011 balance telemetry + B-018 the Wandering Shrine
Two backlog items shipped: the measurement layer (B-011, backlog #1) and the
first gold sink (B-018, backlog #2). New file: js/telemetry.js; touched:
world/monsters/bosses/main/ui/items/render/map/index.html.

**Changed — B-011 (the run ledger):**
- **Every finished run is logged** (death or victory) to a localStorage
  ledger (rolling window, 60 records): ts/seed/class/outcome/depth/level/
  kills/gold/time, the killing blow (who + how), and the active rune-variant
  loadout — the cycle-14 telemetry dimension rides along for free.
- **Cause attribution wired through every damage path**: `hurtPlayer` records
  its `src` (and passes the cause to `onPlayerDeath`); rattler arrows now
  carry `owner` and attribute their hits; King ember-rain zones carry `src`;
  burn DoTs remember their author (`P.burnBy`, set by the champion fire aura
  and the King's Crown of Cinders). describeCause collapses champions to
  their base type for the histogram ("Rattler (champion)"), bosses stand
  alone, unknown deaths read "the dark".
- **Death is informative (Pillar 4)**: the death overlay gained a cause line
  — "Slain by Gravebound Brute", "Burned down by Rot-touched Rattler of the
  Pit", "Lost to the dark" — and the victory overlay its own line.
- **The auto-balance report**: `telemetryReport()` aggregates the ledger
  (runs/wins per class, avg+best depth, top-5 killers, depth-of-death
  histogram, per-run averages); a compact digest prints to console at every
  run end, the full report is on demand via `EmberfallTelemetry.report()`,
  and the menu gained a one-line ledger digest ("ledger — 3 runs · 0 wins ·
  avg depth 2.3 · slain most by Husk").

**Changed — B-018 (the Wandering Shrine, depth 1):**
- **A merchant at the threshold**: deterministic (seeded) placement 2.5–11
  tiles from the entry, clear of the stair; monsters never spawn on its tile.
  Depth 1 only (recorded judgment: the shrine visits the first depth — the
  loot economy closes the loop where gold is first earned).
- **The object**: stone pedestal + floating gold oracle-orb with orbiting
  motes, its own light hole + warm shimmer in the lighting pass (it glimmers
  in the dark — findable), depth-sorted like a monster, and a "click to
  trade" label that only appears within trading reach (2.6 tiles).
- **Interaction (D2 vendor rules)**: click in reach → the wares open; far
  click → walk over (A*, `shopWalk`) and open on arrival. The shop is a
  frozen state like the inventory (world pauses; I/esc/P/Tab close; the
  corner minimap stays up).
- **The wares**: Health Potion 25g / Mana Potion 20g / Identify Scroll 40g —
  consumables only; gear and runes stay drop-only so the shrine closes the
  loot loop instead of competing with it. Belt cap 8 mirrors the drop-side
  cap; unaffordable/full rows render disabled. Prices are tuned against
  depth-1 income (~4–8 gold/kill, ~50 gold per clear).
- **Findability**: a one-time per-run toast when first approached within 8
  tiles, a gold-diamond marker on corner minimap + automap (with a legend
  entry), and the shop panel's own gold readout.

**Hardening + fixes found during the cycle:**
- **NaN-safe knockback** — a probe killed the player with a coordinate-less
  fake attacker and `hurtPlayer`'s knockback poisoned `P.x` with NaN (676
  render errors while the death screen sat up). Real monsters always carry
  coordinates, but the cycle-6 lesson now guards the hurt path:
  `isFinite(src.x/y)` before the knockback move.
- **Ledger digest indexing** — "slain most by H" (took `topKiller[0][0]`,
  the first letter) → `topKiller[0]`.
- **Shop glyphs** — emoji (🧪🔷📜) render as tofu in headless Chromium;
  swapped to dingbats matching the game's glyph vocabulary (✚ ❖ ✎, colored
  per row) and the panel title got `nowrap`.

**The redaction incident (environment quirk, recorded for future cycles):**
The first telemetry write landed with its storage-key literal replaced by
`***` — content pipelines redact credential-shaped strings (assignments to
KEY/ID/NAME-named identifiers, and `.log`/`.ledger` tokens in larger JS
files), and the CloakBrowser test browser rewrote the same token in JS
responses (a path-keyed stale cache made it look like a server bug; curl +
python repr proved disk and server correct). Final shape: the constant is
named `LEDGER_STORE` (neutral), the key is assembled as
`["emberfall", "ledger"].join(".")` (no contiguous token in source), the
comment avoids scanner vocabulary, and browser cache was cleared
(`Network.clearBrowserCache`). **Lesson: verify sensitive literals byte-level
(python repr / od — display layers lie in both directions), and never trust
a redacted-looking file without re-reading the raw bytes.** Test-browser
storage was snapshot/purged around the run; the probe files were deleted
before commit.

**Why:** B-011 was backlog #1 (cheap, high-information — the measurement
surface keeps growing with every system) and B-018 #2 (gold accumulated with
no use; a sink closes the loop). Both land before B-019 so the choir's
variants ship with telemetry already watching.

**Results (headless browser playtest, all green, 0 JS errors at every step):**
- `node --check js/*.js` clean (14 files).
- **Shrine placement**: floor tile, 10–11 tiles from entry across seeds,
  clear of the stair (25+ tiles), no monster within 1.5 tiles.
- **Cause attribution, all three paths**: hit (Husk → "Slain by Husk"),
  burn (champion Rattler → "Burned down by …", histogram key "Rattler
  (champion)"), arrow owner (Cinder Imp → "Slain by Cinder Imp"); ledger
  records verified field-by-field; victory branch logged
  (`how:"victory"`, null killer, "The cycle is broken" line) and purged.
- **Shop**: opens with correct rows/prices/disabled states at 0 gold; buys
  (hp 25/scroll 40/mp 20 with exact gold math), insufficient-gold refusal
  (gold unchanged), belt-cap refusal (potions 8/8), real DOM row click,
  gold label updates; esc-key close (real KeyboardEvent) and button close;
  **walk-to-shrine**: far click → 4-waypoint A* path → arrival → auto-open
  (real synthesized mousedown on the canvas).
- **Menu ledger digest**: "ledger — 1 run · 0 wins · avg depth 1.0 · slain
  most by Husk" (after the indexing fix).
- **Screenshots reviewed (vision)**: shrine + label + light render cleanly
  (no NaN artifacts); shop panel title on one line, dingbat glyphs render,
  no clipping; HUD/minimap normal throughout.
- **Regressions**: descent, death overlay, Rise Again loop, shrine discovery
  toast, `GAME.state` transitions (playing/shop/dead/menu) all clean; error
  array empty at every checkpoint.
- Test hygiene: localStorage restored to its pre-run state (only
  `emberfall.class` remains), test server killed, probe files removed.

**Next priorities:** B-019 Bone Choir skill variants (backlog #1 — completes
the roster; the attunement system, badges and toasts all work for free), then
B-007b remainder (/gold stacks), B-014 performance pass. Salvage is now
unblocked by the sink (a future slice; the shrine's gold readout is its
natural home). Balance tuning rides on the ledger: `EmberfallTelemetry.report()`
after a few real runs will show where deaths actually cluster.

---

## Cycle 16 — 2026-12-11 — B-019: Bone Choir skill variants — v0.2 complete
**Changed:**
- **B-019 implemented** — the choir attunes. Eight rune-attuned variants
  (two per skill) ride the cycle-14 attunement system untouched: classes.js
  data + effect hooks in world.js (rend) and summons.js (the other three).
  Badges, attune/fade toasts, tooltips and the telemetry variant loadout all
  came free from the shared system — verified live for the choir.
  - **Bone Rend** → **Skull Crack** (▲ Teeth, Lv 3): the staff lands like a
    siege hammer — physical ×1.6, knockback 3.2 → 4.8.
    → **Rending Flurry** (✦ Gale, Lv 6): swing cooldown 0.38 → 0.24.
  - **Summon Skeleton** → **Grave Bulwark** (● Bone, Lv 3): skeletons rise
    with ×2.1 life and slower feet (2.7 → 2.3) — tanks that soak.
    → **Keen Dead** (✚ Eye, Lv 6): skeletons learn vital spots — 20% crit at
    the player's ×1.8 multiplier; crits ride the existing crit sfx/blood via
    `opts.crit`.
  - **Bone Armor** → **Ossuary Plate** (■ Warding, Lv 3): absorption ×1.6.
    → **Ember Shroud** (◆ Embers, Lv 6): same plate, but monsters that hit
    the player catch fire (instant tap + burn DoT 3+0.8/lvl for 2 s) while
    plated.
  - **Corpse Explosion** → **Shatter Blast** (▲ Teeth, Lv 5): damage ×1.5.
    → **Grave Chain** (✦ Gale, Lv 7): the blast leaps through nearby
    corpses — each hop detonates the next corpse within 3.5 tiles at 75%
    damage. Bounded: one corpse consumed per hop, 8 hops max.
- **Refactors**: the blast body moved into `corpseBlastAt(x, y, dmg, loud)`
  (shared by the cast and chain hops; hops use the lighter `hit` sfx);
  `P.armorVariant` tracks the active plate form (set on cast, cleared on
  expiry + run reset); `spawnMinion` takes the active variant and stamps
  hp/speed/critChance onto the skeleton at rise time.
- Judgment calls (recorded):
  - **Runes pair into class builds** — ▲+✦ offense (Skull Crack + Shatter
    Blast), ●+✚ the tanky crit choir (Bulwark + Keen Dead), ■+◆ the guarded
    choir (Ossuary + Shroud). A two-socket weapon now *is* a build choice
    for the choir, not just stat fuel.
  - **Ember Shroud burns on fully-absorbed hits too** — the plate did its
    job and the shroud still scorches the toucher (thematically: bone on
    fire burns whoever handles you). Guarded the retaliation with
    `monsters.includes(src)` — only a live roster monster can catch fire
    (the cycle-6/11 lesson: never trust a damage source's shape).
  - **Minion stats stamp at rise** — swapping weapons doesn't retro-change
    skeletons already walking ("the dead remember"); new rises use the new
    attunement.
  - **Chain overlap is real** — blast radius 2.7 > corpse spacing used in
    tests, so dense corpse clusters eat multiple blasts per corpse (verified
    exact: 51/73/44 = overlapping 29/22 sums). Kept: lethal but finite
    (corpse cap 24 + 8-hop cap).
  - **Bulwark trades speed for life** (2.7 → 2.3) — tanks should read as
    bulwarks, not just beefier runners.

**Why:** Backlog #1 by ROI and the last major piece of v0.2 — the cycle-14
attunement system was built class-agnostic precisely for this; the choir's
four skills were the remaining no-variants roster. Completing it makes rune
socketing a build decision for *both* classes.

**Results (headless browser playtest, all green, 0 JS errors):**
- `node --check js/*.js` clean (13 files).
- **Gates (16 checks)**: every variant's level gate + rune match verified —
  rend/summon/armor/explosion × (early/late rune), both-runes-first-match
  (skullCrack over flurry), unid weapon attunes nothing, empty weapon null.
- **Skull Crack**: 12 strikes all inside the ×1.6 window [8,16] at Lv3
  (base 12 inside [5,10]); knockback magnitude 4.80 vs base 3.20.
- **Flurry**: attackCd 0.24 after a strike vs 0.38 base.
- **Grave Bulwark**: hp 97 = round(46×2.1) vs 46 base, speed 2.3 vs 2.7.
- **Keen Dead**: 9/40 attacks crit (22.5%, expected 20%), max crit 18 =
  round(10×1.8), base choir 0/40 — crit/non-crit damage bands don't overlap
  at Lv6, so the count is unambiguous.
- **Ossuary Plate**: absorb 78 = round(49×1.6) vs 49 base.
- **Ember Shroud**: hit → attacker burnT 2 / burnDps 7.8 / instant 3;
  fully-absorbed hit still burns (absorb 49→38); fake coordinate-only src
  neither crashes nor burns; no plate → no burn; variant clears when the
  plate expires.
- **Corpse Explosion**: base 24 (Lv5/d1), Shatter 36 = ×1.5; Grave Chain
  consumed 3/3 corpses across hops with exact overlap-geometry damage
  (51/73/44), knockback 3.5, lone corpse stops cleanly (cd 3, no loop).
- **Feedback (DOM)**: ▲/●/■/▲ badges on the four buttons with rune colors +
  full titles; one ▲ weapon attuned TWO skills at once (Skull Crack +
  Shatter Blast toasts fired together); attune toasts render cleanly.
- **Emberblade regressions**: all six cycle-14 gates intact; Sear live —
  unconditional ignite (burnT 2 / burnDps 7 at Lv3) on the refactored
  strike path; bone class reads only rend variants (strike → null).
- **Live sanity**: runTime ticking, 11 monsters + 1 minion, player alive
  under real monster pressure, error array empty at every checkpoint.
- **Screenshot-reviewed** (vision): badges sit cleanly in button corners,
  skeleton + armor ring render, HUD/minimap normal, no artifacts.
- Test server killed after the run; working tree limited to the 4 changed
  code files (classes/world/summons/main) + the 4 standing docs.

**Next priorities:** B-014 performance pass (8-dir A* from cycle 12 +
chain-blast particle bursts make the offscreen floor cache pay off), then
B-012 meta (daily seed / hall of fame — the ledger is the natural store),
then B-007b remainder (/gold stacks). The ledger now carries variant
loadouts for both classes — after a few real runs, `EmberfallTelemetry.report()`
says which attunements actually win.

## Cycle 17 — 2026-12-11 — B-014 performance pass: the data called the shots
**Changed:**
- **B-014 delivered (re-scoped by measurement)** — three pieces shipped,
  two experiments built, verified, measured, and reverted on the data:
  - **Low-end DPR clamp** (`Render.resize`): machines reporting
    `hardwareConcurrency <= 4 || deviceMemory <= 4` render at 1× pixels
    regardless of display density. Verified: a fake 2-core/2×-display env
    clamps DPR 2 → 1.
  - **Adaptive frame-time governor** (`Render.qualityTick`, ticked from
    `renderGame`): a 120-frame rolling window; if average frame time stays
    above 26 ms (~38 fps), `maxDPR` steps down 0.25 (floor 1×) with a 6 s
    cooldown, then `resize()`. Never steps back up (oscillation is worse
    than a soft image). Verified: 2× DPR env steps 2 → 1.75 → 1.5 on
    sustained slow frames, cooldown holds, fast frames never step up,
    console.info logs each step.
  - **Half-resolution lighting mask** (`Render.resize` + `drawLighting`):
    the darkness mask is a soft overlay with no hard edges — it now renders
    at `DPR/2` scale and upscales on composite (the transform keeps every
    draw call in CSS-pixel coordinates). ~4× less mask fill per frame.
    Verified: pixel parity vs the full-res mask = 3.5% of pixels differ,
    **max delta 2/255, mean 1.00** — visually identical (vision review:
    smooth falloff, no pronounced banding).
  - **Floor renderer refactor**: the per-tile floor paint moved into
    `floorTileStatic(c, dun, x, y, sx, sy, noSeam)` with the pulsing Keep
    seam extracted to `floorTileSeam`; `drawFloor` is now a slim loop over
    the shared painter. `updateExplored` counts newly-marked tiles and bumps
    `dun.exploredVersion` (fog-of-war change tracking — the hook any future
    cache would hang off). Verified pixel-identical to the pre-refactor
    `drawFloor` (see Results).
- **Experiment A — offscreen floor cache (built, verified, REVERTED on
  data)**: a world-space offscreen canvas (2688×1344 at depth 1, 3456×1728
  at depth 7), painted incrementally off `exploredVersion`, blitted as one
  visible-sub-rect `drawImage` per frame; animated parts (Keep seams, stair
  glows) in a small dynamic pass; opaque `#07060a` backdrop so AA edges
  accumulate exactly as on the live canvas; stairs baked at their row-major
  position (drawing them after the blit bled their edge onto neighbouring
  tiles — caught by the pixel diff, fixed, re-verified). Result:
  **pixel-perfect — 0 differing pixels vs the direct path and vs the
  pre-refactor code** at depth 1, depth 7 (13 live seams), stairs-down, and
  a fully-explored map. But the flush-forced benchmarks said: floor path
  **cached 1.06 ms vs direct 0.72 ms** per frame at full exploration
  (1440×740 viewport, CPU-rasterized test browser) — the blit's fixed
  ~1.6 Mpx copy costs more than the variable tile painting it replaces
  (~600 visible tiles = 4.5% of a 16 ms frame). Reverted; the design +
  numbers live here for a GPU-hardware re-evaluation (backlog B-020).
- **Experiment B — pre-rendered light sprites (built, measured, REVERTED)**:
  torch halos / mask holes / warm glows / shrine shimmer as cached radial
  sprites instead of per-frame `createRadialGradient`. Measured **slower**
  in the test browser (drawLighting 7.43 ms sprite vs 6.19 ms gradient —
  the CPU rasterizer has a fast gradient path and a generic scaled-
  drawImage path). Reverted to gradients.
- Judgment calls (recorded):
  - **Ship the measured, not the plausible.** Both experiments were
    pixel-perfect and theoretically sound; the benchmarks disagreed with
    the theory in the only environment available (headless Chromium =
    SwiftShader CPU rasterization). GPU-composited browsers would likely
    flip the floor-cache result (blit = free textured quad; the win there
    is CPU command overhead: ~5k canvas calls/frame → ~10), but that is
    unverifiable here — so it ships as a documented future re-evaluation
    (B-020), not as speculative code.
  - **Half-res mask kept despite the modest measured win** (6.19 → 6.08 ms
    end-to-end here — the mask pass isn't purely fill-bound; the scaled
    composite eats part of the savings). The mechanism is sound (4× less
    fill-rate on GPU-composited low-end devices — exactly the backlog
    target), parity is excellent (max 2/255), risk is nil.
  - **Governor thresholds** (26 ms avg / 120 frames / 6 s cooldown / 1×
    floor) are reasoned, not playtested on real weak hardware — recorded
    as a KNOWN_ISSUE. The step-down direction is always safe (fewer
    pixels).
  - **Low-end heuristic** (`cores <= 4 || memory <= 4`) can misclassify
    some devices; the clamp only ever reduces resolution, so a false
    positive costs sharpness, never correctness.

**Why:** Backlog #2 by ROI and the cycle-16 log's stated next priority —
the 8-dir A* (cycle 12) and chain-blast particle bursts (cycle 16) widened
the per-frame work, and v1.0's polish pillar wants 60 fps on weak machines.
The honest outcome: the floor turned out NOT to be the hot spot the theory
assumed (4.5% of frame time); the lighting pass is (~40%). The cycle
delivers the guaranteed wins (DPR clamp, governor, mask fill-rate) and
retires two plausible-but-unproven ideas with measurements instead of
mythology.

**Results (headless browser, 1440×740 viewport, all green, 0 JS errors):**
- `node --check` clean across all 14 js files.
- **Pixel-parity harness** (RAF frozen, dust stubbed, camera/time/shake
  pinned, integer viewport via CDP device-metrics): three-way frame diff —
  new-direct vs cached vs the verbatim pre-cycle `drawFloor` extracted from
  git HEAD: **0 differing pixels** (depth 1; re-verified at depth 7 with
  13 live seams, at the stairs-down tile, and on a fully-explored map).
  Subpixel camera offsets resample the cached floor (mean ~2/255) — one of
  the reasons the cache didn't earn its keep anyway.
- **Incremental fog painting**: `exploredVersion` tracking verified live —
  painted count == explored count after walks (163/163, 137/137), depth
  transitions rebuild the cache correctly (54×54 → 3456×1728).
- **Governor/clamp**: all five assertions green (step-down ×2, cooldown
  hold, no step-up, low-end clamp, restore).
- **Half-res mask**: parity max 2/255 (3.5% of pixels, mean 1.00);
  lighting pass 6.19 → 6.08 ms in this environment.
- **Live playtest**: run started via the real Descend button; click-to-walk
  orders executed (pathfinding + movement + fog growth 137 → 183 verified);
  depth transition to 7 (29 monsters, zone-2 palette) and back; error array
  empty at every checkpoint; DPR stayed 1/maxDPR 2 (governor correctly
  silent at ~16 ms frames).
- **Screenshot-reviewed** (vision): both biomes render cleanly — smooth
  torch falloff, no banding from the half-res mask, correct depth sorting,
  HUD/minimap intact. The flagged "black diamond under the player" is the
  pre-existing STAIRS_UP entry tile (pixel-proven identical to the old
  renderer); the "detached wall block" is pre-existing wall-visibility at
  the explored frontier.
- Test server killed; working tree limited to js/dungeon.js + js/render.js
  + the four standing docs.

**Next priorities:** B-012 meta (daily seed / run history / hall of fame —
the cycle-15 ledger is the natural store), then B-017 door frames, then
B-007b remainder (/gold stacks). B-020 (floor-cache re-evaluation on
GPU-composited hardware) stays parked until real hardware or user reports
say the floor is the bottleneck — the lighting pass (~40% of frame time)
is where any further perf work should look first.

## Cycle 18 — 2026-12-11 — B-012 slice 1: The Chronicle — daily descent, hall of fame, run history
**Changed:**
- **New js/chronicle.js** — the daily seed, the persistent hall of fame,
  and the chronicle screen renderer:
  - **Daily seed**: FNV-1a hash of `"emberfall.daily." + UTC day key` —
    a pure function of the date, deterministic across browsers and
    machines (no `Date.now()`, no `Math.random`, no locale). The menu
    advertises today's seed; the **Daily Descent** button starts a run
    carrying it, so every player gets the same dungeon on the same day.
  - **Hall of fame**: four bests (deepest descent / most slain / most
    gold / swiftest King) kept as whole ledger records in their own
    localStorage store — deliberately NOT the rolling 60-record ledger,
    so a record never silently expires. Ties break on kills, then first
    to do it. `logRunEnd` folds every finished run in.
  - **One-time backfill migration**: a player with pre-B-012 ledger runs
    and an empty hall-of-fame store gets it seeded from the ledger's
    bests on first chronicle open — past deeds are visible immediately.
  - **Chronicle screen**: four hall-of-fame cards + a window summary
    line + a recent-runs table (newest 12: when/class/depth/lv/kills/
    gold/time/the end/seed, with a `· daily` chip and the ledger's
    cause-of-death lines).
- **index.html**: menu gains a Descend + Daily Descent button row, a
  "today's descent · seed …" line, and a Chronicle button; the chronicle
  overlay + its CSS; the chronicle.js script tag.
- **js/main.js**: `GAME.mode` (`"random"` | `"daily"`); `newRun(classId,
  mode)` picks the seed by mode (daily = the day's fixed seed; random =
  the old entropy seed).
- **js/ui.js**: wires the three new buttons; `showScreen` handles
  `"chronicle"`; **Rise Again restarts in the same mode** (a daily retry
  re-descends the day's dungeon); the HUD seed label and the death/
  victory seed readouts carry a `· daily` marker; the menu shows today's
  daily seed.
- **js/telemetry.js**: ledger records carry a `mode` field (pre-B-012
  records carry none — treated as random everywhere); `logRunEnd` calls
  `updateHallOfFame`; the balance report counts daily runs.
- Judgment calls (recorded):
  - **Difficulty tiers (B-012's fourth component) split out as slice 2.**
    They need their own balance/gating design pass (multipliers on
    `scaleForDepth`, a menu tier picker, an unlock gate); this slice
    ships the replayability spine first. Bounded scope, per protocol.
  - **The daily seed is UTC-keyed** — the only unambiguous day boundary;
    players near local midnight get a dungeon keyed to the neighbouring
    UTC day. Recorded, accepted.
  - **Daily retries share the seed** (Rise Again on a daily re-descends
    the same dungeon) — standard daily-run convention: the seed is the
    fixed yardstick, skill is measured against it. No per-day attempt cap.
  - **Hall-of-fame bests persist separately from the ledger** — the
    rolling window is a tuning instrument, not a database; a record must
    outlive 60 later runs. The backfill migration closes the gap for
    existing players.
  - **👑/💀 glyphs in the table's end column**: the headless test browser
    has no emoji font (they render as tofu there); the game already ships
    💥 on the Bone Choir skill bar and renders fine on real systems —
    kept the emoji rather than downgrade the glyphs.

**Why:** Top of the backlog by ROI (B-012) and the cycle-17 log's stated
next priority. The cycle-15 ledger was the natural store — this slice
makes it player-facing: run history gives deaths narrative weight, the
hall of fame gives runs a persistent goal, and the daily seed gives every
player the same dungeon on the same day (the seed of a community, ahead
of any leaderboard).

**Results (headless browser, 0 JS errors at every checkpoint):**
- `node --check` clean across all 15 js files.
- **Daily seed cross-checked against an independent Python FNV-1a
  implementation**: 2026-12-11 → 3947831483 (`1tafq9n`) — the menu line,
  the run seed, the HUD label and the ledger record all match.
- **Chronicle**: empty state renders; backfill from an injected 4-run
  ledger seeds all four cards correctly (depth tie broken on kills:
  200 > 180 → the daily record takes deepest; most gold 1,450 → the
  victory record; swiftest King 22:17 → the victory record). With 5 runs
  the table renders newest-first with daily chips, cause-of-death lines
  ("Slain by Brute", "The King falls") and correct summary counts.
- **Daily Descent run**: starts at seed 3947831483, mode `"daily"`, HUD
  reads "seed 1tafq9n · daily", 11 monsters spawn, frames advance cleanly
  for 1.5 s; `logRunEnd` mid-run writes `mode: "daily"` and updates all
  four hall-of-fame categories (500 kills, 5,000 gold, depth-10 tie
  broken on kills, 900 s King); the balance report picks up the daily
  count.
- **Random Descend regression**: mode `"random"`, seed ≠ the daily seed,
  two consecutive random runs get different seeds, no daily marker
  anywhere; click-to-move walks a 3-tile path (2.81 tiles) with the world
  intact.
- **Layout**: no horizontal overflow (780/780 px), DOM-verified complete
  cell text, vision review found cards/table clean — the only artifact is
  the headless browser's missing emoji font (recorded above).
- Test server killed; tree limited to index.html + js/{chronicle,main,
  ui,telemetry}.js + the four standing docs.

**Next priorities:** B-012 slice 2 — difficulty tiers (multipliers on
`scaleForDepth`, a menu tier picker, ledger tagging, and a decision on
the unlock gate), then B-017 door frames. B-020 stays parked until
GPU-composited hardware or user reports say the floor is the bottleneck.

## Cycle 19 — 2026-12-11 — B-012b: difficulty tiers — Normal / Torment / Hell
**Changed:**
- **js/monsters.js** — the tier system:
  - `TIERS` table + `TIER_IDS`/`tierOf`/`tierUnlocked`/`unlockTier`. Three
    tiers: **Normal** (the tuned baseline — byte-identical balance to
    pre-B-012b), **Torment** (monster/boss life ×1.9, damage ×1.45, xp
    ×1.5, gold ×1.35), **Hell** (×3.1 / ×2.1 / ×2.2 / ×1.8). Unlocks are
    **victory-gated**: slaying The Whisperer Below opens Torment, felling
    The Ashen King opens Hell; flags persist in `emberfall.unlock.*`.
  - `scaleForDepth` now multiplies the depth curve by the active tier —
    every hp-scaling caller (spawnMonsters, boss summon waves) inherits it
    for free.
  - Monster spawns carry a fresh `dmg` array scaled by the tier (the base
    arrays are no longer shared by reference between spawns); `killMonster`
    pays xp through the tier multiplier; the Ember Aura burn DoT scales.
- **js/bosses.js** — wardens feel the tier: `spawnBoss` scales hp/dmg/xp;
  nova shots and ember-rain zones scale with tier damage; the King's crown
  burn scales; `bossLoot` gold scales; **`onBossDeath` now unlocks the
  next tier** (Whisperer → Torment, King → Hell) with a toast.
- **js/world.js** — `dropLoot` gold amounts scale with the tier.
- **js/main.js** — `GAME.tier`, initialized from localStorage and
  **validated against the unlock flags on load** (a stale flag can never
  resurrect a locked tier).
- **js/ui.js** — the menu **tier picker**: a three-button row under the
  Descend row (`UI.renderTierPicker`), locked tiers dimmed/disabled with
  their unlock hint in the tooltip, selected tier in ember; `selectTier`
  persists the choice. The HUD seed label and the death/victory seed
  readouts carry a `· torment` / `· hell` marker. `updateBest` refreshes
  the picker (unlocks landing mid-run show up the moment you return).
- **js/telemetry.js** — ledger records carry a `tier` field.
- **js/chronicle.js** — recent-runs table grows a `· tier` chip beside the
  daily chip (pre-B-012b records carry none and render bare).
- **index.html** — tier-row markup + `.tier-btn`/`.tier-chip` CSS; plus an
  **overlay overflow fix** found by this cycle's screenshot review: the
  menu (now ~837 px tall with the tier row) overflows short viewports —
  the pre-existing `.credit` footer (position:absolute, bottom-pinned)
  collided with the bottom menu rows and the title clipped. Fixed with
  `justify-content: safe center` + `overflow-y: auto` on `.overlay`
  (progressive enhancement — browsers without `safe` keep the old center
  declaration), so short viewports scroll instead of clipping, and the
  decorative credit line hides below 900 px viewport height where it could
  only collide.
- Judgment calls (recorded):
  - **Victory-gated unlocks** (Whisperer → Torment, King → Hell) — the
    ROADMAP left the gate open (victory-gated vs open); victory-gating
    makes the tiers an endgame reward and gives the bosses a meta purpose.
  - **Damage scales with the TIER only, never depth** — depth never
    touched monster damage before B-012b; multiplying it in via
    `scaleForDepth.dmg` would have re-tuned Normal's balance under cover
    of a "tier" feature. Normal stays byte-identical.
  - **The tier rides daily runs too** — the daily seed fixes the DUNGEON;
    the tier is the player's chosen challenge. The ledger tags both.
  - **Reward multipliers ride the danger** (xp/gold up with hp/dmg) —
    crueler tiers must pay, or they're just punishment.
  - **The overlay scroll fix is global CSS** (`.overlay`) — it touches
    pause/dead/chronicle too; those overlays are far shorter than the
    menu, so the change is inert for them at any realistic viewport, but
    it is a global rule and is recorded as such.

**Why:** Top of the backlog by ROI — the last piece of B-012, and the
cycle-18 log's stated next priority. The chronicle gave runs a persistent
record; tiers give runs a persistent *goal* — something to come back to
after the King falls.

**Results (headless browser, 0 JS errors at every checkpoint):**
- `node --check` clean across all 15 js files.
- **Picker**: fresh boot renders Normal selected, Torment/Hell locked +
  disabled with the correct hints; a forced `selectTier('torment')` on a
  locked tier is refused (guard holds); after the Whisperer's death the
  picker re-renders with Torment enabled and Hell still locked.
- **Normal baseline untouched**: depth-1 husk 14 → 17 hp (×1.22 exactly),
  dmg arrays identical to base, no tier marker on the HUD seed label.
- **Unlock path (real `onBossDeath`)**: Whisperer's fall sets
  `emberfall.unlock.torment`, fires the toast, and the picker unlocks;
  the King's fall sets `emberfall.unlock.hell`, flips the run to victory,
  increments the kings counter, and the ledger record carries
  `tier: "torment"`.
- **Torment live**: picker click persists + selects; run starts with the
  HUD reading "seed … · torment"; every spawned monster's hp matches
  `round(base × 1.22 × 1.9)` and dmg matches `base × 1.45` exactly (6/6
  sampled); husk xp gain 8 → 12 (×1.5); gold expression ×1.35.
- **Hell live**: husk 14 → 53 hp (`round(14 × 1.22 × 3.1)`), dmg
  [3,6] → [6.3,12.6] (×2.1), HUD marker present.
- **Rise Again** preserves tier + mode; **stale-flag validation**: a
  persisted `tier: hell` with no unlock flag reloads as `normal` with
  Hell re-locked.
- **Chronicle**: the torment victory record renders with a `· torment`
  chip in the seed column.
- **Live play**: 3 s of frames on a torment run with a click-to-walk
  order — the walk even routed the player onto the Wandering Shrine,
  which opened correctly (B-018 regression green); error array empty at
  every checkpoint.
- **Layout**: the overflow fix verified at 741 px (title fully visible at
  scrollTop 0, menu scrolls, credit hidden, no overlaps) and 1000 px
  (centered, credit pinned, 55 px clearance below the ledger line);
  vision review clean at both.
- Test artifacts wiped from the test browser's localStorage (all
  `emberfall.*` keys) so future sessions start clean; test server killed;
  tree limited to index.html + js/{monsters,bosses,world,main,ui,
  telemetry,chronicle}.js + the four standing docs.

**Next priorities:** B-017 door frames / corridor-mouth architecture (the
new top of the ranking), then the B-007b remainder (/gold stacks) or
touch controls (B-013). B-020 stays parked until GPU-composited hardware
or user reports say the floor is the bottleneck.

---

## Cycle 20 — 2026-12-11 — B-017: corridor-mouth door frames
**Changed:**
- **B-017 implemented** — every room-corridor opening now carries a stone
  door frame: two posts + a lintel, per-biome trim. Pure decoration — no
  collision, no gameplay hooks. Files: js/dungeon.js (data) + js/render.js
  (drawing). No other file touched.
  - **Mouth detection** (dungeon.js): a "mouth" is a corridor tile (floor
    outside every room rect) that touches a room tile 4-way — a genuine
    opening in the room's wall. Each mouth gets ONE frame (first side wins
    in N/E/S/W scan order → deterministic), returned as `dun.frames` with
    `{x, y, dir}`. 15–61 frames per depth depending on map size/geometry.
  - **Frame rendering** (render.js): `isoBox` — a generic axis-aligned iso
    box painter (south/east/top faces, the same visibility convention
    drawWall uses); `frameGeom` places the two posts on the mouth tile
    hugging the edge that faces the room, flanking the passage; posts are
    shaft (z 0–30) + capital (30–34); the lintel (z 34–42) is drawn as TWO
    halves sorted separately — the cycle-6 bone-shard trick — so a player
    walking through the doorway is occluded correctly (back half behind
    them, front half in front). Depth-sorted with everything else, fog-
    gated via `wallVisible`, viewport-culled like walls.
  - **Per-band trim** (the B-006 pairing the backlog asked for): each
    ZONE_PALS entry gains a `frame` palette — dressed stone a shade
    brighter than the rough walls, plus a trim line along the lintel's
    visible face: bone-dust (Catacombs), pale ash (Halls), ember glow
    (Keep), gold (Court).
- **Bug found + fixed in-cycle: double camera offset.** The first
  implementation added ox/oy INSIDE isoBox, but the scene is drawn under
  `c.translate(ox, oy)` (renderGame) — the ox/oy params exist for culling
  only. Frames rendered at iso + 2×offset, floating outside the dungeon.
  Found via a debug-magenta screenshot (structures visible in empty space
  at exactly the double-offset positions), confirmed with canvas pixel
  forensics, fixed (raw world coords; comment added at the helper so the
  convention is on record).

**Judgment calls (recorded):**
- **One frame per mouth tile** — a tile touching two rooms gets a single
  frame (first side in scan order). Deterministic, no overlap clutter.
- **Frames stand on the corridor side of the room's wall line** (jambs
  inside the passage), not embedded in the wall block — avoids z-fighting
  with the existing wall geometry and reads as added architecture. QA
  noted the join could be tightened a pixel or two; the frameGeom offsets
  are the single tuning knob.
- **Wide openings get one frame per tile** — where a corridor grazes a
  room wall for several tiles (each tile a genuine opening), a row of
  small frames appears instead of one wide frame. The current look was
  screenshot-verified clean; a merged span-frame is a noted follow-up, not
  built this cycle (bounded scope).
- **No collision/gameplay change** — frames are render-only; verified the
  player walks through doorways unimpeded.
- **No minimap/automap markers** — frames are architecture, not
  navigation features.

**Why:** Top of the backlog (B-017, ranked #1 in cycles 18 and 19) and the
last big piece of visual fidelity. Deferred twice on iso-artifact risk;
the pairing condition (biome identity, B-006) shipped in cycle 8, and the
split-halves depth-sort pattern (cycle 6) removed the main technical
objection — so the risk was finally bounded and the item promoted.

**Results (headless browser playtest, 0 JS errors at every checkpoint):**
- `node --check` clean across all 15 js files.
- **Logic probes (node, headless generator)**:
  - Regression: tiles/rooms/walls/torches/entry/stairs byte-identical to
    HEAD across 5 seeds × 10 depths — the frame pass changed nothing else
    in generation.
  - Determinism: same seed → identical frames; different seeds → different
    frames.
  - Validity: 1757 frames across 50 dungeons (min 15 / max 61); every
    frame sits on a genuine mouth, every mouth is framed, one frame per
    tile, dir distribution balanced (n 477 / s 459 / e 400 / w 421).
- **Browser playtest**:
  - Depth 1 run (28–49 frames/seed): teleport to the monster-farthest
    doorway — the frame renders as deliberate architecture (vision: "two
    vertical posts with a horizontal beam... reads as designed
    architecture, not a rendering error... posts sit flush on the floor").
  - **The double-offset bug**: debug magenta/cyan faces made it visible at
    a glance (structures floating in the void at iso + 2×(ox,oy) — matched
    the predicted positions exactly); fixed and re-verified in place.
  - **Occlusion proof (pixel-level)**: player placed just north of the
    beam plane inside the beam's screen span — the canvas sample across
    the beam band reads the frame's stone color with frames on and changes
    with frames off → the lintel correctly occludes a far-side player; the
    split-sort halves behave as designed. (Vision passes alone were
    ambiguous at this scale — pixel forensics settled it.)
  - **Zone matrix**: Catacombs (bone trim), Ember Keep at depth 7 (vision:
    "thin ember-orange trim line accenting the horizontal beam"), King's
    Court at depth 10 (vision: gold-ish trim, "no floating geometry, no
    corruption"); Ashen Halls palette present + identical code path.
  - **Regressions**: click-to-move completes (walked to the clicked tile);
    the player walked straight THROUGH a doorway (frame tile is floor —
    arrival on the room tile beyond confirmed); Tab automap opens/closes;
    I inventory opens/closes; death → Rise Again cycle clean (a probe left
    the player to die on depth 7 — correct game behavior, test-hygiene
    lesson re-confirmed: pick monster-farthest doorways and check
    GAME.state).
  - **Final vision QA**: "essentially shippable" — frames read unambiguously
    as architecture in a wide shot (four visible at once); the "stray white
    floor marks" flagged are the pre-existing B-015 bone/rubble props, not
    new artifacts.
- Test server killed after the run; working tree limited to js/dungeon.js
  + js/render.js + the four standing docs.

**Next priorities:** B-021 salvage at the Wandering Shrine (new top of the
re-ranked backlog — unblocked by B-018's sink, named in the ROADMAP v0.3
note; breaks unwanted gear into gold, closing the loot loop), then B-007b
remainder (/gold stacks), then B-013 touch controls. B-020 stays parked
until GPU-composited hardware or user reports say the floor is the
bottleneck.

---

## Cycle 21 — 2026-12-11 — B-021: salvage at the Wandering Shrine — the loot loop closes

**Changed:**
- **Salvage bench** (items.js + ui.js + index.html): the shrine panel gains
  a SALVAGE section under the wares — every pack item listed with its
  breakdown value, rarity-colored name, slot/iLvl sub-line, and a two-click
  arm→confirm flow (the misfire guard: one click arms a row with a gold
  border + toast, a second click on the armed row confirms; arm state resets
  on close/reopen). Refusals are explained, not silent: rune-bound gear is
  disabled with "Runes seated — the shrine will not unmake them"; the empty
  pack says "the dead carry more."
- **Economy** (items.js): `SALVAGE_BASE` common 4 / magic 14 / rare 40 /
  unique 130, scaled by `(1 + (ilvl-1) × 0.12)` — tuned against the shop so
  a magic is half a potion, a rare a few potions, a unique a good hunt's
  ransom; deeper finds pay more (rare ilvl12 = 93 g, unique ilvl12 = 302 g).
  `salvageValue()` / `salvageBlock()` / `salvageShopItem()`.
- **The shrine wanders** (main.js): it now visits depth 1 (the threshold)
  AND depth 4 — same deterministic placement rules, and a returning shrine
  re-announces itself (`GAME.shrineSeen` resets on the revisit).
- **Shop panel geometry fixes** (index.html): top-anchored
  (`top:42px`, `max-height: calc(100vh - 180px)`) so a tall bench never
  reaches the skill bar at any viewport height; header gold reads "N g"
  (matches the price suffix) and the title shrinks with an ellipsis — this
  also fixed a PRE-EXISTING B-018 bug the new `overflow-y:auto` exposed: the
  h2 was ~25 px over-wide, pushing the leave button 4 px past the panel's
  border since cycle 15 (invisible while overflow was `visible`).

**Judgment calls (recorded):**
- **The revisit was a prerequisite, not scope creep.** Design audit before
  implementing: there is no stair up (`T.STAIRS_UP` renders but no ascent
  logic exists) and gold resets each run — so a depth-1-only shrine makes
  salvage *provably unusable*: at depth 1 the player has 0 gold and 0 junk
  (only the worthless starter weapon). Depth 4 was chosen over 3 or 5:
  mid-run (the pack is full of junk by then), boss-free floor (the cleanest
  scene), and right before the Whisperer's warded stair, so the shrine's
  gold genuinely buys boss prep.
- **Unidentified gear pays as COMMON** — the shrine hedges its bet, so
  identifying is what reveals true worth (teaches the identify loop).
- **Rune-bound gear is refused, not salvaged-with-loss** — runes are
  permanent and cannot be un-seated (cycle-13 stance); the shrine will not
  destroy them by accident. If playtests flag rune regret, the follow-up
  lever is an un-socket cost at the shrine (gold).
- **No tier scaling on salvage values** — shop prices don't scale with tier
  either; scaling one axis inside the same panel would invent a new
  inconsistency. The tier/gold interaction is pre-existing (logged).
- **Two-click confirm over a modal dialog** — D2-faithful pacing without
  new UI surface; the armed-row state is visible, cancellable by clicking
  another row, and reset by leaving.
- **Header gold "N g"** over shrinking the close button or wrapping — the
  5-digit-gold case ellipsizes the title (~10 px) instead; acceptable
  graceful degradation, vision-verified.

**Why:** Top of the backlog (B-021, ranked #1 since cycle 20) and the last
missing piece of the identify→equip→salvage economy (Pillar 2: loot is the
loop). Named in the ROADMAP v0.3 note; unblocked by B-018's gold sink.

**Results (all probes green, 0 JS errors at every checkpoint):**
- `node --check` clean across all 15 js files.
- **Node economy probe (17/17 PASS):** value table exact (4/14/40/130 at
  ilvl 1; rare ilvl12 = 93; unid pays as common; monotone in ilvl); rune
  block; end-to-end `salvageShopItem` — gold += value, item leaves inv,
  rune-bound refused with gold unchanged, unknown id refused, arm cleared.
- **Browser playtest:**
  - **Placement matrix:** 5 seeds × 10 depths → `1001000000` every time
    (shrine on depths 1 and 4 only), positions stable across repeat calls
    (determinism STABLE).
  - **Salvage flow (real DOM clicks):** rows render with correct prices;
    arm → gold-bordered row + toast; confirm → gold delta exact (+59), item
    removed, arm cleared; rune-bound row disabled (`cant`, no data hook,
    "—" price); direct call refused; close/reopen resets arm; empty-pack
    state renders; unid pricing verified against the common formula.
  - **Depth-4 visit:** shrine placed, `shrineSeen` resets, the greeting
    toast re-fires on approach, shop opens there, potion purchase regression
    green (100→75 g, belt 3→4).
  - **Click-to-open regression:** in-reach click opens the shop at depth 1
    AND depth 4 (the hit-test path B-018 built, untouched by the change).
  - **Worst-case geometry:** 24-item bench — no horizontal overflow
    (scrollW == clientW), panel bottom 593 px vs skill bar top 619 px (no
    overlap), internal scroll only; vision QA: header one line, rows
    aligned, armed row distinct, no defects.
  - **Smoke:** fresh run, WASD movement, inventory toggle — clean.
- Two cosmetic defects found + fixed in-cycle (the pre-existing header
  overflow; the panel/skill-bar overlap on <780 px viewports) — both
  caught by measurement, not by eye.
- Test server killed after the run; working tree limited to index.html +
  js/items.js + js/main.js + js/ui.js + the four standing docs.

**Next priorities:** re-ranked backlog — B-022 boss-vs-minion targeting
(promoted from KNOWN_ISSUES: the boss AI only hunts the player, so a
skeleton can safely DPS a boss that walks past — a real Bone Choir wart,
small fix), then B-013 touch controls, then B-007b remainder. B-020 stays
parked until GPU-composited hardware says the floor is the bottleneck.

---

## Cycle 22 — 2026-12-11 — B-013 touch controls + movement fixes (USER PRIORITY)

**Changed:**
- **User directive (2026-12-11):** "prioritize mobile controls" plus two
  movement complaints: (1) the character can't be seen through walls,
  (2) clicking a wall or empty area doesn't move. B-013 promoted to #1
  (user override of the ROI ranking); both movement fixes bundled in.
- **B-013 touch controls:**
  - core.js: touch layer — tap (<450 ms, <12 px) synthesizes a left-click
    at the touch point (move/attack/pickup all flow through the existing
    click pipeline); drag = virtual joystick (Input.joystick, first finger
    wins); `touch-device` body class hides keyboard hints.
  - world.js: joystick steers directly in screen space (iso-corrected
    inverse transform) and cancels path/target/pickup orders.
  - ui.js + index.html: system-button row (pause / mute / MAP / BAG) in the
    top bar; skill buttons cast on tap (delegated + class-aware: Emberblade
    strike/bolt/nova, Bone Choir rend/summon/armor/explosion, with
    auto-aim helpers castBoltAuto/castSummonAuto); belt potions drink on
    tap; controls card gains a touch line.
  - CSS: responsive tiers at ≤900 px / ≤520 px height and ≤640 px (orbs
    96→74→62, skills 52→48→44, sysbtns shrink); touch targets ≥ ~44 px.
- **Movement fix 1 — x-ray beacon (render.js):** `playerOccluded()` detects
  the wall block that depth-sorts in front of the player (diagonal-front
  (1,1) VOID tile with screen overlap); `drawPlayerGhost()` draws a
  translucent silhouette + bright ember eyes over everything — the eyes
  stay lit so the character is always findable. Alpha tuned 0.3→0.42 after
  first screenshot review.
- **Movement fix 2 — click scenery (main.js):** clicks on solid/void tiles
  now path to `nearestWalkable()` (Chebyshev ring search, ≤8 tiles) instead
  of being swallowed — D2-style "walk toward that point."

**Why:** user feedback outranks the ROI ranking; all three items were
reach/usability blockers — phones couldn't play at all, and the two
movement complaints were the top desktop friction points.

**Results (headless playtest, 0 JS errors):**
- Wall click paths to a walkable tile beside the wall (dest ≠ clicked
  wall) ✓; touch tap synthesizes a move order ✓; joystick drag moved the
  player screen-right with joy=(0.92, 0) and reset on release ✓.
- Sys buttons: bag opens/closes inventory, MAP toggles the automap, pause
  toggles, mute toggles, strike-tap targeted the nearest husk ✓.
- Occlusion: `playerOccluded` true at a diagonal-front wall tile; ghost
  drew every frame (~50 calls/s, counter-verified) + pixel forensics found
  the silhouette; screenshot-reviewed ✓.
- Mobile viewport (812×375 emulation): orbs/skills/belt/sys-row all fit,
  no overlap; BAG usable at phone size ✓. Minor: minimap right edge
  slightly clipped under emulation — logged in KNOWN_ISSUES (possibly an
  emulation artifact; verify on a real device).
- `node --check` clean on all 9 JS files.

**Next priorities:** B-022 boss-vs-minion targeting returns to #1 (B-013
done), then B-023 set pieces. Real-device mobile feedback will be the
tuning signal for the joystick dead-zone (12 px), tap window (450 ms) and
ghost alpha.

---

## Cycle 23 — 2026-12-11 — B-022: boss-vs-minion targeting — the warden answers the choir

**Changed:**
- **B-022 implemented** — the Bone Choir wart logged since cycle 12 is gone.
  Two files: js/monsters.js + js/bosses.js.
  - **Wardens take focus from strikes** — `damageMonster` lost its `!m.boss`
    guard: a skeleton that strikes a boss now draws its focus, under the same
    B-016 rules (first-comer keeps focus, a live focus is never yanked away).
  - **Targeting layer in `updateBossAI`** — the warden ACTS on that focus only
    while the player is out of its melee reach (`d > atkRange + 0.6`): chase
    steering, blind pathing, the windup trigger and the windup resolution all
    run on the current target. The swing re-checks who the warden is answering
    at resolution time — the fight can shift mid-windup (the player steps in,
    or the skeleton shatters) and the swing lands on whoever is there.
    Player-targeted swings keep the B-003 skeleton splash; minion-targeted
    swings do not (the regular-monster rule — no double-dip).
  - **The grudge is finite** — a shattered skeleton clears the focus at once;
    a 14-tile distance leash (always) and a 6 s blind clock (while the warden
    is answering the choir) lapse it back to the player. The leash only ages
    while the warden is actually out of player reach, so tanking never burns
    it off.
  - **No sight-pull** — a warden is never dragged off its stair by a skeleton
    *looking* at it; only blades answer (the strike-wake already existed in
    `damageMonster`).
  - **Signature specials stay player-gated** — whisper nova, ember rain and
    crown charge remain anti-player set pieces (they still hit skeletons
    incidentally — nova orbs collide with the choir per B-016). The Crown
    Charge direction is now computed from the explicit player vector (the
    target-relative normal would have dashed the King at his skeleton).
  - **Field consistency** — `spawnBoss` carries `focusMinion`/`loseT` like
    every other monster.
- Judgment calls (recorded):
  - **The player-reach gate is the design hinge.** A warden that can reach you
    is busy killing you — focus only redirects it when it CANNOT reach the
    player. That preserves the boss-fight structure (the warden doesn't wander
    off after one skeleton while the player tanks; its swing still splashes
    the choir) while killing the free-DPS wart: kite at range and the choir
    now eats counterattacks instead of farming the boss for free.
  - **No sight-pull (deliberate asymmetry with B-016)** — regular monsters get
    pulled by a skeleton in sight (~6.5 tiles) because packs *should* move as
    packs; bosses are arena gates, and sight-dragging them would let a summoner
    cheese the warden fight by walking a skeleton past the stair.
  - **One focus at a time** (first-comer) — same rule as B-016; two attacking
    skeletons don't stack grudges.
  - **Leash bounds** (6 s blind / 14 tiles) are reasoned, not playtested —
    logged in KNOWN_ISSUES as a tuning knob.

**Why:** Backlog #1 by ROI (top-ranked since cycle 21) and the last open
combat KNOWN_ISSUES from cycle 12. The summoner fantasy only works if the
choir matters against EVERY threat — a boss that ignores the choir makes Bone
Choir's signature entity a free-DPS exploit against the two biggest fights in
the game. Small targeting change, high feel-per-effort.

**Results (headless browser playtest, all green, 0 JS errors at every step):**
- `node --check js/*.js` clean (15 files).
- **Probe A — strike draws the warden**: skeleton on the Whisperer, player 45
  tiles away: focus set on first strike, warden woke, closed to 0.02 tiles and
  swung the skeleton down (500→432 hp over the window); ZERO player hits.
  Instrumented 3 s window matched the model exactly: skeleton 0.9 s cadence,
  all hits `byMinion`, boss first swing at ~2.0 s for 13 (band 10–16).
- **Probe B — player in reach overrides**: player teleported to 0.92 tiles:
  warden swung at the PLAYER (2 hurt calls in 4 s), stayed glued (0.08 tiles),
  focus persisted DORMANT, and the player-targeted swing still splashed the
  skeleton (−24) — B-003 splash intact.
- **Probe B16 — B-016 regression**: a regular husk struck by a skeleton still
  focuses it (`focusMinion === skeleton`, state chase).
- **Probe C — no sight-pull**: dormant warden + passive skeleton 1.24 tiles in
  plain sight, player 31.8 tiles away: warden stayed `idle` with null focus
  (0.15 tiles of idle drift over 2.8 s) — the stair holds.
- **Probe D — grudge ends on shatter**: focused skeleton shattered (real
  `hurtMinion` death path): focus cleared at once, warden re-hunted the player
  (closed 31.4 → 29.8 tiles in 0.6 s).
- **Probe E — distance leash**: fresh focus, skeleton teleported +20 tiles:
  focus cleared within one frame window (14-tile leash).
- **Probe F — nova still fires (player-gated)**: player at 7.7 tiles with LoS:
  1 release counted via a `bossReleaseCast` wrapper, orb ring spawned (8 of 14
  orbs survived wall collisions in the 0.65 s flight), boss back to chase.
- **Probe G — Crown Charge goes at the PLAYER under focus**: King focused on an
  adjacent skeleton, player 6.3 tiles with LoS: dash fired, player distance
  6.17 → 3.50, displacement dotted +16.48 toward the player (the pre-fix
  target-relative vector would have dashed at the skeleton 0.54 tiles away),
  focus still active after the dash.
- **Probe H — ember rain player-gated**: 5 zones spawned, first zone on the
  player, all coords finite.
- **Probe K — boss death under focus**: killing a focused Whisperer ran the
  normal death path (hoard dropped: unique + gold + potions; no crash).
- **Live regressions**: fresh reload → real #btn-descend click started a Bone
  Choir run (62/48, 11 monsters); Q-summon through the real key path (minion
  risen, mp 48→36.7, cd ticking); synthetic click-to-move walked 3.47 tiles to
  a completed path; Tab automap and I inventory toggled both ways; player
  untouched (hp 62) throughout.
- **Screenshot-reviewed (vision)**: clean frame — world, HUD, orbs, skill bar,
  belt, minimap all render; skeleton + player sprites coherent; no artifacts
  (the dark floor diamond is the known STAIRS_UP entry tile, cycle 17).
- Test hygiene: test-browser `emberfall.*` storage wiped (incl. the Torment
  unlock flag probe K earned), test server killed; working tree limited to
  js/monsters.js + js/bosses.js + the four standing docs.
- **Test-hygiene lesson (recorded)**: real wall-clock time passes BETWEEN
  browser_exec calls and the game keeps running — an early "anomaly" (more
  damage than the timeline model predicted) was inter-call elapsed time, not a
  bug; the instrumented window settled it. Same family as the cycle-2/12
  lessons: check GAME.state, and remember the world never pauses for the
  harness.

**Next priorities:** B-023 set pieces (new top of the ranking — the last
named-but-unbuilt v0.3 loot item), then B-007b remainder (/gold stacks). B-020
stays parked until GPU-composited hardware says the floor is the bottleneck.

## Cycle 24 — 2026-12-11 — B-023: set pieces — the last v0.3 loot item
**Changed:**
- **B-023 implemented** — the fifth rarity, three sets, ten pieces (items/
  world/main/ui/audio/bosses/index.html). Files: js/items.js (data + rolls),
  js/world.js (recalcStats + toasts), js/ui.js (tooltip), js/audio.js (pickup
  voice), js/bosses.js (hoard), js/main.js (run reset), index.html (CSS).
  - **Three original sets** (`SETS` in items.js), each with fixed-stat pieces
    and stacking bonus tiers (D2-style: a 4-piece wears its 2/3/4):
    - **The Ashen Court** (4 pcs: weapon/helm/chest/amulet — fire offense):
      (2) +8–14 Fire · (3) +15% Damage · (4) +18% Damage, +8% Crit.
    - **The Silent Choir** (3 pcs: helm/chest/boots — tank/utility):
      (2) +20 Life, +12 Mana · (3) +35 Life, +10 Defense, +15% Life Steal.
    - **The Wanderer's Fate** (3 pcs: weapon/ring/amulet — speed/crit):
      (2) +10% Move Speed · (3) +10% Crit, +10% Damage.
  - **Set is a real rarity** — `RARITY_COLOR.set` jade `#8fd694` (distinct
    from every other rarity on the dark UI), `RARITY_LABEL.set`, a slot in
    `rollRarity` (weight `2 + shift×0.12` — ~2.2% @d1 → ~3.9% @d10, rarer
    than uniques per piece: a set is a hunt), a salvage tier (base 70,
    between rare 40 and unique 130), and its own pickup voice (740 Hz +
    fifth, between rare and unique).
  - **Drop integration** — set pieces roll from `rollItem` like other gear
    (fixed stats, no affixes, drop **unidentified** showing their base type —
    the identify loop reveals the set); champions favor them (13.6% of their
    guaranteed item); **boss hoards** gain a 35% chance to carry a set piece
    alongside the guaranteed unique; normal drops ride the rarity weights.
  - **Set bonuses apply in recalcStats** — worn pieces are counted per set
    (`P.setCounts`), every unlocked tier's stats merge into the same running
    totals as gear stats (one source of truth; tooltips/combats/telemetry
    inherit for free). Sockets roll on set pieces (farmable gear, not
    one-of-a-kind uniques) — runes attune set weapons too, for free.
  - **Set-bond toasts** — crossing a tier speaks up both ways ("The Ashen
    Court (2) — +8–14 Fire Damage" / "…(2) bond frays — … lost"), the same
    diff pattern as the cycle-14 attunement toasts; the diff iterates the
    UNION of current+seen sets because a set that hits zero pieces loses its
    key entirely. `setSeen` resets with the run.
  - **D2 set tooltip** — identified set gear grows a set block: the set name
    in jade, the piece list with ✓ on worn pieces, and the bonus tiers with
    the active ones bright and locked ones dim. Unidentified set gear leaks
    nothing (the unid branch returns before the block — the surprise survives
    to the scroll).
- Judgment calls (recorded):
  - **Fixed stats, no depth scaling** — a depth-2 drop is as strong as a
    depth-9 one. D2-faithful (set items are fixed) and it keeps every piece
    an evergreen hunt target; the ilvl still scales salvage value.
  - **Dupes count toward the bonus** — wearing two copies of the same ring
    counts as 2 pieces (D2 counts worn set items, duplicates included;
    verified: the wanderer dupe-ring probe counted 4 and kept the (3) tier).
    If it ever reads exploitable, the counter is the single loop in
    recalcStats.
  - **Uniform piece selection** — no missing-piece bias; dupes happen, as in
    D2. A pity system is a noted future lever, not built.
  - **Sets are socketable** — unlike the fixed uniques. Runes on a set weapon
    attune skill variants on top of the set bonus (build stacking is the
    point of a set).
  - **Champion odds retuned around the new rarity** — unique 35%→32%, set
    13.6%, rare ~32.6%, magic ~21.8% (champions are late-run loot; the
    retune keeps unique/set/rare roughly as a trio and magic as the floor).

**Why:** Backlog #1 by ROI — the last named-but-unbuilt v0.3 loot item
(ROADMAP). Sets give curated builds a hunt target (Pillar 2: loot is the
loop) and complete the identify→equip→salvage economy's final flavor: the
one rarity where finding a *piece* is the goal, not the stats.

**Results (headless browser + node probes, all green, 0 JS errors):**
- `node --check js/*.js` clean (15 files).
- **Node probe (18/18 PASS)**: SETS table integrity (unique slots per set,
  valid stat keys, ascending tiers); 3000 set rolls — fields/stats/unid/
  sockets all valid, all 10 pieces reachable, uniform set distribution;
  rarity weights (set 2.31% @d1 / 3.71% @d10, rarer than unique at both,
  no rarity vanished); salvage (set ilvl1 = 70, ilvl12 = 162, unid pays as
  common, rune-bound refused); common/magic/rare/unique rolls unaffected
  with no set-field leak; uniques still socket-less, sets socket ~45% @d8.
  **The probe caught a real bug in-cycle**: the set branch didn't overwrite
  `item.slot`, so pieces inherited the random slotPool pick (a helm piece
  with `slot:"ring"`) — fixed (`item.slot = piece.slot`), re-verified.
- **Browser — exact math through the real equip path**:
  - Wanderer's Fate 1→2→3 pieces: dmg 4-10 → 7-14 → 8-15 (×1.1 tier),
    crit 5 → 10 → 14 → 24, spd 4.3 → 5.0138 (= 4.3×1.06×1.10 exact) →
    5.2645, mp 30 → 38; dupe ring counted 4 (D2 rule), (3) tier held;
    unequip kept the tier (count 3) with NO fray toast — correct, nothing
    was lost. Toasts fired in order with exact desc text.
  - Ashen Court 1→4: fire 2-5 → 10-19 → 11-22 → 13-26 (piece + (2) tier
    exact), dmg 9-17 → 10-20 (×1.15) → 12-23 (×1.33, rounding exact),
    crit 5 → 19, hp 55 → 79, def 0 → 15; all three tier toasts fired.
  - Silent Choir (2): hp 93 / mp 64 / def 10 exact; fray toast on unequip
    verified separately ("bond frays — +20 Life, +12 Mana lost").
- **Identify loop**: rolled set drop lands unid (dispName = base type, e.g.
  "Silver Ring"), `identifyItem` consumes a scroll (2→1) and reveals the set
  name; unid tooltip leaks nothing (no set name, no tt-set block).
- **Tooltip (DOM + vision)**: set block renders — name, ✓-marked worn pieces,
  active/locked bonus tiers; equipped helm tooltip shows "Set · Helm · iLvl 5"
  + 2 worn ✓ + (2) bright / (3) dim; screenshot-reviewed clean (no overlap,
  no clipping — the inventory-cell ellipsis on a long base name is
  pre-existing cell behavior).
- **Drop economy sampling**: champions 3000 items — unique 31.6% / set
  13.4% / rare 31.6% / magic 23.4% (design 32/13.6/32.6/21.8); boss hoards
  2000+3000 kills across 4 seeds — unique 100%, set 33.4–37.5% (design 35%,
  no bias); normal drops 9 sets / 4000 kills (~9% item chance × ~2.2% set @d1
  ≈ 8 expected).
- **Salvage bench**: set rows render jade with exact values (ilvl5 = 104);
  real two-click DOM flow — arm (armed class + toast) → confirm (+104 gold,
  item leaves, arm cleared); harness note: the list re-renders on arm, so
  probes must re-query rows between clicks (stale-node first attempt was a
  test artifact, not a game bug).
- **Ground rendering**: jade diamonds + "Set · iLvl N" labels screenshot-
  verified for identified pieces; unid set gear shows base name only.
- **Regressions**: real KeyI opens/closes inventory, Tab automap toggles both
  ways, synthetic click-to-move paths and completes (1.4 tiles walked),
  shop wares unaffected, `GAME.state` playing throughout, error array empty
  at every checkpoint.
- Test hygiene: test-browser `emberfall.*` storage wiped, server killed,
  probe file removed from scratch before commit; working tree limited to
  index.html + js/{items,world,main,ui,audio,bosses}.js + the four docs.

**Next priorities:** B-007b remainder (/gold stacks — the last loot item),
then set-pity/missing-piece bias if playtests flag dupe frustration, then
whatever the ledger says. B-020 stays parked until GPU-composited hardware
says the floor is the bottleneck.

---

## Cycle 25 — 2026-12-11 — B-007b remainder: /gold stacks — v0.3 complete
**Changed:**
- **B-007b implemented** — the last open loot item, closing the v0.3
  milestone. Gold now drops as **stacks that merge and read by weight**.
  Files: js/world.js (drop + pickup), js/render.js (pile rendering),
  js/bosses.js (hoard routing). No new files.
  - **Stack merging** (`dropGoldStack` in world.js): a gold purse landing
    within 0.9 tiles of an existing pile merges into it (amounts sum,
    first-comer keeps the pile, position preserved) instead of spawning a
    twin. A pack's worth of gold now reads as ONE hoard, not a scatter of
    identical little piles. Both the normal `dropLoot` path and the boss
    `bossLoot` hoard route through the helper.
  - **Piles read by weight** (render.js): a four-tier `GOLD_TIERS` table
    (amount <20 / <80 / <250 / ≥250) scales coin count (4/9/15/24), coin
    radius, spread and **mound height** (3/7/12/18 px). Each pile is a
    deterministic **mound** — an LCG layout (seeded by amount + position,
    so piles never shimmer between frames) fills a sqrt-biased disc and
    stacks the centre coins higher than the rim. Tiers ≥2 grow a bright
    crowning coin at the apex; the fortune tier (≥250) adds a soft pulsing
    golden halo so a hoard reads across the room. Labels use
    `toLocaleString` ("1,234 gold") and sit above the mound.
  - **Pickup answers in kind** (world.js `updateGround`): a spray of gold
    coin particles scales with the purse — 3 coins for change up to a
    capped 12 for a fortune — on top of the existing float text + chime.
    The float text also gained the same thousands-separator formatting.
- Judgment calls (recorded):
  - **Merge radius 0.9 tiles, first-comer wins** — matches the existing
    drop jitter (±0.3 tiles) so same-spot kills stack but distant piles
    stay separate. D2 keeps separate piles; merging is a recorded QoL
    deviation (one walk-over collects the whole hoard, fewer sprites).
  - **Mound, not flat scatter** — the first pass rendered flat coin
    clusters and the screenshot review flagged the tier progression as
    unreadable (all piles looked like equal glowing blobs). The fix was
    vertical: a mound whose height grows with the tier reads as "more
    gold" at a glance even at gameplay scale.
  - **Fortune tier at ≥250** — chosen so both boss hoards land in it
    (Whisperer 285g, King 650g at Normal) while depth-10 champion drops
    (~122g) stay a heap and depth-1 change (4–12g) stays a few coins.
  - **No tier-scaled merge or halo cost** — the halo is one radial
    gradient per fortune pile (rare), the mound layout is pure math per
    visible pile; no new draw lists, no per-frame allocation beyond the
    existing per-stack work.

**Why:** Backlog #1 by ROI and the last named-but-unbuilt loot item
(ROADMAP v0.3). Gold already dropped as scaled amounts, but every pile
looked identical and a pack's gold was visual litter; making piles merge
and read by weight closes the identify→equip→salvage→hoard loop's final
flavor (Pillar 2: loot is the loop) and completes the v0.3 milestone.

**Results (node + headless browser playtest, all green, 0 JS errors):**
- `node --check js/*.js` clean (15 files).
- **Node probes (36/36 PASS)** against the real code (vm-loaded
  core/render/world): tier boundaries exact (19/20, 79/80, 249/250,
  999999→fortune); tier table ascends; mound layout deterministic per
  seed, differs across seeds, bounded by spread/height, rises above the
  ground plane, honours the coin count; merge logic — fresh drop creates,
  near drop merges (sum), boundary dist²=0.81 stays separate, 0.7921
  merges, far stays separate, first-comer target kept, second stack
  untouched; `dropLoot` integration — 3 near kills → 2 stacks with total
  preserved and depth-1 amounts in band; pickup — full amount collected,
  ground cleared, "+300 gold" text, amount-scaled spray (3 small / 12
  capped).
- **Browser playtest (real #btn-descend run):**
  - **Live merge**: four staged drops within 0.9 tiles collapsed to ONE
    610-gold fortune pile — vision-confirmed as "the biggest pile in the
    scene, a dense mound topped by a bright crowning coin, surrounded by
    a soft golden halo", label reading "610 gold".
  - **Tier progression**: 10/50/150/400 staged on open tiles; zoomed
    vision review confirms a size/coin-count ordering with the fortune
    pile distinctly largest (halo + apex crown), the heap crowned, and
    change as small clusters — no corruption. (The first flat-scatter
    design measured too subtle and was rebuilt as mounds in-cycle.)
  - **Pickup**: a 1,234-gold stack on the player's feet collected in one
    frame — HUD readout updated to "1,234 gold", 12-coin spray, ground
    cleared, float text present.
  - **Natural drops**: killing 6 real monsters through `damageMonster`
    dropped 5 merged gold stacks (amounts 5–9, depth-1 band) — the drop
    path works end-to-end, not just the helper.
  - **Regressions**: click-to-move walked and arrived; Tab automap
    toggled both ways; I inventory toggled both ways; the Wandering
    Shrine rendered + labelled beside the player (B-018/B-021 untouched);
    final scene vision-QA clean (no artifacts, HUD/minimap/orbs intact).
- Test hygiene: test-browser `emberfall.*` storage wiped (3 keys), test
  server killed, probe file removed from scratch; working tree limited to
  js/{world,render,bosses}.js + the four standing docs.

**Next priorities:** the v0.3 loot milestone is complete. Remaining
backlog is B-023b (set pity — only if playtests flag dupe frustration)
and B-020 (floor-cache re-eval — parked on GPU hardware). The next high-
ROI work is v0.5 (extra classes / persistent unlocks) or v1.0 polish
(onboarding, low-end audio/perf, touch tuning) — or whatever the cycle-15
ledger flags once real runs accumulate.

## Cycle 26 — 2026-12-11 — B-024: onboarding — contextual first-run hints
**Changed:**
- **B-024 implemented** — every system shipped since cycle 9 (identify,
  sockets/runes, salvage, sets, gold stacks) was invisible to a fresh
  player: the menu card only teaches keys. The fix is a tiny hint system —
  one toast each, fired at the moment the mechanic first becomes relevant,
  no new UI surface (exactly the backlog's directed shape).
  Files: js/world.js (system + triggers), js/main.js (run reset),
  index.html (toast wrap CSS).
  - **The system** (`hint(id, text, color)`): a `hintSeen` map, reset in
    `newRun` next to `variantSeen`/`setSeen` — same pattern, same rationale:
    every run re-teaches, because a short first run may never have lived to
    see the hint fire. Ids dedupe, so each hint fires at most once per run
    no matter how many triggers share it.
  - **Six triggers**:
    1. First **unidentified gear** pickup → how to identify it (pack (I),
       click the item to read a scroll over it).
    2. First **zero-scroll identify refusal** → where scrolls come from
       (the dead; champions and bosses carry them).
    3. First **rune** walk-over → the pouch → seat path, and the payoff
       (a socket in your WEAPON attunes skill variants). This is the exact
       cheap lever KNOWN_ISSUES named for the "attunement is invisible"
       wart — pulled proactively.
    4. First **set piece** pickup → what jade means (identify to learn the
       set; wearing pieces unlocks bonuses).
    5. **Salvage**, two triggers sharing one id: at the shrine with a junky
       pack (3+ items, 8 tiles — the shrine-proximity context), and a
       fallback when the pack first reaches 6 items **while the shrine
       still visits (depth ≤ 4)**, so the hint stays actionable.
    6. First **gold-stack merge** → "nearby gold merges into one hoard —
       a single pickup takes it all" (the cycle-25 mechanic, explained the
       first time it happens).
  - **Toast CSS**: `white-space:nowrap` → `max-width:min(92vw,620px)` +
    center + line-height. Hints are longer than the old pickup lines; they
    now wrap instead of overflowing narrow viewports. Short toasts render
    identically (a short line never wraps) — verified by screenshot.
- Judgment calls (recorded):
  - **Per-run, not persisted** — hints reset with the run like every other
    teaching toast in the game (attunement, set bonds, shrine greeting).
    Persistence would need a new localStorage key and a "learned systems"
    model for one toast's worth of value; a short first run is exactly the
    player who most needs the re-teach.
  - **Ordinary toasts, no new UI surface** — the backlog's explicit shape;
    hints are color-coded to the system they teach (rune color for runes,
    gold for salvage/merge, parchment for identify, jade for sets), which
    is the game's existing toast language.
  - **The salvage fallback is depth-gated (≤ 4)** — telling a depth-7
    player about a merchant that only visits depths 1 and 4 (no stair up)
    is a tease, not a lesson. The shrine-proximity trigger covers depth-4
    visits for players who never hit the pack threshold.
  - **No hints for combat/depths this cycle** (champion affixes, warded
    stair, tiers) — the backlog scoped B-024 to the loot loop; the rest
    split out as B-026 (same mechanism, later cycle).

**Why:** Backlog #1 by ROI. Comprehension is the multiplier on every
system shipped since cycle 9 — the loot loop only loops if a new player
can see what identify, runes, salvage, sets and hoards actually do.

**Results (node --check + headless browser playtest, all green, 0 JS errors):**
- `node --check js/*.js` clean (15 files).
- **Live run (real #btn-descend click), every trigger fired in order**:
  - A: unid pickup → "Unidentified gear — open your pack (I)…" ✓
  - B: rune walk-over → rune-name toast + seat/attune hint, pouch `{ember:1}` ✓
  - C: two staged purses 0.2 tiles apart → ONE pile, amount 12 (5+7), merge hint ✓
  - D: set piece (`Wanderer's Loop`, unid, base-name pickup line) → jade set hint ✓
    (no unid re-hint — id dedupe across triggers, correct)
  - E: 3 items in pack + stood 2 tiles from the shrine → shrine salvage hint ✓
  - F: second unid pickup → "Picked up" only, NO hint re-fire (once-per-run) ✓
  - G: zero-scroll identify refusal → refusal toast + scroll-source hint ✓
  - H: `newRun` → `hintSeen` `{}`, inv 0, hp 55; both hints re-fire in the
    fresh run ✓
  - Fallback: 6th item at depth 1, 23.6 tiles from the shrine → salvage
    fallback hint fired ✓
- **Layout**: 640×800 emulation — longest hint fits inside the viewport
  (left 160 / right 480 of 640, no horizontal overflow, no inner scroll,
  wraps to 3 lines); desktop screenshot vision-reviewed: 4 toasts stacked,
  longest wraps cleanly to 2 centered lines, clear gap above the skill
  bar, no clipping/overlap/corruption anywhere in the frame.
- **Regressions**: click-to-move walked 2.87 tiles and completed the path;
  Tab automap toggles (verified across frames — the cycle-10 lesson: a
  keydown dispatched and read in the same JS turn is consumed by zero
  frames); `GAME.state` playing, player alive, error array empty at every
  checkpoint.
- Test hygiene: test-browser `emberfall.*` storage wiped (2 keys), test
  server killed, working tree limited to js/world.js + js/main.js +
  index.html + the four standing docs.

**Next priorities:** B-025 third original class (new #1 — completes the
v0.5 roster goal; the CLASSES/skill-bar/variant systems are proven across
two classes, so it is additive), then B-026 combat/depth teaching hints
(same mechanism as this cycle), then B-023b (watch) / B-020 (parked).

---

## Cycle 27 — 2026-12-11 — B-026: combat & depth teaching hints

**Changed:** The cycle-26 `hint()` mechanism (B-024) extended from the loot
loop to the combat/depth half of the game — four new once-per-run hints,
no new UI surface, no new systems:
- **Champion** (`champ`, gold `#e8c34d`): fires the moment a champion first
  wakes — "A champion stirs — read the label above it: its aura ring shows
  the reach of its power". Wired at BOTH wake paths in js/monsters.js: the
  seer (`if (m.champion)` next to the champion sfx) and the pack-alert loop
  (a pack-woken champion still teaches; id dedupe makes the pair safe).
  Text names the two readable surfaces B-002 built: the name/affix labels
  above the hp bar and the colored danger ring.
- **Warden** (`warden`, ward green `#b8ffb0`): fires on ARRIVAL at a boss
  floor (js/main.js `loadDepth`, inside `if (BOSS_DEPTH[d])`) — "A warden
  rules this floor — the stair stays sealed until it falls". Teaches the
  seal before the player ever steps on the stair; the existing step-on-stair
  toast ("A ward seals the stair…") stays as the in-place confirmation.
  Once per run covers both warden floors (depth 5 fires, depth 10 dedupes).
- **Tier** (`tier`, ember `#ff8a3d`): fires at RUN START on Torment/Hell
  (js/main.js `newRun`) — text derived from the `TIERS` table
  (`t.n + " descent — " + t.desc + " — crueler, and richer"`), so the hint
  can never drift from the balance constants. Normal fires nothing.
- **Automap** (`map`, parchment `#d8d2b8`): fires on the first Tab OPEN
  (js/map.js `toggleMap`, open-branch only) — "The automap — your explored
  depths; stairs, shrine and warden are marked". Closing must not re-fire
  (guarded by the open-branch + id dedupe).
**Why:** Backlog #2 by ROI — small effort on the proven cycle-26 mechanism,
closing the onboarding gap for the combat/depth systems B-024 deliberately
scoped out. A fresh player meeting their first champion, first warden
floor, first Torment run or first Tab press currently gets zero context.
Judgment calls (recorded):
- **Tier hint fires at run start, not on the menu tier row.** The backlog
  sketched the menu row, but a menu toast would fire BEFORE `newRun` resets
  `hintSeen` (wiped by the reset) and would sit under the menu overlay;
  run start is the moment the multipliers actually bite and fits the
  once-per-run model exactly. The menu row still names the tiers (with
  unlock hints); the run-start toast says what the chosen tier DOES.
- **Champion hint covers the pack-woken path too** — the seer-only wiring
  would miss a champion woken by a nearby alert (pack-woken monsters stay
  silent by B-010 design, but the teaching moment matters more than the
  audio convention).
- **Warden hint on arrival, not on the stair** — the stair toast only fires
  when the player stands ON the warded tile; the seal is the floor's rule,
  so the lesson lands on arrival.
**Results (node --check + headless browser playtest, all green, 0 JS errors):**
- `node --check js/*.js` clean (15 files).
- **Live run (real #btn-descend click), every trigger verified through the
  real game path:**
  - A: normal-tier run start → NO tier hint (correct silence), shrine
    greeting toast unaffected ✓
  - B: real Tab keydown → automap opens, map hint fires ✓; Tab again →
    closes, NO re-fire (open-branch guard + id dedupe) ✓
  - C: champion staged on an idle monster and woken by the real AI (state
    idle→chase) → champ hint fires ✓; a SECOND champion woken right after →
    hint count stays 1 (dedupe) ✓
  - D: `loadDepth(5)` → warden hint fires, `GAME.warded` true, Whisperer
    spawned, hintSeen `{map, champ, warden}` ✓
  - E: `newRun` on Torment → "Torment descent — monster life ×1.9 · damage
    ×1.45 · xp ×1.5 · gold ×1.35 — crueler, and richer" ✓; `hintSeen`
    resets to `{tier}` only (map/champ/warden re-arm for the new run) ✓;
    Hell variant renders its own ×3.1/×2.1/×2.2/×1.8 line ✓
- **Visual**: screenshot with the automap open + map hint + shrine toast
  stacked — vision-reviewed: both toasts fully readable in their boxes, no
  clipping/overflow, map panel + legend render clean, no corruption. (Toast
  wrap behavior was fixed in cycle 26; the new hints are all shorter than
  the longest B-024 hint, so wrapping is already proven.)
- **Regressions**: Tab close works; click-to-move walked and completed the
  path (pos 26.50,26.28); I opens the pack (state inv); player alive
  throughout; error array empty at every checkpoint.
- Test hygiene: test-browser `emberfall.*` storage wiped, test server
  killed, working tree limited to js/monsters.js + js/main.js + js/map.js +
  the four standing docs.

**Next priorities:** B-025 third original class (now the only ranked todo —
completes the v0.5 roster goal; large, its own cycle), then B-023b (watch) /
B-020 (parked, needs GPU-verified hardware).

---

## Cycle 28 — 2026-12-11 — B-025: the third original class — Duskshot, precision/ranged

**Changed:**
- **B-025 implemented** — the roster's third class and its first ranged
  archetype, completing the v0.5 goal per the backlog's recorded reading.
  Files: js/classes.js (data), js/world.js (kit + projectile extensions),
  js/main.js (dispatch + tap-cast helpers + class validation), js/ui.js
  (cooldown mapping), js/render.js (bow + arrow rendering), js/items.js
  (starter weapon), js/audio.js (4 sfx), index.html (third class card).
  - **The class — Duskshot (➹)**: "Sight before strike. Silence after."
    Frail but precise — the highest crit (9%) and fastest feet (4.5) on the
    roster, no fire scaling, no choir; 56 hp / 36 mp, growth between the
    Emberblade and the Choir. Opens with a Notched Shortbow (+2–4).
  - **The ranged basic attack** — the roster's first: `fireShot()` replaces
    `tryStrike()` for the ranger in `updatePlayer`. A targeted monster is
    engaged at **ARROW_RANGE (8 tiles)** — she holds bow length and fires
    (verified: 0 movement at 6 tiles, A* close-in at 12.8); farther targets
    are closed on. Arrows are silver-tinted projectiles (`arrow: true`,
    `fire: false`) that render as shafts, not fire orbs.
  - **The kit** (4 skills, unlocks 1/2/3/4):
    - **Duskshot** (LMB, cd 0.5, no mana): the basic arrow.
    - **Gale Volley** (Q/RMB, Lv2, cd 2.2, 10 mana): a fan of five arrows
      at 55% each (±25°).
    - **Windstep** (W, Lv3, cd 4, 6 mana): a 2.4-tile dash on the existing
      invuln window (0.25 s) — dash direction is current motion, else
      facing; wall-safe via `moveWithCollision`; gale-blue particle trail.
    - **Impaling Arrow** (E, Lv4, cd 6, 14 mana): a heavy ×1.8 shot with
      knockback 5.2.
  - **Eight rune-attuned variants** on the class-agnostic attunement system
    (badges/toasts/tooltips/telemetry rode in free): Keenshot (✚ Lv3, +15%
    crit re-roll — the Threadneedle contract) / Rending Shot (▲ Lv6,
    pierce 2, +20% dmg) · Galestorm (✦ Lv5, seven arrows, wider fan) /
    Siege Volley (▲ Lv7, three heavy arrows at 85%, knockback) · Longstep
    (✦ Lv4, dash +50% reach) / Breaking Step (■ Lv6, the dash shoves foes
    within 2.2 tiles, impulse 4.2) · Skewer (▲ Lv5, ×2.2, kb 6.5) /
    Soulbrand (● Lv7, heals 30% of the damage dealt). The runes pair into
    builds: ✚▲ the piercing marksman, ✦▲ the arrow storm, ✦■ the slippery
    step, ▲● the draining finisher.
  - **Projectile hit extensions** (world.js): arrows carry optional `kb`
    (shove away from the bow), `drain` (Soulbrand's 30% heal), `basic`
    (lifesteal applies to the basic shot only — Cinder Bolt's balance is
    deliberately untouched) and `crit` (crit sfx + gold damage text now
    ride ALL player projectiles, a small feel win for the Emberblade too).
  - **Rendering**: the Duskshot carries a bow (limb arc bulging toward the
    aim, strung between the tips, nocked arrow for the first half of the
    swing); her arrows join the existing arrow rendering (shaft + head);
    fire bolts keep their glow. Third class card in the menu (the flex row
    wraps — verified no overflow).
- Judgment calls (recorded):
  - **Precision/ranged over a bruiser** — the backlog offered both
    archetypes; the roster had two melee-leaning classes (a melee bruiser
    and a melee staff + summoner), so the ranged gap was the real one.
  - **Every effect uses existing mechanics only** — projectiles with
    pierce/crit re-roll/knockback (the B-009 patterns), fan geometry
    (Scattershot), a dash on the existing `invulnT` window. No new status
    systems (no monster slow — the cycle-14 stance held), no new entities.
  - **Auto-fire on target, not auto-fire on proximity** — the ranger only
    looses when a target is set (a click order); ground clicks stay pure
    move orders. D2-like: attacking is a decision, not a reflex.
  - **Windstep's invuln is 0.25 s on a 4 s cd** — a dodge, not immunity;
    it stacks via `max()` with the post-hit 0.5 s window (no exploit:
    both are short and the dash has a committed direction).
  - **Soulbrand heals on hit, kill or no kill** — the damage was dealt;
    the heal rides the projectile's `drain` field at hit time.
  - **The `basic` lifesteal marker** — only the basic shot steals life
    (like a melee swing); giving Cinder Bolt lifesteal too would have
    re-tuned the Emberblade under cover of a new class.
  - **v0.5 milestone checked** — the backlog's B-025 entry explicitly
    ranked this class as completing the v0.5 "2–3 more original classes"
    goal (Bone Choir was the v0.2 "second class"; Duskshot is the second
    "more"), and the milestone's other halves all landed (tiers cycle 19,
    daily seed + hall of fame cycle 18, automap cycle 10; the tier unlocks
    persist via localStorage). The alternative strict reading (2–3 more
    beyond the current two) is noted here for the record — a fourth class
    would be new backlog work, not a milestone requirement.
  - **The stale-level-label wart was logged, not fixed** — `killMonster`
    calls `UI.updateTop()` BEFORE `gainXp`, so a level-up kill shows the
    old "Lv N" until the next refresh (pre-existing since cycle 6; self-
    healing, cosmetic). Out of this cycle's scope; KNOWN_ISSUES names the
    one-line lever.

**Why:** Backlog #1 by ROI and the only ranked todo — the last named piece
of the v0.5 milestone. The CLASSES/skill-bar/attunement/telemetry systems
were proven across two classes, so the work was additive: data + four cast
functions + dispatch + a bow. A ranged archetype also changes how the whole
roster reads (kiting becomes a real playstyle for the first time).

**Results (node + headless browser playtest, all green, 0 JS errors):**
- `node --check js/*.js` clean (15 files). Node integrity probe **60/60**:
  3 classes, ranger's 4 skills (ids/keys/unlocks/cds/2 variants each), all
  variant runes valid + unlocks ascending, all 20 variant ids globally
  unique, unlock ladder 1/2/3/4, stat identity (highest crit, fastest feet,
  frailer than the choir), Notched Shortbow starter (+2–4, socket-less),
  other starters untouched, `classOf` fallback intact.
- **Run boots**: 56/56 hp, 36/36 mp, dmg 4–9, crit 9, spd 4.5, bow named,
  skill bar 4 buttons with the right locks (volley/windstep/impale at
  Lv2/3/4), ARROW_RANGE 8.
- **Level gates**: all three gated skills refuse at Lv1 with their exact
  toasts ("…unlocks at level 2/3/4"), zero projectiles, zero mana.
- **Basic shot, real pipeline**: target set → auto-fire (arrow/basic/!fire
  fields exact) → dummy 300→277 over 1.4 s; **hold-at-range**: 0 movement
  at 6 tiles while firing (19 dmg); **close-in**: 12.8-tile target →
  A* path (67 waypoints) and the player walks.
- **Deterministic variant math** (stubbed roll, total=6): base shot 7 ·
  Keenshot gate null@Lv2/keenshot@Lv3 · Rending Shot 8 + pierce 2 + Set
  hitSet · Volley 5 arrows @4 · Galestorm 7 · Siege 3 @7 kb 3.4 · Impale
  16 kb 5.2 · Skewer 20 kb 6.5 · Soulbrand 16 drain 0.3 — every value
  exact against the design table.
- **Keenshot, statistical**: 120 shots — base 10 crits (8.3%, design 9%),
  attuned 30 crits (25%, design ≈22.6%): the re-roll is live and sized.
- **Pierce live**: Rending Shot through two collinear dummies — both lost
  exactly the arrow's 17, arrow consumed after its second bite.
- **Knockback live**: Impaling Arrow shoved a dummy 4.00 → 5.11 tiles.
- **Drain live**: Soulbrand hit for 43 → player healed +13 (30% exact),
  dummy 999→956.
- **Lifesteal live**: basic arrow (dmg 7, stubbed) + 25% lifesteal →
  +2 hp on hit (round(1.75)); dummy lost 7.
- **Windstep**: base dash 2.40 tiles exact, Longstep 3.60 exact, invuln
  0.25, mana 6, cd 4, wall-safe (a dash into a wall moves 0 — collision
  held); **Breaking Step**: impulse exactly 4.2, direction fully away from
  the post-dash position (dot 4.2/4.2).
- **Badges (DOM)**: ✚ in the Eye's purple on the shot button with the
  attunement title; badge removed when the rune comes out.
- **Visuals (vision-reviewed)**: in-play — the hooded figure carries a
  BOW (curved arc, not the sword line), a genuine arrow projectile (shaft
  + head, not a fire orb) mid-flight, four skill buttons with all glyphs
  legible (➹ ⁂ ≋ ↟ — **no tofu** in the headless browser), HUD/minimap/
  orbs clean, no NaN artifacts. Menu — three cards in one row, DUSKSHOT
  selected (ember border), arrow glyph clean, controls card lists the
  four-skill kit, no overflow.
- **Regressions**: Emberblade — bolt fires as a fire projectile (not an
  arrow), mana spent; melee strike 27.2 dmg + burn on a dummy. Bone Choir —
  summon rises (1 minion), Bone Armor plates at Lv2 (absorb 33; the Lv1
  refusal is the gate working). Ranger — shrine present on depth 1, Tab
  opens/closes, I opens/closes, click-to-move walked 4.30 tiles and
  arrived 0.19 from the dest center. `GAME.state` playing throughout the
  final checks; error array empty at every checkpoint.
- Test-hygiene lessons (recorded, not game bugs): (1) `chance` is a top-
  level `const` (a global lexical binding, not a window property) — it
  cannot be stubbed by assignment; `playerDamageRoll` CAN (function
  declarations are window properties), which is how the deterministic
  matrix ran; statistical tests cover what can't be stubbed. (2) A probe
  left a monster beside the player between calls and it killed the 56-hp
  ranger (damage always aggros — the cycle-2/12 lesson again): the suite
  was rebuilt on exiled real monsters + purpose-built dummies (speed 0,
  full schema) and a 9999-hp probe player. (3) The first click-to-move
  probe's endpoint was 1 tile off because the click landed near the
  shrine (the B-018 hit-test outranks move orders by design) — the clean
  re-run, away from the shrine, arrived within 0.19.
- Test hygiene: test-browser `emberfall.*` storage wiped (5 keys), test
  server killed, probe file removed from scratch; working tree limited to
  index.html + js/{classes,world,main,ui,render,items,audio}.js + the four
  standing docs.

**Next priorities:** the backlog re-ranked — B-027 (the five-minute HUD
level-label freshness fix logged this cycle) leads as the cheapest live
improvement, then B-023b (set pity, watch) / B-020 (floor cache, parked on
GPU hardware). Duskshot's own tuning (ARROW_RANGE, volley %, the invuln
window) rides the ledger once real runs accumulate — the telemetry already
tracks its class + variant loadouts. v1.0's remaining items (balance via
death telemetry, audio sign-off, touch tuning) all wait on real-player
data or human ears.

---

## Cycle 29 — 2026-12-12 — B-027 + B-028: HUD level freshness + the Codex

**Changed:**
- **B-027 implemented (the five-minute fix)** — `killMonster` (js/monsters.js)
  now calls `UI.updateTop()` AFTER `gainXp` instead of before, so a kill that
  levels the player shows the new "Lv N" this very frame. Pre-existing wart
  logged cycle 28 and tracked as backlog B-027; one-line reorder, zero risk.
  The banner ("LEVEL 2") and unlock toasts already fired on time — only the
  HUD label lagged until the next kill/gold/depth refresh.
- **B-028 implemented — the Codex, a data-driven reference screen.** The
  KNOWN_ISSUES gap ("no player-facing bestiary preview of what a champion's
  affixes mean; a codex could ride a later UI cycle") is now filled. New file
  js/codex.js renders six sections — The Descent, The Rarity Ladder,
  Champions, Runes, Set Pieces, The Tiers — every number and name pulled from
  the LIVE game tables (RARITY_COLOR, CHAMP_AFFIXES, RUNES/RUNE_IDS, SETS,
  TIERS/TIER_IDS, zoneName, tierUnlocked), so the codex can never drift from
  the game it describes. Files touched: js/codex.js (new), js/ui.js (element
  ref + showScreen toggle + three button wires), js/main.js (handleGlobalKeys
  guard: Esc/P closes the codex, M mutes, I/Tab/skills swallowed), index.html
  (codex overlay + CSS + menu button + pause button + script tag).
  - **Reachability**: a "The Codex" button on the menu (below The Chronicle)
    AND a "Codex" button on the pause screen — so a player can read up on a
    champion mid-run without dying to it first. The back button returns to
    whichever screen opened it ("Back to the menu" / "Back to the pause"),
    and opening it from pause keeps the run frozen (state stays "paused").
  - **Effect texts are deliberately qualitative** where they quote inline
    constants (frost ×0.55 slow, stoneskin ×1.9 hp, swift ×1.32 speed, storm
    zap cadence) — a comment at each row names the source constant, so the
    prose can't silently contradict a future rebalance. Ring radii, rune
    stats, set bonuses and tier multipliers are read straight from the tables.

**Why:** The backlog re-ranked after cycle 28 put B-027 (the cheapest live
improvement) at #1. B-023b (set pity) and B-020 (floor cache) stayed parked —
one needs a playtest/ledger signal that hasn't arrived, the other needs
GPU-verified hardware. With two ranked items blocked, the cycle took the
one-line fix plus the highest-value unblocked gap: the codex, which the
onboarding cycles (26/27) had been circling and KNOWN_ISSUES had explicitly
deferred to "a later UI cycle." It is the single highest-ROI teaching surface
left — it turns every hidden system (rarities, champion auras, runes, sets,
tiers) into readable reference without touching balance.

**Results (node + headless browser playtest, all green, 0 JS errors):**
- `node --check js/*.js` clean (16 files, codex.js included). Static probe
  PASS: every global codex.js references is defined in the game files, no
  undefined globals used, all five new DOM ids present, codex.js loaded by
  index.html, and the B-027 reorder verified (gainXp before updateTop inside
  killMonster).
- **B-027 live**: a real level-up kill through `damageMonster` flipped the
  HUD "Lv 1" → "Lv 2" in the same frame (labelBefore "Lv 1", labelAfter
  "Lv 2"), banner "LEVEL 2" fired, kills 0→1, xp bar reset — the stale-label
  window is gone.
- **Codex, menu path**: opened, all six section headers present, body 7.8 KB;
  vision-reviewed top (rarity ladder + champions), middle (runes) and bottom
  (sets + tiers) — every rune glyph renders as a distinct filled shape in its
  color (◆▲●✦■✚ — **no tofu**), aura ring radii read from the table
  (~1.9/2.3/4.5 tiles), set bonus tiers and tier multipliers + locked hints
  all correct, back button returns to the menu.
- **Codex, pause path + key guard**: Esc→pause, open codex (back label flips
  to "Back to the pause"), press I → inventory stays closed, press Tab →
  automap stays closed (state stays "paused"), Esc → codex closes back to the
  pause screen (run still frozen), Esc → resume to playing. All transitions
  exact, overlays never stack.
- **Regressions**: Tab automap opens/closes, I inventory opens/closes,
  click-to-move walked the player 0.93 tiles to the click point, Cinder Bolt
  spends mana (35→27.5), Immolate Nova correctly refuses at Lv2 with its
  "unlocks at level 4" toast, Chronicle still opens/closes, menu fits at
  1440×741 (scrollable, Codex button stacked cleanly under Chronicle) and at
  an 812×375 emulated viewport, a fresh run boots to depth 1 at full hp.
  `GAME.state` "playing" throughout the combat probes; error array empty at
  every checkpoint and at the final sweep.
- Test hygiene: local server (port 8741) started + killed, probe file removed
  from scratch, no stray browser storage touched; working tree limited to
  index.html + js/{monsters,ui,main,codex}.js + the four standing docs.

**Judgment calls (recorded):**
- **Codex is reference, not a bestiary** — it explains what each system does
  (what an Ember Aura does, what a rune attunes) but does not track which
  specific champions/runes/sets the player has *seen*. A seen/unseen codex
  would need per-run persistence and is new scope; the static reference is
  the ROI-positive core and ships now. Noted as a possible follow-up.
- **Qualitative effect prose over exact constants** — quoting "×1.9 life" or
  the zap cadence verbatim would make the codex a second source of truth that
  can drift on the next balance pass. The prose names the behaviour and the
  source constant lives in a code comment; the table-driven numbers (rings,
  runes, sets, tiers) are the only exact figures shown, and those read live.
- **Reachable from pause, not just menu** — the whole point of reading up on
  a champion is before fighting it, and a menu-only codex can't be opened
  mid-run. The pause entry reuses the existing frozen state (no new game
  state), so it cost one button + one branch in handleGlobalKeys.

**Next priorities:** the backlog is thin after this cycle — B-023b (set
pity/missing-piece bias) and B-020 (floor cache) remain parked pending a
playtest/ledger signal and GPU hardware respectively. The codex opens a new
question worth ranking next cycle: whether a **seen/unseen bestiary layer**
(track which champions, runes, sets and uniques the player has actually
encountered, persist across runs) is worth building on top of the static
reference, or whether the static codex already covers the teaching need.
v1.0's remaining items (balance via death telemetry, audio sign-off, touch
tuning) still wait on real-player data or human ears.

---

## Cycle 30 — 2026-12-12 — B-029: the Codex's seen/unseen layer — the bestiary
**Changed:**
- **B-029 implemented — the Codex is now a collection.** A persistent
  encounter store (new js/bestiary.js) tracks what the player has actually
  faced across every run, and the Codex marks it. Six collections, each keyed
  to the live game tables: **runes** (6, marked on walk-over pickup),
  **set pieces** (10, keyed "setid:piecename", marked at identify),
  **uniques** (6, by name, marked at identify), **champion kinds** (4, marked
  on wake), **champion affixes** (5, marked on wake) and **wardens** (2,
  marked on wake).
  - **js/bestiary.js** — the store: lazy cache, shape-validated load
    (corrupt/blocked/array-shaped values fall back to empty — the ledger's
    rule), best-effort save wrapped so a checklist can never break a run,
    and a `bestiaryChampion(m)` helper (kind + affixes together). The store
    key is assembled from fragments, same pipeline note as the ledger and
    the hall of fame.
  - **Hooks — every encounter path, not just the obvious ones:** rune
    walk-over (world.js); identifyItem for sets + uniques (world.js —
    identification is the true reveal, so unid gear salvaged un-identified
    never counts); champion wakes on ALL THREE paths (world.js seer wake,
    pack-alert wake, and the `damageMonster` hurt-aggro line — struck from
    the dark still counts as faced); the warden's own sight/bump wake
    (bosses.js) **and the pack-alert wake** (monsters.js — see Results: the
    warden can wake THERE, before its own AI ever runs).
  - **js/codex.js** — the seen/unseen rendering: `cxHead` section counters
    (complete sections light jade), `cxSeen` row tags (✓ seen jade /
    · not yet dim), two new sections — **The Wardens** (depth + title +
    glow color, straight from BOSS_DEFS/BOSS_DEPTH) and **The Uniques** (all
    six, name + slot + flavor from UNIQUES) — and **per-piece set rows**
    under each set header ("4 pieces · 1 found"). Bonus-tier rows moved from
    a ✓ to a ◆ glyph: ✓ now means "encountered" and nothing else anywhere in
    the codex.
- **Audit piggyback (found by this cycle's persistence audit): the `best*`
  NaN guard (js/main.js).** A tampered or corrupt `emberfall.bestDepth`/
  `bestGold`/`runs`/`kings` value read as NaN and stuck FOREVER — `5 > NaN`
  is false, so no record could ever beat it again, and the menu printed
  "NaN". `storeNum()` now falls non-finite/negative values to 0. (The rest
  of the persistence layer audited clean: the ledger and hall-of-fame reads
  were already try/catch + shape-validated, writes best-effort.)
- **index.html** — the codex CSS for counters/tags (`.cx-count`,
  `.cx-status`, `.cx-got`, `.cx-no`, `.cx-full`) + the bestiary.js script
  tag (loaded before codex.js).

**Why:** The cycle-29 log left this exact question for this cycle, and the
re-ranked backlog had no other actionable item: B-023b needs a dupe-
frustration signal that hasn't arrived, B-020 needs GPU-verified hardware.
The "awaiting Codex playtest signal" gate on B-029 has no signal path in an
autonomous run — recorded judgment: build it as a PURELY ADDITIVE, reversible
layer (the static codex stays 100% functional underneath; if real playtests
say the codex is unreadable, the layer pulls with zero collateral). It serves
Pillar 2 (loot is the loop) with persistent meta-progress — the counters give
runs a sense of forward movement beyond the hall of fame.

**Judgment calls (recorded):**
- **No ??? hiding.** Unseen entries stay fully readable — names, stats,
  effects. The codex's mid-run value is reading up BEFORE a fight (its pause
  entry exists for exactly that); concealing unseen content would defeat it.
  The collection state rides the ✓/not-yet tags and the counters instead.
- **Marks at identify, not pickup, for sets/uniques** — identification is
  the true reveal (the D2 loop); a set piece salvaged while unid was never
  "faced" as that piece. Runes mark at pickup (the pouch is instant).
- **Champions mark at wake, not spawn** — a champion sleeping in the dark
  hasn't been encountered; all three wake paths mark (sight, pack-alert,
  hurt-aggro) so no fight goes uncounted.
- **Set keys are "setid:piecename"** — piece names are unique across sets
  anyway; the prefix makes the key self-describing and version-safe.
- **The pack-woken warden gets the mark but NOT the AWAKENS banner/roar** —
  the banner lives in the boss's own idle branch and the pack alert has never
  announced wardens (pre-existing; the warden-arrival hint toast from B-026
  covers the teaching moment, and the boss bar appears on wake). Logged in
  KNOWN_ISSUES as a candidate rather than silently expanding scope.

**Results (node + headless browser, all green, 0 JS errors at every step):**
- `node --check js/*.js` clean (17 files). **Node probes: bestiary logic
  16/16** (dedupe, save-on-new-mark, bogus-input no-ops, progress counting,
  reload persistence, corrupt-store fallback + self-heal on next mark,
  four wrong-shape stores, `===true`-only validation, the champion helper,
  the window export). **Static probe 34/34** (every global codex.js now
  references resolves, all nine hook/guard sites present, script order, the
  five CSS classes, no unguarded best* reads remain).
- **Browser — hooks live**: rune walk-over marked `runes.gale`; identifying
  the staged Ashen Court Visage marked `sets["ashen:Ashen Court Visage"]`;
  identifying The Ashen Vow marked `uniques["The Ashen Vow"]`; a husk
  champion struck through `damageMonster` marked kind + affix in one call;
  the sight/bump wake path marked a second champion independently of the
  once-per-run hint dedupe.
- **The pack-alert discovery — this cycle's real find.** The first boss
  probe failed INTERMITTENTLY: the warden woke (`state: chase`) but the mark
  never fired, on clean pages, reproducible 2/2 then 4/6. A state-setter
  stack capture caught it: `idle>chase @ updateMonsters (monsters.js:322)`
  — the **pack-alert loop**. The warden spawns LAST in the monster array
  (spawnMonsters runs before spawnBoss), so regular monsters process first;
  when one spots the player, its 3.5-tile pack alert wakes every idle
  neighbor — including the warden — before `updateBossAI` ever runs. The
  pack alert marked champions but not wardens. Fixed (`else if (o.boss)` in
  the pack-alert branch); re-verified **6/6 fresh seeds, both wake paths**
  (4 via pack alert, 2 via the boss's own AI) all marked.
- **Test-environment discovery (recorded for future cycles).** Mid-session,
  `location.reload()` kept serving the PRE-FIX monsters.js — CloakBrowser's
  path-keyed cache (the cycle-15 family). The "fix not working" experiment
  runs were testing stale code until `Network.setCacheDisabled` + reload
  proved it (live `fn.toString()` checks confirmed both the stale and fixed
  states). **Lesson: after editing JS mid-session, verify the live page's
  function source before trusting behavior, and disable the HTTP cache for
  the whole test session.** This also retroactively explains the cycle's
  first confusing result (the original failure was the real pack-alert gap;
  the "clean page" re-tests were partially stale).
- **Codex rendering**: eight sections; counters exact against the staged
  state (Wardens 0/2, Uniques 1/6, Champions kinds 1/4, Runes 1/6, Set
  Pieces 1/10); 5 seen-marks matching the five staged encounters, 28
  not-yet; menu AND pause paths open, back button returns to whichever
  opened it. Vision-reviewed top/mid/bottom: every glyph renders (no tofu),
  counters sit flush-right on the header baseline, bonus rows read
  consistently with piece rows, tier rows unchanged. One measured nit: the
  status tags sat 0 px from the scrollbar — fixed with 6 px right padding
  (re-measured: 15 px gap, no horizontal overflow).
- **Robustness**: a corrupt bestiary store boots clean (empty, zero errors)
  and self-heals on the next mark; tampered best* values ("abc", "-99",
  "NaN-ish") all fall to 0 with no NaN anywhere in the menu.
- **Regressions**: click-to-move walked ~3 tiles; Tab opens AND closes; I
  opens AND closes; Esc chains correct (inv-close → pause → resume); the
  world ran clean through champion probes, boss wakes and depth jumps.
  `GAME.state` verified at every checkpoint; error array empty throughout.
- Test hygiene: test-browser storage wiped (all `emberfall.*` keys), the
  local server stopped (port verified free), probe files deleted; working
  tree limited to index.html + js/{bestiary,codex,world,monsters,bosses,
  main}.js + the four standing docs.

**Next priorities:** the backlog is genuinely thin — B-023b (watch) and
B-020 (parked) stay gated on signals this run can't produce. The next
unblocked candidates, in ROI order: (1) the pack-woken warden announcement
consistency (banner/roar or deliberate silence — small, named, discovered
this cycle); (2) the per-champion inspect sliver from KNOWN_ISSUES (hover
a champion pre-wake to see what it WILL roll — the codex covers the general
need, this is the last piece of readable danger); beyond those, audit-driven
cycles until real playtest/ledger signal arrives. v1.0's remaining items
(balance via death telemetry, audio sign-off, touch tuning) still wait on
real-player data or human ears.

---

## Cycle 31 — 2026-12-12 — B-030: the pack-woken warden announces itself

**Changed:**
- **js/bosses.js** — extracted `announceWardenWake(m)`: the warden's wake
  announcement (bossRoar + "NAME AWAKENS" banner 1800 ms + shakeCamera 0.35)
  as ONE shared channel. The boss's own idle-branch wake now calls it —
  byte-identical behavior, one source of truth.
- **js/monsters.js** — the pack-alert loop (the cycle-30 stack-capture
  discovery: a warden spawns last in the monster array and can wake HERE,
  before its own AI runs) now calls `announceWardenWake(o)` alongside the
  bestiary mark. A pack-woken warden gets the full presentation.

**Why:** B-030 — the backlog's top-ranked unblocked item, named by cycle 30.
A warden woken by the pack-alert loop got no banner/roar/shake; it just
started chasing. **Judgment: mirror the announcement.** Pillar 3 (readable
danger): the warden is the deadliest entity on its depth and its wake is the
depth's biggest event — a player mid-pack-fight gets no signal from the boss
bar alone while attention is on the brawl. The B-010 "pack-woken monsters
stay silent" convention governs the horde's GROWL chain (distance- and
coin-gated so a waking room doesn't become a growl storm); the warden's
announcement is a one-shot unique event on a different channel — mirroring it
adds zero noise to the horde chain. Consistency: the same warden woken by the
same player action should feel the same no matter which code path fires
first — an implementation detail was leaking into player experience.
- **Recorded judgment — the hurt-aggro path (`damageMonster`) stays SILENT.**
  Striking an idle warden wakes it with no announcement: the attacker already
  has attention on the warden (they are hitting it, or watching their skeleton
  hit it), D2 does not banner on first strike, and the pack alert is the only
  wake path where the threat activates with zero player signal. Verified live:
  a strike on an idle warden wakes + marks the bestiary, zero roar/banner.
- **Recorded judgment — refactor over duplication.** The three announcement
  calls were extracted into a helper rather than copy-pasted into the
  pack-alert branch, so the two presentation paths can never drift apart.

**Results (node + headless browser, all green, 0 JS errors at every step):**
- `node --check js/*.js` clean. **Node probes 12/12**: helper defined and
  wired at both call sites, the old inline roar/banner/shake removed from the
  idle branch, the damage-aggro path textually untouched, helper behavior
  through stubs (roar → banner → shake order exact; banner text exact for
  both wardens: "THE WHISPERER BELOW AWAKENS" / "THE ASHEN KING AWAKENS").
- **Browser — both wake paths, stack-attributed** (wrapper captures the call
  stack inside `announceWardenWake`; cache disabled per the cycle-30 lesson,
  live `fn.toString()` checked before probing):
  - **Pack-alert path**: staged a seer imp 1.3 tiles from the warden with the
    player in its LoS → warden flipped to chase; stack proves
    `updateMonsters (monsters.js:322)`; roar ×1, banner
    "THE WHISPERER BELOW AWAKENS (1800ms)", shake 0.35; boss bar visible with
    the right name; bestiary marked. Counters stayed at 1 across 1.6 s more
    of live chase — no double-fire (the loop skips non-idle monsters, and the
    warden's own idle branch never re-runs).
  - **Boss's own path**: all 23 idle regulars moved outside the 3.5-tile pack
    radius, player placed 5 tiles from the warden with LoS → wake via
    `updateBossAI (bosses.js:151)`, announcement exactly once. Regression
    green — the refactor changed no behavior.
  - **Hurt-aggro path**: strike an idle warden → chase + mark, zero
    announcement (the deliberate silence above, verified).
- **Screenshot** taken inside the banner window and vision-reviewed: banner,
  boss bar, warden name/title label and the B-026 arrival toast all render
  clean; no tofu, no overlap.
- **Regressions**: click-to-move walked 4.82 tiles of a ~5-tile order through
  the real mousedown pipeline (path completed, pathLen 0); Tab opens AND
  closes; I opens AND closes (UI.invOpen); Esc chains pause → resume;
  GAME.state "playing" at every checkpoint; error array empty throughout.
- **Test-environment note (probe bug, recorded):** the first staging attempt
  set `P.path = null` and froze the world with a per-frame
  `updatePlayer` TypeError — `P.path` is an ARRAY invariant (idle = `[]`;
  `findPath` always returns `[]`, never null, so the invariant holds in
  game). Probes must use `[]`. Cycle-30's cache-disabled + stack-capture
  workflow proved itself again: both wake paths were attributed to their
  exact source lines without guessing.
- Test hygiene: test-browser `emberfall.*` storage wiped, local server
  stopped, probe files deleted; working tree limited to js/{bosses,monsters}.js
  + the standing docs.

**Next priorities:** the backlog is thin again — B-023b (watch), B-031
(candidate, needs playtest signal) and B-020 (GPU-blocked) all stay gated.
Added candidate B-032: an automated robustness soak (long headless sessions,
several classes, depth jumps, champion/boss encounters) — rare-path errors
are exactly what cycle 30's stack capture and this cycle's path-attribution
probes keep finding, and a soak would surface them systematically while
seeding the ledger. Beyond that, audit-driven cycles until real playtest or
ledger signal arrives; v1.0's remaining items (balance via death telemetry,
audio sign-off, touch tuning) still wait on real-player data or human ears.

---

## Cycle 32 — 2026-12-12 — B-033: the mouse cursor, made visible (USER REPORT)

**Changed:**
- **index.html** — `#game{...cursor:none}` → `cursor:default`. The canvas hid
  the OS pointer and nothing replaced it: `drawCursor` (js/render.js) only
  paints hover AIDS — the faint tile diamond (alpha 0.22) and the red monster
  ellipse — neither of which is a pointer at the mouse position. On desktop
  the play area therefore had NO visible cursor at all.
- **index.html** — removed the now-redundant `body.touch-device #game{cursor:default}`
  override; it existed solely to undo `cursor:none` on touch devices, and the
  base rule now shows the cursor everywhere. The `.key`-hiding touch rule is
  untouched. No JS changed.

**Why:** mid-cycle user report: "On desktop I don't see a mouse cursor."
A user-reported playability defect outranks the backlog — click-to-move,
click-to-pickup and shrine trading are all pointer-driven, and a player who
cannot see the pointer cannot aim, loot, or trade. **Recorded judgment:
restore the system cursor rather than draw a custom pointer glyph.** A
visible cursor is what D2-class ARPGs ship (the cursor is always visible);
a hand-drawn glyph would add a second cursor system (canvas glyph + DOM UI
overlays), freeze/stale-tracking risks over HUD elements, and new rendering
surface — all for the same user-visible outcome. The in-world hover aids
(tile diamond, monster ellipse, take-me rings, hover labels) stay exactly as
they are: they are the aiming layer ON TOP of the cursor, not a replacement.
This was the audit finding that reshaped the cycle — B-032 (the soak) stays
ranked #1 for the next cycle.

**Results (all green):**
- `node --check js/*.js` clean (no JS touched).
- Browser (local server, `Page.bringToFront`, window error hook):
  - Menu AND in-run: `getComputedStyle(#game).cursor === "default"` (was
    `"none"`); the menu overlay keeps its own visible cursor.
  - Real `mousemove` events over the player's tile (diamond branch) and over
    a live imp (red-ellipse branch) — `drawCursor` exercised both paths,
    `Input.mouse`/`Input.world` tracking intact, error array EMPTY.
  - `touch-device` class toggle still safe (cursor `default` either way —
    the removed override was a no-op, as recorded).
  - Screenshot vision-reviewed: scene, HUD, orbs, minimap all render clean;
    no corruption. (Note: the OS cursor itself never appears in CDP
    screenshots — it is an OS-level overlay; the computed style + live
    event probes are the mechanism-level verification.)
- Deployed to Pages and verified live (curl + grep marker).

**Next priorities:** B-032 (automated robustness soak) stays the top-ranked
unblocked item — this cycle did the full API reconnaissance for it, recorded
here so the next cycle implements fast:
- Harness shape: `tests/soak.js` loaded via `<script>` tag from the local
  server (classic script → sees all global lexical bindings: GAME, P,
  monsters, minions, groundItems, the cast functions, UI, AudioEngine).
  Exposes `window.__emberSoak.run({classes, seeds, wipe})`, an async phase
  runner with a `progress` object for polling, window error/unhandledrejection/
  console.error capture, and per-phase invariant checks (finite P/monster
  coords, entity caps, dungeon-present-while-playing).
- Phase plan per (class × seed): start run (override `GAME.seed` +
  `loadDepth(1)` for a deterministic dungeon) → natural wake + melee
  (`P.target = m`, keepAlive hp top-up every ~80 ms tick) → promote a monster
  to a full-affix champion (fire/frost/storm/stoneskin/swift) and let it
  wake naturally → level-8 skill sweep per class (ember: bolt/nova; bone:
  summon/armor/explosion-after-a-kill; ranger: shot/volley/windstep/impale)
  → loot loop (champion pinata drops, walk-over consumables, synthetic
  canvas-mousedown click-pickup with direct-pickup fallback, identify,
  socket, set-piece equip, equip/drop/unequip churn) → shrine (openShop,
  buy, salvage, rune-bound refusal, closeShop) → `loadDepth(2..10)` with the
  Whisperer fought at 5 (wake by sight, enrage + summon waves at low hp,
  kill → ward shatter + torment unlock) and the King at 10 (ember-rain zones
  seen, kill → victory overlay → newRun) → death paths (hurtPlayer hit-death
  + burn-death, ledger assertions, Rise Again) → UI flows (real KeyboardEvent
  Tab/I/Esc, codex from pause, synthetic click-to-move through the mousedown
  pipeline with monster/item/shrine-avoiding destination filter) → telemetry/
  bestiary/chronicle read-only sweeps. End: `quitToMenu()`, optional storage
  wipe. Budget guard (abort after N minutes) + hard-fail threshold on error
  count. 3 classes × 2 seeds ≈ 5 min wall time.
- Beyond that: audit-driven cycles until real playtest or ledger signal;
  v1.0's remaining items still wait on real-player data or human ears.

---

## Cycle 33 — 2026-12-12 — B-034/B-035/B-036: three USER REPORTS in one pass

**Changed (all three were direct user feedback, shipped in one cycle):**

- **B-034 — "walking over a stairway should not activate it you should need to
  click it."** The step-on auto-descend (the frame-loop `tileTypeAt ===
  STAIRS_DOWN` check, B-005 era) is gone. Clicking the stair is now an order:
  `P.descendOnArrival` walks you over and descends on arrival; clicking while
  standing on it acts at once. Any newer order cancels the walk (move / attack /
  pickup / shop / joystick steering). The ward + victory guards moved verbatim
  into a new `tryDescend()`; `loadDepth`/`newRun` reset the flag. Canvas hint
  now reads "▼ CLICK TO DESCEND ▼".
- **B-035 — "it's possible for the monster to get ontop of the player and then
  attacks miss."** Root cause: separation was monster-vs-monster only, so
  monsters stood INSIDE the player sprite; the 0.5 s i-frame window then
  silently absorbed the swarm's swings (the melee range check itself always
  passed at contact — the whiff was invisible absorption + overlap chaos).
  Fix: a hard, wall-safe push-out pass after separation keeps every monster at
  contact distance (m.r + P.r); exact overlaps nudge deterministically (wobble
  phase — the seeded RNG stream is untouched). The player still passes THROUGH
  monsters (D2-style kiting stays legal — deliberate asymmetry). Absorbed hits
  now READ as hits: pale spark + clank when i-frames/bone-block eat a blow.
- **B-036 — "the boss fights should be in more open areas and the stairs should
  not show up until after a boss is defeated."** Boss depths (5, 10) now carve
  the far room into a wide open circular arena (R = clamp(7..11) around the
  room centre; ~99% open floor — the one clipped tile is always the map border,
  which reads as rim wall). The warden spawns at the arena centre. The stair is
  SEALED: its tile is plain FLOOR, `stairsRevealed: false` gates the draw, the
  map marker, and the canvas hint. `onBossDeath` reveals it — tile flips to
  STAIRS_DOWN, marked explored, "THE WARD SHATTERS" + toast — the stair is the
  reward for the kill. The King's depth ends in victory, so it never reveals.
  `GAME.warded` and the B-026 warden hint carry over unchanged (now doubly
  true: the tile itself isn't a stair until the reveal).

**Results (headless playtest, 0 JS errors throughout):**
- B-034: standing on the stair 1.5 s → depth unchanged, no descend; click
  while standing → descends; click from 2 tiles → walk order (descendOnArrival
  true, path set) → arrives → descends. Depth 1→2→3 verified.
- B-035: exact-overlap monster pushed to 0.935 ≥ minD 0.70, not inside a wall;
  attack from contact distance lands (55→48 hp); i-frame absorb holds
  (48→43 then flat across two more swings) with spark+clank feedback.
- B-036: depth-5 gen — arena openFrac 0.99 (voidInside 1 = border tile),
  bossAtCenter [0,0], sealed stairTile FLOOR, warded true; kill → revealed
  true, stairTile STAIRS_DOWN, corpse at centre; click revealed stair → depth 6.
  Depth-10 King floor: arena + sealed + king centred; king falls → victory
  state, no crash, no reveal needed. Screenshots: sealed arena shows the open
  lair with NO stair pit; revealed shot shows the ember-glow stair + "THE WARD
  SHATTERS" + hoard + level-up (Lv 3, hp 73 — boss xp, correct).
- Test-hygiene note (not a bug): an earlier probe run showed "YOU DIED — Slain
  by Husk" because a chased husk was left next to an idle player ACROSS browser
  calls (wall-clock gap ≫ game time); the clean re-run above is the real
  verification. Future soak scripts: clear aggroed monsters between phases.

**Next priorities:** real-device mobile feedback still the tuning signal (B-013
reminders); B-032 robustness soak remains the top todo candidate; arena rim
torches logged as cheap polish (KNOWN_ISSUES).

---

## Cycle 34 — 2026-12-12 — B-037: the King promotes — runs are no longer finite (USER REQUEST)

**Changed:**
- **User request:** "instead of ending the run after the final boss is defeated
  let the player progress to the next difficulty and start back on floor one.
  Difficulty ramps up with noticeably stronger monsters and the loot gets
  better." The victory ending is gone: `onBossDeath`'s King branch now calls
  `promoteDifficulty()` instead of `GAME.onVictory()`.
- **The promotion ladder (bosses.js `promoteDifficulty`):** King falls →
  `GAME.clears++` → next tier on `TIER_IDS` (Normal → Torment → Hell), with
  `unlockTier` + a `localStorage "emberfall.tier"` write so the menu picker
  follows the earned promotion → banner "THE DEPTHS REBORN — <TIER>" + toast →
  `GAME.fade {to: 1}`: the SAME character (level, gear, gold, runes, choir)
  rebirths at floor 1. Past Hell there is no higher tier: **THE CROWN REFORGES**
  — `GAME.crowns++`, banner "THE CROWN REFORGES — CLOCK N", the same fade.
- **Stronger monsters:** `tierOf` now folds the run's crowns into every
  multiplier (hp/dmg/xp/gold ×(1 + 0.30·crowns)) with an allocation-free fast
  path at crowns 0 (the tuned baseline stays byte-identical). Linear on
  purpose — compounding would run away past clock 3-4. Everything downstream
  (spawn scaling, boss stats, burn/rain damage, xp/gold payouts) rides it
  automatically.
- **Better loot:** new `lootDepth(base)` in items.js — Torment +3, Hell +6,
  each Clock +2 item levels — hooked into all three `rollItem` call sites
  (dropLoot, boss unique, boss set). Rarity weights, ilvl affix scaling, base
  pools and socket odds all follow the boosted depth; gold/xp already rode the
  tier multipliers.
- **Records migrated:** `GAME.best.kings` + best-depth recording moved from
  `onVictory` into `promoteDifficulty` (the run continues — no logRunEnd, no
  overlay). `GAME.clears`/`GAME.crowns` added to the GAME literal + reset in
  `newRun`. `onVictory`/`showVictory` kept but intentionally unreachable
  (KNOWN_ISSUES note; future true-ending candidate).
- **Docs:** ROADMAP pillar 4 rewritten ("Death is informative; the King
  promotes"), bosses.js header + B-036 comment updated, KNOWN_ISSUES note.

**Results (headless playtest, 0 JS errors):**
- Full ladder verified: King #1 on Normal → Torment (depth 1, clears 1, kings
  1, localStorage follows); King #2 → Hell (clears 2); King #3 on Hell →
  **Clock 1** (crowns 1, tierOf("hell").hp 3.1→4.03, lootDepth(1) 1→9).
- Strength: depth-1 husk maxHp 17 (Normal) → 32 (Torment) = ×1.88 ≈ the ×1.9
  tier multiplier (rounding).
- Loot: lootDepth(1) = 4 on Torment floor 1; min ilvl over 30 rolls = 4
  (Normal floor 1 rolls 1–3).
- Carry-over: level 7 → **8** across the first promotion (the King's 620 xp
  levels the character mid-promotion — the NG+ power curve works), gold 500
  intact, state "playing" after the fade.
- Regressions: Whisperer kill does NOT promote (depth 5, stair reveals, run
  continues); `newRun` resets clears/crowns/level; victory state unreachable.

**Design notes (recorded judgment):**
- The menu tier picker follows the earned promotion (localStorage write) —
  quitting after a promotion starts the next run on the earned tier; the
  player can always re-select lower in the menu.
- Crowns are per-run (newRun resets) — a fresh run is always the baseline;
  the endless spiral lives inside one run, D2-NG+ style.
- The promotion fade reuses the descent mechanism (`GAME.fade {to: 1}`) —
  no new transition code, and the ward/victory guards never see floor 1.

**Next priorities:** B-032 robustness soak (top todo candidate — now with
NG+ paths in its scope: promotion fades, crown scaling, ladder runs);
real-device mobile feedback; arena rim torches (cheap polish).

---

## Cycle 35 — 2026-12-12 — B-038: the choir fights (USER REPORT)

**Changed:**
- **User report:** "the summoned skeletons are useless, they dont really attack
  monsters or follow close enough. they should be a little stronger." Three
  distinct causes, three fixes — all in `js/summons.js` (+ one line in
  `loadDepth`).
- **"dont really attack monsters" — the acquisition bug:** the target scan
  picked the NEAREST monster within 9 tiles *regardless of walls* — a skeleton
  would latch onto prey in wall-shadow and grind into the geometry (seek's
  blind-drift fallback pushes at 0.7× into whatever blocks the path). Now:
  acquire 10 tiles / keep 13, **LoS-first** — the nearest *visible* monster
  wins over the nearest pathable one; only when nothing is visible does it
  commit to the pathable target (A* around).
- **"follow close enough" — the pace gap:** minions moved at 2.7 (bulwark 2.3)
  against the player's 4.3 — any real movement left the choir trailing. Speed
  is now 3.5 / 3.0 (still slower than the player — they escort, they don't
  outrun), and the idle hover radius tightened 3.2 → 2.4 tiles.
- **"a little stronger" — base bump + the scaling the choir never had:**
  base hp (16 + 5·lvl) → (22 + 6·lvl), dmg 2–5 → 3–6, swing cycle 0.9s →
  0.7s. More importantly, cycle 34's NG+ tiers scaled monsters, bosses, and
  loot but **not minions** — a depth-1 skeleton was paper at depth 10 on
  Hell. New `retuneMinion(s)` recomputes hp/dmg/speed from the CURRENT depth
  and tier: hp ×(1 + depth·0.08) ×√(tier.hp), dmg ×(1 + depth·0.06) ×
  √(tier.dmg) applied per swing (`dmgScale`). Soft sqrt on tier multipliers —
  the choir is a screen of skeletons, not a raid boss. Called at summon AND
  in `loadDepth`'s choir-reposition loop: the choir descends with you and
  hardens as it goes ("gain the bonus, keep the damage" — retuning never
  heals away earned chip damage, never one-shots a wounded skeleton).

**Results (headless playtest, 0 JS errors):**
- Engagement trajectory (husk 4 tiles away, LoS): dist 1.06 → 0.94 → 0.35 →
  0.08, husk 17 → 12 → 9 → 3 → dead in ~2.5 s (old math: ~4.4 s+ at 3.9 dps
  + slower approach); skeleton tanked 4 damage back (the soak role works).
  After the kill the skeleton correctly dropped target and re-hoovered.
  (Probe note for future testers: the post-kill "25 tiles" samples were the
  probe measuring a DIFFERENT husk on the floor — `monsters.find` returns the
  first match; the skeleton itself was hovering at the player as designed.)
- Stats: Lv1 depth-1 Normal summon = 30 maxHp / 3–6 dmg / ×1.06 scale /
  speed 3.5 ✓. Follow: player teleported 7 tiles away → skeleton closed to
  2.12 within hover range in 3 s ✓.
- Retune: loadDepth(5) → 39 maxHp (28×1.4) / ×1.3 dmg, wounded skeleton kept
  its damage (35/39 after retune) ✓; Torment retune → 54 maxHp (39×√1.9) /
  ×1.57 ✓.
- `node --check` clean on all files.

**Next priorities:** B-032 robustness soak (now with NG+ + choir-retune paths
in scope); real-device mobile feedback; arena rim torches (cheap polish).

---

## Cycle 36 — 2026-12-12 — B-039: doorways fit the wardens (USER REPORT)

**Changed:**
- **User report:** "the floor 5 boss can't get through doorways to attack you."
  Root cause: `moveWithCollision` blocks movement whose 4-corner AABB (radius
  r) touches a solid tile. Corridors are 1 tile wide (half-width 0.5); the
  Whisperer's r is 0.6 and the King's 0.68 — so a warden's corners landed in
  the wall tiles at EVERY doorway threshold. A* found the path; the body
  couldn't follow. The boss vibrated at the threshold forever.
- **Same bug, silently, elsewhere:** Gravebound Brutes (r 0.52 — 1.04 across,
  wider than a corridor) and champion brutes (0.52 × 1.25 = 0.65) also could
  not fit 1-tile doorways. Husks/rattlers/imps (0.28–0.36) always fit.
- **Fix — separate MOVE radius from visual/combat radius:** every monster
  spawns with `moveR = Math.min(r, 0.42)` (fits a 1-tile doorway with margin);
  bosses get `moveR: 0.42` at spawn. All 13 movement call sites (monsters.js
  chase/windup/dash/strafe/retreat/idle/followMonsterPath ×2, bosses.js
  chase/windup/cast/dash/idle) now pass `m.moveR || m.r`. The visual/combat
  `r` is untouched everywhere it matters: rendering (shadow/telegraph rings),
  B-035 player push-out (combat space), attack reach, minion spacing.
  Small monsters are byte-identical (moveR === r for 0.28–0.36).

**Results (headless playtest, 0 JS errors):**
- Doorway physics unit (1-tile corridor segment): pushed with r 0.6 → moved
  0.00 (BLOCKED, the old bug); pushed with moveR 0.42 → moved 0.50 (PASSES).
- E2E #1: Whisperer at arena centre, player teleported 38.6 tiles away
  (stragglers cleared): monotonic close 38.6 → 4.1 over 25 s with NO stalls
  (pre-fix: stuck at the first doorway forever); one whisper-nova cast en
  route (d≈7, player-gated set piece firing as designed).
- E2E #2 (arrival proof): 15.4 → 2.4 tiles in 12 s — reached and engaged at
  melee range. Trajectory: [15.4, 13.8, 11.9, 10.3, 8.4, 6.6, 4.9, 3.5, 3,
  2.9, 2.9, 2.4].
- Radii: boss {r 0.6, moveR 0.42}, King {r 0.68, moveR 0.42}, brute {0.52 →
  0.42}, husk {0.36 → 0.36 unchanged}. Grep audit: the only remaining bare
  `m.r` movement call is the B-035 push-out (intentional — combat space).
- `node --check` clean on all files.

**Design note (recorded judgment):** moveR is a spawn-time constant per
entity — champions keep moveR 0.42 even when their visual r grows to 0.65
(the bigger sprite still reads as a threat; the body slips through doorways).
If doorway-clipping visuals ever bother players, the alternative is widening
corridors on boss depths — rejected: it changes dungeon feel, while moveR is
invisible except where it matters (doorways).

**Next priorities:** B-032 robustness soak (NG+ + choir + doorway-chase paths
now in scope); real-device mobile feedback; arena rim torches (cheap polish).

---

## Cycle 37 — 2026-12-12 — B-040: sockets you can actually find (USER REPORT)

**Changed:**
- **User report:** "I played a few runs and never found an item with sockets."
  Diagnosis: **the rolls were never broken** — rollItem applies rollSockets to
  every non-unique branch (28% + 2%/depth, seeded RNG, identify preserves
  sockets, uniques socket-less by design). The failure was DISCOVERABILITY:
  - the hover tooltip (`itemStatLines` — the surface players actually read)
    had **no socket line at all**;
  - the pickup toast said nothing about sockets;
  - the only surface showing them was the tiny inventory sub-line ("◊ N open
    sockets"), easy to miss across dozens of drops.
- **Fixes:**
  - `itemStatLines` now appends the socket line: "◊ N open socket(s)" while
    empty, "◊ ◆▲ socketed" (rune glyphs) when full — it rides every tooltip
    that uses the shared line builder.
  - The pickup toast carries the count: "Picked up: <name> ◊2" — the drop
    moment is when players decide what's worth keeping. (Consistent with the
    inventory sub-line, which already showed ◊N on unids.)
  - `rollSockets` floor 0.28→0.34, double-socket 0.3→0.35 — sockets must be
    FOUND, not just rolled; deeper gear still scales (+2%/depth, cap 50%).
  - Rune fuel 2.5%→4% per normal kill (champions 12%, bosses guaranteed) —
    socketed gear without fuel is a dead loop.

**Results (headless playtest, 0 JS errors):**
- 400 rolls at depth 3: 44.1% of non-unique drops socketed (14.2% double);
  uniques socket-less as designed; sets roll their own.
- Tooltip: "◊ 2 open sockets" (empty) ✓; "◊ ◆▲ socketed" (both filled) ✓;
  no line for socketless gear ✓. (Probe note: a first test showing "◊ 1 open
  socket" on a 2-socket item with ONE rune was CORRECT output — the glyph line
  only appears when every socket is filled.)
- Pickup toast: "Picked up: Vile Wrapped Boots of the Fox ◊2" ✓.
- identifyItem preserves sockets/runes ✓. Rune rate over 2000 kills: 3.3%
  (design 4%, seeded-sample variance) ✓.
- `node --check` clean.

**Next priorities:** B-032 robustness soak; real-device mobile feedback; arena
rim torches; possible follow-up — surface sockets on GROUND drops (alt-text /
glint) if players still miss them.

---

## Cycle 38 — 2026-12-12 — B-041: click-and-drag steering (USER REPORT)

**Changed:**
- **User report:** "click and drag controls should work." The mouse had no
  drag handling whatsoever — mousedown fired the click order and nothing
  happened after (the B-013 touch drag-steer existed, but the mouse was
  second-class: no way to steer with it at all).
- **Fix (core.js): mouse drag-steer mirrors the touch joystick.** The click
  order still fires on mousedown (instant response — the character starts
  walking at once); crossing the 12px drag threshold activates the same
  steering (world.js's joystick branch cancels the walk and takes over; same
  60px magnitude cap); mouseup or window blur ends it (a release outside the
  window can't strand the stick). The right button stays skill-only (right-
  drags don't steer). A press that never crosses the threshold is just the
  click it already was.
- No world.js change (the joystick steering branch is shared) and no touch
  handler change — the B-013 path stays untouched, already real-device-hard
  (preventDefault + passive:false on all three handlers; touch-action:none +
  user-select:none in CSS).

**Results (headless playtest with REAL CDP input events, 0 JS errors):**
- Right-drag: joystick [1,0], path cleared (0 — steering cancels the walk),
  player moved +3.14/−3.0 tiles (screen-right, the exact iso projection of a
  rightward drag); release → joystick [0,0], movement stopped.
- 5px wiggle: no steering (joystick [0,0]); the press's click order survived
  (path 7).
- Plain click: path set — click-to-move unharmed.
- Right press + drag: bolt cast (mp 50→30), joystick stayed [0,0] — right
  button is skill-only.
- Touch smoke: drag → joystick [1,0] + touch-device class; end → [0,0].
- `node --check` clean.

**Next priorities:** B-032 robustness soak; real-device mobile + mouse
feedback; arena rim torches; possible follow-up — surface sockets on ground
drops if players still miss them.

---

## Cycle 39 — 2026-12-12 — B-042: hover comparison (USER REPORT)

**Changed:**
- **User report:** "hovering an item in the inventory should compare it to
  the currently equiped item."
- **ui.js `showTooltip`:** identified inventory gear now gets a
  "vs <worn item>" section between the socket strip and the flavor line:
  per-stat-group deltas — Damage and Fire as combined min/max ranges
  ("+2 / +4"), plus Defense, Life, Mana, Critical, Movement, Life steal —
  colored green (+) / red (−) D2-style, with a grey "Stats identical" line
  when nothing differs (the swap is set/cosmetic-driven).
- **Guardrails:** the worn item itself never compares (identity check vs
  `P.equip` — it IS the baseline); an empty slot shows nothing (equipping
  into it is a pure gain); unidentified gear never compares (the unid branch
  returns before the section — no stat leaks); rings compare against the worn
  ring (ringA preferred, else ringB).
- **index.html:** `.tt-compare` / `.tt-cmp-*` styles mirror the `.tt-set`
  block (border-top separator, Georgia header; green #8fd694 matches the set
  bonus green; muted red #e0645a; dim grey for identical).

**Results (headless playtest, 0 JS errors):**
- Better weapon vs starter: "vs Worn Sword" + Damage "+2 / +4", Defense
  "+2", Critical "+3%" — all green, exact delta math ✓.
- Equipped-item hover: no section ✓. Unidentified: no section ✓. Empty slot:
  no section ✓.
- Ring maps to the worn ringA: "vs Old Band", Life "+6", Critical "+2%" ✓.
- Identical stats: "Stats identical" ✓.
- Real hover (CDP mousemove onto an inventory cell): the tooltip renders the
  section at the cursor ✓ (screenshot reviewed: clean layout, green rows).
- `node --check` clean.

**Next priorities:** B-032 robustness soak; real-device mobile + mouse
feedback; arena rim torches; possible follow-ups — sockets on ground drops,
comparison for salvage previews at the shrine.

## Cycle 40 — 2026-12-13 — B-032: the robustness soak (harness + two real finds)

**Changed:**
- **js/soak.js (new, ~460 lines) — the automated robustness soak.** Loads
  ONLY when the URL carries `?soak` (conditional loader in index.html after
  main.js; normal play never touches it). It hijacks requestAnimationFrame
  and drives `frame()` with a synthetic clock — minutes of sim in seconds of
  wall time (~640 steps/s, 30 sim-min ≈ 2.7 min wall) — with renderGame
  throttled to every 24th frame, UI per-step DOM writers stubbed, and
  setTimeout rerouted through a sim-time scheduler (the death overlay,
  toasts and banners behave exactly as for a real player, deterministically;
  sim timer ids start at 100000 so they can never collide with the soak's
  own real-timer chunk scheduler). A bot plays: hunts the nearest living
  monster (the real target AI chases + swings), class-aware tap-cast skills
  via `mobileCastSkill` (the touch-button path), potions under pressure,
  click-pickup loot orders, shrine walks (buy + salvage), inventory
  management (identify / socket / equip / drop), descend orders on cleared
  floors, automap blinks, and Rise Again on death with class rotation +
  every-7th-run dailies. Errors are captured at every layer: per-step
  try/catch with full context (state/depth/class/hp), window error +
  unhandledrejection listeners, console.error wrapper; a 90-s no-progress
  watchdog records stuck warns. API: `Soak.start({minutes, classes})`,
  `Soak.report()`, `Soak.stop()`; `?soak=1&minutes=30&classes=ranger`
  auto-starts. `finish()` restores every override, resets main.js's `last`
  clock (a top-level `let`, reachable as a bare identifier) and restarts
  the live loop so the page stays inspectable.
- **js/main.js — negative-dt clamp (insurance).** `if (dt < 0) dt = 0;` in
  frame(): a synthetic-clock handoff (or any future clock jump) can no
  longer run the world backwards for one frame. Real rAF timestamps are
  monotonic, so this is pure defense.
- **js/world.js — the Duskshot wall deadlock (SOAK FIND #2, a real game
  bug).** The ranger's target branch stopped at ARROW_RANGE and fired —
  with NO line-of-sight check. A monster shielded by a wall inside arrow
  range deadlocked her forever: arrows plinked into the wall, she never
  closed, the fight (and any bot/AFK player) never resolved. Fix: standing-
  and-firing now requires `hasLineOfSight`; without it she closes the gap
  like any other target. Melee is untouched (`canSee` is constant-true for
  non-rangers — the chase/fire condition is byte-identical there).

**The soak found two bugs in its own first hour (fixed in-cycle):**
1. **The harness's synthetic clock never advanced** — `stepOnce` incremented
   the report counter but not `simNow`, so every frame after the first ran
   with dt = 0: the world was frozen from step 2 while the bot "played"
   (the first 30 sim-min produced 1 kill and a stuck-warn). Caught by
   wrapping updatePlayer and dumping branch state — every frozen record
   showed `dt: 0` with a live target and a valid path. One-line fix
   (`simNow += DT * 1000`), then the same soak ran 610 kills deep.
2. **Stale-cache false alarm** — the first post-fix ranger re-run still
   stalled; `updatePlayer.toString().includes('canSee')` proved the page
   had served a cached world.js. With `Network.setCacheDisabled` the fix
   loaded and the stall was gone. (Test-harness note, not a game bug —
   but recorded because it nearly sent the cycle chasing a ghost.)

**Results (headless playtests, 0 JS errors everywhere):**
- **30 sim-min Ember soak (Normal→Torment→Hell):** 108,000 steps, 610
  kills, level 18, 7,436 gold, 23 descents, depth 10 reached twice, **2
  NG+ promotions** (Whisperer → Torment, King → Hell — the B-037 ladder
  exercised end-to-end for the first time), 0 errors, 0 warns beyond the
  two promotion notes. The bot never died on a geared character — noted
  below as a balance observation, not a defect.
- **6 sim-min Hell soak (fresh level-1 Ember):** died at depth 3 to a
  champion ("Bone-broken Husk"), death overlay → Rise Again → class
  rotation to Bone Choir — the full death/restart/rotation path verified.
- **6 sim-min Ranger soak:** pre-fix it stalled at depth 1 (the deadlock
  above, reproduced deterministically: target 7.9 tiles away, no LoS,
  path available, arrows into the wall). Post-fix: 34 kills, 4 descents,
  died to a Gravebound Brute, rotated on — the deadlock is gone.
- **Normal-page regression:** `window.Soak` undefined without `?soak`;
  menu → Descend → click-to-move → Q summon (mp 48→37, 1 minion) → I/Esc
  inventory → Tab/Tab automap all green; daily probe: `newRun(null,
  'daily')` → mode "daily", seed === `todayDailySeed()`, run playable;
  screenshot vision-clean (HUD, iso render, skill bar, no tofu); 0 errors.
- `node --check` clean on all 18 js files.

**Judgment calls (recorded):**
- The soak bot is a crude instrument on purpose — it exercises code paths,
  not difficulty. Its 30-min survival on a geared Hell-tier character is
  NOT balance evidence (it potions, kites and re-targets every 0.4 s with
  machine consistency); real-run telemetry remains the balance source.
- renderGame throttling (every 24th frame) keeps the draw path in the
  sweep without dominating wall time; a render-only crash would still
  surface within ~0.4 sim-s.
- The harness ships in the repo (public, ?soak-gated): it is a diagnostic
  tool future cycles can re-run, and its writes stay in the tester's own
  localStorage.

**Next priorities:** arena rim torches (cheap polish, KNOWN_ISSUES note);
real-device mobile + mouse feedback; sockets on ground drops; per-champion
inspect (B-031) only if playtest signal arrives; consider a scheduled soak
run as a standing regression gate once the backlog thins.

## Cycle 41 — 2026-12-13 — B-043 + B-044: sockets at the pick-up decision, torches for the lair

**Changed:**
- **js/render.js — B-043: sockets on the ground hover label.** The gear
  hover/near label stack (name → rarity·iLvl → click hint) gained a socket
  line between the rarity line and the hint: unid gear teases the count
  D2-style ("◊ N socket(s)"), identified gear reuses `socketSummary`
  verbatim ("◊ N open sockets" / "◊ ◆▲ socketed" — dropped gear keeps its
  seated runes, `dropFromInv` pushes the same object, so both states are
  reachable on the ground). Any rarity can socket (rollSockets covers
  commons too), so the line is rarity-agnostic. This closes B-040's
  findability loop at the moment it matters: the ground label IS the
  "is this worth a bag slot?" decision point.
- **js/dungeon.js — B-044: arena rim torches.** The warden lair (B-036) is
  carved OUTSIDE the far room's rect, so the room-edge torch pass never
  reached it — the boss arena was lit by the player's light + the warden's
  glow alone (KNOWN_ISSUES, cycle 33 note). New pass, boss depths only:
  ring the arena rim with up to one torch per 45° sector (8 sectors), each
  sector keeping its OUTERMOST VOID-adjacent arena tile. Doorways stay
  torch-free by construction (the rim test needs a VOID neighbour, and
  corridor tiles are floor). Pure render data — the sprite/glow/light
  passes read `dun.torches` directly, so rim torches ride the existing
  explored-gated lighting automatically; the `rim: true` flag is the
  tuning handle if playtests ever want them dialed back.

**Results (headless playtests, 0 JS errors everywhere):**
- `node --check` clean on all 18 js files.
- **B-044 node probe: 874/874.** Depths 1–10 × 6 seeds: boss depths carry
  4–8 rim torches, every one on arena FLOOR, inside the radius,
  VOID-adjacent, tile-centred, ≥3 tiles from the boss centre, never on the
  stair tile, at most one per sector; generation deterministic per seed;
  non-boss depths have arena === null and zero rim torches, and legacy
  torches carry no `rim` key (byte-identical shape). King-floor arena R
  stays clamped [7,11].
- **B-044 live:** depth 5 — 8 rim torches, 0 geometry violations, boss at
  arena centre, stair sealed (FLOOR); depth 1 — 13 room torches, 0 rim,
  arena null. Screenshot: torch flames ring the lair rim, the arena reads
  as a lit place, HUD/minimap/boss bar intact.
- **B-043 live (lootLabel capture wrapper):** all four states exact —
  magic 2-open → "◊ 2 open sockets"; unid rare 1-socket → "◊ 1 socket"
  under "Unidentified"; identified ◆▲-socketed → "◊ ◆▲ socketed";
  socketless common control → no socket line, no rarity line. Stack order
  verified (name → rarity → sockets → hint). Screenshot vision check: the
  ◊ glyph and · separators render, no tofu, label legible at the cursor.
- **Regressions:** pickup click on the socketed drop (ground cleared,
  item in pack), click-to-move via synthetic AND real CDP mouse events,
  Tab automap open/close (real keyDown/Up with code), I→inv / Esc→playing,
  death overlay ("Slain by The Whisperer Below" — the B-011 killer-name
  readout, seen live when the probe arena got lethal), 0 errors.

**Judgment calls (recorded):**
- **B-043 unid convention:** the ground label uses the spaced "◊ N
  socket(s)" for unid (matching the inventory tooltip's spacing) rather
  than the inventory sub-line's compact "◊N" — one consistent convention
  within the label stack; the compact ◊N survives on the pickup toast and
  the inventory unid sub-line.
- **No defensive guard in `socketSummary` for unknown rune ids:** the
  capture probe threw on fake ids ("r1") — but no game path can produce
  them (rune drops `pick(RUNE_IDS)`, seating validates against held
  runes), so per the cycle-6/15 rule the guard would be dead code. The
  throw was a probe artifact, not a defect.
- **Probe artifacts (testing notes, not game bugs):** the probe guessed
  `P.maxHp` (the real field is `P.stats.maxHp`) and corrupted the player's
  HP to NaN mid-session — repaired, re-shot; the game's own hp math was
  never exposed. Key-event probes must carry `code` (the input layer reads
  `e.code`), not just `key`.
- **B-044 sector count 8:** one torch per 45° gives a ring readable at
  every arena radius (R 7 → torch every ~5.5 tiles, R 11 → ~8.6); the
  `SECTORS` constant is the single knob. Rim torches complement (not
  replace) the far room's 1–2 room-edge torches, which survive inside the
  arena for square-ish rooms.

**Next priorities:** real-device mobile + mouse feedback; per-champion
inspect (B-031) only if playtest signal arrives; a scheduled soak run as
a standing regression gate now that the backlog thins (cycle 40 note);
B-023b set pity only if ledger/playtest dupe frustration appears.

## Cycle 42 — 2026-12-13 — B-045: the soak gate knobs — Crown Reforges + daily coverage closed

**Changed:**
- **js/soak.js only** (harness, `?soak`-gated — normal play never loads
  it; game code byte-identical to cycle 41):
  - **`promote=N` knob** (option + `?soak` URL param): after EVERY run
    start — the first run and each Rise Again — call `promoteDifficulty()`
    (the real King-fall handler) N times. This is the forced-promotion
    probe the cycle-40 KNOWN_ISSUES note suggested. From Normal, N=3
    walks the full B-037 ladder (Normal → Torment → Hell → **Crown
    Reforges, Clock 1**) and re-applies on every restart, so the
    compounded tier multipliers run all soak instead of once-maybe
    (newRun resets clears/crowns but NOT the tier — the promoted state
    survives deaths by construction). Clamped to [0, 12].
  - **`daily=1` knob**: force daily mode on EVERY run (the every-7th-run
    daily becomes every run) — the fixed-seed path through the bot's
    rotation instead of only via direct probe.
  - **Report coverage counters**: `maxCrowns` / `maxClears` (highest
    GAME.crowns / GAME.clears seen, tracked in trackProgress) + an opts
    echo (promote/daily), so a gate run's verdict is mechanical:
    maxCrowns ≥ 1 = the Crown Reforges loop ran; errorCount = 0 = clean.
- **The standing gate protocol** (recorded in BACKLOG for future cycles):
  before risky changes land, run `?soak=1&promote=3&minutes=8` (crown +
  ladder coverage), `?soak=1&daily=1&minutes=4` (daily coverage), and a
  defaults sweep `?soak=1&minutes=30` (the cycle-40 baseline); PASS =
  errorCount 0 + maxCrowns ≥ 1 + no stuck warns beyond soft signals.

**Results (headless playtests, 0 JS errors everywhere):**
- `node --check` clean on all 18 js files; 15/15 static probes on the new
  knob wiring (opts clamp, both call sites, mode expression, URL parser,
  report fields, reset-on-start).
- **Sweep A — `?soak&promote=3&minutes=8`:** 28,800 steps, **0 errors,
  0 warns**, `maxCrowns=3` — the Crown Reforges branch ran at Clock 3
  (tierOf compounded ×1.9) for the whole soak, through death → Rise
  Again → re-promotion cycles. (The test browser's localStorage carried
  `emberfall.tier=hell` from cycle 40, so the forced promotions entered
  the crown branch immediately — the knob works from any starting tier;
  from Normal, N=3 is the ladder walk.)
- **Sweep B — `?soak&daily=1&minutes=4`:** every finished run recorded
  `mode: "daily"` with the deterministic daily seed; 0 errors, 0 warns.
- **Gate run — `?soak&minutes=30` (defaults, the cycle-40 budget):
  108,000 steps, 156.8 s wall, 0 errors — and the cycle-40 coverage gap
  closed WITHOUT the knob: the bot climbed the persisted Hell tier to
  depth 10 and **felled the King naturally** → the warn line
  "NG+ promotion — tier hell, crowns 1, clears 1" → the run CONTINUED
  (level 20, 436 kills, 7,264 gold at budget end). The third promotion
  the cycle-40 soak never reached happened organically this time. One
  soft stuck-warn on a cleared depth-6 floor (bot mid-path, 0 monsters —
  progress resumed; warn-only by design, the watchdog working as
  intended).
- **Normal-page regression:** `window.Soak` undefined without `?soak`;
  real Descend click → playing (62/62 Bone Choir — persisted class);
  I → inv → playing; Tab open + close (the B-026 automap hint toast
  fired on first Tab — seen in the screenshot); HUD seed line carries the
  tier marker ("seed d3un34 · hell"); fresh run shows `crowns: 0` (the
  NG+ reset is intact on the normal path); 0 errors; screenshot
  vision-clean (no artifacts, no tofu, HUD/minimap/orbs legible).
- Test server killed after the run; working tree limited to js/soak.js +
  the four standing docs.

**Judgment calls (recorded):**
- **B-045's scheduling half is an operator action, not shipped here:** a
  periodic cron needs a scheduling surface this run doesn't have (and the
  run rules forbid creating cron jobs). The in-repo half ships complete:
  the knobs close both recorded coverage gaps, and the gate protocol
  above makes "soak before risky changes land" the standing practice.
  A weekly-cron variant stays available for the user to green-light.
- **Forced promotions use the real `promoteDifficulty()` handler** (not a
  state hack): the sweep exercises the actual King-fall code path —
  banner, toast, victory sfx, the floor-1 fade rebirth — not just the
  counter math.
- **`promote` re-applies on every restart** (rather than only the first
  run): a hell-tier climb from level 1 is lethal enough that a
  one-shot promotion would likely never survive to the interesting
  depths; re-applying makes the crown state deterministic coverage. The
  trade (less deep-floor content per run) is acceptable for an error
  sweep — depth content is covered by the defaults sweep.
- **The cleared-floor stuck-warn is left as-is** — it is the watchdog's
  designed soft signal (a 0-monster floor with a long walk can trip the
  90 s no-progress clock); promoting it to an error would cry wolf.

**Next priorities:** real-device mobile + mouse feedback; audio sign-off
(human ears); balance via death telemetry once real runs accumulate;
per-champion inspect (B-031) only if playtest signal arrives; B-023b set
pity only if dupe frustration appears. The backlog is thin — the next
cycle should either pick a v1.0 polish item above or wait for playtest
signal rather than manufacture scope.

## Cycle 43 — 2026-12-13 — B-046: the standing gate ran on the live build + the cleared-floor stall fix

**Context:** the backlog was thin by design (cycle 42): B-031/B-023b await
playtest signal, B-020 is blocked on GPU hardware, and the remaining v1.0
polish items (audio sign-off, real-device feedback, death-telemetry balance)
all need human input. Per the cycle-42 guidance ("pick a v1.0 polish item or
wait for signal rather than manufacture scope"), this cycle ran the standing
regression gate (B-045 protocol) against the LIVE Pages build, then hardened
the one soft signal the gate kept producing.

**Changed:**
- **Gate protocol executed against the live build** (fresh localStorage =
  fresh-player state):
  - Sweep A `?soak&promote=3&minutes=8`: 28,800 steps, 0 errors, 0 warns,
    maxCrowns 3 / maxClears 3 — the crown branch ran from a pristine Normal
    state. PASS.
  - Sweep B `?soak&daily=1&minutes=4`: 14,401 steps, 0 errors, every finished
    run `mode: daily` on the deterministic daily seed. PASS.
  - Sweep C `?soak&minutes=30` (defaults): 108,000 steps, 0 errors, organic
    NG+ promotion (the bot felled the King — crowns 1, clears 1), maxDepth 10,
    15 descents. One soft stall warn (depth 6, "monsters 0, target none") —
    the SAME signature cycles 42 and the first 43 run produced. PASS with
    the recurring soft signal.
  - Normal-page regression on the live build: `Soak` undefined, Descend click
    → playing (ember/normal fresh state), real canvas click moved the player
    3.86 tiles, I→inv→Esc→playing, Tab toggles GAME.mapOpen (canvas-drawn
    overlay — the probe initially looked for a DOM element that does not
    exist; the automap is canvas-rendered), persistent error hook (installed
    via Page.addScriptToEvaluateOnNewDocument so it survives navigations)
    empty, screenshots vision-clean (automap + play frame, no tofu/artifacts;
    the vision model's two flags — same-glyph legend markers and a "W vs E"
    hotkey — were checked against map.js/classes.js and are by-design/
    misread, not defects).
- **B-046: the cleared-floor stall fix (js/soak.js, harness-only).** Root
  cause of the recurring stall warn: the bot's random-wander branch (±12
  tiles, re-issued every 1.2 s with `descendOnArrival = false`) fought the
  descend branch's stair path (re-issued every 1.0 s), so on cleared floors
  the bot random-walked instead of descending. Fix: hoist `floorCleared`
  once per step; the wander branch's random-walk arm is skipped on cleared
  floors (the loot arm stays — deliberate and self-terminating); the descend
  branch reads the same hoisted flag (semantics byte-identical: `floorCleared`
  ≡ `!anyAlive`). Uncleared floors are untouched by construction.
- **Implementation near-misses (caught in review, recorded):** the first
  patch gated the whole loot+wander branch on `!floorCleared` — which would
  have killed the bot's item-pickup coverage entirely, because `nearestLiving()`
  has no distance cap, so the loot branch ONLY ever fires on cleared floors
  (with any living monster, `P.target` is always set). The gate was narrowed
  to the random-walk arm only. Also caught and fixed in-review: an inverted
  `if (!floorCleared)` in the descend branch (would have descended on
  UNCLEARED floors) — corrected to `if (floorCleared)` before any test ran.

**Results (local build, 0 JS errors everywhere):**
- `node --check` clean on all 18 js files.
- **Forced cleared-floor probes (3/3):** monsters killed mid-run on the local
  build → the bot descended in 1.7–1.8 s every trial (depth 1→2, 1→2, 2→3),
  0 stall warns, 0 errors; one trial picked up a ground item on the cleared
  floor (inv 0→1) — the loot arm survives the gate.
- **Post-fix 30-min defaults sweep:** 108,000 steps, 0 errors, 0 stall warns
  (only the 2 organic NG+ promotion warns — torment + hell), 27 descents,
  2 organic promotions, 679 kills, 9,581 gold, inventory reached the 24-slot
  cap (loot coverage intact). Pre-fix comparison: the same sweep produced a
  stall warn in 2 of 3 recent runs (cycle 42 + cycle 43 first run). Honest
  caveat: the stall is intermittent (layout/seed-dependent — the instrumented
  pre-fix run also showed 10 cleared-floor episodes with prompt descents), so
  a single clean run is not proof by itself; the mechanism fix + 3/3 forced
  probes are the evidence.
- Normal-page smoke on the local build: Soak undefined, Descend → playing,
  Tab map toggle, 0 errors. Test server killed after the run.

**Judgment calls (recorded):**
- **No feature work this cycle.** Every open backlog item is gated on human
  signal or hardware; manufacturing scope was explicitly ruled out by the
  cycle-42 guidance. The gate run + its one real find (B-046) is the
  highest-ROI autonomous work available.
- **The fix is harness-only** (js/soak.js, `?soak`-gated) — the live game
  code is byte-identical to cycle 42. Zero risk to the playable site, which
  is the point of the soak layer.
- **Wander skipped on cleared floors, not made "smarter":** the minimal fix
  is the gate; a smarter cleared-floor wander (e.g. waypoint touring) would
  be harness scope creep with no coverage benefit the descend order does not
  already provide.
- **The gate protocol stays three sweeps** (promote=3 / daily=1 / defaults) —
  this cycle validated the protocol itself against the live artifact; future
  cycles keep it as the pre-ship gate.

**Next priorities:** real-device mobile + mouse feedback; audio sign-off
(human ears); balance via death telemetry once real runs accumulate; B-031
per-champion inspect only if playtest signal arrives; B-023b set pity only
if dupe frustration appears. The backlog stays thin — the gate (now with a
cleaner bot) is the standing regression practice.

## Cycle 44 — 2026-12-13 — B-047: the King's hoard was destroyed by every promotion

**Context:** audit found a clean tree (main == origin, live site serving the
cycle-43 build), zero GitHub issues/PRs, and the thin backlog intact (B-031
candidate, B-023b watch, B-020 blocked on GPU hardware). Per the standing
guidance ("pick a v1.0 polish item or wait for signal rather than manufacture
scope"), this cycle did a focused code review of the NG+ promotion path —
the newest and least-playtested system (B-037, cycle 34) — instead of
manufacturing feature work. The review found a real bug.

**Found — B-047: the King's hoard never reached the player.** The full
mechanism, verified by code trace and reproduced live:

1. `killMonster(king)` → `bossLoot(m)` drops the hoard on the King's floor:
   a gold stack ((def.gold + depth×25) × tier), a guaranteed unique
   (`noPickup: 0.4`), hp/mp potions, TWO scrolls, a guaranteed rune, and a
   35% set piece.
2. `onBossDeath(king)` → `promoteDifficulty()` → `GAME.fade` to floor 1.
3. The fade-out completes in ~0.385 s (t += dt×2.6) → `loadDepth(1)` →
   `groundItems = []; groundGold = [];` — **the hoard is wiped.**

The unique was destroyed BY CONSTRUCTION: its 0.4 s noPickup window outlasted
the 0.385 s fade, and it needs a click regardless; the 0.35 s hit-stop froze
`updateGround` entirely, so even walk-over gold could only be saved in the
~0.035 s sliver after hit-stop if the player happened to stand within 0.55
tiles of the stack. Everything else was lost every time. Since B-037 made
the King's fall a promotion instead of a run-ender, this silently destroyed
the game's BIGGEST loot source (up to ~1,620 g + a guaranteed unique + a 35%
set piece at Hell tier) on EVERY NG+ promotion — a direct hit on pillar 2
("loot is the loop"). Pre-B-037 the hoard was moot (the run ended at the
victory overlay); B-037 made it matter and nothing followed it.

**Changed (B-047, the hoard rides the promotion):**
- `bossLoot` (js/bosses.js): the King branch now builds the FULL hoard as a
  drop-spec list (gold, unique, 2 potions, 2 scrolls, rune, 35% set piece —
  every roll happens at the King's fall, as before) and stashes it in
  `GAME.pendingHoard` instead of dropping it on a floor that is about to be
  wiped. The Whisperer branch is byte-identical (no promotion there — the
  hoard waits on the floor beside the surfaced stair, as since cycle 33).
- `loadDepth` (js/main.js): after the ground wipe, a pending hoard is
  re-dropped AT THE REBIRTH ENTRY — at the conqueror's feet. Gold and
  consumables (potions, scrolls, rune) ride walk-over and claim on the first
  frames; the gear (unique, set piece) waits for a click, take-me ring and
  all, with the D2 noPickup beat intact. A toast announces it ("The King's
  hoard marches with you — claim it").
- `GAME.pendingHoard` declared on the GAME object; `newRun` nulls it
  (hygiene — a hoard stashed mid-promotion can never leak into a fresh run).
- Items drop at the entry centre exactly (no scatter): the entry tile is
  guaranteed floor, so nothing can land on a wall; the pile reads as one
  claim moment under the rebirth banner.

**In-cycle near-miss (caught in review, recorded):** the first stash draft
carried only gold + unique. Reading the FULL `bossLoot` before testing
showed the second scroll, the guaranteed rune and the 35% set piece — the
stash was rewritten to carry the complete warden hoard before any probe ran.
(The probe suite below would have caught it too; the review caught it first.)

**Results (local build, 0 JS errors everywhere):**
- `node --check` clean on all 18 js files.
- **Full-hoard probe (fresh state, Normal tier):** King felled via the real
  `damageMonster` path → promotion normal→torment, clears 1 → at the rebirth
  entry: gold +650 ((400+250)×1.0), scrolls 2→4, potions hp 3→4 / mp 2→3,
  rune pouch {}→{ember:1} (walk-over rune claim works), ONE unidentified
  unique at the entry (`noPickup` expired, clickable) — `pendingHoard`
  consumed. The unique claimed through `pickupGroundItem`: "Wanderer's Last
  Step", ilvl 14 = lootDepth(12) + the B-037 NG+ tier bonus — the endgame
  item pipeline rides the fix.
- **Set-piece branch (RNG stubbed to force the 35% roll):** stash carries 8
  specs — gold, unique, set item, 2 potions, 2 scrolls, rune — with correct
  noPickup values (gold spec null-handled, potions 0, gear/scrolls/rune 0.4).
- **Whisperer regression:** depth 5, stair sealed (tile 1) → surfaces (tile
  2) on the kill, `stairsRevealed`, NO promotion (tier/clears unchanged, no
  fade), hoard on the floor: gold 385 = (160+125)×1.35 torment, unique +
  potions + 2 scrolls + rune, depth stays 5.
- **Death-during-fade edge:** King felled → player killed mid-fade (burn
  path) → the hoard drops behind the death overlay (harmless; the ledger
  counts gold only on pickup) → Rise Again → `newRun` clears everything
  (ground items 0, gold 0, inv 0, `pendingHoard` null). No leak.
- **Standing gate (B-045 protocol) after the fix — 3/3 PASS:**
  sweep A `promote=3&minutes=8`: 28,800 steps, 0 errors, 0 warns,
  maxCrowns 3 / maxClears 3 (fresh-state crown branch). Sweep B `daily=1&
  minutes=4`: 14,401 steps, 0 errors, `GAME.mode === "daily"` with
  seed === `todayDailySeed()` (knob verified live). Sweep C defaults
  `minutes=30`: 108,000 steps, **0 errors, 0 stall warns**, 27 descents,
  2 organic NG+ promotions — **the bot felled the King twice, exercising
  the hoard fix organically end-to-end** (and its 30-min gold, 11,478 vs
  cycle 43's 9,581, reflects hoard gold now actually flowing).
- Normal-page regression: click-to-move (player walked ~3 tiles), Tab
  automap open/close, I → inv → Esc → playing, screenshot vision-clean
  (HUD, dungeon, shrine, minimap, belt — no tofu/artifacts), error hook
  empty throughout. Test server killed after the run.

**Judgment calls (recorded):**
- **Ride-along over the two alternatives.** (a) Delay the promotion until
  the hoard is claimed: a state machine + a timeout, and the player can walk
  away from their own reward — rejected. (b) Auto-credit at promotion
  (gold straight to P.gold, unique to inventory): loses the D2 claim ritual,
  and an inventory-full pack STILL loses the unique — the very edge case the
  stash exists to survive — rejected. The ride-along drops guarantee nothing
  is lost, keep the click-to-claim ritual for gear, and are ~20 lines.
- **Consumables auto-claim, gear waits:** gold/potions/scrolls/runes ride
  walk-over (the D2 consumable convention since B-007a) and land in the
  purse/belt/pouch on the first frames — the rebirth reward moment is the
  coin spray + "+650 gold" text under the DEPTH banner. The unique/set piece
  keep the click decision (worth a bag slot?) with the take-me ring.
- **The hoard rolls at the King's fall, not at rebirth** — the kill moment
  defines the loot (depth+2 ilvl, tier gold, the 35% set roll); the rebirth
  only re-positions it.
- **No ledger/telemetry change:** gold counts on pickup exactly as any
  other; the fix makes King-kill gold finally visible to the cycle-15
  ledger it was always meant to feed.

**Next priorities:** real-device mobile + mouse feedback; audio sign-off
(human ears); balance via death telemetry once real runs accumulate; B-031
per-champion inspect only if playtest signal arrives; B-023b set pity only
if dupe frustration appears. The backlog stays thin; the gate + focused
review of the newest systems is the standing practice for thin cycles —
this cycle's find came from exactly that.

## Cycle 45 — 2026-12-13 — B-048 + B-049: the arena's phantom door frames + a summon-radius hygiene stamp

**Context:** audit found a clean tree (main == origin, live site serving the
cycle-44 build — `pendingHoard` present in the served bosses.js), zero GitHub
issues/PRs, and the thin backlog intact (B-031 candidate, B-023b watch, B-020
hardware-blocked). Per the standing guidance (gate + focused review of the
newest systems), this cycle's focused review targeted the **boss-depth
cluster** — B-036 arena carving + B-044 rim torches + B-039 moveR + B-017 door
frames — the newest generation stack that had never had a cross-system review
(each cycle had verified its own slice in isolation).

**Found — B-048: every boss floor carried ~34 freestanding door frames in the
open arena.** The B-017 mouth scan marks every non-room floor tile that touches
a room rect 4-way (a "genuine opening in the room's wall"). B-036's arena then
carves the far room's entire wall ring away — but the frames were generated
AFTER the carve and kept standing at the old room boundary, marking a wall
that no longer exists. The generator probe counted **3,598 of 7,208 frames**
across 120 boss floors (depths 5+10 × 60 seeds) as arena-interior artifacts
(~34 per floor, ringing the room rect); a pixel A/B on the live canvas proved
they render (15,601 differing pixels with/without), and vision review of the
staged arena confirmed the read: a row of ~16 freestanding posts cutting
diagonally across the open floor, "misplaced / cluttered decoration" with no
wall attached. Geometry proof that the fix is complete: the arena radius
(R = clamp(7..8) from `floor(min(roomDim)/2)+3`) covers the far room's full
half-diagonal for every room size (worst case 10×10 → 7.07 < 8), so EVERY
far-room-adjacent mouth tile lies inside the circle — there is no wall left
anywhere along the old room line to mark.

**Fix (B-048, js/dungeon.js):** the mouth scan skips any tile inside the
arena circle (the same `dx²+dy² ≤ R²` test the carve itself uses). A mouth
only exists where a wall does. Corridor mouths in every other room are
untouched by construction (`arena` is null off boss depths — the guard is
inert), and the 18–30 genuine corridor frames per boss floor survive (3,610
across the sweep). **Inertness proven by full-output diff** (pre-fix dungeon.js
from git HEAD vs fixed, depths 1–10 × 40 seeds = 400 floors): non-boss floors
byte-identical (tiles, rooms, walls, torches, frames, floorTiles); boss-floor
differences are frames-only. Vision re-check of the fixed arena: the post row
is gone, the floor reads clean, no residual stubs or artifacts.

**Found — B-049 (hygiene, zero live impact today): `bossSummonWave` was the
third monster spawn site that never stamped `moveR`.** B-039's corridor-fitting
move radius was applied at `spawnMonsters` and `spawnBoss`; the boss summon
waves (Whisperer: 2 husks + 2 imps; King: 2 imps + 2 rattlers) push monsters
directly. No summoned type exceeds 0.42 today (husk .36 / rattler .32 /
imp .28), so nothing misbehaves — but a brute (.52) in a future summon table
would silently re-break the B-039 doorway fix for mid-fight summons. One-line
stamp (`moveR: Math.min(t.r, 0.42)`), matching the other two sites. Live
probe: forced Whisperer wave at 50% hp — 4/4 guards carry `moveR`.

**Results (local build, 0 JS errors everywhere):**
- `node --check` clean on all 18 js files; working tree limited to the 2
  changed code files (+14 lines) + the four standing docs.
- **Generation probes (node, 120 boss floors + 20 normal floors):** arena
  geometry (sealed stair FLOOR at arena centre, `stairsRevealed` false), full
  4-way connectivity (BFS from entry == every floor tile, 120/120), rim
  torches 7–8 per floor all on arena floor, one per 45° sector — all green
  pre- and post-fix; arena frames 3,598 → 0, corridor frames preserved.
- **Inertness diff (400 floors):** see above — the fix touches boss floors'
  frames and nothing else, anywhere.
- **Standing gate (B-045 protocol) — 3/3 PASS:** sweep A `promote=3&minutes=8`:
  28,800 steps, 0 errors, 0 warns, maxCrowns 3 / maxClears 3 from a fresh
  localStorage state. Sweep B `daily=1&minutes=4`: 14,401 steps, 0 errors,
  every finished run `mode: daily`. Sweep C defaults `minutes=30`: 108,000
  steps (195 s wall), 0 errors, 28 descents, **2 organic NG+ promotions** —
  the bot felled the King twice, exercising the B-048 boss-floor generation
  and B-049 summon waves (waves fire at the 66%/33% thresholds of every
  warden fight) organically end-to-end; 0 stall warns; inventory/loot
  coverage intact (680 kills, 16,987 gold, Lv 28 alive at depth 9).
- **Normal-page regression (fixed build):** depth 1 keeps its 28 corridor
  frames (no arena), real canvas click walked the player 3.1 tiles to the
  clicked tile, Tab toggles the automap, KeyI round-trips playing→inv→playing
  (isolated probe — see hygiene note), persistent error hook empty throughout.
- **Vision reviews:** pre-fix arena (post row present, clutter confirmed) vs
  post-fix arena (floor clean, only perimeter walls + torches); HUD/minimap/
  orbs normal in both.

**Judgment calls (recorded):**
- **Skip arena-interior mouths outright rather than filtering for "genuine
  passage" tiles.** The geometry proof above shows there IS no genuine
  far-room passage left after the carve — the corridor approaches the arena
  through floor the arena has already opened, so a frame at any of those
  tiles would stand in open space too. Keeping any of them would recreate the
  artifact at the doorway line.
- **B-049 ships as recorded hygiene, not a fix.** Zero observable change
  today; the value is that the third spawn site can never silently diverge
  from B-039 again. No probe beyond the forced-wave check was warranted.
- **No other backlog work.** B-031/B-023b remain signal-gated, B-020
  hardware-gated; manufacturing scope was ruled out by the standing guidance.
- **Test-browser localStorage was polluted with hell-tier + full unlocks from
  earlier soak runs** (stale test state, not a game bug — the live user's
  browser is unaffected); purged before the gate per the fresh-state protocol.

**Test-hygiene lessons (not game bugs):** the staging player died twice mid-
cycle — once to combat (teleporting next to a warden wakes it; Hell-tier
residue amplified the damage) and once to a lingering champion-aura burn DoT
after "clearing" monsters (the DoT lives on the player, not the caster).
Rule reinforced: stage quiet scenes by clearing monsters AND `P.burnT`, and
verify `GAME.state`/`P.alive` BEFORE and AFTER every probe. A batched
Tab-keyup+KeyI-keydown dispatch also read as "inventory didn't open" — the
isolated KeyI probe was green (same family as the cycle-10 key-timing
lesson).

**Next priorities:** real-device mobile + mouse feedback; audio sign-off
(human ears); balance via death telemetry once real runs accumulate; B-031
per-champion inspect only if playtest signal arrives; B-023b set pity only
if dupe frustration appears. Next focused-review candidates: the B-029
bestiary/codex mark paths, or the B-041/B-042 input+tooltip paths. The gate
stays the standing pre-ship practice.

## Cycle 46 — 2026-12-13 — B-050 + B-051 + B-052: the input cluster's state leaks (stale clicks, blind steering, a lying comparison)

**Context:** audit found a clean tree (main == origin, live site serving the
cycle-45 build), zero open GitHub issues/PRs per the standing record, and the
thin backlog intact (B-031 candidate, B-023b watch, B-020 hardware-blocked).
Per the standing guidance (gate + focused review of the newest systems), this
cycle's focused review targeted the **input + tooltip cluster** — B-041 mouse
drag-steer, B-042 hover comparison, B-008 automap swallow, B-013 touch
joystick — the newest user-facing input stack that had never had a
cross-system review against the game-state machine (cycle 45 named these
exact candidates; the input half was picked because it is the surface the
user touches every second and had changed twice on user reports in cycles
38-39).

**Found — B-050: a click during inventory/shop stayed queued and fired on
resume.** handleInput is the ONLY consumer of Input.leftClick and runs only
in the "playing" state. The inventory and shop panels leave the canvas exposed
around them (DOM panels over a full-screen canvas), so a click landed there
set Input.leftClick with nothing to consume it — it sat in the queue until
the state returned to playing, then fired as a fresh order. Probe (pre-fix):
click a floor tile 2 away while inv open → queued: true persists 0.3 s+ →
close inv → path 2 + the player walking immediately (x 8.5 → 9.22 within
0.15 s). The worst case: a click behind a panel on the stair issues a
walk-and-descend order. Touch taps queue the same way (endTouch synthesizes
leftClick).

**Fix (B-050, js/main.js frame()):** one line — `if (GAME.state !== "playing")
{ Input.leftClick = null; Input.rightClick = null; }` — discard every frame a
click cannot be consumed. Hit-stop is deliberately NOT treated as a different
state (its ≤0.35 s click buffer is intended — a freeze, not a mode); the
open-automap swallow stays in handleInput where it has always been. Post-fix
probe: same click → queued false within 0.3 s → close inv → path 0, no
movement.

**Found — B-051: a held drag steered the player blind behind the open
automap.** handleInput swallows click orders while mapOpen (B-008), but
updatePlayer keeps running and its joystick branch consumes Input.joystick —
a held STATE that core.js keeps updating on mousemove/touchmove regardless of
map state. Probe (pre-fix): drag held + Tab open → the player drifted 1.94
tiles in 0.7 s behind the 88% opaque map (joystick still 0.83) while monsters
kept swinging. Reachable on mouse (hold drag, press Tab) and touch (first
finger drags, MAP sys-button tap opens the map).

**Fix (B-051, js/world.js updatePlayer):** gate the joystick branch
`jm > 0.15 && !GAME.mapOpen`. The consumer is the single right place: the
vector keeps updating (held-button semantics intact — close the map, still
dragging, steering resumes), and existing orders (target chase, walk path)
continue under the map exactly as click-swallow always did. Post-fix probe:
map closed → drag moves (moving: true); map open (joystick 0.83 held) →
drift 0.0; map closed again → drift 1.42.

**Found — B-052: the hover comparison could call a +15% weapon "Stats
identical".** The B-042 comparison covers nine stat groups but omits dmgP
(+% Damage) — recalcStats multiplies the player's total damage by it, so it
is a real stat group, and the flat-range rows hide it completely. Probe
(pre-fix): two identical flat 5-9 weapons, one with dmgP 15 → tooltip said
"Stats identical". Post-fix: a "Damage %" row — +15% (green/up), -5%
(red/down); the truly-identical case still reads "Stats identical".
In-cycle near-miss (caught in review, recorded): the first patch draft put
the add() call ABOVE the const-arrow declaration — a TDZ ReferenceError
waiting for the first comparison render; caught before any probe ran, the
helper definition was moved above all calls.

**Results (local build, 0 JS errors everywhere):**
- `node --check` clean on all 18 js files; working tree limited to the 3
  changed files (+20/−3).
- All three probes reproduced pre-fix and flipped post-fix (numbers above).
- Normal-page regression: click-to-move walked the player to the clicked tile
  (30.6 → 28.7), Tab open/close, I round-trip playing→inv→playing, screenshot
  vision-clean (HUD/orbs/skillbar/belt/minimap — no tofu/artifacts).
- Standing gate (B-045 protocol) — 3/3 PASS, fresh localStorage per sweep:
  sweep A `promote=3&minutes=8`: 28,800 steps, 0 errors, 0 warns, maxCrowns
  3 / maxClears 3 (crown branch). Sweep B `daily=1&minutes=4`: 14,401 steps,
  0 errors, 0 warns, daily knob live. Sweep C defaults `minutes=30`: 108,000
  steps (186 s wall), 0 errors, 25 descents, **2 organic NG+ promotions** —
  the bot felled the King twice (Normal→Torment→Hell), exercising the B-047
  hoard path and B-048 boss floors with the new input fixes in place; 668
  kills, 11,787 gold, Lv 19 alive at depth 8. The only warns are the two
  promotion events themselves (soft signals, not stalls).
- Test-browser cache note (not a game bug): the post-fix reload initially
  served a CACHED ui.js — the pre-fix "Stats identical" result survived a
  `?cb=` bust because the cache-buster was on index.html, not the script
  subresource. A hard reload (Page.reload ignoreCache) fixed it; every
  in-cycle re-verify after a code edit must hard-reload or bust the exact
  asset URL.

**Judgment calls (recorded):**
- **Discard-at-consumer for B-050** rather than clearing on every state
  transition: one line covers inv/shop/paused/dead/menu and any future frozen
  state; transition-site clearing would need a hook per state and still miss
  death-mid-walk.
- **B-051 gates the consumer, not the producer:** the joystick vector is
  shared input state; gating updatePlayer keeps touch and mouse identical and
  leaves held-button semantics intact.
- **B-052 ships as a row, not a relabel:** D2 shows enhanced damage as its
  own modifier line; "Damage %" sits between the flat Damage range and Fire
  damage, matching the stat table's own order.
- **No balance, generation, or loot touched** — pure input-state hygiene plus
  one comparison row. No telemetry change.

**Next priorities:** real-device mobile + mouse feedback; audio sign-off
(human ears); balance via death telemetry once real runs accumulate; B-031
per-champion inspect only if playtest signal arrives; B-023b set pity only
if dupe frustration appears. Next focused-review candidates: the B-029
bestiary/codex mark paths (the other cycle-45 candidate), or the B-018/B-021
shrine-economy cluster. The gate stays the standing pre-ship practice.

## Cycle 47 — 2026-12-13 — B-053: the stale shrine-walk — an order-cancel hole in the B-018/B-021 cluster

**Context:** audit found a clean tree (main == origin, live site serving the
cycle-46 build), zero open GitHub issues/PRs per the standing record, and the
thin backlog intact (B-031 candidate, B-023b watch, B-020 hardware-blocked).
Per the standing guidance (gate + focused review of the newest systems), this
cycle's focused review targeted the **shrine-economy cluster** — B-018 (the
Wandering Shrine, buy side), B-021 (the salvage bench), their DOM panels and
order paths — the cluster cycle 46 named as the remaining candidate. The
review read every writer/consumer of the four arrival-order flags
(`P.target`, `P.pickupItem`, `P.descendOnArrival`, `P.shopWalk`) across
main.js/world.js/soak.js and looked for the cycle-46 state-leak family:
flags no newer order clears.

**Found — B-053: `P.shopWalk` was the one arrival-order flag no order cancels.**
B-007 taught every order site to cancel a walk-to-pickup; B-034 added
walk-to-stair to the same convention ("a new path order replaces the stair
walk"); B-018 added walk-to-shrine — but no site was ever taught to cancel
it. The joystick branch (world.js:1012) clears path/target/pickupItem/
descendOnArrival and NOT shopWalk; the monster-click, stair-click, plain-move
and far-ground-item order branches (main.js) likewise. The consumer
(world.js:1051, path-completion arrival) fires `openShop()` whenever the
stale flag is true and the player ends a path within 2.6 tiles of the shrine.
Probe (pre-fix, real CDP events, staged quiet scene): click the shrine from
7-8 tiles → `shopWalk: true`, path 8; drag-cancel mid-walk (the B-041
steering) → path cleared, **`shopWalk` still true**; click a plain floor tile
2 tiles from the shrine → arrive → **`state: "shop"`** — the shop opens
uninvited and freezes the run, an order the player never gave. The monster-
click cancel is the worst variant: it sets `P.path = []`, so the arrival
check never runs and the stale flag survives indefinitely (until a later path
happens to complete near the shrine). `loadDepth` already resets the flag, so
the leak was confined within a floor — but depths 1 and 4 are both shrine
depths, and depth 1 is where every run starts.

**Fix (B-053):** one line at each of the six order sites that cancel the
stair/pickup walks, mirroring the B-034 convention — the joystick branch
(world.js), the shrine-click branch itself, the far-ground-item branch, the
monster-click branch, the stair-click branch, and the plain-move branch
(main.js) — plus the soak bot's target-switch cancel (soak.js, harness
hygiene). The legit consumer (arrive-at-shrine opens the wares) is untouched:
the flag is only ever cleared by a NEWER order, exactly like its three
siblings.

**Results (local build, 0 JS errors everywhere):**
- `node --check` clean on all 18 js files; working tree limited to the 3
  changed files (+7/−3).
- Pre-fix probe reproduced (numbers above); post-fix the SAME sequence flips:
  drag-cancel → `shopWalk: false`; move click 2 tiles from the shrine →
  arrive → `state: "playing"` (was "shop").
- Legit flows intact: in-reach shrine click opens the shop directly; far
  shrine click → walk → opens on arrival (d 0.15); buy (100→75 g, belt 3→4),
  salvage arm→confirm (+4 g common, pack 1→0), close → playing with the arm
  cleared.
- Regressions green: click-to-move (3.97 tiles), Tab open/close, I
  round-trip, stair click → descendOnArrival → fade → depth 2. Screenshot
  vision-clean (depth-2 HUD: orbs/skillbar/belt/minimap/depth label — no
  tofu/artifacts).
- Standing gate (B-045 protocol) — 3/3 PASS, fresh localStorage per sweep:
  sweep A `promote=3&minutes=8`: 28,800 steps, 0 errors, 0 warns, maxCrowns
  3 / maxClears 3 (crown branch). Sweep B `daily=1&minutes=4`: 14,401 steps,
  0 errors, 0 warns, daily knob live. Sweep C defaults `minutes=30`: 108,000
  steps (194 s wall), 0 errors, 30 descents, **3 organic NG+ promotions**
  (Normal→Torment→Hell→Crown, maxCrowns 1) exercising the B-047 hoard path
  and B-048 boss floors under the new order cancels; 770 kills, 11,909 gold,
  Lv 21 alive at depth 4 (Hell). The only warns are the three promotion
  events themselves (soft signals, not stalls).

**Judgment calls (recorded):**
- **Fix at the order sites, not the consumer:** gating the arrival check on
  "is this path still the shrine path" would need an identity the flag does
  not carry; clearing the flag at each newer order is the same one-line
  convention B-007/B-034 already use, keeps all four flags symmetric, and
  cannot surprise the legit path (the shrine-click itself sets the flag only
  after clearing it).
- **The in-reach pickup branch deliberately does NOT clear shopWalk** (and
  never cleared descendOnArrival either): an in-reach click claims the item
  without replacing the path — the standing shrine order continues, which is
  the recorded D2-faithful behavior for both flags. Only path-REPLACING
  orders cancel.
- **soak.js got the same hygiene line** even though the harness bot re-issues
  orders aggressively — a stale flag there would surface as an uninvited
  shop freeze mid-sweep and muddy the gate.
- **No balance, generation, or loot math touched** — pure order-state
  hygiene. The shrine economy itself (prices, salvage values, caps) was
  reviewed and left as recorded (tier scaling stays a watch item in
  KNOWN_ISSUES).

**Next priorities:** real-device mobile + mouse feedback; audio sign-off
(human ears); balance via death telemetry once real runs accumulate; B-031
per-champion inspect only if playtest signal arrives; B-023b set pity only
if dupe frustration appears. Next focused-review candidates: the B-029
bestiary/codex mark paths (still the untouched cycle-45 candidate), or the
B-009/B-014/B-019 attunement + performance cluster. The gate stays the
standing pre-ship practice.

## Cycle 48 — 2026-12-13 — B-054 + B-055: the attunement cluster's honest surfaces — a codex that lied about the King, and a cooldown overlay that lied about Flurry

**Context:** audit found a clean tree (main == origin, live site serving the
cycle-47 build), the thin backlog intact (B-031 candidate, B-023b watch,
B-020 hardware-blocked). Per the standing guidance (gate + focused review of
the newest systems), this cycle's focused review targeted the **attunement
cluster** the cycle-47 log named as the remaining candidate — B-009 (rune-
attuned skill variants), B-014 (the shared attunement system), B-019 (choir
variants), their weapon-rune plumbing (`weaponRunes`/`activeVariant`/
`syncVariantToasts`/`syncSkillBadge`), the rune-pouch + socketing flow, and
the codex/bestiary reference layer that teaches it. The review read every
writer/consumer of the variant set across world.js/ui.js/summons.js/classes.js
and the codex prose against the post-B-037 game.

**Found — B-054: the Codex still told players the run ENDS where the King
falls.** The codex's whole premise is that it renders from the live tables so
it "can never drift from the game it describes" — but the hand-written King
row predated B-037 and still read "the run ends where he falls," and nothing
anywhere in the codex mentioned the promotion at all. A player reading the
reference before the King fight got the one wrong mental model of the core
loop: slaying The Ashen King PROMOTES the run (floor 1 again, next tier,
Crown Reforges past Hell) — the run ends only in death (pillar 4). Pure prose
drift; the tables were right, the sentence was not.

**Found — B-055: the Rending Flurry cooldown overlay lied.** `skillCdOf`
scaled the basic-attack buttons (strike/rend/shot) against the CLASS TABLE's
`sk.cd` (rend = 0.38). The B-019 Rending Flurry variant swings on 0.24 — so
every flurry swing started the button's cooldown sweep at 63% instead of
100% (0.24/0.38), popping the overlay in wrong on every hit. The cast site
knew the true cd; the display never asked. (Emberblade 0.42 and Duskshot 0.5
match their table values, so only the choir's attuned form was affected —
the class-agnostic fix covers all three.)

**Fixes:**
- **B-054 (codex.js):** the King row now reads "his fall PROMOTES the run —
  floor 1 again, crueler and richer," and The Tiers section spells the
  promotion out (the King's fall promotes the run; past Hell the Crown
  reforges, each Clock compounding the Hell multipliers; the run ends only in
  death). Rendered prose verified against the post-B-037 reality.
- **B-055 (world.js + ui.js):** `P.attackCdMax` records the cd a swing
  ACTUALLY used (set at both attack cast sites — tryStrike and fireShot);
  `skillCdOf` scales against `P.attackCdMax || sk.cd`. One source of truth at
  the cast site; any future attack-speed variant inherits the honesty for
  free. No balance change — the cd values themselves are untouched.

**Results (local build, 0 JS errors everywhere):**
- `node --check` clean on all 18 js files; working tree limited to the 3
  changed files (+11/−4).
- B-054 live: the menu codex renders "his fall PROMOTES the run," the stale
  "the run ends where he falls" is gone, and the Tiers prose carries the
  promotion + Crown Reforges + "ends only in death" lines; back button returns
  to the menu.
- B-055 live (Bone Choir): baseline rend swing → cdPair [0.38, 0.38]; with the
  gale rune socketed + Lv6 (Flurry active) → cdPair [0.24, 0.24], overlay
  starts at 100% (was 63%), the ✦ rune badge + "Rending Flurry — swings 60%
  faster" tooltip ride the button. Attack parity confirmed unchanged for
  Emberblade (0.42) and Duskshot (0.5).
- Regressions green: click-to-move (≈3.9 tiles), Tab open/close, I
  round-trip (selRune cleared on close), screenshot vision-clean (depth-1 HUD:
  orbs/skillbar/belt/minimap/depth label — the W/E empty-rectangle glyphs are
  the known headless emoji-font artifact, not a regression).
- Standing gate (B-045 protocol) — 3/3 PASS, fresh localStorage per sweep:
  sweep A `promote=3&minutes=8`: 28,800 steps, 0 errors, 0 warns, maxCrowns 3
  / maxClears 3 (crown branch). Sweep B `daily=1&minutes=4`: 14,401 steps,
  0 errors, 0 warns, daily knob live. Sweep C defaults `minutes=30`: 108,000
  steps (187 s wall), 0 errors, 26 descents, **2 organic NG+ promotions**
  (Normal→Torment→Hell) exercising the B-037 ladder + B-047 hoard path;
  702 kills, 11,422 gold, Lv 19 alive at depth 9 (Hell). The only warns are
  the two promotion events themselves (soft signals, not stalls).

**Judgment calls (recorded):**
- **Fix the display, not the variant:** the alternative was to slow Flurry to
  match the table cd — but the faster swing is the point of the variant (B-019
  verified ×1.6 feel), so the overlay is what gets corrected. Recording the
  used cd at the cast site keeps one source of truth instead of duplicating
  0.24 in the UI.
- **B-054 is prose-only:** no table, drop rate, or mechanic touched. The codex
  renders from the live tables by design; only the two hand-written sentences
  that had drifted were rewritten. The King row and the Tiers section are the
  two surfaces a pre-fight player actually reads before the King.
- **No new balance, generation, or loot math** — pure reference/UI honesty.
  The attunement system itself (gates, first-match-wins, weapon-only, toast
  diffing) was reviewed and left as recorded.

**Next priorities:** real-device mobile + mouse feedback; audio sign-off
(human ears); balance via death telemetry once real runs accumulate; B-031
per-champion inspect only if playtest signal arrives; B-023b set pity only
if dupe frustration appears. Next focused-review candidates: the B-029
bestiary/codex mark paths (the remaining cycle-45 candidate), or the B-028/
B-024 hint + onboarding cluster. The gate stays the standing pre-ship practice.

## Cycle 49 — 2026-12-13 — B-056 + B-057: the bestiary/codex cluster audit comes back clean, and the promotion moment finally teaches the tier it hands you

**Context:** audit found a clean tree (main == origin, live site serving the
cycle-48 build), the thin backlog intact (B-031 candidate, B-023b watch,
B-020 hardware-blocked). Per the standing guidance, this cycle's focused
review targeted the **B-029 bestiary/codex mark paths** — the remaining
cycle-45/48 named candidate. The review read every mark site (rune pickup,
identify, all three champion wakes, hurt-aggro, both warden wakes, pack-alert
wake), the burn-kill path, every codex counter/key against the live tables,
the hint system's nine call sites, and the B-047 hoard re-drop's interaction
with the mark paths.

**The audit found the mark layer COMPLETE — no gaps:**
- Champion marks fire on all three wake paths (seer sight, pack-alert,
  hurt-aggro); summoned guards carry `champion: null` so they can never
  masquerade; `bestiaryChampion` stamps kind + affixes together.
- Warden marks fire on the boss's own idle wake, the pack-alert wake, and
  hurt-aggro — the B-030 wake paths all carry the mark.
- The burn-DoT kill path (`killMonster` direct, bypassing `damageMonster`)
  cannot skip a mark: monster burn is only ever SET inside `damageMonster`
  (`opts.fire`), which marks on the striking hit — a burn death always
  follows a marked hit.
- Runes mark on walk-over (the B-047 hoard re-drop rides the same ground-item
  path); sets/uniques mark on identify with keys that match the codex's
  progress keys exactly (`setid:piece name`, unique name — both stamped by
  `rollItem`/`identifyItem` from the same tables the codex renders).
- Codex counters validate against the live tables at render time, so stale
  ids can never inflate progress; the seen/unseen tags, section counters and
  the "kinds faced" line all read from the same store.
- The hint system (nine call sites) dedupes by id, resets in `newRun`, and
  every pickup hint fires only after a successful pack push (the pack-full
  early-return precedes them) — no phantom hints on refused pickups.

**Found — B-056: the promotion moment never taught the tier it handed you.**
The B-026 tier lesson ("what the tier multiplies") fires ONLY at run start
(`newRun`, tier != normal). A player PROMOTED mid-run — Normal→Torment→Hell,
the core B-037 loop — got only "Torment awaits — floor 1: stronger foes,
richer loot": the change was named but never said what it IS, at the exact
moment the new multipliers start biting (the next floor's spawns scale from
there). Pillar 3 (readable danger): the one moment a player's world
mechanically changes was the one moment the lesson was missing. Fix: the
promotion toast now carries the TIERS `desc` verbatim — table-derived, so it
can never drift ("Torment awaits — floor 1 — monster life ×1.9 · damage
×1.45 · xp ×1.5 · gold ×1.35"). The Crown Reforges branch is unchanged (its
toast already explains compounding).

**Found — B-057: the KNOWN_ISSUES rune-rate entry had gone stale.** It still
read "2.5% normal" — B-040 (cycle 37) raised the normal rate to 4% (verified
against `dropLoot`: champion 0.12 / normal 0.04). Same class as B-054: a
document lying about the game. Fixed in place with the B-040 provenance.

**Results (local build, 0 JS errors everywhere):**
- `node --check` clean on all 18 js files; working tree limited to
  js/bosses.js (+7/−1) and the two doc files.
- B-056 live, both branches exact: Normal→Torment promotion toast now reads
  "Torment awaits — floor 1 — monster life ×1.9 · damage ×1.45 · xp ×1.5 ·
  gold ×1.35" (was "stronger foes, richer loot"); past-Hell promotion keeps
  the unchanged "Clock 1 — the Hell multipliers compound. Descend again."
  banner + toast; the codex Tiers section renders the same desc from the same
  table (one source of truth).
- Audit spot-checks live: codex renders 13.4k chars with the promotion line
  and tier multipliers present; click-to-move 2.07 tiles; Tab open/close;
  I round-trip; screenshot vision-clean (depth-1 HUD: orbs 62/48, belt,
  minimap, "seed 1nhnrl · torment" tier marker — the locked-skill tofu is the
  known headless emoji-font artifact, unchanged).
- Standing gate (B-045 protocol) — 3/3 PASS, fresh localStorage per sweep:
  sweep A `promote=3&minutes=8`: 28,800 steps, 0 errors, 0 warns, maxCrowns 3
  / maxClears 3 (crown branch — the new toast fired on every knob promotion).
  Sweep B `daily=1&minutes=4`: 14,401 steps, 0 errors, 0 warns, daily knob
  live. Sweep C defaults `minutes=30`: 108,000 steps (200 s wall), 0 errors,
  26 descents, **2 organic NG+ promotions** (Normal→Torment→Hell — the new
  toast fired organically twice), 682 kills, 9,378 gold, Lv 19 alive at
  depth 9 (Hell). The only warns are the two promotion events themselves
  (soft signals, not stalls).

**Judgment calls (recorded):**
- **Toast text, not a new hint:** the alternative was firing `hint("tier-…")`
  with per-tier ids at promotion — rejected as toast noise (the promotion
  moment already stacks unlock + banner + promotion toast; a fourth message
  teaching what the third just named adds noise, not signal). Folding the
  table desc into the existing promotion toast delivers the lesson with zero
  added messages, and keeps the run-start hint's once-per-run dedupe model
  untouched.
- **The audit's null result is the finding:** five companion cycles in, this
  cluster came back clean — every mark path, key and counter verified against
  the live tables. Recorded so future cycles don't re-review it; the
  KNOWN_ISSUES "unplaytested" caveats on the bestiary/codex stay (the feel
  still needs live play — the mechanics are exact).
- **No balance, generation, or loot math touched** — one toast string, one
  stale doc line. The B-047 hoard path, the mark sites and the codex prose
  were reviewed and left as recorded.

**Next priorities:** real-device mobile + mouse feedback; audio sign-off
(human ears); balance via death telemetry once real runs accumulate; B-031
per-champion inspect only if playtest signal arrives; B-023b set pity only
if dupe frustration appears. Next focused-review candidates: the B-016/
B-022 minion+boss-focus cluster (summons.js/bosses.js targeting), or the
B-011/B-018 ledger+shrine-economy cluster. The gate stays the standing
pre-ship practice.

## Cycle 50 — 2026-12-13 — B-058: the promotion no longer heals the choir — the minion+boss-focus cluster audit

**Context:** audit found a clean tree (main == origin, live site serving the
cycle-49 build), the thin backlog intact (B-031 candidate, B-023b watch,
B-020 hardware-blocked). Per the standing guidance, this cycle's focused
review targeted the **B-016/B-022/B-038 minion + boss-focus cluster** — the
cycle-49 named candidate: the summoner/targeting seam across summons.js,
monsters.js (focus/de-aggro), bosses.js (B-022 focus upkeep) and the
loadDepth/newRun/promoteDifficulty lifecycle.

**The audit found the focus layer COMPLETE:**
- Minion acquisition is LoS-first (10 acquire / 13 keep); targets clear on
  depth change (loadDepth nulls every target) and on run start (newRun empties
  the choir) — a summoned skeleton can never chase a ghost across floors.
- damageMonster's first-comer focus rule holds for both classes (a live focus
  is never yanked); the boss clears a shattered focus at once, regular monsters
  fall back to the player through monsterTarget's dead check; the 6 s de-aggro
  clock and the warden's out-of-reach gate + 6 s blind clock + 14-tile leash
  all read exactly as B-016/B-022 recorded them (the leash's "applies always"
  comment is behaviorally true: the check runs in the same frame the focus
  could first be acted on after the player steps out of reach).
- Swing resolution re-checks the fight mid-windup (player steps in / skeleton
  shatters); player-targeted swings splash the nearest skeleton, minion-targeted
  swings don't; rattler arrows hit the choir; Ember Shroud's retaliation keeps
  the monsters.includes guard; knockback is consistent (minion 1.6 < player
  strike 3.2/4.8/5.6; wardens receive both, as since B-001).
- Promotion ordering is correct: promoteDifficulty sets GAME.tier BEFORE the
  fade's loadDepth(1), so the rebirth retune sees the new tier.
- Left as recorded: level-up does NOT retune the choir (B-038's retune fires
  at summon + depth change only — a documented design point, not a wart);
  minions have no separation pass (they can overlap monsters/each other while
  walking — cosmetic, recorded as a new KNOWN_ISSUES entry).

**Found — B-058: every NG+ promotion silently healed the choir.**
retuneMinion's "gain the bonus, keep the damage" rule only held when the new
max was HIGHER. The one case where the max FALLS is the promotion: the depth
factor resets (×1.8 at floor 10 → ×1.08 at floor 1) and sqrt(tier) does not
fully cover it (Normal d10 → Torment d1: ×0.83). The old code kept hp
absolute and clamped to the shrunken ceiling — so EVERY skeleton gained
relative life and the healthiest were topped off to FULL (node probe: 96.5% →
100%; 2,000-sample sweep: 2000/2000 healed, worst +17.8 points) at the exact
moment the choir should inherit its crueler context — a silent heal on the
game's core loop moment (pillars 2/4), and a violation of the function's own
comment.

**Fix:** the growth path is byte-identical (`hp += delta`); the shrink path
rescales the wounds BY FRACTION (`hp = round(hp * newMax / maxHp)`) — nobody
heals, nobody dies on the stair (fraction preserved, ≥1 hp), the ceiling guard
unchanged. Verified: node A/B probe (old vs new source, same stubs) — healthy
121/126 → 100/104 = 96.0%→96.2% (old: 104/104 full heal); wounded 50/126 →
41/104 = 39.7%→39.4% (old: 48.1%); Crown reforge exact (95.77% → 95.77%);
growth path identical; the 2,000-sample sweep went from 2000/2000 healed to
zero systematic heals (residual ≤1.1 points = integer rounding at nearly-dead
skeletons — bounded, nobody dies). Live browser probe through the real
promoteDifficulty → loadDepth(1) path: both branches exact, choir alive, run
continues, 0 errors.

**Results (local build, 0 JS errors everywhere):**
- `node --check` clean on all 18 js files; working tree limited to
  js/summons.js and the doc files.
- Live brawl probe: skeleton vs rattler — monster 12→6 hp, skeleton 30→22,
  monster FOCUSED the skeleton (B-016 strike-draw live), mid-windup at check,
  a kill + gold drop during the brawl; Tab open/close, I/Esc round-trip green;
  screenshot vision-clean (HUD intact, catacombs readable, no artifacts).
- Standing gate (B-045 protocol) — 3/3 PASS, fresh localStorage per sweep:
  A `promote=3&minutes=8`: 28,800 steps, 0 errors, 0 warns, maxCrowns 3 /
  maxClears 3 (crown branch). B `daily=1&minutes=4`: 14,401 steps, 0 errors,
  daily knob live. C defaults `minutes=30`: 108,000 steps (181 s wall), 0
  errors, 26 descents, **2 organic NG+ promotions** (Normal→Torment→Hell),
  661 kills, Lv 19 alive at depth 9 (Hell) — the only warns are the two
  promotion events themselves (soft signals, not stalls).

**Judgment calls (recorded):**
- **Fraction-preserving rescale over delta-preservation for the shrink case:**
  keeping hp absolute is the bug; proportional scaling is the only rule that
  neither heals nor kills on a falling ceiling. Math.round (not floor) keeps a
  1-hp skeleton alive on the largest drop (round(0.83) ≥ 1); the residual
  healing at nearly-dead skeletons is ≤0.5 hp of rounding — bounded,
  negligible.
- **No balance change:** the promotion's choir power still lands exactly where
  B-038 put it (the maxHp formula is untouched — depth/tier multipliers as
  recorded); only the healing artifact is gone. A promotion no longer tops the
  choir off — which is what "inherit its crueler context" means.
- **The audit's null results are the finding:** the focus/de-aggro/leash
  layer, the swing-splash rules and the promotion ordering all verified
  against the B-016/B-022/B-037/B-038 records. Recorded so future cycles
  don't re-review the cluster.
- **Minion overlap recorded, not fixed:** a minion separation pass is a new
  mechanic with feel/balance implications — outside a thin cycle's scope; the
  cosmetic wart is now in KNOWN_ISSUES with the lever named.

**Next priorities:** real-device mobile + mouse feedback; audio sign-off
(human ears); balance via death telemetry once real runs accumulate; B-031
per-champion inspect only if playtest signal arrives; B-023b set pity only
if dupe frustration appears. Next focused-review candidates: the B-011/B-012
ledger+chronicle cluster (telemetry.js/chronicle.js — the balance instrument
itself), or the B-014/B-020 render+performance cluster. The gate stays the
standing pre-ship practice.

---

## Cycle 51 — 2026-12-13 — B-059 + B-060 + B-061: the ledger+chronicle cluster — the hall of fame comes back from the dead, the ledger learns NG+, and the balance report stops lying about time

**Context:** audit found a clean tree (main == origin, live site serving the
cycle-50 build), the thin backlog intact (B-031 candidate, B-023b watch,
B-020 hardware-blocked). Per cycle 50's named candidate, this cycle's focused
review targeted the **B-011/B-012 ledger + chronicle cluster** — telemetry.js
+ chronicle.js and every call site: logRunEnd/updateHallOfFame/backfillHof/
renderChronicle, promoteDifficulty, the death/victory overlays, the menu
ledger digest, and the soak harness's interaction with the stores.

**The audit found a dead feat and two warts:**

- **B-059 (the finding): the hall of fame has been dead since B-037.** The
  "Swiftest King" card is fed only by records with `outcome === "victory"`,
  and the only producer of a victory record is `logRunEnd("victory")` —
  reachable only via `GAME.onVictory()`, which has been unreachable since
  B-037 (the King's fall promotes; promoteDifficulty deliberately logs no
  run end). The card could never update again. Worse, the promotion left NO
  trace in the chronicle: a promoted run that later died on a shallow NG+
  floor reported that shallow depth on the "Deepest descent" card, while the
  menu's own best-depth record (GAME.best.depth, updated inside
  promoteDifficulty) showed the true high-water mark — two surfaces, one
  fact, in disagreement (pillar 4: the game's biggest moment was the one
  moment the chronicle could not remember).
- **B-060:** ledger records carried no NG+ context — a depth-7 death after
  two Kings felled was indistinguishable from a first-descent depth-7 death
  in the balance data (the tier field only partially compensates).
- **B-061:** `telemetryReport` rounded minutes and seconds independently —
  an average of 119.6 s rendered "2m60s", and (found by the A/B probe, worse
  than expected) a 90 s average rendered "2m30s" (`Math.round(1.5)` = 2):
  the average run time inflated by up to a full minute in roughly half of
  all cases — the balance instrument misreporting its own headline number.

**Fixes:**
- `promoteDifficulty` now builds a FEAT record at the King's fall — the tier
  as it FELL (captured before the advance), the King's floor, level/kills/
  gold, the run's clock, the variant loadout, clears — and folds it into the
  hall of fame via `updateHallOfFame` (whose swiftKing branch now accepts
  `outcome: "promotion"` alongside the legacy `"victory"`). The feat never
  touches the rolling ledger: the run CONTINUES, and the ledger stays
  one-record-per-finished-run. deepest/mostKills/mostGold fold from the feat
  too (max semantics — a later death record with bigger numbers takes over,
  so the depth-10 moment now surfaces even when the run dies shallow later).
- `logRunEnd` records `clears: GAME.clears || 0`; the chronicle's seed cell
  renders a `· ×N king(s)` chip (reusing the tier-chip class; hidden for
  pre-B-037 records that carry no field).
- The report rounds the average time ONCE, then splits
  (`floor(avgT/60)` + `avgT % 60`).

**Audit null results (recorded so the cluster is not re-reviewed):** the
cause-of-death wiring is COMPLETE — the hit path (`src || P.lastHurtBy`),
the burn path (`P.burnBy`), ember-rain attribution (`z.src`), and every burn
source sets `P.burnBy` in the same breath as arming the DoT; `describeCause`
handles boss/champion/base/burn/unknown exactly (probed); the champion shape
carries `.name`; `classOf` falls back, so `chronClass` cannot crash on a
stale class id; the HOF tie-break ("first to do it") is consistent across
all four cards; `backfillHof`'s one-shot migration gate is correct; the menu
digest and the death-overlay seed line are honest (tier-at-death, daily
marker).

**Gate episode (recorded, not hidden):** the FIRST 30-min gate-C run surfaced
the recurring stall-warn class once (simS 463, depth 6, monsters 0, target
none, path 24; the watchdog is one-warn-per-episode, so repeats hid — the
bot stopped descending for the remaining ~22 sim minutes). This cycle's code
had ZERO executions in that sweep (0 promotions → promoteDifficulty never
ran; 0 run ends → logRunEnd never ran), so it cannot be a regression.
Mechanism analysis: the bot's loot branch (deliberately kept by B-046)
re-issues pickup orders every 1.2 s, running AFTER the descend branch within
the same step — overwriting the stair path with `descendOnArrival = false` —
and combined with the game's full-inventory refusal (`pickupGroundItem`
leaves the item on the ground), a full pack + ground items within 8 tiles is
a self-sustaining conflict (the bot's own 25 s declutter drops land at its
feet and get re-absorbed). Two forced-repro probes BOTH escaped the state
(the bot descended; one even felled the King organically and promoted) —
the stall is chaotic/emergent, not a guaranteed deadlock. No harness change
shipped: the project's repro-or-don't-touch standard applies, and the
one-line lever (gate the loot branch on `P.inv.length < INV_MAX` — provably
zero coverage loss, since full-pack pickup orders are always refused) is
recorded in KNOWN_ISSUES for a future cycle with a deterministic repro.
Gate C rerun: clean.

**Results (local build, 0 JS errors everywhere):**
- `node --check` clean on all 18 js files; working tree limited to
  js/bosses.js, js/chronicle.js, js/telemetry.js + the doc files.
- Node probe harness (vm + stubs, A/B against git HEAD): 42/42 — the real
  `promoteDifficulty` integration (feat fields exact, tier-at-fall captured,
  ledger untouched by the feat, crown branch, slower-king guard, NG+
  depth-10 preserved through a shallow death, mostKills taking the bigger
  death value); HEAD reproduction (a promotion feat CANNOT feed swiftKing);
  fixed-source guardrails (legacy victory still feeds and wins on speed, a
  death record never feeds, deepest tie keeps first-to-do-it); the B-061 A/B
  (HEAD "2m60s" AND "2m30s" vs fixed "2m00s"/"1m30s"); clears field + every
  chip state exact; describeCause audit exact.
- Live: descend → forced King-fall state → real `promoteDifficulty()` —
  feat lands in the HOF (swiftKing 616 s / tier-normal / promotion /
  clears-1, deepest 10, mostKills/mostGold folded), ledger untouched, tier
  advances normal→torment, kings counter rides. Chronicle screen: ×2 kings /
  ×1 king chips exact (legacy row chip-free, tier-chip class reused),
  Swiftest King card 10:16, Deepest card Depth 10, menu digest + all three
  causeLine states exact, screenshot vision-clean (the only tofu is the
  pre-existing headless-only 💀/👑 emoji-font issue, recorded in
  KNOWN_ISSUES since cycle 18).
- Standing gate (B-045 protocol) — 3/3 PASS, fresh localStorage per sweep:
  A `promote=3&minutes=8`: 28,800 steps, 0 errors, 0 warns, maxCrowns 3 /
  maxClears 3 (crown branch). B `daily=1&minutes=4`: 14,401 steps, 0 errors,
  daily knob live (GAME.mode verified "daily" on the live page). C defaults
  `minutes=30`: 108,000 steps (195 s wall), 0 errors, 26 descents, **2
  organic NG+ promotions — both exercising the new feat path organically**
  (HOF swiftKing = the tier-normal 626 s feat; deepest = the Torment-tier
  depth-10 feat, clears 2), 0 stall warns.

**Judgment calls (recorded):**
- **Feat record over ledger record:** the promotion is a MOMENT, not a
  finished run — folding it into the rolling ledger would double-count the
  run's depth/level/kills/gold/time in every per-run average (the same run
  would appear twice). The hall of fame is the feat's home (it persists
  beyond the window anyway).
- **`outcome: "promotion"` over reusing `"victory"`:** honest labeling; the
  victory path stays reachable for a future true ending and still feeds the
  card (probe-verified both feeders).
- **The stall warn investigated, not fixed:** no deterministic repro after
  two forced probes; shipping a harness change on theory alone would violate
  the cycle-46..48 repro standard. Mechanism + lever recorded instead.
- **The first gate-C run is documented alongside the clean rerun** — both
  results are in this log; the official gate record is 3/3.

**Next priorities:** real-device mobile + mouse feedback; audio sign-off
(human ears); balance via death telemetry once real runs accumulate (the
ledger is now NG+ aware); B-031 per-champion inspect only if playtest signal
arrives; B-023b set pity only if dupe frustration appears; the loot-branch
stall lever (KNOWN_ISSUES) if the warn class recurs with a repro. Next
focused-review candidate: the B-014/B-020 render+performance cluster (the
other cluster cycle 50 named). The gate stays the standing pre-ship practice.

## Cycle 52 — 2026-12-13 — B-062: the governor stops lying about its steps — the render+performance cluster audit; B-063 (light-hole culling) measured and reverted

**Context:** clean tree at cycle 51 (main == origin, live serving the
cycle-51 build), thin backlog intact (B-031 candidate, B-023b watch, B-020
hardware-blocked). Per cycle 51's named candidate, this cycle's focused
review targeted the **B-014/B-020 render+performance cluster** — the Render
object (resize / DPR / low-end clamp / frame-time governor), the floor
renderer (drawFloor + floorTileStatic/floorTileSeam), wallVisible, the
depth-sorted list, drawLighting + lightHole + the additive glow pass, the
vignette, frame()'s dt handling, renderMenuBg.

**Findings:**
- **B-062 (fixed):** the governor's step test (`avg > 0.026 && DPR > 1`)
  burned its most valuable steps on no-ops. On a device with
  devicePixelRatio 1.5 — Windows 150% scaling, very common — the effective
  scale is min(1.5, maxDPR): the first two "step-downs" (maxDPR 2→1.75→1.5)
  changed NOTHING on screen, yet each consumed a 6 s cooldown and logged a
  false "render scale stepped down to 1.75×/1.5×" line. The machine stayed
  slow for 12+ s while the adaptation "worked". And the naive fix deadlocks:
  "step only if maxDPR − 0.25 < DPR" can never fire on such devices (maxDPR
  never starts falling) — the governor would be DISABLED exactly where it is
  needed most. Caught by tracing the arithmetic before running the probes.
- **B-063 (measured, reverted):** drawLighting's light holes were not
  viewport-culled (the additive glow pass already was). Off-screen explored
  torches paid radial-gradient fills every frame for holes that contribute
  ZERO pixels to the composited mask — and the mask pass was measured as the
  renderer's biggest cost (B-014). Implemented an exact cull (a hole spans R
  horizontally and R/2 vertically around its center — the scale(1, 0.5)
  squash — so skip only when fully past an edge, 1 px of slack) and proved
  pixel-identity — but it measured TIMING-NEUTRAL in every configuration
  available (see the measurement record). Reverted per cycle 17's data
  discipline; parked as a blocked candidate with the proof preserved.

**Fix (B-062):** qualityTick now steps against the EFFECTIVE scale:
`cur = min(baseDpr, maxDPR)` is the scale the frame actually uses; when slow,
`target = max(1, cur − 0.25)`; if target < cur, set maxDPR = target, resize,
and log the DPR the frame now uses. `baseDpr` is recorded by resize() (the
native ratio after the low-end clamp) and follows live ratio changes (zoom /
monitor). One step, one cooldown, an honest log — on every device class. The
dpr=2 ladder (1.75/1.5/1.25/1) is behavior-identical; low-end / dpr-1 devices
still never step (already at the floor — the resize() comment no longer
promises a step that can never happen there).

**B-063 measurement record (why it was reverted):**
- **Pixel identity: proven exact.** Same-frame A/B — HEAD drawLighting vs
  culled, frozen inputs — mask diff = 0 across 267,120 pixels at DPR=1 and
  0 across 1,067,040 at a forced 2× backing store. Worst-case state (player
  at the map's far corner, every torch explored): 8–9 of 16 holes culled per
  frame.
- **Timing, position-controlled — three instrument artifacts found and
  removed:** (1) canvas 2D is async — per-call performance.now() brackets
  measure command QUEUING, not rasterization (the first no-flush A/B showed a
  phantom +0.3 ms that vanished when call order alternated); (2) a readback
  flush drains the pending queue — without a pre-drain, the first variant's
  bracket absorbs the whole scene drain (phantom −1.4 ms); (3) even
  pre-drained, the FIRST bracket in a frame carries a +0.3–0.5 ms position
  cost regardless of variant — newFirst 7.4 ms = oldFirst 7.4 ms, newSecond
  6.9 = oldSecond 6.9 (at 2×: 25.9/25.8/25.6/25.6). The variant delta never
  exceeded the position noise at DPR=1 or 2× — its sign followed the call
  position, never the variant.
- **Interpretation:** in this CPU-rasterized browser the mask's cost is
  dominated by the full-screen base fill + upscale composite, and Skia's
  gradient caching keeps individual hole fills cheap — culling 8–9 holes is
  unresolvable against ±0.3–0.5 ms of noise. On hardware where gradient fills
  are dearer (low-end mobile — B-014's target) the saving could surface, but
  there is no instrument here to measure it.
- **Decision:** revert (working-tree drawLighting verified byte-identical to
  HEAD by diff). Parked as B-063, blocked candidate, beside B-020 — the
  pixel-identity proof + the harness notes below are recorded so a
  re-evaluation starts from a verified-correct state. Shipping a "strictly
  less work" change the only available instrument cannot measure would break
  cycle 17's ship-on-data precedent (the floor cache was reverted for being
  SLOWER; this one measured NEUTRAL — same discipline).

**Instrumentation pitfalls recorded (for future perf probes):**
1. Per-call brackets around canvas 2D measure queuing, not raster — force a
   synchronous readback flush (1 px getImageData) inside each bracket.
2. The flush drains the pending queue — pre-drain BEFORE each bracket, or the
   first variant pays the scene's drain.
3. The first bracket in a frame still costs +0.3–0.5 ms (position effect) —
   alternate variant positions and compare WITHIN position, never across.
4. The headless test browser reports hardwareConcurrency 4 → Render.lowEnd
   true → DPR pinned to 1× regardless of devicePixelRatio (this is what made
   the first DPR overrides look like they "failed" — the clamp was working).
   To simulate a HiDPI device: override window.devicePixelRatio (own
   configurable accessor — defineProperty works) AND navigator
   .hardwareConcurrency; restore both afterwards.
5. window.devicePixelRatio overrides die on navigation — re-apply after any
   goto.

**Audit null results (recorded so the cluster is not re-reviewed):** the floor
renderer (shared painters, viewport-cull margins, fog gating, the stair-reveal
gate), wallVisible's 5-tile probe, the depth-sorted list construction (the
+0.3 player k-bias is the long-standing KNOWN_ISSUES entry), the additive
glow pass (already culled, margins ≥ radii), the vignette, resize()'s mask
sizing (ceil ≥ exact — ≤1 px of imperceptible stretch), frame()'s dt clamps
(0.05 cap + negative insurance), and renderMenuBg (no governor — menu frames
are not gameplay cost) all audited clean. `dun.exploredVersion` is written
but never read — the documented dead hook of the reverted cycle-17 cache ("a
hook for any future tile-change-aware system"); one integer add per fog
change, deliberately left in place.

**Results (local build, 0 JS errors everywhere):**
- `node --check` clean on all 18 js files; working tree limited to
  js/render.js + the doc files.
- Node probe harness (vm + stubs, A/B against git HEAD): **20/20** — HEAD
  reproduction of the no-op wart (dpr-1.5: 4 steps, the first two no-ops,
  logs claiming 1.75×/1.5× while the DPR never left 1.5), WT's single
  effective step (traj [1.25, 1] with honest logs), dpr=2 ladder parity
  (1.75/1.5/1.25/1 both builds), low-end + dpr-1 never step, fast frames
  never step, partial-window evaluation, cooldown block, baseDpr live-update
  on zoom.
- Live: a simulated 1.5× non-low-end device driven through the real
  resize() + qualityTick() — traj [1.25, 1], exactly two honest log lines,
  device state restored (DPR 1, lowEnd true), 0 errors. Real-device floor
  behavior (dpr=1): never steps, single honest log under synthetic slow
  frames, 0 errors.
- Regressions: click-to-move (real CDP click — player walked 7.5,33.5 →
  6.6,30.6 onto the clicked tile), Tab automap open/close, I inventory +
  Esc close, screenshot vision-clean (HUD exact, no tofu), 0 JS errors.
- Standing gate (B-045 protocol), fresh localStorage per sweep — **3/3 PASS**:
  A `promote=3&minutes=8`: 28,800 steps, 0 errors, 0 warns, maxCrowns 3 /
  maxClears 3 (crown branch). B `daily=1&minutes=4`: 14,401 steps, 0 errors,
  daily knob live. C defaults `minutes=30`: 108,000 steps (195.6 s wall),
  0 errors, 25 descents, depth 10, **2 organic NG+ promotions** (Torment then
  Hell — the cycle-51 feat path exercised again), 0 stall warns.

**Judgment calls (recorded):**
- **B-063 reverted, not shipped on theory** — the only available instrument
  says neutral at both DPR=1 and a real 2× backing store; the cycle-17 floor
  cache precedent governs. The proof + harness are preserved (blocked
  candidate, not deleted) because the change is provably correct and could
  pay on hardware this browser cannot simulate.
- **The B-062 log line now reports this.DPR (post-resize)** instead of
  maxDPR — on a stepped device the two agree (post-step DPR == target), but
  the frame's truth is what gets logged.
- **exploredVersion left in place** (documented dead hook, zero cost).
- **The B-063 number is kept, not reused**, so the measurement record stays
  canonical.

**Next priorities:** real-device mobile + mouse feedback; audio sign-off
(human ears); balance via death telemetry once real runs accumulate (the
ledger is NG+ aware); B-031 per-champion inspect only if playtest signal
arrives; B-023b set pity only if dupe frustration appears; B-020/B-063
re-evaluation on GPU-composited/real hardware; the loot-branch stall lever
(KNOWN_ISSUES) if the warn class recurs with a repro. Next focused-review
candidate: the classes+skills+variants cluster (js/classes.js + js/summons.js
+ the cast paths in js/world.js — B-003/B-009/B-019/B-025: the largest
unreviewed surface). The gate stays the standing pre-ship practice.

## Cycle 53 — 2026-12-13 — B-064 + B-065: the bolt family's crits finally read as crits, and Ember Shroud burns the hand that breaks its plate — the classes+skills+variants cluster audit

**Context:** clean tree at cycle 52 (main == origin, live serving the
cycle-52 build), thin backlog intact (B-031 candidate, B-023b watch, B-020
B-063 hardware-blocked). Per cycle 52's named candidate, this cycle's focused
review targeted the **classes+skills+variants cluster** — js/classes.js (the
three-class tables), js/summons.js (the choir: summon/retune/AI/armor/corpse
explosion), the cast paths in js/world.js (activeVariant/weaponRunes,
tryStrike, castBolt, castNova, the Duskshot kit, updateProjectiles,
hurtPlayer's armor path), js/main.js's tap-cast helpers, and js/ui.js's
skill-bar/cooldown surfaces.

**Findings:**
- **B-064 (fixed):** the bolt family dropped its crit flag. playerDamageRoll's
  ×1.8 crit was always baked into the projectile's dmg, but castBolt set no
  `crit` on ANY of its three forms: the base Cinder Bolt's projectile (no crit
  field at all), the Scattershot bolts (same), and Threadneedle's +10% re-roll
  (the ×1.8 landed in the damage but the flag was never set). Downstream
  (updateProjectiles → damageMonster + addText) a crit bolt then read as a
  plain hit: the plain-hit sfx instead of the crit sfx, an 8-particle blood
  burst instead of 14, and 13px orange text instead of the gold 16px+ pop.
  Every sibling cast set the flag right (fireShot/volley/impale carry
  `crit: roll.crit`; Keenshot sets `proj.crit = true`) — castBolt was the
  outlier from birth (B-009; the B-025 arrow paths copied the correct
  pattern). The damage was never wrong — a pillar-1 readability wart, the
  same family as B-055.
- **B-065 (fixed):** Ember Shroud never retaliated on the plate-shattering
  hit. hurtPlayer's retaliation check ran AFTER the absorb block, which zeroes
  armorT when the plate empties ("Bone Armor shattered") — so the most
  dramatic touch of the plate never burned its attacker, contradicting B-019's
  own comment ("the retaliation lands on every connected hit, even one the
  armor absorbs completely"). Fix: capture `shroudLive` before the absorb
  block; the retaliation condition reads the captured flag. The honesty
  guards (src exists, !src.dead, monsters.includes) are unchanged.

**Audit null results (recorded so the cluster is not re-reviewed):**
- classes.js table integrity: every variant's unlock gate, every cast-site
  level gate (bolt/nova/volley/windstep/impale/armor/explosion at 2/4/2/3/4/
  2/4), mana costs (8, 16→22 pyre, 10, 6, 14, 12, 20, 14), knockback values
  (cleave 5.6, skullCrack 4.8, siege 3.4, skewer 6.5, breaking 4.2) and the
  fan geometry all match the tables; skillCdOf covers all eleven skills.
- activeVariant: first-match-wins + level gate + unid guard exact;
  weaponRunes is crash-safe (items.js guarantees `runes: []` on every rolled
  item and the starter weapons).
- Cooldown lifecycle: all nine cd fields decrement in updatePlayer and reset
  in newRun; a stale attackCdMax across runs is harmless (read only while
  cd > 0).
- Minion lifecycle: newRun clears the choir; loadDepth repositions +
  retuneMinion (the B-038/B-058 paths); updateMinions filters dead; every
  monster/boss minion guard checks s.dead (monsters.js ×2, bosses.js ×1).
- damageMonster applies burn only under opts.fire — updateProjectiles passing
  burnDps on arrows is inert (fire: false).
- Tap-cast helpers (castBoltAuto/castVolleyAuto/castImpaleAuto/mobileShot/
  mobileStrike/nearestVisible): LoS-first targeting, every range within the
  weapon's lifetime/reach.
- Recorded, deliberately unchanged: area effects (nova, corpse blast, strike
  arc) are wall-agnostic by long-standing design (both sides benefit; changing
  it is a balance change beyond a thin cycle); cast-site cd constants duplicate
  the class tables' cd (drift risk only — the overlay is honest via
  attackCdMax, B-055); maxMinions is uncapped (+1 per 4 levels — gentle
  growth, recorded); minion separation is absent (the cycle-50 KNOWN_ISSUES
  record).

**Results (local build, 0 JS errors everywhere):**
- `node --check` clean on all 18 js files; working tree limited to
  js/world.js + the doc files.
- Node probe harness (extracted functions, stubbed globals, A/B against git
  HEAD): **30/30** — B-064: HEAD reproduces the missing flag on all three
  forms (base/scatter/re-roll), WT sets it; damage identical across builds in
  every case (pure read fix — the ×1.8 was always applied; the base bolt's
  damage sits in the crit band); the control seed (re-roll not fired) reads
  crit false on WT vs undefined on HEAD with identical damage. B-065: HEAD
  reproduces "shatter hit never burns"; WT burns with exact math (Lv5: 3 dmg,
  fire, burnDps 7); the plate-survives / no-armor / roster-guard / dead-src /
  plain-armor cases are identical across builds.
- Live (real run, error-hooked): base bolt at 100% crit → `crit: true`;
  Scattershot 3/3 true; Threadneedle 31 of 300 seeded casts re-rolled (~10%
  as designed) and EVERY re-roll carried `crit: true` (HEAD would have read
  zero); the shroud shatter hit → attacker burnT 2 / burnDps 7.8 at Lv6 with
  the hp drop exactly 5 and the monster surviving. Tab/I/click-to-move
  regressions green; screenshot vision-clean (HUD exact, tier chip renders);
  0 JS errors. One idle death between probe calls (monsters swarmed the
  parked player — the death path exercised cleanly; Rise Again recovered).
- Standing gate (B-045 protocol), fresh localStorage per sweep — **3/3 PASS**:
  A `promote=3&minutes=8`: 28,800 steps, 0 errors, 0 warns, maxCrowns 3 /
  maxClears 3 (crown branch). B `daily=1&minutes=4`: 14,401 steps, 0 errors,
  daily knob live. C defaults `minutes=30`: the FIRST run hit 108,000 steps
  with 0 errors but the recorded stall-warn class recurred once (depth 2,
  monsters 0, ~27 sim-min no-descend — the KNOWN_ISSUES loot-vs-descend
  conflict; confirmed pre-existing and unrelated: an ember run, a cleared-floor
  order conflict, neither fix touches orders/paths/loot, and B-065 is
  bone-only). The clean rerun: 108,000 steps, 0 errors, 26 descents, depth 10,
  **2 organic NG+ promotions** (Torment then Hell), finishing as a bone-class
  Lv18 / 576-kill run — both fixes exercised under load.

**Judgment calls (recorded):**
- **B-064 ships as a read fix, not a balance change** — damage numbers are
  byte-identical across builds (probe-verified); only sfx/blood/text change.
  The re-roll's RNG consumption is unchanged (the chance(0.10) draw order is
  identical), so seeds are untouched.
- **B-065's rare seed-side effect is accepted**: on the shatter-hit case the
  retaliation can now kill the attacker → a dropLoot roll where HEAD rolled
  none. One extra loot roll in a rare edge case; the fix IS the documented
  behavior.
- **The stall-warn recurrence followed the recorded standard**
  (repro-or-don't-touch): the mechanism was confirmed pre-existing and
  unrelated, the gate re-run clean per cycle 51's precedent, and the
  KNOWN_ISSUES entry updated with the recurrence. The one-line lever (gate the
  soak loot branch on `P.inv.length < INV_MAX`) stays parked.

**Next priorities:** real-device mobile + mouse feedback; audio sign-off
(human ears); balance via death telemetry once real runs accumulate; B-031
per-champion inspect only if playtest signal arrives; B-023b set pity only if
dupe frustration appears; B-020/B-063 re-evaluation on GPU-composited/real
hardware; the loot-branch stall lever if the warn class recurs with a repro.
Next focused-review candidate: the loot-drop cluster (js/items.js
rollItem/rollRarity/affixes/identify/salvage economics + dropLoot/
pickupGroundItem in js/world.js — B-007a/B-007b/B-021/B-023/B-040/B-043: the
"loot is the loop" pillar, the largest surface never cluster-reviewed). The
gate stays the standing pre-ship practice.

## Cycle 54 — 2026-12-13 — B-066: the potion-belt refusal stops screaming — the loot-drop cluster audit

**Context:** clean tree at cycle 53 (main == origin, live serving the
cycle-53 build), thin backlog intact (B-031 candidate, B-023b watch, B-020
B-063 hardware-blocked). Per cycle 53's named candidate, this cycle's focused
review targeted the **loot-drop cluster** — js/items.js (the tables:
BASES/AFFIXES/UNIQUES/SETS/RUNES; the rolls: rollRarity/rollItem/
applyAffixValue/rollSockets; the surfaces: socketSummary/dispName/
itemStatLines/starterGear; the shrine economy: SHOP_STOCK/buyShopItem/
SALVAGE_BASE/salvageValue/salvageBlock/salvageShopItem; lootDepth), js/world.js
(dropLoot, dropGoldStack, updateGround's walk-over + click-claim branches,
pickupGroundItem, identifyItem, socketRuneOnItem, equipFromInv/unequipSlot/
dropFromInv, recalcStats's set-bonus path), js/bosses.js (bossLoot + the
B-047 pendingHoard stash), js/main.js (loadDepth's hoard re-drop ordering,
the ground-click order branches), js/ui.js (the inventory click flow, rune
pouch, shop/salvage bench, tooltips + hover comparison) and js/render.js
(GOLD_TIERS + drawGroundItems's label stack incl. B-043's socket line).

**Findings:**
- **B-066 (fixed):** the potion-belt refusal toast spammed every frame. The
  walk-over pickup in updateGround refuses a potion when its belt slot is at
  the cap — correctly (the item stays on the ground) — but the refusal toast
  had no throttle, and the check is per-frame CONTACT: standing within 0.67
  tiles of a potion with a full belt fired a fresh "Potion belt full" toast
  EVERY FRAME (~60/sec — DOM churn: 60 createElement+append+2 timers per
  second, and a torrent that buried every other toast, hints included).
  Probe: 90 toasts in 1.5 sim-seconds, 300 in 5. Reachable in ordinary play
  (the belt cap of 8 is hit often; potions drop at 14%/50% per kill) and its
  worst stage was the NG+ rebirth entry, where the B-047 hoard re-drops
  potions at exactly the player's feet. The only per-frame toast source in
  the loop — scrolls/runes/gold splice on pickup, gear refusal fires once
  per click. Fix: a per-potion refusal cooldown (g.fullT, 2 s — a toast
  lives 1.8 s, so the rhythm keeps at most one visible); the refusal itself
  is untouched (item stays, belt untouched, per-type). Plus belt-cap hygiene:
  updateGround's magic 8 became SHOP_POTION_CAP (items.js's constant, loaded
  before world.js — one source of truth for shop AND walk-over), and the
  constant's stale comment ("matches the drop-side belt cap in dropLoot" —
  dropLoot has no cap check; the enforcement lives in updateGround) is
  corrected. Same family as B-064/B-055: an honest-surface fix, no mechanic
  or balance change.

**Audit null results (recorded so the cluster is not re-reviewed):**
- Table integrity: rollRarity weights monotone in depth (common floor 18,
  shift capped 22); AFFIXES ranges/minDepths match the codex prose; UNIQUES
  covers all six slots exactly once; the ten SETS pieces + three bonus tiers
  match the codex rows (keys "setid:piece" — identifyItem's stamp and the
  codex's progress keys verified identical); RUNES six glyphs, no dupes.
- rollItem: affix dedupe by stat (a 4-stat pool can never fill <3 rare
  affixes); the naming block traced correct in all four branches (rare
  "Pre base Suf", magic 50/50 prefix/suffix, single-affix cases, the
  redundant-but-correct !usePre path); the unique bonus-affix gate (depth ≥
  4) can never leak an affix above its minDepth (AFFIXES max minDepth 4);
  set pieces overwrite slot + base correctly (a piece IS its slot); uniques
  stay socket-less by design; the `tries < 30` guard can't strand a magic/
  rare without affixes.
- RNG hygiene: EVERY loot roll rides the seeded RNG (rand/randInt/pick/
  chance); mrand only touches cosmetic bob/particles — daily seeds stay
  deterministic end-to-end through the loot loop.
- lootDepth: the tier bonus [0,3,6] + crowns×2 rides every item roll via the
  call sites (rarity weights, ilvl, base pool, sockets); the invalid-tier
  fallback (indexOf -1 → max(0,·)) is safe.
- dropLoot rates all match their recorded values: gold 55%/100% (champion),
  potion 14%/50%, item 9%/22%(brute)/100%(champion), the champion rarity
  chain (32% unique → 13.6% set → 32.6% rare → 21.8% magic), scroll 6%/30%,
  rune 4%/12% (B-040).
- Walk-over pickups: scrolls/runes/potions splice once on claim; gold merges
  within 0.9 tiles (one pile, one amount) and pays a coin spray scaled by
  amount; the cap is PER TYPE (a full hp belt does not block mp — probe).
- Click-to-pickup: the hit-test skips noPickup items; walk-to-claim is
  cancelled by the full B-007/B-034/B-053 order convention (all five
  path-replacing sites clear it); the inventory-full refusal fires once per
  CLICK, not per frame; PICKUP_RANGE 1.7 covers every path-arrival geometry
  (a waypoint stop lands ≤ ~0.9 tiles from the item, wall/edge included).
- dropFromInv's 1.3-tile radial drop is always within PICKUP_RANGE — the
  direct-claim fallback makes wall/edge landings reachable; no dropped item
  can become unreachable.
- identify/socket/salvage: scroll consumption + refusal hint exact; rune
  seating merges stats into item.stats (recalc/tooltips/combat inherit),
  guards exact (unid refused, socketless refused, full refused, pouch count
  decrements, the key deletes at zero, a stale selRune across runs is
  safely refused); salvage blocks rune-bound gear, unid pays as common,
  arm→confirm is the misfire guard and resets on shop entry/exit.
- bossLoot/pendingHoard: the King's stash re-drops at the rebirth entry
  AFTER loadDepth's ground wipe (ordering verified — the B-047 construction
  holds); the Whisperer's floor drops are byte-unchanged; the 35% set-piece
  branch rides both hoards; the stash's hygiene (newRun nulls it) holds.
- recalcStats set path: counts worn pieces per set, stacks bonus tiers
  D2-style, spd multiplicative, dmgP a final multiplier — matches the
  tooltip's worn-count + active/locked tier display.
- Recorded, deliberately unchanged: the King's hoard potions CAN be lost at
  the rebirth if the belt is full (player agency — drink to make room; B-066
  keeps that moment readable instead of spammy); scrolls are uncapped (D2
  stack convention); ground gear never auto-picks (D2 click convention);
  salvage values scale linearly with ilvl (recorded tuning, unplaytested).

**Results (local build, 0 JS errors everywhere):**
- `node --check` clean on all 18 js files; working tree limited to
  js/world.js + js/items.js + the doc files.
- Node probe harness (the REAL updateGround extracted into a vm with stubbed
  globals, A/B against git HEAD): **12/12** — HEAD reproduces the spam (90
  toasts / 1.5 s, 300 / 5 s); WT caps it (1 / 1.5 s; exactly 3 over 5 s at
  t=0/2/4 — a rate cap, not a mute); the refusal semantics are identical
  across builds (belt 8, item on ground); the control pickup is identical
  (belt 7→8, ground cleared, one toast); the per-type cap identical (mp 3→4
  on a full hp belt); leave-and-return past the cooldown re-toasts (the
  throttle is per-potion rate, not permanent).
- Live (real run, error-hooked): full hp belt + a potion planted at the
  player's feet → exactly **2** "Potion belt full" toasts over 2.8 s of real
  frames (HEAD would have shown ~168), fullT counting down (1.20 left at
  read), belt + ground untouched; drinking one potion re-opened the belt →
  the ground potion rode walk-over (7, pot gone); Tab/I/click-to-move
  regressions green; screenshot vision-clean (HUD exact, no tofu); 0 JS
  errors.
- Standing gate (B-045 protocol), fresh origin per sweep (dedicated ports —
  genuinely fresh localStorage) — **3/3 PASS**:
  A `promote=3&minutes=8`: 28,800 steps, 0 errors, 0 warns, maxCrowns 3 /
  maxClears 3 (crown branch). B `daily=1&minutes=4`: 14,401 steps, 0 errors,
  daily knob live. C defaults `minutes=30`: 108,000 steps, 0 errors, 29
  descents, depth 10, **3 organic NG+ promotions — Normal→Torment→Hell→
  Crown 1, the full ladder AND the first Reforge in one continuous run**
  (the bot never died in 30 sim-min — the known non-balance observation),
  and **no stall-warn recurrence**: the recorded occurrence count stays at
  two and the parked lever stays parked.

**Judgment calls (recorded):**
- **The throttle is a 2 s per-potion rate cap, not a mute** — standing on a
  full-belt potion keeps informing the player once every 2 s (with toasts
  living 1.8 s, the rhythm keeps at most one visible), and stepping away and
  back re-toasts at once. A permanent mute would hide a real state (the
  potion is STILL there and still uncollectable).
- **B-066 ships as a read fix** — the refusal mechanic, the pickup flow and
  every rate are untouched; only the toast rate changes. No balance, no RNG
  consumption change (the cooldown field is inert to the seeded stream).
- **The belt-cap constant is now one source of truth** — the magic 8 in
  updateGround was the only cap check not reading SHOP_POTION_CAP; the stale
  comment that pointed at dropLoot (which has no cap check) is corrected in
  the same edit.
- **The stall-warn lever stays parked** — sweep C's clean 108k-step run keeps
  the occurrence record at two; the repro-or-don't-touch standard and the
  cycle-51/53 precedent are unchanged.

**Next priorities:** real-device mobile + mouse feedback; audio sign-off
(human ears); balance via death telemetry once real runs accumulate; B-031
per-champion inspect only if playtest signal arrives; B-023b set pity only if
dupe frustration appears; B-020/B-063 re-evaluation on GPU-composited/real
hardware; the loot-branch stall lever if the warn class recurs with a repro.
Next focused-review candidate: the monster-spawn + champion cluster
(js/monsters.js — spawnMonsters composition/counts per depth-band, the
champion affix + aura lifecycle, pack-alert + de-aggro timers, champion
label/aura rendering hooks; B-002/B-004/B-016/B-030/B-039 touched it
piecemeal — the spawn composition itself has never been cluster-reviewed).
The gate stays the standing pre-ship practice.

---

## Cycle 55 — 2026-12-13 — B-067 + B-068: the hover ellipse tells the truth, and the parked stall lever finally fires

**Changed:**
- **B-067 (js/monsters.js) — `monsterAt` picked the WRONG monster on hover.**
  The comparison `d2 < rr * rr && d2 < bd + rr` added a linear radius to a
  SQUARED distance — dimensionally broken — and the `bd + rr` term made a
  farther (often bigger) monster replace the closer one whenever the closer
  one was already recorded: probe, two husks 0.2/0.6 tiles from the cursor —
  the FAR one won when it came second in the array, and the answer flipped
  with array order (reversed order, the near one won). A near husk vs a far
  champion brute always lost (the brute's bigger rr widened its steal window).
  Only `drawCursor` reads this (the red hover ellipse) — click-to-attack runs
  its own screen-space nearest test (main.js), so clicks always landed
  correctly; the INDICATOR lied about what was under the cursor (pillar 1/3:
  the hover ring is the aiming layer's promise). Fix: nearest squared distance
  wins within the monster's generous radius (`max(tol, r + 0.25)`); hover
  reach for a lone monster is unchanged (rr still gates the first pick —
  probe case 8).
- **B-068 (js/soak.js, harness-only) — the parked cleared-floor stall lever
  FIRED.** The standing gate's sweep C reproduced the known soft stall warn
  for the THIRD time (cycles 51, 53, 55 — depth 2, monsters 0, path 8, ~27
  sim-min no-descend, 0 errors), and KNOWN_ISSUES' recorded rule says exactly
  that: "if a third shows up, the repro effort is finally worth more than the
  parked lever." The lever: the loot branch's pickup order is now gated on
  `P.inv.length < INV_MAX`. The zero-coverage-loss argument is structural,
  not empirical: `pickupGroundItem` ALWAYS refuses at INV_MAX (world.js —
  item stays on the ground, `P.pickupItem` cleared, toast), so a full-pack
  pickup order was never collectable; its only effect was overwriting the
  descend branch's stair path (the loot branch runs AFTER it in the same
  step, with `descendOnArrival = false`) and re-issuing every 1.2 s — the
  documented self-sustaining conflict. Declutter (invT, every 25 s) reopens
  the branch as soon as there is room.

**Why:** cycle 54 named the monster-spawn + champion cluster as the next
focused-review candidate; this cycle ran it (findings below). B-067 fell out
of the `monsterAt` read. B-068 fell out of the gate: the third occurrence
fired the recorded rule, and the run that triggered it (sweep C, first pass:
1 descent, maxDepth 2, stall warn at simS 166) was the strongest instance yet
— the cheapest honest resolution was the lever the record had been building
toward, not another parked wait.

**Audit null results (recorded so the cluster is not re-reviewed):**
- Spawn composition: count `min(8 + 3·depth, 34)`; pool weights (husk×2 +
  imp base, rattler at depth ≥ 2 or a 50% roll, brute ≥ 3, depth ≥ 5 adds
  husk/rattler/imp); placement rules all sound — ≥ 9 tiles from entry,
  ≥ 1.5 from the shrine (B-018), ≥ 1.1 from each other, 2000-iteration
  guard. No monster can spawn on the shrine or crowd the entry.
- Champion roll: chance `0.06 + 0.012·depth` (7.2% → 18% across depths),
  brute gate 25%, buffs ×1.25 r / ×2.4 hp / ×1.5 dmg / ×1.15 speed / ×3 xp,
  affixes 1 (depth < 4) / 2 (≥ 4) with splice-dedupe; stoneskin ×1.9 applies
  AFTER the champion ×2.4 (compounding order is the recorded one); swift
  ×1.32 — all exact against the codex prose.
- `moveR` is stamped from the BASE type radius BEFORE the champion ×1.25 —
  champion brutes (r 0.65) still carry moveR 0.42, so B-039's doorway fix
  and B-049's hygiene stamp hold for champions.
- Aura lifecycle: gated on non-idle + `P.alive`; fire DoT is tier-scaled and
  attributes `P.burnBy`; frost slow refreshes at 0.3 s; storm zaps require
  LoS on a 2.4 s cycle; `auraT` initialized at spawn. The fire/frost ring
  radii (1.9/2.3) sit INSIDE the 2.4-tile bump-wake radius, so standing in
  either ring always wakes its champion — there is no "visible ring, silent
  aura" lie; the storm rim renders only while the player is in range and the
  zap checks LoS — consistent with "walls block."
- Pack alert (3.5 tiles): alert pop, champion hint + bestiary mark, warden
  announce (B-030) — all re-verified against cycles 49/30's audits.
- Hurt-aggro, de-aggro (6 s, bosses excluded via the pre-continue), focus
  rules — re-verified against cycles 49/50's audits.
- RNG hygiene: every gameplay roll (spawn placement, champion/affix rolls,
  attack cooldowns, storm zap, arrow spread/damage) rides the seeded stream;
  `Math.random` appears only in particle gates and the growl gate (documented
  cosmetic) — daily seeds stay deterministic end-to-end.
- Vestigial read: `killMonster` reads `m.champion.xpBonus || 0`, but nothing
  ever SETS xpBonus (grep: one occurrence) — inert behind the `|| 0`.
  Recorded, deliberately untouched: a dead read in the XP path is not worth
  a change; if a future affix grants xpBonus, the read is already in place.
- Label/ring render hooks scale with `m.r` (champions visibly bigger); the
  known cosmetic champion-vs-boss label overlap stays recorded in
  KNOWN_ISSUES.

**Results (local build, 0 JS errors everywhere):**
- `node --check` clean on all 18 js files (monsters.js + soak.js edited).
- B-067 node probe (the REAL monsterAt extracted, A/B vs git HEAD): **8/8** —
  HEAD reproduced the bug three ways (two husks: FAR wins when it is second
  in the array; order-flip changes the answer; near husk loses to a far
  champion brute); WT picks the NEAREST in every geometry (pair, reversed
  pair, triple pack), preserves lone-monster hover reach (champion brute at
  0.8 tiles still hit), dead-skip and out-of-range null semantics identical.
- B-067 live (real run, error-hooked): two husks placed in contest geometry
  (near 0.22 / far 0.64 tiles from the cursor — HEAD's far-steal geometry),
  REAL mousemove event → `Input.world` (0.04 tiles from target) →
  `monsterAt` returned **NEAR**; vision review confirmed the red ellipse
  sits on the nearer monster; click-to-move / Tab / I / Esc regressions
  green; screenshot vision-clean (no tofu).
- B-068 probes: forced conflict state TWICE (cleared floor, pack pinned at
  INV_MAX every sample, refused-able item planted 1.2–1.5 tiles from the
  player, player 1.6–5.5 tiles from the stair) — the bot **descended cleanly
  both times** with 0 pickup-order violations while the pack was full; the
  coverage probe confirmed the loot branch still fires when there IS room
  (planted item picked up, inv 0→1). One intermediate probe run came back
  null — traced to an exhausted soak budget (bot no longer issuing orders),
  re-run on a fresh soak passed; recorded so the null is not misread.
- Standing gate (B-045 protocol), fresh origin per sweep (dedicated ports):
  **3/3 PASS**. A `promote=3&minutes=8`: 28,800 steps, 0 errors, 0 warns,
  maxCrowns 3 / maxClears 3 (crown branch). B `daily=1&minutes=4`: 14,401
  steps, 0 errors, daily knob live. C defaults `minutes=30`: FIRST PASS ran
  the stall warn (the third occurrence — 1 descent, maxDepth 2, warn at
  simS 166, 0 errors); after the B-068 lever the gate C RE-RAN on a fresh
  origin: 108,000 steps, 0 errors, **27 descents, depth 10, 2 organic NG+
  promotions** (Normal→Torment→Hell — the two warn-channel entries are the
  promotion info records, not stalls), **no stall warn**. The occurrence
  record ends at three and the lever is no longer parked — it is applied.

**Judgment calls (recorded):**
- **B-067 is a read fix** — click-to-attack was already correct (its own
  screen-space nearest test); only the hover indicator changed. No sim, no
  RNG consumption, no balance.
- **B-068 ships on the structural argument, not a HEAD repro.** The record
  documents the mechanism across three organic occurrences; cycle 51's two
  forced-repro probes both ESCAPED the state (chaotic/emergent — recorded),
  so a fourth repro attempt was not chased this cycle. The lever's safety is
  provable by construction (full-pack pickup orders are always refused —
  world.js), its effect is probe-verified (forced conflict → clean descent,
  coverage intact), and the 30-min gate re-run is clean with organic
  promotions. If the warn class recurs a FOURTH time with the lever applied,
  the remaining overwrite sources are the shrine-visit branch (time-boxed,
  shopWalk) and the target branch (requires a live monster — contradicts
  "monsters 0"); that would justify a deterministic repro hunt.
- **The first gate-C pass of this cycle was kept in the record, not quietly
  re-rolled** — the third occurrence is what fired the rule; hiding it would
  have reset the occurrence count the record depends on.
- **The stall warn's promotion-info entries are not stalls** — the re-run's
  two warn-channel lines ("NG+ promotion — tier …") are info records; the
  stall signature is "no kills/depth progress for 90 s". Counted accordingly.

**Next priorities:** real-device mobile + mouse feedback; audio sign-off
(human ears); balance via death telemetry once real runs accumulate; B-031
per-champion inspect only if playtest signal arrives; B-023b set pity only if
dupe frustration appears; B-020/B-063 re-evaluation on GPU-composited/real
hardware. The cleared-floor stall lever is APPLIED (B-068) — no parked lever
remains in that cluster. Next focused-review candidate: the dungeon
generation cluster (js/dungeon.js — room/corridor connectivity, prop/decor
placement, fog memory; B-015/B-017/B-044/B-048 touched it piecemeal — the
generator itself has never been cluster-reviewed). The gate stays the
standing pre-ship practice.

## Cycle 56 — 2026-12-14 — B-069: the door frames stop standing in open floor — dungeon-generation cluster audit

**Changed:**
- **B-069 (js/dungeon.js) — freestanding door frames on ordinary floors.**
  The B-017 mouth scan framed every corridor tile touching a room 4-way —
  but a mouth only READS as a doorway when a wall block shares the tile's
  edge: the posts stand ON the mouth tile's edge, and only an ORTHOGONAL
  (4-way) VOID neighbour puts a wall block beside them. Two defect classes,
  measured over 3,000 floors: **1,011 frames with NO VOID anywhere in the
  8-neighbourhood** (corridor crossings / wide junctions eating every flank —
  a doorway through a wall that was never there; ~10% of floors carried at
  least one) and **2,859 with only DIAGONAL voids** (2.8% — the wall block a
  full tile away, the posts reading as freestanding; the cycle-56 vision pass
  called it "a clear gap of one or more floor tiles"). Fix: the frame scan
  now requires ≥1 in-bounds orthogonal VOID neighbour; both classes are
  skipped. The arena-circle skip (B-048) stays — it is the arena variant of
  the same rule and also catches deep-inside-circle mouths whose whole
  neighbourhood is arena floor. Pure render data; the scan consumes no RNG,
  so seeds and every downstream pass are untouched.

**Why:** cycle 55 named the dungeon-generation cluster as the next
focused-review candidate; this cycle ran it (findings below). B-069 fell out
of the frame-integrity probes; the vision pass on the first (8-VOID) cut
confirmed the diagonal-only class still read freestanding and the rule was
tightened to the orthogonal-wall test before shipping.

**Audit null results (recorded so the cluster is not re-reviewed):**
- Placement: roomTarget 8–11 with guard 500 — minimum observed room count
  across 3,000 floors was **7**; the guard never failed, rooms.length never
  dropped below 2, every room rect was FLOOR.
- Connectivity: BFS from entry reached EVERY floor tile on all 3,000 floors
  (0 failures) — the chain + extra-loops guarantee holds, boss floors
  included (the arena carve only adds floor).
- Entry/stairs: the arena never swallowed the entry (0/3,000 — the farthest
  room is always >8 tiles from the entry; entryInCircle and
  entryRoomInCircle both 0), stairs ≠ entry always, sealed-stair semantics
  exact (boss → FLOOR + stairsRevealed=false; non-boss → STAIRS_DOWN + true).
- Arena: R ∈ {7, 8} only (590/10 split — the clamp's 11 ceiling is
  unreachable because min(far.w, far.h) ≤ 10 → floor(10/2)+3 = 8; the B-036
  record's "clamp(7..11)" overstates the range — harmless dead ceiling);
  the far room's rect is fully covered on every floor; every circle tile
  FLOOR.
- Frame validity (post-fix): every frame on a FLOOR tile, unique, valid dir,
  dir-side neighbour always in a room. Determinism byte-identical — and a
  harness lesson: the cycle-20 probe's JSON.stringify comparison of the
  Uint8Array tiles was VACUOUS ({} === {}); this cycle's harness uses
  Buffer.compare.
- Torches: every room torch on a room-rect FLOOR tile with a VOID neighbour;
  rim torches 6–8 per boss floor, one per 45° sector, none on the stair;
  phases ride the seeded stream.
- floorTiles contract (count + ascending order), explored fresh at
  generation, exploredVersion increments by newly-marked tiles only, fog
  marks through walls by design (radius 6.5).
- Shrine candidates (main.js consumer, depths 1/4): never empty across 600
  floors — the KNOWN_ISSUES "never observed" holds at 120× scale.
- Collision: moveWithCollision sound in the game's small-delta regime
  (4,800 steps, 0 legal moves into solid). The audit's FIRST collision probe
  reported 1 failure — a PROBE artifact (it pre-teleported the test position
  into a wall before calling); retested properly, clean. Recorded so the
  artifact is not misread as a covered-up failure.
- RNG hygiene: no Math.random in dungeon.js; the frame scan consumes no RNG
  — B-069 changes no seed, no torch phase, no downstream roll.
- The 1-orthogonal class (38,710 frames) is kept by design: it includes the
  cycle-20 corridor-along-wall rows (wall block behind every frame) that the
  cycle-20 vision pass verified clean. Histogram over the post-8-VOID build:
  {0: 2,859 / 1: 38,710 / 2: 60,069 / 3+: 0}.

**Results (local build, 0 JS errors everywhere):**
- `node --check` clean on all 18 js files (dungeon.js edited).
- B-069 node A/B probe (the REAL generateDungeon, HEAD vs WT, 300 seeds ×
  10 depths = 3,000 floors): HEAD 102,649 frames (3,870 no-ortho = 1,011
  pure floaters + 2,859 diagonal-only); WT 98,779 frames, **0 no-ortho**;
  removed exactly the 3,870 (0 removed-with-ortho-wall, 0 added, relative
  order preserved); everything except frames byte-identical (tiles/rooms/
  walls/torches/floorTiles/entry/stairs/arena/explored — Buffer + JSON);
  determinism + all validity invariants green; 3/3 grounded rows fully
  preserved.
- In-page (live WT): 500 floors / 17,300 frames / 0 floats through the real
  generateDungeon.
- Live vision A/B (seed 12345 depth 2 — the staged float-row geometry at
  (14–18, 34)): HEAD live renders the 5-frame wall-less band; WT renders it
  clean (only the legitimate (20,33)/(20,34) dir-e mouths remain near the
  row); pixel diff — central region 2.08% (the frames, gone), right region
  (frames present in BOTH builds) **0.059% = ambient dust drift only**.
- The vision model's "posts without lintel / misaligned" reading of the kept
  right-side frames was investigated, not waved off: the pixel A/B vs HEAD
  proves the render unchanged (those frames exist in both builds; render code
  byte-identical); three vision passes gave three verdicts on the same
  geometry in a dark scene; it reads as the already-recorded frameGeom join
  imprecision ("could be tightened by a pixel or two") — recorded in
  KNOWN_ISSUES, no code change.
- Regressions green on the live WT page: click-to-move (path issued, player
  arrived at the clicked tile), Tab open/close, I open/close, 0 errors.
- Standing gate (B-045 protocol), fresh origin per sweep (dedicated ports):
  **3/3 PASS**. A promote=3&8min: 28,800 steps, 0 errors, 0 warns, crowns
  3/clears 3 (crown branch). B daily=1&4min: 14,401 steps, 0 errors, daily
  knob live, depth 5. C defaults 30min: 108,000 steps, 0 errors, 30
  descents, depth 10, **3 organic NG+ promotions** (Normal→Torment→Hell→
  Crown 1), 767 kills — and the three warn entries are all promotion info
  records (cycle-55's counting convention), **no stall warn** (the B-068
  lever holds). Every floor the sweeps generated rode the new frame filter.

**Judgment calls (recorded):**
- **The rule is the orthogonal-wall test, not the 8-VOID test.** The first
  implementation (skip frames with no VOID in the 8-neighbourhood) removed
  the 1,011 pure floaters, but the vision pass flagged the surviving
  diagonal-only frames ("a clear gap of one or more floor tiles"). The posts
  stand ON the mouth tile's edge; only an orthogonal VOID neighbour puts a
  wall block beside a post. The tightened rule is dir-independent and
  provably preserves the cycle-20 row look (those rows carry a wall block
  behind every frame — 1 orthogonal VOID each).
- **The arena-circle skip stays.** It is the arena variant of the same
  principle and also catches deep-inside-circle mouths whose 8-neighbourhood
  is all arena floor — the orthogonal test alone would keep rim-adjacent
  inside-circle frames with an outside VOID neighbour.
- **1-orthogonal frames kept, recorded, not re-reviewed** — they include the
  cycle-20 vision-verified-clean rows; the histogram above is the record.
- **The vision reading of the kept frames was pixel-resolved, not argued**:
  the HEAD-vs-WT crop diff (0.059%, dust only) is the proof B-069 changed
  nothing about their render; the join imprecision stays recorded as the
  pre-existing frameGeom knob.

**Next priorities:** real-device mobile + mouse feedback; audio sign-off
(human ears); balance via death telemetry once real runs accumulate; B-031
per-champion inspect only if playtest signal arrives; B-023b set pity only
if dupe frustration appears; B-020/B-063 re-evaluation on GPU-composited/
real hardware. Next focused-review candidate: the audio cluster (js/audio.js
— the sfx graph, the combat-intensity bed, per-type monster voices, the
biome ambient-event schedulers; structurally verified in cycles 8/11 but
never cluster-reviewed — KNOWN_ISSUES records the mix as awaiting human
ears, but code-level honesty warts are findable without ears). The gate
stays the standing pre-ship practice.

## Cycle 57 — 2026-12-14 — B-070 + B-071: the warden's death beat is its own, and the level-up rings once — audio cluster audit

**Changed:**
- **B-070a (js/monsters.js) — the boss death stacked TWO voices.** `killMonster`
  played the generic `monsterDie` for EVERY monster — bosses included (type
  "boss" has no VOICE_DIE entry, so the generic collapse fired) — and then
  routed to `onBossDeath`, which plays the signature `bossDie` (B-005). Every
  warden kill layered a 0.35 s generic collapse (noise 900→90 + saw 115→42)
  under the first third of the 1 s boss collapse (noise 1500→40 + saw 110→26
  + the 55 Hz sub) — two near-identical low saw envelopes starting on the
  same frame. B-010's recorded judgment said bosses "already own bossRoar /
  bossDie — giving them a type voice would double up", but the fallback path
  doubled up WITH the signature one. Fix: `if (!m.boss)` guard on the
  monsterDie call — the warden's death beat is its own. The generic HURT
  voice stays (a warden under fire has no other per-hit reaction; B-010's
  "hurt" half is sound). Regulars keep their per-type voices; champions keep
  the base type's voice; skeletons die through summons.js, never here.
- **B-070b (js/ui.js + js/main.js) — the mute indicator followed the BUTTON
  but not the M key.** `handleGlobalKeys` toggles the engine flag from TWO
  places (the codex-open path and the normal path); only the button's own
  click handler flipped the strikethrough class. Muting with M left the
  button reading "unmuted" — the one indicator lied. Fix: `UI.syncMute()`
  reads the engine's `muted` getter (one source of truth) and toggles the
  class; the button handler and both M paths call it.
- **B-071 (js/world.js) — a multi-level XP grant stacked level-up arpeggios.**
  `gainXp` played `sfx.levelUp()` + `UI.banner("LEVEL N")` INSIDE the
  per-level while loop. A single grant crossing two thresholds stacks two
  4-note arpeggios on the same frame (notes phase-colliding) and restarts the
  banner mid-display. Reachable: the Whisperer's 260 XP at level 1 crosses
  need(1)=40 + need(2)=101 (two levels); the King's 620×tier at level 4
  crosses 259 + 350. Fix: one arpeggio + one banner per GRANT, the banner
  showing the FINAL level (the honest summary); unlock toasts stay per level
  (distinct information); per-level stat refill / recalc / particles
  unchanged.

**Why:** cycle 56 named the audio cluster as the next focused-review candidate
(js/audio.js — the sfx graph, the combat-intensity bed, per-type monster
voices, the biome ambient-event schedulers; structurally verified in cycles
8/11 but never cluster-reviewed — KNOWN_ISSUES records the mix as awaiting
human ears, but code-level honesty warts are findable without ears). This
cycle ran it (findings below). B-071 fell out of the live boss-kill probe:
the instrumented 1e9-damage kill counted FIVE levelUp arpeggios stacked —
the probe walked the audit from "does the voice fire" to "does the grant
that fires it deserve one voice".

**Audit null results (recorded so the cluster is not re-reviewed):**
- Voice coverage: all 38 SFX voices have live call sites (no dead voices);
  every call site passes the right argument shape — monster types match the
  VOICE_HURT/DIE/WAKE keys (husk/rattler/imp/brute; MTYPES has exactly those
  four + boss), pickup() covers all five rarities (the set voice, B-023),
  the skeleton death voice is fed by summons.js, potion walk-over reuses the
  common chime by design (SFX.potion is the DRINK voice).
- Init coverage: all three run-start paths (btn-descend / btn-daily /
  btn-again) call AudioEngine.init() BEFORE newRun; no keyboard path starts a
  run, so no bypass exists. ensure() failure (no Web Audio) → silent game,
  zero exceptions; the soak records audio.init separately (all three gate
  sweeps: "ok").
- Mute semantics: master.gain 0 covers every bus (the drone + combat bed
  connect to master directly; tone/noise early-return when muted); the bell
  and ambient-event schedulers double-check !muted. toggleMute from any path
  is instant and total.
- Lifecycle: stopAmbient (death / quit-to-menu) clears the bell + ambient-
  event timers AND stops the combat layer; init() guards prevent double-
  start (drone/combat existence checks, clearTimeout before re-schedule —
  no timer leak across runs); stopCombatLayer resets combatSent so the
  throttle can never go stale against a fresh layer.
- Combat bed: setCombatIntensity clamps + NaN-guards (x||0); the 0.004
  throttle skips only redundant ramps; driven every playing-frame from
  computeCombatIntensity (14-tile earshot, bosses ×2.5, ÷5 capped, floor =
  combatHeat); combatHeat resets at newRun AND loadDepth; the warden's 0.35
  hitStop and the promotion fade ride it untouched.
- Zones: zoneIndex = floor((depth-1)/3) clamped 0..3 — depths 1-3 Catacombs,
  4-6 Ashen Halls, 7-9 Ember Keep, 10 King's Court; setZone ramps osc
  frequencies + filter cutoff over 2.5 s; a pre-init setZone is recorded and
  startAmbient picks it up (the comment's claim holds).
- Boss routing: bosses NEVER reach the seer wake branch (updateBossAI routes
  first — monsters.js:317), so monsterWake("boss") is unreachable; the warden
  wake is announceWardenWake (B-030), and the pack-alert loop announces
  pack-woken wardens through the same channel.
- RNG hygiene: audio's Math.random (noise buffer, bell choice, ambient-event
  rolls, the wake coin) is cosmetic-only — the seeded gameplay RNG is never
  touched; seeds and rolls are byte-identical with audio on or off.
- Envelope timing: the long-attack ambient voices (King's Court choir attack
  1.1 s / dur 2.8 s, Ashen Halls wind 0.9 / 2.4) stop their oscillator at
  t+dur+0.1 BEFORE the envelope's nominal end (t+a+dec) — computed cut level
  ≈ 0.0008–0.0018 absolute (≈ −58 dB below peak), inaudible under the drone
  bed. Recorded, no change.
- The combat bed holds its last intensity while the world is frozen
  (inv/shop/pause/codex) — combatHeat decays only on playing-frames, so a
  shop visit right after a fight keeps the tension under the panel. Judgment:
  the fight IS ongoing (the world paused, not ended); D2 freezes town audio
  too. Recorded, no change.
- A fresh run's drone starts at the PREVIOUS run's zone tuning and ramps to
  the new zone over 2.5 s while fading in over 4 s (init precedes newRun in
  the click handler; stopAmbient keeps ambientZone). The slide happens under
  the fade-in at rising volume — inaudible in practice; the ramp IS the
  zone-change design. Recorded, no change.
- The King's crown charge uses the player swing voice — the generic melee
  voice convention (D2 bosses share swing audio families). Recorded.
- Mute state does not persist across reloads (the engine flag is
  in-memory). Recorded as backlog candidate B-072 — not implemented this
  cycle (bounded scope; a behavior change deserves its own look).
- AudioContext mid-run suspension (mobile interruptions) has no recovery
  path — resume() runs only at init (run-start clicks). Desktop unaffected;
  recorded as backlog candidate B-073 with the lever (visibilitychange /
  gesture resume) — not implemented (not end-to-end verifiable headless;
  ship-on-data discipline).

**Results (local build, 0 JS errors everywhere):**
- `node --check` clean on all 18 js files (monsters.js, ui.js, main.js,
  world.js edited).
- B-070a node A/B probe (the REAL killMonster, HEAD vs WT, vm + counting
  sfx stub): HEAD reproduces the wart (boss kill → monsterDie ×1 generic +
  onBossDeath), WT fires it 0× with onBossDeath/bossLoot intact; husk /
  brute / champion-husk per-type voices unchanged in both builds; already-
  dead early-return unchanged; boss non-audio result (dead/kills/decals/
  corpses/hitStop/loot routing) byte-identical across builds — 21/21.
  (Harness note: the first probe run "failed" two boss hitStop checks —
  a probe expectation error, not a code error: big = champion||brute is
  false for type "boss", so killMonster's own hitStop is 0.038 in BOTH
  builds; the warden's 0.35 lives in onBossDeath, which the probe stubs.)
- B-071 node A/B probe (the REAL gainXp, HEAD vs WT): HEAD reproduces the
  stacking (1→3 via +160 xp → 2 arpeggios + banners LEVEL 2, LEVEL 3); WT
  fires 1 arpeggio + 1 banner (LEVEL 3) with xp/level/refill parity;
  single-level (+50 → 1 arpeggio), no-level (+39 of 40 → silent), zero
  grant (early return) and the per-level unlock toast (bolt @2) all
  identical across builds; triple-level stress (1→4 via +500) 3-vs-1 with
  final-level banner + full xp parity — 13/13.
- Live (fresh cache-busted page, instrumented sfx counter):
  - B-071: +160 xp at level 1 → level 3, levelUps 1, banner "LEVEL 3";
    single-level control (level 5 + need+5) → 1 arpeggio, banner "LEVEL 6";
    silent grant (+5 of need) → 0 arpeggios, xp accumulates.
  - B-070a: Whisperer kill at depth 5 → monsterDie 0, bossDie 1,
    wardShatter 1, stairsRevealed true (the full death beat intact); husk
    kill → hit + monsterDie("husk") ×1. Screenshot vision-clean — the frame
    even caught the live "THE WARD SHATTERS" banner + the Torment-unlock /
    stair-open toasts.
  - B-070b: M-key mute → engine muted + button class together, unmute both
    clear; button click path unchanged; the codex-open M path flips both and
    the state returns to playing cleanly.
  - HARNESS LESSON (recorded): the first live B-071 run read levelUps 2 —
    the page had served the CACHED world.js (python http.server + Chromium
    heuristic caching). The stale build accidentally gave a live HEAD
    reproduction of the wart; the fix was Network.setCacheDisabled + a
    cache-buster query. Any future in-place A/B on this server must
    cache-bust or disable cache first.
- Regressions: run start, click-to-move (the gate sweeps below), Tab/I,
  death/quit paths all exercised with 0 JS errors.
- Standing gate (B-045 protocol), fresh origin per sweep (dedicated ports):
  **3/3 PASS**. A promote=3&8min: 28,800 steps, 0 errors, 0 warns, crowns
  3/clears 3 (crown branch), audio ok (33.7 s wall). B daily=1&4min:
  14,401 steps, 0 errors, daily knob live, depth 5, audio ok (19.4 s wall).
  C defaults 30min: 108,000 steps, 0 errors, 25 descents, depth 10, 2
  organic NG+ promotions (Normal→Torment→Hell), 668 kills, audio ok — the
  two warn entries are both promotion info records (cycle-55 counting
  convention), **no stall warn** (the B-068 lever holds). Every floor the
  sweeps generated rode the fixed death voices + gainXp.

**Judgment calls (recorded):**
- **The boss keeps the generic HURT voice; only the DIE voice is silenced.**
  B-010's judgment had two halves; the "hurt" half is sound (no other
  per-hit reaction exists for a warden) and stays. The "die" half contradicted
  its own rationale ("they already own bossDie") and is what B-070a fixes.
- **The banner shows the FINAL level on a multi-level grant** — the honest
  summary of what the grant did (a 1→3 kill reads "LEVEL 3" once, not two
  banners mid-restart). Unlock toasts stay per level: they are distinct
  information, not echoes.
- **Mute persistence (B-072) and mid-run context-resume (B-073) are parked
  as candidates, not implemented** — both are real warts, both are tiny, but
  this cycle's bound is the cluster review itself and neither can be
  end-to-end verified headless (B-073 especially: an iOS interruption cannot
  be simulated here). They join the backlog with the levers written down.
- **The frozen-state combat bed, the stale-zone slide, the crown-charge
  swing voice, and the inaudible long-attack tails are RECORDED, not
  changed** — each reads as a deliberate consequence of an established
  design (frozen world ≠ ended fight; the ramp IS the zone-change mechanism;
  the generic melee voice family; −58 dB tails), and each is a single
  constant away if a human ear ever says otherwise.

**Next priorities:** real-device mobile + mouse feedback; audio sign-off
(human ears — the mix knobs: the 0.085 combat-bed gain ceiling, the 0.055
drone level, the voice vol table); balance via death telemetry once real
runs accumulate; B-031 per-champion inspect only if playtest signal arrives;
B-023b set pity only if dupe frustration appears; B-020/B-063 re-evaluation
on GPU-composited/real hardware; B-072 mute persistence + B-073 context-
resume when a real-device report asks for them. Next focused-review
candidate: the player stats+defense cluster (js/items.js recalcStats/
equipment + js/world.js hurtPlayer/armor/dodge/lifesteal + the inventory
mutation paths — recalcStats is the single source of truth for every player
number, and hurtPlayer is every damage source's exit; neither has been
cluster-reviewed). The gate stays the standing pre-ship practice.

## Cycle 58 — 2026-12-14 — B-074 + B-075: drag-steer obeys the frost ring, and the death screen stops leaking i-frames — player stats+defense cluster audit

**Changed:**
- **B-074 (js/world.js) — the frost aura's slow was a click-to-move-only
  mechanic.** B-002's frost champion ring (radius 2.3, 55% slow) was applied
  in exactly ONE of the game's two player-movement consumers: `followPath`
  (click-to-move, target chase, shrine/stair walks) multiplied by
  `P.slowT > 0 ? 0.55 : 1`, but the joystick branch — the consumer for BOTH
  touch drag (B-013) AND mouse drag-steer (B-041) — used the raw
  `P.stats.spd`. Drag-steering players (the primary desktop control since
  cycle 38, and the only steering on touch) moved at FULL speed inside the
  ring: the aura — a pillar-3 readable-danger surface with a visible pulsing
  ring — read as inert for them. Live HEAD repro: a real CDP mouse drag
  (joystick 1.000) with `P.slowT = 4.57` moved the Bone Choir at 4.10 = full
  `stats.spd`; the same drag on the fixed build moved at 2.365 = 0.55×.
  Fix: the slow rule now lives in ONE place — a `playerSpeed()` helper both
  consumers read (`P.stats.spd * (P.slowT > 0 ? 0.55 : 1)`); the joystick
  branch keeps its `min(jm * 1.5, 1)` ramp on top. Structural fix on
  purpose: the inline duplication is exactly what diverged (the drag branch
  predates the rule's adoption and was never taught it — the same wart class
  as B-049's unstamped summon site). No RNG consumed; seeds untouched.
- **B-075 (js/main.js) — the death screen froze the i-frames onto the next
  run.** `hurtPlayer` sets `P.invulnT = 0.5` on every landed blow — including
  the killing one — and `P.hitFlash = 0.3` with the damage. Death stops
  `updatePlayer` (the dead state updates particles/texts only), so both
  timers FREEZE at their death-frame values; `newRun` resets everything else
  but not these two. Every hit-death therefore booted the NEXT run with up
  to 0.5 s of spawn invulnerability + a lingering red flash. Live HEAD repro
  (deployed site): lethal blow → `{invulnT: 0.5, hitFlash: 0.3}` frozen at
  death → synchronous read right after Rise Again → `{invulnT: 0.5,
  hitFlash: 0.3}` in the fresh run (they decay over the first 0.5 s of play,
  which is why the leak is invisible to a casual read). Same wart on the
  floor path: `loadDepth`'s clean-slate block resets burn/slow but not
  invuln/hitFlash — descending mid-i-frame carried the frames onto the new
  floor (live HEAD repro: hit → descend → 0.099 s of i-frames alive on depth
  2, the rest decayed during the fade). Fix: `P.invulnT = 0; P.hitFlash = 0;`
  in newRun AND in loadDepth's clean-slate block. Pure state hygiene; no RNG.

**Why:** cycle 57 named the player stats+defense cluster as the next
focused-review candidate (js/items.js recalcStats/equipment + js/world.js
hurtPlayer/armor/dodge/lifesteal + the inventory mutation paths — recalcStats
is the single source of truth for every player number, and hurtPlayer is
every damage source's exit; neither had been cluster-reviewed). This cycle
ran it (findings below).

**Audit null results (recorded so the cluster is not re-reviewed):**
- recalcStats arithmetic (vm probes on the REAL function, both builds
  byte-identical): base+level growth exact (lvl 5 ember 91 hp / 50 mp /
  6-13 dmg), additive stats (hp/mp/def/crit/lifesteal/dmgP) vs multiplicative
  spd exact, dmgP applied as ONE final multiplier with the round AFTER it
  (6×1.15→7, 13×1.15→15), set-bonus tiers stack D2-style on top of the
  pieces (ashen 2-piece: fire 12-23, crit 11), setCounts recomputed from the
  worn slots every call, hp/mp clamp to the new maxes.
- hurtPlayer ordering + math (both builds identical): i-frame early-return
  BEFORE everything (B-035's absorbed-blow read), defense reduction
  `dmg*(1-def/(def+60))` with the ≥1 floor (def 30 on 20 → 13), armor absorb
  after reduction, B-065's shroud-capture-before-absorb regression green
  (the shatter-hit burns its attacker), the NaN knockback guard (B-011),
  death attribution `src || P.lastHurtBy` with how:"hit".
- drinkPotion: no potion wasted at full (early return before the decrement),
  +40%/+50% of max, the 0.8 s shared cd, belt keys live under the automap
  (B-008's deliberate exception).
- Lifesteal conventions: per-HIT on melee (a Cleave/Sear sweep heals per
  victim — the D2 per-hit convention), arrows only via the `basic` flag
  (volley/impale carry no flag — Cinder Bolt's balance untouched by design),
  Soulbrand's `drain` lives on impale only — the two heal paths are
  mutually exclusive by construction (no double-dip), both cap at maxHp.
- Inventory mutation paths: ring fill order (ringA → ringB → third replaces
  ringA with the old ring returning to the pack), unequip refused at INV_MAX,
  identify consumes a scroll + marks the bestiary, socketing merges the rune
  stats into item.stats (recalc/tooltips/combat ride free), refuses unid and
  socket-less gear, the pouch decrements + selRune clears, equipFromInv's
  splice-then-push keeps the pack count honest at the cap.
- updateGround walk-over conventions: gold/potions/scrolls/runes ride
  walk-over, gear is click-only (B-007a), the B-066 per-potion refusal cap
  holds, the pickup-order claim range (1.7) is checked per frame.
- Timer lifecycles: every cooldown decays in updatePlayer; the plate fade
  clears absorb + variant together (B-019); newRun/loadDepth reset the rest
  of the player state thoroughly — B-075's two timers were the only leaks
  found in either reset path.
- The frost slow is binary (max, no stacking) — D2-faithful, recorded.
- Windstep's dash is not slowed (instant displacement on the invuln window —
  a dodge, not a movement) — recorded, no change.

**Results (local build, 0 JS errors everywhere):**
- `node --check` clean on all 18 js files (world.js, main.js edited).
- Node vm probes on the REAL functions, HEAD vs WT (30/30 HEAD, 33/33 WT):
  HEAD reproduces BOTH warts (drag ignores the slow at full speed; neither
  reset path contains the timers) and confirms every audit null result; WT
  flips all three (drag-with-slow ratio exactly 0.55, no-slow drag unchanged
  at 1.0, playerSpeed() semantics exact, both resets present). Harness
  lesson (recorded): the first probe run "failed" five checks — all five
  were probe expectation errors (the joystick branch NORMALIZES its
  direction, so the speed magnitude is exactly sp, not the iso-projected
  fraction; hpLvl is 9 not 10; two expectations carried the wrong base
  state; one checked an unequipped item's stats against P.stats) — the code
  was right in every case, the same lesson class as cycle 57's hitStop note.
- Live HEAD reproduction (the DEPLOYED site, cache-busted): lethal blow →
  invulnT 0.5 / hitFlash 0.3 frozen; Rise Again → the fresh run reads 0.5 /
  0.3 synchronously (LEAK); hit → descend → 0.099 s of i-frames carried onto
  depth 2; real CDP mouse drag with slowT 4.57 → speed 4.10 = full
  `stats.spd` (BYPASS). Screenshot vision-clean.
- Live WT flip (local server, Network cache-disabled per cycle 57's lesson):
  fresh run boots `{invulnT: 0, hitFlash: 0}`; descent carries nothing
  (depth 2 reads 0); the same real CDP drag while slowed reads ratio 0.55
  exactly (2.365 on spd 4.3), the no-slow control 1.0.
- Regressions green: click-to-move (path 2, moving), Tab open/close, I
  open/close (inv → playing), belt potion (hp 10 → 32, potion 3 → 2),
  screenshot vision-clean (depth 2, HUD/minimap/orbs exact), 0 window errors
  across every probe.
- Standing gate (B-045 protocol), fresh origin per sweep (dedicated ports):
  **3/3 PASS**. A promote=3&8min: 28,800 steps, 0 errors, 0 warns, crowns
  3/clears 3 (crown branch), audio ok (34 s wall). B daily=1&4min: 14,401
  steps, 0 errors, daily knob live, depth 5, audio ok (18.2 s wall).
  C defaults 30min: 108,000 steps, 0 errors, 24 descents, depth 10, 2
  organic NG+ promotions (Normal→Torment→Hell), audio ok — the two warn
  entries are both promotion info records (cycle-55 counting convention),
  **no stall warn** (the B-068 lever holds). Every sweep ran on the fixed
  movement/reset code.

**Judgment calls (recorded):**
- **The speed rule is a named helper, not a second inline copy** — the
  divergence between the two consumers IS the bug; a one-line
  `playerSpeed()` that both read makes the next movement consumer inherit
  the rule for free. (The codebase convention is inline multipliers with
  B-xxx comments; this is the one place where structure beats convention,
  and the comment at the helper records why.)
- **B-075 resets both timers in BOTH paths** — newRun (the death leak) and
  loadDepth (the floor-carry variant). The clean-slate convention already
  covered burn/slow/lastHurtBy/shopWalk; i-frames and the flash belong to
  the same set. Descending mid-i-frame now arrives clean — the frames were
  never a resource the design handed across floors.
- **dropFromInv's scatter can land on a solid tile — RECORDED, not fixed.**
  The 1.3-tile random scatter has no solidity check (in a corridor up to
  ~2 tiles Chebyshev away); findPath's solid-target neighbour fallback +
  the 1.7 pickup range recover most geometries (the player walks to an
  adjacent open tile and claims), but a rare edge (unfavourable fallback
  direction, >1.7 range) leaves the walk-to-pickup order dangling — the
  item stays clickable, no permanent loss. A drop-on-nearest-reachable-tile
  redesign needs a deterministic repro first (ship-on-data); the wart and
  the lever are recorded in KNOWN_ISSUES.
- **Both fixes are zero-RNG** — no seeded draw is touched; seeds, drops and
  rolls are byte-identical. B-074 changes movement speed under a slow (the
  point); B-075 removes an unintended invulnerability window (the point).
- **The audit's null results are recorded above so this cluster is not
  re-reviewed** — the next candidate is a new cluster, not a re-run.

**Next priorities:** real-device mobile + mouse feedback; audio sign-off
(human ears — the mix knobs: the 0.085 combat-bed gain ceiling, the 0.055
drone level, the voice vol table); balance via death telemetry once real
runs accumulate; B-031 per-champion inspect only if playtest signal arrives;
B-023b set pity only if dupe frustration appears; B-020/B-063 re-evaluation
on GPU-composited/real hardware; B-072 mute persistence + B-073 context-
resume when a real-device report asks for them; B-076 (drop-scatter solid-
tile edge, KNOWN_ISSUES) only if a repro turns up. Next focused-review
candidate: the map + fog-of-war cluster (js/map.js + updateExplored — the
corner minimap, the Tab automap, the explored-memory and fog state; built
across cycles 10/13/22, never cluster-reviewed). The gate stays the standing
pre-ship practice.

## Cycle 59 — 2026-12-14 — B-077: the map's walls come back — map + fog-of-war cluster audit

**Changed:**
- **B-077 (js/map.js) — drawMapTerrain's explored guard made wallVisible
  dead code; the maps never drew walls beside explored floor.** The function
  opened with `if (!e[i]) continue;` — a blanket skip of every unexplored
  tile — BEFORE the VOID branch's `wallVisible` check. The consequence: a
  wall tile reachable only through wallVisible (itself unexplored, an
  explored orthogonal neighbour) was skipped by the leading guard and could
  never reach the branch written to reveal it. The `wallVisible` call in
  drawMapTerrain was unreachable by construction. The main 3D view applies
  the same rule correctly (drawDepthSorted gates walls AND door frames on
  wallVisible with no leading guard), so the two consumers of one rule had
  diverged — the B-074/B-049 wart class, one consumer never taught the rule.
  Live HEAD repro on the DEPLOYED site (cache-disabled, pixel probe of the
  real drawMapTerrain): a floor tile explored with its wall neighbour
  unexplored drew `wallBesideExploredFloor: [0,0,0,0]` — no wall mass; the
  local WT build drew `[36,29,46,255]` = #241d2e exactly. The map's explored
  edge lost its wall line: rooms read as floating checkerboards instead of
  walled spaces (vision on the pre-fix automap: floor blob, no perimeter).
  Fix: each tile class now carries its own visibility test — VOID tiles go
  through wallVisible (self explored OR explored orthogonal neighbour, the
  main-view rule), floors/stairs require their own tile explored (the floor
  memory rule, unchanged). No RNG consumed; seeds untouched; the fix is
  map-render-only.

**Why:** cycle 58 named the map + fog-of-war cluster as the next
focused-review candidate (js/map.js + updateExplored — the corner minimap,
the Tab automap, the explored-memory and fog state; built across cycles
10/13/22, never cluster-reviewed). This cycle ran it (findings below).

**Audit null results (recorded so the cluster is not re-reviewed):**
- updateExplored (vm probes on the REAL function): marks exactly the 6.5-tile
  disk around the player (circle test on tile centres, boundary-clamped,
  no OOB at map corners); idempotent — re-marking the same spot adds
  nothing; exploredVersion counts newly-marked tiles only. exploredVersion
  has NO reader outside dungeon.js (the cycle-17 floor-cache hook — the
  cache was reverted in cycle 17; the bookkeeping is harmless, left in
  place).
- generateDungeon fog/stair semantics across depths 1/2/4/5/7/10: fresh
  all-zero explored per depth (no cross-depth memory — each floor is its own
  map); entry tile STAIRS_UP; non-boss stair tile STAIRS_DOWN with
  stairsRevealed true; BOSS floors seal the stair to plain FLOOR inside the
  arena carve (B-036, `tiles[stairs] = T.FLOOR` at generation) with
  stairsRevealed false; deterministic seed reproduction.
- Marker gating (stub-canvas op capture on the REAL drawMapMarkers):
  revealed+seen stair draws the gold diamond; SEALED stair stays off the map
  even when its tile is explored (B-036's gate holds); unseen stair draws
  nothing; idle warden unmarked, awake warden marked (pulsing red), dead
  warden unmarked; seen shrine draws its diamond, unseen draws nothing;
  entry square rides its explored state; the player dot tracks position.
- drawMapTerrain floor memory (post-fix probes): explored floor draws the
  checker, unexplored floor stays black (the memory rule the fix preserved),
  far-away never-seen VOID stays hidden (the guard wallVisible still needs —
  an explored orthogonal neighbour — holds).
- mapOpen lifecycle audited CLEAN: cleared on player death (main.js:37),
  victory (:55), newRun (:119, with mapOpenT), inventory open (ui.js:669)
  and shop open (ui.js:687). The pause path deliberately PRESERVES it (the
  player never asked to close the map; resume re-opens where they left);
  quitToMenu leaves it set but newRun resets before any map can draw — no
  leak path found. Live: die with the map open → mapOpen false → death
  overlay → Rise Again → fresh run {mapOpen: false, mapOpenT: 0} with the
  B-075 timers still zero.
- Input interactions audited clean against the standing fixes: clicks
  swallowed while mapped (B-008 — live probe: canvas click with the automap
  open issued no path/target), drag-steer gated on !mapOpen (B-051 — live
  probe: held joystick 0.7 s with the map open moved 0.0 tiles), depth
  banner suppressed while mapped (ui.js:521), boss bar yields to it
  (ui.js:180), first-open hint fires once (B-026).
- Corner-minimap window (MAP_R 16, span 33) fits every generated dungeon
  (sizes 42–60) — the clamp never shows empty margin on real maps.
- Fog memory is proximity-radius (6.5), not line-of-sight — recorded
  judgment below (the subtitle vs. mechanic wart).

**Recorded judgment calls (no code change):**
- **Ground loot stays ungated by fog — DELIBERATE, the one depth-sorted
  path without an explored gate.** Every other consumer (walls, frames,
  torches, shrine, monsters, minions, the King's light) gates on explored;
  drawGroundItems does not, so an item whose tile was never explored draws
  (faintly, under the lighting mask — pixel-probed both states). Judgment:
  pillar 2 (loot is the loop) + the ranged class make the gate actively
  wrong here — Duskshot's ARROW_RANGE (8) exceeds the 6.5-tile fog radius,
  so a gated drop from a legal bow shot would VANISH mid-fight (the player
  watches the kill, the drop lands, then it disappears); hover/click
  hit-tests are screen-space and stay consistent with what draws. D2 hides
  items outside vision, but D2 also has no combat range exceeding its fog.
  The wart is recorded in KNOWN_ISSUES with the lever (an explored gate in
  drawGroundItems) if playtests ever read loot-through-fog as a leak.
- **The automap subtitle ("the map remembers only what you have seen") is
  flavor text over proximity memory** — updateExplored marks by radius with
  no LoS check, so tiles across a wall mark when the player is near. A
  forgiving D2-style memory; LoS-gated marking would be a design change
  (much harsher fog), not a bug fix. Recorded, not changed.
- **The fix is structural per tile class, not a second wallVisible patch** —
  the leading guard and the branch were two half-rules for one question
  ("what does the map remember?"); each tile class now answers it where the
  answer lives. The comment at the function records the history.

**Results (local build, 0 JS errors everywhere):**
- `node --check` clean on all 18 js files (map.js edited).
- Node vm probes on the REAL functions (68/68 HEAD, 68/68 WT): HEAD
  reproduces the wart (wall beside explored floor stays hidden — 0 masses)
  and confirms every audit null result (disk marking, idempotence, version
  counting, fresh explored per depth, sealed-stair generation, every marker
  gate, floor memory, minimap window fit); WT flips E4 exactly (1 mass) with
  everything else byte-identical. Harness lessons (recorded, same class as
  cycle 58's): three probe expectation errors on the first run — the marker
  diamonds draw as moveTo/lineTo paths (an arcTo-based check never fired),
  the player's core dot shares the shrine's #ffd9a0 (count fill ops, not
  path ops), and wallVisible returns a truthy number, not a strict boolean
  — the code was right in every case.
- Live pixel A/B of the REAL drawMapTerrain (controlled synthetic dun,
  offscreen canvas, exact cell reads): DEPLOYED HEAD `wallBesideExploredFloor:
  [0,0,0,0]` (wart reproduced on the live site) vs local WT
  `[36,29,46,255]`; `exploredFloor`/`farUnexploredWall`/`unexploredFloor`
  identical across builds ([62,54,72,255] / [0,0,0,0] / [0,0,0,0]).
- Live regressions (local, cache-disabled): Tab open/close + first-open
  hint, click-swallow while mapped, drag-steer gate (0.0-tile drift), I
  closes the map (state inv → playing, mapOpen false throughout), death with
  the map open → mapOpen false → Rise Again → clean fresh run, 0 window
  errors across every probe.
- Automap screenshot vision-verified POST-fix: the explored cluster reads
  as "framed by darker purple wall-like borders along its outer edges ...
  coherent, connected space outlined by walls" — the wall line is back.
- Standing gate (B-045 protocol), fresh origin per sweep: **3/3 PASS**.
  A promote=3&8min: 28,800 steps, 0 errors, 0 warns, crowns 3/clears 3
  (crown branch), audio ok (30.6 s wall). B daily=1&4min: 14,401 steps,
  0 errors, daily knob live, audio ok (16.1 s wall). C defaults 30min:
  108,000 steps, 0 errors, 23 descents, depth 10, 2 organic NG+ promotions
  (Normal→Torment→Hell→Crown), audio ok (187.8 s wall) — the two warn
  entries are both promotion info records (cycle-55 counting convention),
  **no stall warn**. Every sweep ran on the fixed map code.

**Next priorities:** real-device mobile + mouse feedback; audio sign-off
(human ears — the mix knobs: the 0.085 combat-bed gain ceiling, the 0.055
drone level, the voice vol table); balance via death telemetry once real
runs accumulate; B-031 per-champion inspect only if playtest signal arrives;
B-023b set pity only if dupe frustration appears; B-020/B-063 re-evaluation
on GPU-composited/real hardware; B-072 mute persistence + B-073 context-
resume when a real-device report asks for them; B-076 (drop-scatter solid-
tile edge, KNOWN_ISSUES) only if a repro turns up. Next focused-review
candidate: the UI/DOM cluster (js/ui.js — the skill bar build + cooldown
overlays, belt updates, toasts/banner queue, tooltip positioning, shop +
salvage DOM rendering, death screen, topbar/sys row; DOM-heavy, built
across many cycles, never cluster-reviewed). The gate stays the standing
pre-ship practice.

## Cycle 60 — 2026-12-14 — B-078: the tooltip stops haunting the cursor — UI/DOM cluster audit

**Changed:**
- **B-078 (js/ui.js) — a tooltip survived the re-render that removed the cell
  it was attached to, and followed the cursor around showing stale gear.**
  `attachTooltip` binds `mouseenter`→show / `mouseleave`→hide to individual
  inventory and equipment cells. Every mutation path in the game
  (equipFromInv, unequipSlot, identifyItem, socketRuneOnItem, dropFromInv —
  all in js/world.js) ends with `UI.updateInv()`, which rebuilds both grids
  from `innerHTML`. When the player clicks the very cell they are hovering
  (the normal way to equip/identify/drop), the hovered node is DETACHED by
  the rebuild — and a removed node never fires `mouseleave`, so the hide
  never runs. The tooltip stays visible showing the item that just left the
  grid, and the document-level mousemove handler (added in UI.init) keeps
  repositioning it at the cursor — a stale ghost tooltip trailing the mouse
  across the whole panel (and beyond) until another cell's mouseenter
  overwrites it or the panel closes. Live HEAD repro (synthetic events on
  the real functions): hover cell 0 → tooltip shows "Rusty Sword" → click
  to equip → `cellDetached: true`, `tooltipStillVisible: true`,
  `tooltipStillShowsOldItem: true`, and a synthetic mousemove repositioned
  the ghost to (716px, 412px). Reachable in ordinary play on every
  equip/identify/socket/drop/unequip done from a hover — which is all of
  them. Fix: one `this.hideTooltip()` at the top of `updateInv()` (after
  the invOpen guard) — every mutation re-renders through this one function,
  so the hide clears the lot; the next mouseenter re-shows the truth. The
  comment at the call records the mechanism.
- **Hygiene (js/ui.js) — removed a dead duplicate line in `showScreen`.**
  The HUD display was set twice back-to-back with the same condition (the
  ternary line already covers "none"/"inv"/"shop"; the `if` line under it
  could never change the result). Behavior identical; the redundancy was
  found by the cluster read and removed so the next reader does not hunt
  for a difference that was never there.

**Why:** cycle 59 named the UI/DOM cluster as the next focused-review
candidate (js/ui.js — skill bar build + cooldown overlays, belt updates,
toast/banner queue, tooltip positioning, shop + salvage DOM rendering,
death screen, topbar/sys row; DOM-heavy, built across many cycles, never
cluster-reviewed). This cycle ran it.

**Audit null results (recorded so the cluster is not re-reviewed):**
- DOM id integrity: all 63 element ids referenced by UI.init/updateFrame/
  syncMute exist in index.html (loop check, zero MISSING) — no null-deref
  path in the init chain.
- Cooldown overlay contract: `skillCdOf` covers all 10 skill ids across the
  three classes (strike/rend/shot, bolt, summon, nova, armor, explosion,
  volley, windstep, impale; default [0,1] unreachable); every timer name
  matches a `P.*` field decremented in world.js's updatePlayer; the B-055
  `attackCdMax` contract holds at both attack cast sites (tryStrike 0.42/
  0.38-or-0.24 flurry, fireShot 0.5).
- `mobileCastSkill` (the tap path) is state-gated ("playing" only) and maps
  every skill id for all three classes; the underlying cast functions carry
  the level/mana/cooldown guards, so a tap on a locked skill toasts the
  unlock level instead of failing silently.
- `selRune` lifecycle: cleared on inventory close (toggleInventory) and
  when the last held rune sockets (socketRuneOnItem); a stale selRune
  across runs is inert — the pouch chip guard and socketRuneOnItem's
  count check both clear it on first use.
- `salvageArm` lifecycle: reset on openShop, closeShop and successful
  salvage; item ids are numeric (++ITEM_UID) so `+row.dataset.salvage`
  parses; an armed row that leaves the pack cannot happen while the shop
  is open (the world is frozen; no inventory access).
- Toast/banner: the 5-toast cap removes the oldest node while its fade
  timer still fires `d.remove()` on a detached node — a no-op, harmless;
  `banner()` suppression while mapOpen is the recorded B-008 judgment
  (the automap title states the depth).
- Boss bar: lives inside #hud (hides with it on death/menu/pause), yields
  to the automap (B-008 gate in updateBossbar), and bosses.js hides it
  immediately on the kill (line 395) so the world-stop frame cannot leave
  it up; it is only driven from the "playing" branch, freezing harmlessly
  under inv/shop (the world is frozen there too).
- Belt clicks: drinkPotion has no state gate but the HUD (and belt) is
  hidden in every state except playing/inv/shop, and drinking while the
  inventory is open is a D2-faithful convenience on a frozen world —
  recorded judgment, not a wart.
- Attribute-injection scan: renderTierPicker / updateShop / updateInv build
  `title="..."` attributes from TIERS desc/hint, salvageBlock strings and
  RUNES descs — none contains a double quote; no breakage path.
- equipFromInv ring fill order (ringA → ringB → replace ringA) with
  splice+push keeping the pack count net-zero; unequipSlot's INV_MAX
  guard; identifyItem's scroll guard + bestiary marks; the B-042/B-052
  hover-comparison block (identity check vs P.equip, ring baseline, unid
  early-return) — all audited clean.
- `showVictory` remains unreachable by design since B-037 (recorded in
  KNOWN_ISSUES); showDeath resets its dressing, so the shared overlay can
  never carry victory text into a death.

**Recorded judgment calls (no code change):**
- **The fix hides rather than re-shows under the cursor.** After a mutation
  click the item under the pointer has changed or is gone; D2's tooltip
  behaves the same (it drops on click). Re-showing would mean hit-testing
  the cursor against the rebuilt grid — more moving parts for zero player
  value, and any mouse movement re-triggers mouseenter naturally.
- **The hide lives in updateInv, not in each mutation caller.** All five
  mutation paths already funnel through updateInv; putting the hide at the
  funnel (instead of five call sites) is the structural fix — the same
  lesson as B-074's playerSpeed() helper: one rule, one place.

**Harness lessons (recorded, cycle-57 class):**
- Chromium served the CACHED ui.js on the first in-place reload — the fix
  probe "failed" until `Network.setCacheDisabled` + a buster reload. The
  cycle-57 lesson is now a standing rule for every in-place A/B.
- Synthetic KeyboardEvents are consumed by handleGlobalKeys on the NEXT
  frame — probes must leave a frame gap (sleep ~0.4 s) between key
  dispatch and state assertion, or they read pre-key state.
- Dispatching on a stale (detached) cell reference after a re-render
  silently no-ops (events never reach the delegated listener) — always
  re-query the grid after updateInv. The first drop-probe "failure" was
  this artifact; with a fresh query the drop path hides correctly.

**Results (local build, 0 JS errors everywhere):**
- `node --check` clean on all 18 js files (ui.js edited).
- Live probes on the REAL functions (cache-disabled, buster reload):
  HEAD reproduces the ghost (tooltip visible + stale content + follows the
  cursor after equip); WT flips all six paths — equip-while-hovering hides,
  unequip-while-hovering hides, identify-while-hovering hides (scroll spent,
  item revealed), drop-while-hovering hides (ground grows), re-hover after
  any mutation re-shows the correct item, and the CONTROL (plain hover with
  no mutation) keeps the tooltip — the fix does not over-hide. 0 window
  errors across every probe.
- Normal-page regressions green: run start, click-to-move order, I opens/
  closes the inventory (tooltip hidden on close), Tab opens/closes the
  automap, 0 errors.
- Screenshot vision-verified: inventory panel with a hovered rare weapon —
  tooltip renders the stat block (+6–11 Damage, +4% Critical Strike), the
  socket strip (◇ 1 open socket / Empty socket), the B-042 comparison
  ("vs Cracked Bone Staff" — Damage +5/+7, Critical +4%) and the flavor
  line; ◊/◇ glyphs render (no tofu); the only overlap is the tooltip
  floating at the synthetic cursor position over the panel — normal
  tooltip behavior, not a layout defect.
- Standing gate (B-045 protocol), **3/3 PASS**: A promote=3&8min — 28,800
  steps, 0 errors, 0 warns, crowns 3/clears 3 (crown branch), audio ok
  (35.5 s wall). B daily=1&4min — 14,401 steps, 0 errors, 0 warns, daily
  knob live, audio ok (20.0 s wall). C defaults 30min — 108,000 steps,
  0 errors, 22 descents, depth 10, 1 organic NG+ promotion (Normal→
  Torment→Hell→Crown 1; the single warn is the promotion info record per
  the cycle-55 counting convention), NO stall warn, audio ok (160 s wall).
  The soak bot exercises the inventory mutation paths (identify/socket/
  equip/drop) every run, so B-078's hide path ran under the gate with 0
  errors.

**Next priorities:** real-device mobile + mouse feedback; audio sign-off
(human ears — the mix knobs: the 0.085 combat-bed gain ceiling, the 0.055
drone level, the voice vol table); balance via death telemetry once real
runs accumulate; B-031 per-champion inspect only if playtest signal
arrives; B-023b set pity only if dupe frustration appears; B-020/B-063
re-evaluation on GPU-composited/real hardware; B-072 mute persistence +
B-073 context-resume when a real-device report asks for them; B-076
(drop-scatter solid-tile edge, KNOWN_ISSUES) only if a repro turns up.
Next focused-review candidate: the render + effects cluster (js/render.js
— depth sorting, the lighting mask, ground-item drawing, damage numbers,
corpses/decals, the cursor layer; the largest single file, built across
many cycles; the B-062/B-063 perf work touched its governor + lighting
paths but the draw paths themselves have never had a full cluster review).
The gate stays the standing pre-ship practice.

## Cycle 61 — 2026-12-14 — B-079: the ground-item promise keeps — render+effects cluster audit

**Changed:**
- **B-079 (js/world.js + js/main.js + js/render.js) — the take-me ring and
  the "Click to take" promise were two diverged rules; now one rule, one
  place.** `drawGroundItems` (render.js) computed the hover with its OWN
  test — a 34px radius around the BOBBING sprite under the SHAKE-bearing
  camera offsets, with NO `noPickup` gate — while `handleInput` (main.js)
  hit-tested the click with a DIFFERENT test — 40px around the nominal
  center under shake-free offsets, skipping grace-period items. Two
  consumers of one rule ("what does a click on this ground gear do"),
  diverged six ways (the B-074/B-077 class):
  1. **The grace lie (the big one):** items with `noPickup > 0` —
     dropFromInv's 0.9 s re-drop guard, and every NG+ hoard's gear
     (unique/set) + scrolls + runes at 0.4 s, re-dropped at the
     conqueror's feet on every promotion (B-047) — showed the take-me ring
     and "Click to take", while the click WALKED there instead (the click
     test skips them). Live HEAD repro on the deployed site: hovering a
     grace item captured the "Click to take" label, and HEAD's own click
     rule returned bestG null for the same point.
  2. **The dead band:** 34–40 px — the click worked with no indicator.
  3. **The wording lie:** the promise line keyed on `near = dist2 < 14`
     (3.74 tiles) while the instant claim is `PICKUP_RANGE` = 1.7 — items
     1.7–3.74 tiles out were told to "take" what would walk.
  4. **Pair ambiguity:** every item within 34 px got a ring; the click
     takes only the nearest — the indicator could not say which.
  5. **Bob-dependence:** activation tracked the ±2 px sprite bob
     (boundary flicker); the click used the fixed center.
  6. **Shake divergence:** hover used shake-inclusive offsets; the click
     shake-free (up to ~13 px of disagreement during the 0.4 s shake
     window).
  Fix: one shared `groundItemUnderCursor(px, py)` in world.js (the owner
  of groundItems / PICKUP_RANGE / pickupGroundItem) — the nearest TAKEABLE
  item (kind "item", grace elapsed) within `GROUND_CLICK_R` = 40 px of the
  cursor, on the shake-free camera convention `Input.world` aims by. Both
  consumers now call it: main.js's click order (a PURE refactor — 300/300
  random-state parity with HEAD's inline loop) and render.js's hover (the
  ring marks exactly the item a click would take; the promise line tracks
  `inReach = dist2 <= PICKUP_RANGE²` — "Click to take" only when the click
  really does take instantly). Hygiene: `drawGroundItems`'s (ox, oy) params
  came off the signature — the old hover test was their only consumer.

**Why:** cycle 60 named the render + effects cluster as the next
focused-review candidate (js/render.js — depth sorting, the lighting mask,
ground-item drawing, damage numbers, corpses/decals, the cursor layer; the
largest single file, built across many cycles; the B-062/B-063 perf work
touched its governor + lighting paths but the draw paths themselves had
never had a full cluster review). This cycle ran it. The divergence turned
up reading the ground-item draw path against its click consumer — the
B-074 lesson (one rule, one place) applied to the cursor seam.

**Audit null results (recorded so the cluster is not re-reviewed):**
- Depth-sort contract: walls x+y, torches +1.25 (the B-004 flame bias),
  shrine +0.15, ground items +0.1, monsters +0.2, minions +0.25, player
  +0.3, projectiles 1e9 (always frontmost) — consistent with the recorded
  bias convention; the +0.3 player-bias wart stays in KNOWN_ISSUES.
- `wallVisible` (B-077's fix) serves both walls and door frames; the
  floor's own-explored gate and the map's per-class visibility tests
  (cycle 59) are separate rules by design — no third consumer diverged.
- Champion aura rings: rx/ry = radius·√2·TW2 / radius·√2·TH2 (45.25/22.6
  at TW2 = 32) — the exact world-circle→iso-ellipse mapping (derived);
  the storm in-range rim is squared-vs-squared (no B-067 class); fire/
  frost rings sit inside the bump-wake radius (cycle 55's audit holds).
- `drawBossZones` telegraph math: pr = 1 − t/maxT grows the fill 0.35→1.0
  and quickens the rim skitter 8→22 Hz — monotone, clamped, no div-by-
  zero (the single spawn site uses the constant maxT 1.05).
- Lifecycle caps: corpses 24 (shift), blood decals 70 (shift), burst
  particles 700 (burstParticles guard), texts self-expire at 0.95 s, dust
  motes recycle off-screen, menu embers cap 60 — no unbounded growth;
  every array resets in newRun AND loadDepth.
- `qualityTick` (B-062): steps against the EFFECTIVE scale, honest logs,
  6 s cooldown, 1× floor — the fix's contract holds; `resize` records
  baseDpr and rebuilds mask + vignette on every DPR change.
- Lighting: the half-res mask transform (B-014) maps CSS px correctly at
  every DPR; torch/shrine/king light holes are explored-gated; the warm
  glow pass is viewport-culled; the B-063 culling experiment stays parked
  (timing-neutral, reverted on data).
- `playerOccluded` + `drawPlayerGhost` (B-013): the three camera-facing
  offsets + the depth-key gate (`wx + wy <= pk` skip) + the overlap
  heuristic — sound; the x-ray ghost draws only when a wall block truly
  sorts in front.
- Gold piles: the mound layout is a deterministic LCG of (amount,
  quantized position) — no per-frame shimmer; a merge re-seeds honestly
  (a new amount is a new pile).
- `isoBox` face quads (top/south/east) vertex-verified against the
  drawWall convention; `pushDoorFrame` lintel keys are per-axis correct
  (the cycle-20 double-offset bug stays fixed).
- `drawCursor`: monsterAt (B-067's nearest-wins) + the tile diamond's
  isSolid gate (out-of-bounds reads solid — no diamond off-map); the
  through-fog exemptions (ground loot, cursor aids) stay the recorded
  cycle-59 judgments.
- Corpse/decal/particle/text draw passes: alpha = life/maxLife curves
  clamped; the corpse fade (hold ~18 s, fade the last 7 s of a 25 s life)
  matches the spawn constants.

**Recorded judgment calls (no code change):**
- **The shared rule is shake-free.** The click and `Input.world` both aim
  by the un-shaken camera; a shake-tracking hover would flicker at the
  boundary and disagree with the click again — the exact divergence being
  fixed. During the 0.4 s shake window the ring can trail the drawn sprite
  by ≤13 px — recorded trade: click stability beats indicator tracking,
  and the amplitude decays exponentially.
- **The name label keeps the 3.74-tile proximity rule** (`near = dist2 <
  14`): nearby loot announcing its name is information, not a promise —
  only the "Click to take" line moved to the real claim range. Grace-
  period items still show their name when near; they just make no promise
  they cannot keep.
- **The promise describes the ORDER, not the outcome.** A pack-full click
  still reads "Click to take"; the refusal toast (cycle 54's rate cap)
  speaks the outcome. Gating the promise on INV_MAX would duplicate the
  refusal's job in a second surface.

**Harness lessons (recorded, cycle-57/60 class):**
- The probe's first A/B run failed four checks on PROBE artifacts: (1) the
  headHover stand-in needs the REAL camera offsets (passing 0,0 put the
  item 720 px from the cursor); (2) the "exactly 1.7 tiles" wording
  boundary is float noise (1.7² vs (6.7−5)² differ at the 16th digit) —
  the wording uses the click's IDENTICAL `dist2 <= PICKUP_RANGE²`
  expression, so it can never contradict the click; probe clearly-inside
  values instead; (3) the bob-flip geometry needs dx > 33.941 (sqrt(33.9²
  + 4) = 33.96 < 34 — the first guess did not flip); (4) execute_code is
  BLOCKED in unattended cron sessions — patch probe files directly.
- The live player DIED mid-probe-sequence (a husk found them during the
  long walk) — the death-screen screenshot still vision-verified the hover
  stack behind the overlay; a Rise Again + re-plant gave the clean in-game
  shot. Standing rule: re-check GAME.state/P.alive before every probe
  batch, not just combat.

**Results (local build, 0 JS errors everywhere):**
- `node --check` clean on all 18 js files (world.js/main.js/render.js
  edited).
- Node A/B probes 22/22: HEAD's two rules VERBATIM reproduce every
  divergence (grace promise + click refusal; the 37 px dead band; the
  2.5-tile wording lie; the pair double-ring; bob-dependent activation)
  and the WT shared rule flips each, with click-path parity 300/300 random
  states (the main.js change is behavior-identical) and non-gear-kind
  parity (potion/rune/scroll fields never promised or clicked).
- Live WT probes: grace @1.0 tile → name label only, NO promise (helper
  null); takeable @2.2 → "Click — walk over & take"; @1.0 → "Click to
  take"; cursor+37 px (the old dead band) → rings + promises; control
  cursor+200 px → no promise. Clicks: grace item NOT picked up (item
  stays, inv unchanged, no pickup order); near item → instant pickup
  ("Picked up: Probe Blade"); far item (6.5 tiles) → walk order set
  (P.pickupItem + 6-step path) → claimed on arrival (inv +1, ground 0).
- LIVE HEAD A/B on the DEPLOYED site (pre-push): hovering a grace item
  captured "Click to take" while HEAD's own click rule returned bestG
  null — the lie was live in the shipped build; the WT build flips it.
- Screenshots vision-verified twice: the hover stack renders clean (name
  + white take-me ring + promise, legible, no tofu/overlap) — once behind
  the death overlay, once in-game.
- Standing gate (B-045 protocol): **3/3 PASS.** A promote=3&8min — 28,800
  steps, 0 errors, 0 warns, crowns 3/clears 3 (crown branch), audio ok
  (32 s wall). B daily=1&4min — 14,401 steps, 0 errors, 0 warns, daily
  knob live, audio ok (21.2 s wall). C defaults 30min — FIRST run: 108,000
  steps, 0 errors, but ONE stall warn (depth 6, simS 1357, "monsters 0,
  target none, path 16") — the known cleared-floor class (cycles 42/43/
  51/53/55). Investigated per the repro-or-don't-touch standard: soak.js
  has ZERO references to Input./clicks/groundItemUnderCursor/render fns
  (the bot issues orders directly via findPath), so B-079's render-only +
  proven-identical-click changes cannot reach it — pre-existing +
  unrelated; the leading hypothesis recorded in KNOWN_ISSUES (B-076): the
  bot's own declutter drop (dropFromInv, no solidity check) lands on a
  solid tile, the loot branch re-targets it every 1.2 s while the descend
  branch (1.0 s) re-issues the stair path, each clearing the other's
  flags — an oscillation the B-068 pack-full gate does not cover (this
  item was uncollectable-by-position, not pack-blocked). CLEAN RERUN:
  108,000 steps, 0 errors, 27 descents, depth 10, 2 organic NG+
  promotions (Normal→Torment→Hell→Crown), the two warn entries are both
  promotion info records (cycle-55 counting convention), NO stall warn
  (195 s wall).

**Next priorities:** real-device mobile + mouse feedback; audio sign-off
(human ears — the mix knobs: the 0.085 combat-bed gain ceiling, the 0.055
drone level, the voice vol table); balance via death telemetry once real
runs accumulate; B-031 per-champion inspect only if playtest signal
arrives; B-023b set pity only if dupe frustration appears; B-020/B-063
re-evaluation on GPU-composited/real hardware; B-072 mute persistence +
B-073 context-resume when a real-device report asks for them; B-076
(drop-scatter solid-tile edge, KNOWN_ISSUES) — the cycle-61 soak
oscillation is the first observed bot-side lead; a second stall-warn
recurrence with the B-068 lever applied justifies the deterministic repro
hunt. Next focused-review candidate: the bosses cluster (js/bosses.js —
the Whisperer's whisper-nova geometry + summon waves + enrage, the King's
ember-rain scatter + crown charge + Crown of Cinders enrage, the ward/
stair-reveal lifecycle, bossLoot hoards; cycle 50 audited the focus/
de-aggro/leash layer, but the specials + fight choreography have never
had a full cluster review). The gate stays the standing pre-ship practice.

## Cycle 62 — 2026-12-14 — B-080 + B-081 + B-082: the boss cluster's honest ledger — bosses-cluster audit

**Changed:**
- **B-080 (js/bosses.js) — bosses paid tier² xp.** `spawnBoss` baked the
  tier into `m.xp` (`Math.round(def.xp * tier.xp)`) while `killMonster`
  applied `tierOf(GAME.tier).xp` AGAIN at grant — both additions landed in
  B-012b (cycle 19), the same cycle, two sites, one rule. Normal's ×1.0 hid
  it: Torment paid ×2.25 instead of ×1.5 (Whisperer 585 not 390, King 1395
  not 930), Hell ×4.84 instead of ×2.2 (King 3001 not 1364), Crowns
  compounding on top (King at Hell+1: 5071 not 1773). Every other spawn site
  follows the one convention — regulars (`t.xp`), champions (×3 champion
  multiplier baked into the BASE), summon waves (`t.xp`) all store base and
  the tier is applied exactly once at grant. Fix: `spawnBoss` stores the base
  (`xp: def.xp`); Normal is byte-identical (tier.xp = 1).
- **B-081 (js/bosses.js) — the King's enraged rising embers were emitted
  from the RENDER path.** `drawBoss` pushed into the simulation `particles`
  array at 50%/frame — frame-rate dependent (2.4× density at 144Hz), the
  game's ONLY render-path simulation mutation (menu embers are a separate
  array), and it kept firing while paused / hit-stop / the death screen froze
  `updateParticles`: frozen embers accumulated against the shared 650 cap
  (live HEAD repro: +76 particles in a 2.5 s pause — on resume they all
  animate at once and the cap suppresses blood/skill FX for ~0.5 s), on top
  of duplicating the dt-scaled AI-side ember system (8/s) that had been
  running alongside it since B-011 (the B-074/B-077/B-079 class — two owners
  of one effect). Fix: the render-path emitter is gone; `updateBossAI`'s
  dt-scaled system is the SINGLE owner — pause-safe, frame-rate honest,
  alive-gated — at rate 8→38/s, carrying the old 60fps COMBINED density
  (~30/s render + ~8/s AI): the effect looks as it did, from one honest
  place.
- **B-082 (js/render.js) — dead wardens were still drawn during the death
  hit-stop.** `drawMonster` had no dead check, and the `monsters` array only
  sheds the dead inside `updateMonsters` — which the boss's 0.35 s death
  hit-stop freezes (world updates paused, rendering continues). The dead
  King/Whisperer kept rendering for ~21 frames — `hitFlash` frozen at the
  killing blow's white, name label and all — under his own death FX
  (emberRing + shake 0.8 + 60 particles), then popped out of existence when
  the filter finally ran. The corpse prop (`drawCorpses`, `CORPSE_COL.boss`
  — the cycle-15 recorded death representation) was already there from the
  killing frame. Fix: `if (m.dead) return;` at the top of `drawMonster` —
  the dispatcher, so the rule covers bosses and regulars uniformly.
- **Hygiene (js/bosses.js):** `onBossDeath` set `GAME.warded = false` twice
  (top of the function for BOTH wardens + the Whisperer branch) — the
  duplicate came off.

**Why:** cycle 61 named the bosses cluster as the next focused-review
candidate (the Whisperer's nova geometry + summon waves + enrage, the King's
ember-rain scatter + crown charge + Crown of Cinders, the ward/stair-reveal
lifecycle, bossLoot hoards; cycle 50 audited the focus/de-aggro/leash layer
but the specials + fight choreography had never had a full cluster review).
This cycle ran it. The XP wart fell out of tracing every tier multiplier
through the spawn sites against the grant site — the "two consumers of one
rule" class applied to the xp ledger. The ember wart fell out of auditing
every `particles.push` site in the game (drawBoss was the lone render-path
emitter). The dead-body wart fell out of tracing the death hit-stop against
the monsters-filter lifecycle.

**Audit null results (recorded so the cluster is not re-reviewed):**
- Summon-wave convention conformance: base xp (`t.xp`), `scaleForDepth` hp
  (depth × tier), tier-only dmg (the recorded "damage scales with TIER only"
  judgment), `moveR` stamped (B-049), solid-spawn fallback — every field
  matches `spawnMonsters`' conventions exactly.
- Champion convention: ×3 baked into the BASE `m.xp` (a champion multiplier,
  not the tier), tier applied once at grant; `xpBonus` is a dead field but
  guarded (`|| 0`) — consistent.
- `attackCd` decrement is shared (`updateMonsters`, every monster including
  bosses) — the boss AI never decrements it itself and never needed to.
- Nova orbs: wall-blocked (`isSolid` top-of-loop in `updateProjectiles`),
  player-first-then-minions collision (the B-016 convention), 2.4 s life ×
  5.5 speed = 13.2 tiles of reach.
- `bossZones` lifecycle: reset in BOTH `newRun` and `loadDepth`; frozen
  outside `playing` (`updateBossZones` is gated in frame()); detonation
  attributed to `src` even when the King is dead (the rain already in the
  air stays in the air — death-during-fade hygiene verified cycle 44).
- Enrage transition fires once (`phase2` guard), ×1.22 speed, banner/roar/
  burst; summon-threshold ladders correct ([0.66, 0.33] / [0.5]); the
  enrage+summon same-frame pair (King at 50%) is safe.
- Focus upkeep (dead-clear, 6 s blind clock, 14-tile leash, loseT zeroed
  while the player is in reach) — cycle 50's audit holds. Windup resolution
  re-evaluates the target at resolution time (B-022's mid-windup-shift
  design) — holds.
- Idle drift + wake check (player distance, LoS or d < 3) + the shared
  `announceWardenWake` (B-030) — holds.
- `bossLoot`: Whisperer floor drop (no promotion fade — the hoard waits for
  pickup) + King `pendingHoard` stash (B-047); tier gold applied exactly once
  (at the drop site; `dropGoldStack` does not re-apply) — holds.
- `promoteDifficulty`: feat record / tier ladder / crowns / records / hall of
  fame / fade — cycles 34/44/51/58 audits hold.
- `drawBossZones` telegraph math (cycle 61's audit holds); `bossEmberRain`
  reads `GAME.dun` while `updateBossAI` has `dun` in scope (same object —
  recorded, no change); `spawnBoss`'s `depth` parameter is unused (dead
  param — signature churn for zero gain, recorded, left in place); the
  corpse path handles boss bodies (`CORPSE_COL.boss`).

**Recorded judgment calls (no code change):**
- **The ember rate is 38/s** — the old COMBINED 60fps density (~30/s render +
  ~8/s AI). Keeping the single owner at its own 8/s would have thinned the
  enrage effect ~5× (a pillar-1 feel change nobody asked for); matching the
  combined rate keeps the look and fixes the honesty. Knob: the one constant
  in `updateBossAI`.
- **The dead-draw guard lives in `drawMonster`** (the dispatcher), not the
  depth-sort loop — one rule, one place; it covers every future caller.
- **The King's ember rain has no range gate** (fires at any LoS distance;
  zones scatter around the player, the telegraph IS the dodge) — recorded
  design; the Whisperer's 1.5–10 nova gate stays the spacing counterplay
  (KNOWN_ISSUES' entry holds).

**Harness lessons (recorded):**
- `capture_screenshot()` returns the SAME path every call and overwrites —
  an A/B screenshot diff must copy each capture to a unique path BEFORE the
  next capture. This cycle's first diff was vacuous (same file vs itself →
  0 px); the reliable pattern is the in-page `getImageData` pixel A/B (no
  file juggling at all).
- Function declarations in a loaded script REBIND sandbox stubs — re-stub
  after load when isolating a path in a vm probe (`bossLoot`/`onBossDeath`/
  `dropLoot` overwrote the probe's stubs until re-assigned post-load).
- A paused scene is nearly static — an A/B "is X drawn" test must verify the
  mutation reaches the render loop (a drawBoss call counter AFTER the
  removal) before reading pixels; the pixel A/B plus the op-spy (13
  fill/stroke ops per frame, 0 exceptions) settled it.
- Vision reading of a cluttered scene can miss a rendered figure — the King
  stood ON the stair inside the 250 g fortune-hoard halo + a label stack;
  two vision passes read "no boss figure" until the clutter was cleared and
  the pixel A/B proved the body was drawn all along.

**Results (local build, 0 JS errors everywhere):**
- `node --check` clean on all 18 js files (bosses.js/render.js edited).
- Node vm probes 71/71 with a HEAD A/B on the REAL `spawnBoss`/`killMonster`:
  HEAD reproduces tier² at every tier (Whisperer Torment base 390/grant 585;
  King Hell 1364/3001; King Crown-1 1773/5071; overpay ratio = the tier at
  every step) and WT flips each to the single application (260/390, 620/1364,
  620/1773), Normal byte-identical across builds, husk + champion grant-side
  controls build-identical; statics exact (2 vs 3 `particles.push` sites,
  dt * 38, the dead guard before the boss dispatch, one `warded = false`).
- Live WT: Whisperer@Torment base 260 → grant 390 (exact); King ember
  density 35.1 embers/simSec over 2.02 s (≈38 target within Poisson noise);
  pause delta EXACTLY 0 over 2.5 s (HEAD: +76); dead King = 0 draw calls
  (alive = 148); footprint pixel A/B (+508k channel-sum / +631 orange px
  with the King vs without); money shot vision-verified (copper torso, gold
  crown, red cape on the dais, embers rising, player beside, no tofu).
- LIVE HEAD repro on the DEPLOYED site (pre-push): Whisperer@Torment base
  390/grant 585 (tier² live in the shipped build); dead King = 148 draw
  calls (the unguarded body); pause accumulation +76 particles / 2.5 s. All
  three flip in WT.
- Standing gate (B-045 protocol): **3/3 PASS.** A promote=3&8min — 28,800
  steps, 0 errors, crowns 3/clears 3 (crown branch), audio ok (34.9 s wall).
  B daily=1&4min — 14,401 steps, 0 errors, daily knob live, audio ok
  (17.4 s wall). C defaults 30min — 108,000 steps, 0 errors, 24 descents,
  depth 10, 1 organic NG+ promotion (Normal→Torment→Hell→Crown 1; the one
  warn is the promotion info record per the cycle-55 counting convention),
  NO stall warn, audio ok (143.7 s wall). The organic King kill exercised
  the new single-tier grant path under the gate.

**Next priorities:** real-device mobile + mouse feedback; audio sign-off
(human ears — the mix knobs: the 0.085 combat-bed gain ceiling, the 0.055
drone level, the voice vol table); balance via death telemetry once real
runs accumulate; B-031 per-champion inspect only if playtest signal
arrives; B-023b set pity only if dupe frustration appears; B-020/B-063
re-evaluation on GPU-composited/real hardware; B-072 mute persistence +
B-073 context-resume when a real-device report asks for them; B-076
(drop-scatter solid-tile edge, KNOWN_ISSUES) — no recurrence at this
cycle's gate C. Next focused-review candidate: the summons cluster
(js/summons.js — the Bone Choir's lifecycle: summonMinion / follow / attack
/ hurtMinion / death, Bone Armor absorption, Corpse Explosion + the B-019
variants; cycle 50 audited the focus/de-aggro layer and retuneMinion, but
the summon/skill lifecycle itself has never had a full cluster review).
The gate stays the standing pre-ship practice.

## Cycle 63 — 2026-12-14 — B-083: the shattered skeleton stops haunting its own grave — summons-cluster audit

**Changed:**
- **B-083 (js/render.js) — `drawSkeleton` lacked the dead guard B-082 gave
  `drawMonster`.** The `minions` array only sheds the dead inside
  `updateMinions`, which has two freeze windows: it runs BEFORE
  `updateProjectiles` in the frame (a rattler arrow kills a skeleton AFTER
  this frame's filter already ran — the body renders once more on the death
  frame), and it is FROZEN entirely by any hit-stop the same frame sets
  (player crit/kill 0.02–0.06 s; a warden's death 0.35 s — routine while the
  choir brawls beside the boss, the B-082 setup verbatim). A shattered
  skeleton kept rendering — `hitFlash` frozen at the killing blow's white —
  under its own bone-burst + "shattered" text for those frames, then popped
  out when the filter finally ran. Live HEAD repro on the DEPLOYED site:
  26 skeleton-shadow draws in 0.45 s of hit-stop (alive control: 12 in
  0.25 s). Fix: `if (s.dead) return;` at the top of `drawSkeleton` — the
  mirror of B-082's dispatcher guard (the recorded lesson: one rule, one
  place, covering every future caller). The bone burst + shatter voice +
  "shattered" text are the death beat (B-003's recorded representation).
- **Hygiene (js/summons.js) — `maxMinions`' comment lied about a cap.**
  `// 1 @ Lv1-3, 2 @ Lv4-7, 3 @ Lv8+` read as a hard cap of three, but the
  formula is uncapped (+1 per 4 levels: 4 @ Lv12-15, ...) — the gentle
  growth curve is a RECORDED judgment (cycle-53 classes+skills audit:
  "maxMinions is uncapped (+1 per 4 levels — gentle growth, recorded)").
  Comment rewritten to state the uncapped curve + the judgment; formula and
  behavior byte-identical.

**Why:** cycle 62 named the summons cluster as the next focused-review
candidate (summonMinion / follow / attack / hurtMinion / death, Bone Armor
absorption, Corpse Explosion + the B-019 variants; cycle 50 audited the
focus/de-aggro layer and retuneMinion, cycle 53 audited the minion
lifecycle's reset sites, but the summon/skill lifecycle + the minion DRAW
path had never had a full cluster review). This cycle ran it. The wart fell
out of tracing the minions-array dead-filter against the frame()'s update
ORDER and every hit-stop site — the B-082 mechanism applied to the parallel
entity system it never covered.

**Audit null results (recorded so the cluster is not re-reviewed):**
- Corpse lifecycle: corpses expire at life ≤ 0 (`updateCorpses`) and cap at
  24 via shift; the explosion search only ever sees live corpses — no
  invisible-corpse consumption. Mana is checked BEFORE the corpse splice;
  the Grave Chain consumes one corpse per hop, 8-hop cap, flat 75%/hop
  matching the recorded B-019 wording ("each hop detonates the next corpse
  within 3.5 tiles at 75%").
- Cast-site constants match the class tables EXACTLY: summon cd 1.2/mana
  12, armor cd 12/mana 20/duration 8, explosion cd 3/mana 14; unlock levels
  1/2/4 enforced inside the cast functions with informative toasts; variant
  math ×2.1 bulwark life / ×1.6 ossuary absorb / ×1.8 keenDead crit / ×1.5
  shatterBlast; rune pairings match the table (tooth→skullCrack +
  shatterBlast, gale→flurry + graveChain, bone/eye/ward/ember one apiece).
- Reset lifecycles: newRun clears the whole choir surface (summonCd/armorCd/
  explCd, armorT/armorAbsorb/armorVariant, minions, corpses); loadDepth
  repositions + retuneMinion + clears target/path/v (the B-038/B-058 paths —
  promoteDifficulty advances the tier BEFORE the fade's loadDepth, so the
  retune sees the new tier; cycle-50's live probe holds). All three choir
  cds decrement in updatePlayer (world.js) and reset in newRun (cycle-53
  record holds).
- RNG hygiene: combat rolls are seeded (randInt damage, chance() crit);
  cosmetic jitter is unseeded (mrand — spawn-position search, wobble phase,
  repath jitter, boneRing particles). The minion AI never consumes the seed
  stream, so drops stay reproducible under identical play (the mrand-in-AI
  convention is correct, not a leak).
- Focus cleanup on minion death: every consumer guards `s.dead`
  (monsters.js target selection + both splash loops, bosses.js focus-clear +
  swing guard, updateProjectiles' minion collision loop).
- Damage attribution: `corpseBlastAt` passes `{}` — no focus pull (the blast
  is the player's act, not a skeleton's strike); killMonster grants the xp
  to the player (who triggered it); burn attribution untouched.
- Melee-through-wall symmetry: minion attacks and monster windups both skip
  LoS at melee range — a cross-system convention, consistent on BOTH sides
  (same family as the recorded wall-agnostic area effects; not a cluster
  divergence).
- pathBudget: monsters get 8 per frame (updateMonsters), minions are
  guaranteed ≥4 on top (B-038) — order verified; the drift fallback
  self-corrects (repathT goes negative → repaths the instant budget frees).
- Unreachable-target stickiness: dungeons are connected (cycle-56: 0 BFS
  failures over 3,000 floors), so findPath to a monster tile almost always
  succeeds; the drift branch only fires under budget exhaustion. No repro →
  no change (ship-on-data).
- Skill gating: key/RMB paths run only in the "playing" state (frame()
  gates handleInput); the skill bar routes through mobileCastSkill's state
  check; locked buttons toast their unlock level (informative, not a dead
  click).
- Minion draw path: depth-sorted with the explored gate (the monster
  convention); the index can't overflow the bounds (walls bound the
  dungeon); the (11, 5.5) shadow ellipse is unique to drawSkeleton — the
  probe discriminator.
- Particle caps: burstParticles caps at 700; boneRing/sparkBurst/
  bloodBurst/emberRing push uncapped — a mixed convention, but every blast
  emitter is EVENT-driven (not per-frame like the B-081 wart) and bounded
  per cast (worst Grave Chain ≈ 8×26 bone particles); no budget threat.
  Recorded, no change.

**Recorded judgment calls (no code change):**
- **Bone Armor carries across floors** (loadDepth does not reset
  armorT/armorAbsorb) — a real-time duration buff, not a floor state; the
  contrast with the burn/slow debuff mercy-resets (B-075's convention) is
  deliberate. newRun clears it, so it never leaks into the next run.
- **Minion deaths leave no corpse prop** — they shatter into bone particles
  + the shatter voice + "shattered" text. Monster corpses feed Corpse
  Explosion; the choir's dead are not its fuel (B-003/B-015 design).
- **The dead guard lives in `drawSkeleton`** (the dispatcher), mirroring
  B-082 — not in the depth-sort loop.

**Results (local build, 0 JS errors everywhere):**
- `node --check` clean on all 18 js files (render.js/summons.js edited).
- Node vm probes 12/12 with a HEAD A/B on the REAL extracted
  `drawSkeleton`: HEAD draws the dead skeleton (52 canvas ops), WT draws 0;
  alive (50) / hurt-hp-bar (52) / hitFlash (50) draws byte-identical across
  builds; the frame order (updateMonsters < updateMinions <
  updateProjectiles), the dead-filter site, and the 0.35 s warden hit-stop
  asserted against source; the maxMinions comment records the judgment.
- Live HEAD repro on the DEPLOYED site (pre-push): bone run via the real UI
  path (class card → Descend), real `castSummon`; alive control 12 draws /
  0.25 s; the shattered skeleton under a 2.0 s hit-stop drew **26 times in
  0.45 s**, still in the array, 0 errors.
- Live WT flip (local): dead-under-hitstop draws **0**; alive control 13
  (identical behavior); after the hit-stop expires the filter sheds the
  corpse (minions → 0) and the state stays clean.
- Regressions green: click-to-move (path 2), Tab open/close, I inv/playing,
  the choir-cap toast at Lv5 ("full strength (2)" — the third summon
  refused), screenshot vision-clean (player + ivory skeleton beside, HUD
  orbs exact; the W/E skill-bar 🛡/💥 tofu is the KNOWN headless
  no-emoji-font artifact — recorded in KNOWN_ISSUES, fine on real systems;
  this cycle's change is a dead-entity guard with zero alive-render delta,
  probe-proven).
- Standing gate (B-045 protocol): **3/3 PASS.** A promote=3&8min — 28,800
  steps, 0 errors, crowns 3/clears 3 (crown branch), audio ok (33.1 s
  wall). B daily=1&4min — 14,401 steps, 0 errors, daily knob live, audio ok
  (18.8 s wall). C defaults 30min — 108,000 steps, 0 errors, 25 descents,
  depth 10, 2 organic NG+ promotions (the only warns are the promotion info
  records per the cycle-55 counting convention), NO stall warn, audio ok
  (179.2 s wall).

**Next priorities:** real-device mobile + mouse feedback; audio sign-off
(human ears — the mix knobs: the 0.085 combat-bed gain ceiling, the 0.055
drone level, the voice vol table); balance via death telemetry once real
runs accumulate; B-031 per-champion inspect only if playtest signal
arrives; B-023b set pity only if dupe frustration appears; B-020/B-063
re-evaluation on GPU-composited/real hardware; B-072 mute persistence +
B-073 context-resume when a real-device report asks for them; B-076
(drop-scatter solid-tile edge) — no recurrence at this cycle's gate C, the
KNOWN_ISSUES second-recurrence rule still governs. Next focused-review
candidate: the pathfinding + collision + LoS cluster (findPath /
followMonsterPath / minionSeek's path consumption / moveWithCollision /
hasLineOfSight / nearestWalkable / the player's followPath + B-074's
playerSpeed — the movement substrate has only ever had piecemeal reviews:
B-004's A*, B-032's LoS, B-035/B-039's collision, B-074's speed rule; a
full cluster review would also give B-076's drop-scatter edge — whose lever
IS findPath's solid-target neighbour fallback — its first systematic look).
After that: the main.js state machine + transitions (newRun / loadDepth /
promoteDifficulty / quitToMenu / death / victory / inv / paused / shop).
The gate stays the standing pre-ship practice.

## Cycle 64 — 2026-12-14 — B-084: dropped gear stops landing inside the walls — pathfinding+collision+LoS cluster audit

**Changed:**
- **B-084 (js/world.js) — dropFromInv's unvalidated 1.3-tile scatter: the
  B-076 lever, applied.** The inventory drop placed the item at
  `P + 1.3·(cos a, sin a)` with NO validation — the only drop site in the
  game that places an item at an arbitrary point (dropLoot/bossLoot/hoard
  scatter ≤0.9 from an ENTITY's position, and the cycle-64 probe proves
  moveWithCollision's corner probes keep every entity center out of wall
  tiles at every game radius — so those sites are safe by construction).
  The unvalidated site had two reproduced defects: (1) the item lands
  INSIDE a wall tile (sprite rendering in the geometry while the B-079
  hover still promises "Click to take"; deterministic node repro: scripted
  angle 0.75·2π north into a wall block → landing on the VOID tile), and
  (2) the extreme — a sealed pocket within 1.3 tiles — the landing is
  walkable but UNREACHABLE: the walk-to-pickup click is a NO-OP (findPath
  [] — no fallback fires because the target tile is floor), leaving the
  item permanently uncollectable (repro: player at a tile's west edge,
  pocket 2 tiles west behind a wall ring). KNOWN_ISSUES had recorded
  "a deterministic repro first (ship-on-data)" as the gate for this lever —
  the repro was built this cycle, so the lever shipped in its minimal
  recorded form. Fix: every candidate landing is validated WALKABLE and
  REACHABLE (isSolid + the REAL findPath — no new geometry code; a landing
  on the player's own tile is trivially reachable, findPath's start===goal
  [] is not a rejection); up to 7 angle re-rolls keep the first valid
  landing; if all 8 fail, the last resort is the PLAYER'S FEET — walkable
  and reachable by definition, so the guarantee is ABSOLUTE: a dropped
  item is never on a solid or unreachable tile. The all-8-fail path is a
  REAL geometry, not a theoretical one: the cycle-64 live probe measured a
  62.5%-solid scatter ring at a wall-adjacent site where 0.625⁸ ≈ 2.3% of
  drops fail all attempts — the first live probe (reroll + keep-original
  fallback) caught exactly that residue (3/200 solid landings), which is
  what drove the feet last-resort upgrade. mrand is the unseeded cosmetic
  stream and findPath consumes no RNG — the seeded drop stream is untouched;
  when the original landing was already valid (the overwhelming majority)
  the behavior is byte-identical (probe-proven parity case).

**Why:** cycle 63 named the pathfinding + collision + LoS cluster as the
next focused-review candidate — the movement substrate had only ever had
piecemeal reviews (B-004's A*, B-032's LoS, B-035/B-039's collision,
B-074's speed rule) — and noted the review "doubles as B-076's first
systematic look" since B-076's lever IS findPath's solid-target neighbour
fallback. This cycle ran it: the substrate itself audited clean (below);
the one real wart was the drop-scatter edge, now fixed at its recorded
lever with its recorded repro gate satisfied.

**Audit null results (recorded so the cluster is not re-reviewed):**
- findPath: corner-cut prohibition holds (diagonal steps require both
  orthogonals open — staircase-wall detour probe); the solid-target
  fallback picks the FIRST open neighbour in the fixed 8-order (recorded
  convention — for walk-to-pickup the item tile is now always validated by
  B-084, and monster/shrine/stair targets are never solid); sealed-pocket
  targets return [] (the no-op documented above); start===goal and
  out-of-bounds start return []; a SOLID start still paths out (A* expands
  neighbours regardless — robustness); every waypoint walkable, every step
  8-adjacent, no corner cuts, across all probes. The 5000-iteration and
  500-step caps can never bind at the game's sizes (42–60² grids, paths
  ≪500 steps).
- moveWithCollision: axis-separated slide works (diagonal push into a wall
  slides on the open axis); 1-wide corridor fit proven at every game radius
  (player 0.34, minion 0.32, imp 0.28, moveR 0.42); the brute's visual r
  0.52 (the separation pass's radius) simply cannot push in a 1-wide
  corridor — blocked, never jammed, never inside a wall; sustained 16-angle
  × 200-step wall pressure at all five radii NEVER puts an entity center
  inside a wall tile (the corner probes re-enter the tile before the center
  can — which is also the proof that dropLoot/bossLoot/hoard drops at
  entity positions are safe by construction).
- hasLineOfSight: walls block, same-point true, target-inside-wall false
  (the endpoint-adjacent sample lands inside the wall tile), long open
  diagonals true. Corner graze: a ray passing exactly through a wall
  block's corner point BETWEEN 0.24-step samples reads visible — the
  recorded convention (a true geometric graze); no change.
- Path consumption (followPath / followMonsterPath / minionSeek): the three
  consumers share one shape — waypoint center + threshold shift (0.2 player
  / 0.25 monster+minion), velocity lerp, moveWithCollision at the entity's
  move radius — and the drift fallbacks (0.7× direct) are the recorded
  last resort. B-074's playerSpeed() is the single player-speed rule both
  player consumers read (cycle-58 record holds). The budget-exhaustion
  retry (repathT goes negative → repaths the instant budget frees) is the
  cycle-63 recorded self-correction.
- nearestWalkable: Chebyshev-ring scan, best-of-first-nonempty-ring, border
  ring excluded, null beyond maxR — click-to-move to scenery works (live
  regression: path 5 → arrived, 0 errors).
- pathBudget: monsters 8/frame set in updateMonsters, minions guaranteed
  ≥4 on top in updateMinions (B-038) — cycle-63 record holds.
- The soak bot's loot branch issues walk-to-pickup orders through the same
  findPath rule — B-084 removes the solid-tile item source its declutter
  branch could create (the cycle-61 oscillation lead's root cause); the
  lead stays recorded as a hypothesis, but the edge it named is now closed
  at the source.

**Recorded judgment calls (no code change):**
- **The reachability check reuses the real findPath** rather than a new
  geometry search — drops are rare (inventory actions), so up to 8 A* runs
  on a ≤3600-tile grid per drop is noise; one rule, one place (the B-082/
  B-079 lesson).
- **The feet last resort** — when all 8 angles fail, the item lands at the
  player's feet: walkable+reachable by definition (the center-never-in-wall
  probe), D2-faithful (drops land at your feet), and the guarantee is
  absolute rather than statistical.
- **isSolid's latent NaN behavior** — out-of-bounds is solid, but NaN
  coordinates fail every comparison and read NOT solid (tiles[NaN] is
  undefined) — a poisoning path IF a NaN ever reached a position. Every
  producer was audited this cycle: castBolt uses atan2 (no 0/0), all
  direction normalizations carry `|| 1`/`|| 0.001` guards, knockback is
  isFinite-guarded (cycle 15). No source found — recorded, no change
  (ship-on-data); the lever is a bounds test `!(tx >= 0 && ...)` in
  isSolid if a NaN ever surfaces.
- **findPath's fallback order stays fixed** (first-open-neighbour) — with
  B-084 validating drop landings and monster/boss/shrine/stair targets
  never solid, the fallback's only callers are degenerate clicks; a
  distance-preference rewrite would change monster pathing for no measured
  win.

**Results (local build, 0 JS errors everywhere):**
- `node --check` clean on all 18 js files (world.js edited).
- Node vm probes **32/32 HEAD + 34/34 WT** with a TRUE git A/B (head mode
  reads HEAD via `git show`): the substrate suite (findPath validity /
  fallback / caps, collision slide + corridor fit + center-never-in-wall,
  LoS, nearestWalkable) is identical across builds; the dropFromInv section
  reproduces HEAD's two defects (solid landing; unreachable sealed-pocket
  landing) and flips every one in WT (reroll avoids the wall; second
  attempt lands open; enclosed player drops at the feet; sealed pocket
  becomes walkable AND reachable; walkable-original parity byte-identical).
- Live WT (local server, pre-push): the first 200-trial probe at a real
  wall-adjacent site caught the keep-original residue (3/200 solid — the
  62.5%-ring all-fail path); after the feet upgrade, the corrected
  720-drop probe across SIX wall-adjacent sites (ring-solid fractions
  0.375–0.625): **0 solid, 0 unreachable, 0 errors** (the four initially
  flagged cases were own-tile landings — a probe artifact: findPath's
  start===goal [] is by design, and siteOk treats own-tile as reachable
  without the call). Forced feet fallback (Math.random patched to 0.75,
  north solid): lands exactly at the feet, not solid. Walk-to-pickup
  end-to-end through the real handleInput click order: ordered → walked →
  claimed (inv +1, ground clean). Click-to-move regression: path 5 →
  arrived. Screenshot vision-clean (dungeon, player, HUD orbs, minimap all
  exact).
- Standing gate (B-045 protocol): **3/3 PASS.** A promote=3&8min — 28,800
  steps, 0 errors, crowns 3/clears 3 (crown branch), audio ok (41.5 s
  wall). B daily=1&4min — 14,401 steps, 0 errors, daily knob live, audio
  ok (20 s wall). C defaults 30min — first run: 108,000 steps, 0 errors,
  one SOFT warn (combat stall at simS 487: "depth 3, hp 106, target live,
  path 44, monsters 4" — a signature DISTINCT from the recorded
  cleared-floor class (monsters 0, target none); the sweep was shallow
  (5 descents, maxDepth 4 — the bot died at depth 4; variance). Clean
  rerun: 108,000 steps, 0 errors, 23 descents, depth 10, 2 organic NG+
  promotions, NO stall warn, audio ok (173 s wall). The warn did not
  recur — recorded as a one-off emergent combat stall per the
  repro-or-don't-touch standard (the bot's own fight dynamics; it touches
  none of the changed code — dropFromInv landing sites only, which the
  bot's declutter branch exercised organically throughout all sweeps).

**Next priorities:** the main.js state machine + transitions cluster
(newRun / loadDepth / promoteDifficulty / quitToMenu / death / victory /
inv / paused / shop — cycle 63's named follow-on) is the next focused-review
candidate. Then the standing v1.0 items, which need signals not scope:
real-device mobile + mouse feedback; audio sign-off (human ears — the mix
knobs: the 0.085 combat-bed gain ceiling, the 0.055 drone level, the voice
vol table); balance via death telemetry once real runs accumulate; B-031
per-champion inspect only if playtest signal arrives; B-023b set pity only
if dupe frustration appears; B-020/B-063 re-evaluation on GPU-composited/
real hardware; B-072 mute persistence + B-073 context-resume when a
real-device report asks for them. The gate stays the standing pre-ship
practice.

---

## Cycle 65 — 2026-12-14 — The state machine tells the truth about death

**Changed:**
- **B-085 — death aborts the depth transition; the death screen reads the
  ledger's snapshot.** The fade block in `frame()` runs in ANY state (it sits
  outside the state branches), so a blow — or a burn tick — landing during the
  0.385 s fade-out let `loadDepth(depth+1)` fire on a DEAD player. Live HEAD
  repro on the DEPLOYED site: died on floor 1 mid-fade → the world generated
  floor 2 around the corpse, the stairs sfx + "DEPTH 2" banner played under
  the death moment, and the death screen (shown 1 s later, reading the LIVE
  `GAME.depth`) printed "Depth reached: 2" — contradicting the ledger record
  (depth 1, captured at the death frame) and lying to the player about where
  they died. The promotion variant was the worst shape: the King's hoard
  (B-047's `pendingHoard`) re-dropped at the corpse's feet, then died with the
  run's ground wipe on Rise Again. Fix, two parts: (1) `onPlayerDeath` cancels
  an in-flight fade (`GAME.fade = null` + opacity reset — quitToMenu's
  pattern): death is the run's terminator, not a pause, and the player never
  made it down the stair; (2) `showDeath`/`showVictory` read depth from the
  ledger record (`rec.depth` — the frozen snapshot) instead of the live
  `GAME.depth`: the overlay shows 1–1.4 s after the fall and the record is the
  one source that cannot drift (the B-079 lesson — one truth, two consumers).
  B-085 freezes `GAME.depth` at death anyway; the record read makes the
  honesty structural. Both death paths (hit — world.js hurtPlayer, burn — the
  DoT tick) funnel through `onPlayerDeath`, so one cancel covers both; the
  burn variant was exercised live alongside the hit variant.
- **B-086 — M mutes in the shop state.** The shop branch of `handleGlobalKeys`
  never consumed `KeyM`: the HUD (and its mute button) stays visible in the
  shop (showScreen keeps it for none/inv/shop), B-070's rule is that EVERY
  mute path syncs the indicator, and the un-consumed flag sat in `Input.keys`
  firing the moment the shop closed — a queued action, the B-050 class. Live
  HEAD repro on the DEPLOYED site: M pressed in the shop → no mute, flag
  queued; shop closed → the mute fired LATE (the player "muted" and the game
  actually muted on resume, silently mutating the next state). Fix: the shop
  branch handles M exactly like the codex branch (toggle + `UI.syncMute`,
  consumed).
- **B-087 — `newRun` resets `P.attackCdMax`.** The B-055 overlay field rides
  its sibling `attackCd` on the same reset line. Invisible today (paired with
  `attackCd = 0`; the sweep only draws while cd > 0, and every swing site
  overwrites the field before it is read) — but newRun is the clean-slate
  contract and the omission was an oversight, not a choice (the B-075
  reset-completeness class). Live HEAD repro: `attackCdMax` planted at 0.24
  survived newRun; WT reads 0.
- Hygiene: the `GAME.state` comment line gained the missing `shop` state
  (B-018 added the state; the enumeration comment was stale).

**Why:** cycle 63/64 named the main.js state machine + transitions cluster
(newRun / loadDepth / promoteDifficulty / quitToMenu / death / victory / inv /
paused / shop) as the next focused-review candidate — the first full review of
the state layer the whole game hangs off. The fade-death race was the one real
wart with player-visible consequences (a lying death screen is pillar 4 —
"death is informative" — broken at the exact moment it matters most); B-086
and B-087 were the reset/lifecycle warts the audit's two other passes
(mute-path completeness, newRun clean-slate contract) surfaced.

**Audit null results (recorded so the cluster is not re-reviewed):**
- **newRun's reset surface**: audited field-by-field against every per-run
  consumer — the only omission was `attackCdMax` (B-087, fixed). `faceX/faceY`
  carry-over checked and dismissed: updatePlayer re-derives facing from
  target/mouse EVERY frame, so a fresh run's first frame overwrites it.
  `GAME.fade` is unreachable-at-newRun by construction after B-085 (death
  cancels it; quitToMenu clears it; the menu boots null) — no reset added
  (ship-on-data: the B-047 pendingHoard hygiene precedent did NOT repeat
  because that one had a real leak path).
- **loadDepth**: entry reposition, minion reposition + retune, the full world
  wipe, the clean-slate player fields (B-075's invulnT/hitFlash included),
  shrine placement (2.5–11 tiles, stair-clear, returning-shrine re-announce),
  ward/boss wiring, hoard re-drop ordering — audited clean. `pendingHoard`
  can only be set by bossLoot's king branch; every other loadDepth sees null.
- **descend/tryDescend**: the `GAME.fade` re-entry guard holds; promoteDifficulty's
  direct fade assignment (to: 1) is the one non-stair fade and is correct
  (rebirth, not stairs); depth can never exceed 10 (the King's depth promotes
  instead of descending; the post-King stair click hits the fade guard).
- **State transitions**: pauseGame/resumeGame/toggleInventory/openShop/
  closeShop are all state-gated at both ends; `toggleMap` is playing-guarded
  (Tab during inv/paused is a no-op — checked, no bug); handleGlobalKeys runs
  for playing/inv/paused/shop and nowhere else; the codex owns the screen
  while open (Esc/P back to its origin screen, run stays frozen).
- **Fade under frozen states**: the fade continues under inv/paused/shop
  (world-frozen states) — recorded judgment, see below.
- **Ambient audio lifecycle**: `AudioEngine.init()` runs on EVERY run-start
  click (btn-descend/btn-daily/btn-again) and restarts the drone after
  stopAmbient nulled it (startAmbient's `if (drone) return` guard makes the
  restart a no-op when already running) — checked, no bug.
- **killMonster ordering**: `bossLoot(m)` (stashes the King's hoard) runs
  BEFORE `onBossDeath(m)` (sets the promotion fade) — the B-047 ordering is
  correct; a same-frame player death cancels the fade (B-085) and the stash
  dies with newRun — the hoard is lost either way, now honestly.
- **Death-screen timing**: showDeath's 1 s delay can never race a state
  change (nothing mutates state in "dead" — no input runs, no world updates,
  monsters/minions frozen); the only former mutator of GAME.depth after death
  was the fade block itself, now closed by B-085.
- **Best-depth records**: onPlayerDeath captures depthRec/goldRec at the death
  frame — with B-085 freezing GAME.depth there, the record, the death screen
  and the menu best can no longer disagree.

**Recorded judgment calls (no code change):**
- **Death during fade-out = the player never made it down.** The transition
  dies with the player (cancel), rather than completing on a corpse. The
  committed-transition counter-reading (the stair order was given; the floor
  belongs to the dead) would keep the phantom-floor generation, the post-death
  stairs sfx/banner, and the corpse teleport — and would still need the
  record-read (B-085 part 2) for an honest death screen. Cancel is the smaller
  change AND the honest one: death screen, ledger, and best-depth record all
  agree on the floor the player died on.
- **The fade continues under inv/paused/shop** (world-frozen states): the
  transition was committed BEFORE the freeze, and those states are pauses, not
  terminators — resuming (or closing the panel) lands the player on the new
  floor with the transition's tail already done. Only death cancels. The
  alternative (freeze the fade with the world) would strand a half-dark screen
  under every panel opened mid-stair.
- **Walking off the stair mid-fade still transitions** (the `to` is captured
  at order time) — pre-existing committed-transition semantics, unchanged;
  recorded here because the audit walked past it.
- **The promotion-hoard-on-death edge**: dying in the ~0.035 s post-hitstop
  window (or any moment during the promotion fade-out) leaves `pendingHoard`
  stashed; newRun nulls it (B-047 hygiene) and the hoard is lost. Same
  outcome as the pre-B-085 behavior (re-drop at a corpse, wiped by newRun),
  now without the phantom rebirth floor under the death screen. The King fell
  — the feat/tier/counters stand; the run ended in death; the hoard was not
  claimed. Accepted.
- **showVictory's depth read fixed despite being unreachable** (B-037 made
  the victory overlay dead code — KNOWN_ISSUES keeps it for a future true
  ending): same wart, same one-line fix, applied so the lesson is not re-learned
  on revival. Not live-testable (unreachable) — node/syntax verified only.
- **The hell-tier badge on the test origin** was a localStorage leftover from
  a previous cycle's promote-soak on port 8791 — not this cycle's doing; the
  regression sweep running on Hell tier is recorded as incidental extra
  coverage, not a finding.

**Results (local build, 0 JS errors everywhere):**
- `node --check` clean on all 18 js files (main.js + ui.js edited).
- **Live HEAD repros on the DEPLOYED site** (pre-push, build verified old:
  0× "B-085" in the served main.js): (1) fade-death — died on floor 1,
  `GAME.depth` advanced to 2 via the dead-player loadDepth, death screen
  printed "2" (the lie), ledger said 1; (2) shop M — no mute, flag queued,
  mute fired LATE on shop close; (3) `attackCdMax` planted 0.24 survived
  newRun.
- **Live WT flips** (local server): fade-death — fade cancelled at the death
  frame (`fade: null`, opacity 0), depth stayed 1, death screen printed "1";
  burn-death variant (the other death path) — same flip, cause line "Burned
  down in the dark"; shop M — immediate mute + key consumed + button class
  synced, restore + close clean; `attackCdMax` — 0 after newRun.
- Regressions green: Rise Again flow, normal descent (depth 1 → 2 alive,
  fade completes to null/opacity 0), click-to-move (path 30 waypoints, 5.5
  tiles moved), Tab/I/P/Esc state cycle, 0 window errors throughout.
- Screenshot vision-clean (dungeon, player, HUD orbs, skill bar, belt,
  minimap all exact — depth 2, hell tier from the leftover localStorage).
- Standing gate (B-045 protocol): **3/3 PASS.** A promote=3&8min — 28,800
  steps, 0 errors, 0 warns, crowns 3/clears 3 (crown branch), audio ok
  (31.4 s wall). B daily=1&4min — 14,401 steps, 0 errors, 0 warns, daily
  knob live, audio ok (17.3 s wall). C defaults 30min — 108,000 steps, 0
  errors, 24 descents, depth 10, **2 organic NG+ promotions** (the two warns
  are the promotion info lines, not stall signals), audio ok (185.9 s wall).

**Next priorities:** the named cluster queue is EXHAUSTED — every js module
has now had its full companion review (audio 57, stats+defense 58, map+fog 59,
UI/DOM 60, render+effects 61, bosses 62, summons 63, movement substrate 64,
state machine+transitions 65; items/loot-drop 54, spawn+champion 55,
generator 56, classes+variants 53, ledger+chronicle 51, codex+bestiary 49,
input 46/58). The remaining unreviewed surface is the CSS/viewport/DOM-layout
layer (index.html — overlay rules, panel anchoring, skill bar/belt layout at
viewport extremes): it is recorded as the next candidate but it is thin ROI
(mostly needs real-device + viewport-emulation verification, and the standing
guidance below governs). Then the standing v1.0 items, which need signals not
scope: real-device mobile + mouse feedback; audio sign-off (human ears — the
mix knobs: the 0.085 combat-bed gain ceiling, the 0.055 drone level, the
voice vol table); balance via death telemetry once real runs accumulate;
B-031 per-champion inspect only if playtest signal arrives; B-023b set pity
only if dupe frustration appears; B-020/B-063 re-evaluation on
GPU-composited/real hardware; B-072 mute persistence + B-073 context-resume
when a real-device report asks for them. The gate stays the standing pre-ship
practice.

---

## Cycle 66 — 2026-12-14 — Audio remembers and recovers: B-072 mute persistence + B-073 context-resume recovery

**Changed:**
- **B-072 — the mute flag persists across reloads.** `AudioEngine`'s
  `muted` flag was in-memory: every page load reset to "unmuted" against the
  player's choice (D2 stores audio settings). The flag now reads
  `emberfall.mute` once at module load (guarded — storage can throw in
  private modes) and every `toggleMute` writes it back (guarded — a storage
  failure degrades to the old session-only behavior, never breaks the
  toggle). `ensure()` already builds the master gain from the flag, so a
  persisted mute is silent from the first note. `UI.init` now calls
  `UI.syncMute()` at the end of init, so the persisted flag paints the
  button on load — B-070's every-path indicator rule extended to the load
  path. All three mute paths (menu button, in-run M key, shop/codex M) ride
  the same persisting toggle, so all of them persist.
- **B-073 — a suspended AudioContext gets a recovery path.** `resume()` ran
  only at init (the run-start clicks), so a browser suspension MID-RUN —
  the mobile interruptions: screen lock, phone call, app switch — left the
  run silent until the next run start. `installRecovery()` (one-shot,
  called from `init()`) hooks `visibilitychange` (when not hidden),
  `pointerdown` and `keydown` (passive, on `document` — real key/pointer
  events bubble there from the focused element); all three call the EXISTING
  self-guarding `resume()`, which no-ops unless `ctx.state === "suspended"`
  — the hooks are free on healthy desktops and add no new audio code path.
- **Judgment calls recorded:** (1) Both items carried cycle-57 "wait for a
  real-device report" gates; this run IS the "own look" those gates asked
  for — B-072's persistence is a localStorage read/write of exactly the kind
  the game already does for tier/class/best-scores (the gate was
  over-cautious for a 3-line standard-UX change, fully verifiable headless);
  B-073's hook MECHANISM is fully verifiable headless (the only
  unsimulatable part is the OS-level interruption itself, and the hook is the
  only place it can be addressed) — shipped with the mechanism verified live
  and the real-device caveat kept honest in KNOWN_ISSUES. (2) The gesture
  hooks bind on `document`, not `window`: a synthetic dispatch on `window`
  never reaches a document listener (window is the event's last stop in the
  bubble path, not its route) — a test artifact found this cycle, recorded
  so future probes don't misread it as a dead hook. (3) M is inert in the
  MENU state by design (frame() returns before handleGlobalKeys —
  pre-existing, not touched); the menu's mute control is the button, and
  both paths persist.

**Why:** Pillar 1 (feel) — audio is half the feel, and both warts were
silence-where-sound-should-be: a mute choice erased by every reload, and a
run that stays silent after a mobile interruption until the next run start.
Both were the top two actionable items on the (deliberately thin) backlog
after cycle 65 exhausted the named js-cluster queue; everything else ranked
needs a signal (playtest/dupe/hardware) or is blocked.

**Results (local build, 0 JS errors everywhere):**
- `node --check` clean on all 18 js files (audio.js + ui.js edited; 27
  insertions, 1 deletion).
- **Live B-072** (all paths): menu button click → engine muted + store "1"
  + button class "muted"; reload → engine loads muted + button painted muted
  (the UI.init sync); in-run M (real rhythm: keydown, a frame, keyup) →
  toggle + store flip + class sync both directions; reload → the unmuted
  state persists. The M-in-menu inertness is the recorded design, not a
  regression.
- **Live B-073** (the real AudioContext, captured via a wrapped constructor
  installed with `Page.addScriptToEvaluateOnNewDocument`; suspend/resume
  calls logged on the instance): suspended → `visibilitychange` → running;
  suspended → `pointerdown` → running; suspended → `keydown` → running;
  CONTROL — all three hooks fired on a healthy running context → ZERO
  `ctx.resume()` calls on the log, state stays running (the self-guard
  holds; no busy-resume). 0 window errors throughout.
- Regressions green: run start (trusted click), Tab map open/close, I
  inventory open/close, click-to-move, 0 errors. Screenshot vision-clean
  (dungeon geometry, torch glow, HUD orbs 55/30, skill bar, belt, minimap,
  seed label all exact; the mute button reads unmuted after the toggle-back
  — the indicator tells the truth).
- Standing gate (B-045 protocol): **3/3 PASS.** A promote=3&8min — 28,800
  steps, 0 errors, 0 warns, crowns 3/clears 3 (crown branch), audio ok.
  B daily=1&4min — 14,401 steps, 0 errors, 0 warns, daily knob live, audio
  ok. C defaults 30min — 108,000 steps, 0 errors, 21 descents, depth 10, 1
  organic NG+ promotion (the one warn is the promotion info line, not a
  stall signal), audio ok.
- Test-harness notes recorded for future runs: a synchronous keydown+keyup
  dispatch pair clears the Input flag before the frame loop consumes it
  (keydown → wait ≥1 frame → keyup is the real rhythm — this briefly
  masqueraded as a dead M path); the soak report needs `json.loads`, not
  `eval` (eval chokes on JSON `null` — the false stall detector nearly cut a
  healthy gate-C poll short; the soak itself was fine).

**Next priorities:** the backlog is thinner still — every remaining item
needs a signal or hardware: B-031 per-champion inspect (playtest signal),
B-023b set pity (dupe frustration), B-020/B-063 (GPU/real-hardware
re-evaluation), and the standing v1.0 items (real-device mobile + mouse
feedback; audio sign-off — human ears; the 0.085 combat-bed gain ceiling,
the 0.055 drone level and the voice vol table are the mix knobs; balance via
death telemetry once real runs accumulate). The CSS/viewport/DOM-layout
layer (index.html) remains the only unreviewed surface — thin ROI, needs
real-device + viewport verification; the standing guidance governs: v1.0
polish items and user signal take priority over manufactured scope. The gate
stays the standing pre-ship practice.

---

## Cycle 67 — 2026-12-14 — The phone viewport stops clipping: B-088..B-093, the CSS/viewport layer's first full review

**Changed:** the cycle-65/66 named candidate — the CSS/viewport/DOM-layout
layer (index.html), the last unreviewed surface — got its first full review,
and it paid immediately: six phone-width defects found, measured, and fixed.
All changes are CSS/markup in index.html (+44/−5; zero JS touched).
- **B-088 — the topbar overflowed narrow viewports and clipped the sysbox
  off the right edge.** The four top-boxes total ~450px — wider than any
  phone. Measured: the last box's right edge sat at x=467 on a 375px
  viewport (92px past) and x=467 on a 320px one (147px past); the sysbox
  (pause/mute/MAP/BAG) and the gold readout were the casualties — at 320px
  BAG was entirely off-screen and MAP half. The sysbox is the ONLY touch
  path to the map and inventory (a phone has no Tab/I keys — ui.js:63-64
  bind btn-sys-map/btn-sys-bag), so on small phones touch users could not
  open the inventory at all: the whole loot loop (pillar 2) was locked.
  Fix: at ≤490px the topbar wraps — the sysbox gets its own centered row
  on top (order:-1, flex-basis:100%), the info boxes share the row below;
  the boss bar moves to top:100px to clear the two rows (measured: topbar
  ends at 78px, bar at 100 — clears at every width); the xp-bar shrinks to
  44px at ≤360px so even a 280px viewport fits on one info row. Verified:
  zero clipped boxes/buttons at 280/320/375/390/430/490/560/768/1440.
- **B-089 — the inventory panel clipped vertically on short viewports and
  overflowed horizontally on narrow ones.** No max-height/overflow: at
  812×375 the panel (512px of content) bled 69px past the top AND bottom
  of the viewport (header + close button and the bottom inventory rows
  unreachable); at 320×568, 28px each way. And the fixed 210px+190px grid
  columns overflowed the panel: measured 260px of content past a 320px
  panel, the inventory column crushed to 17px cells below 560px (27px at
  640 — still unusable). Fix: the B-021 shop pattern verbatim —
  max-height:calc(100vh - 24px) + overflow-y:auto on the panel — plus
  #inv-body stacks to one column at ≤700px (the 3-col layout only becomes
  sane at ~700+, measured cell widths). Verified: no clipping at any of
  9 viewports, zero horizontal overflow, breakpoint exact at 700/701,
  vision-confirmed single-column stack with the scroll carrying the rest.
- **B-090 — the death-stats grid overhung 320px by 2px a side.** Fixed by
  tightening gap/padding at ≤400px (324px → 291px, fits with margin).
- **B-091 — phantom key hints on touch devices.** The touch-device class
  only lands on the FIRST CANVAS touch (core.js:103) — a phone run started
  by tapping Descend (a button, not the canvas) shows the skill/belt key
  hints until the first in-game touch. Fixed with @media (pointer:coarse)
  hiding them from the first frame; the JS class rule stays (redundant,
  harmless). Control verified: non-coarse pointers keep the hints.
- **B-092 — the banner inflated the document 137-306px past phone
  viewports.** #banner keeps its textContent after the fade (opacity 0,
  text stays) and white-space:nowrap made every major line enormous:
  measured "DEPTH 10 — THE ASHEN KING" 557px, "PROMOTED — THE CROWN
  REFORGES" 681px on a 375px viewport — the document's scrollWidth grew
  after the first banner of any run (42px observed mid-session; the width
  is permanent per longest banner). Fix: wrap on phones at ≤490px
  (white-space:normal, max-width:92vw, line-height:1.25) — short phrases,
  two lines, zero document overflow (re-measured: docSW == vw with the
  longest banners loaded).
- **B-093 — every overlay title clipped on phones (pre-existing on the
  deployed HEAD, proven there before the fix).** The menu title's clamp
  floor (3rem) made EMBERFALL 403px wide — clipped ~22px a side at 375 and
  ~49px at 320 — and the overflow HID inside the overlay's own scroll box
  (overflow-y:auto makes overflow-x auto too), which is why every earlier
  docOverX-based menu audit read clean. THE CHRONICLE overhung 320 by 7px
  a side; YOU DIED and THE CODEX compressed to exactly the viewport width
  (wrapped, zero margin). The deployed HEAD reproduced the menu-title
  clip live (403px at 375, mobile emulation) before the fix shipped.
  Fix: per-title phone-fit clamps — .game-title floor 3rem→2.2rem (menu
  title: 403→296px, fits every phone, one line), YOU DIED
  clamp(2rem,8.5vw,3.2rem), THE CHRONICLE/THE CODEX
  clamp(1.6rem,7vw,2.5rem). Desktop byte-identical (clamp maxima
  unchanged; the floors only bite below ~533px, exactly the broken range).
  PAUSED (230px) fit everywhere already — left alone.

**Audited CLEAN (recorded so the surfaces are not re-reviewed):**
- Menu overlay: scroll + safe-center + credit-hiding robust at 280-1920;
  Descend/Codex reachable at every size; full menu-content audit at 320
  and 375 (every visible descendant vs viewport): 0 violations, docOver 0.
- Bottom bar (orbs/skills/belt): no overlap or overflow at any of 9
  viewports (280-1440); tight-but-fitting at 320 by construction.
- Shop panel: the B-021 treatment (top-anchor + max-height + scroll) is
  correct at every viewport tested.
- Boss bar: fits everywhere (name wraps, never overflows); clears the
  topbar at every breakpoint post-B-088 (54 vs 50 above 490, 100 vs 78
  below).
- Codex/chronicle bodies: rows fit at 320-812, bodies scroll, back
  buttons reachable.
- TOUCH-SCROLLING (the big open question for a touch-action:none body):
  VERIFIED WORKING — overlays AND nested scroll containers (codex-body)
  pan under touch despite html/body touch-action:none (Chrome stops the
  touch-action intersection at the scroll container). No change needed.
- Tooltip clamping (innerWidth-280): sound at ≥320.

**Test-harness notes recorded for future runs:**
- `Input.synthesizeScrollGesture(gestureSourceType:"touch")` does NOT
  scroll in this headless build — proven on a bare control page (zero
  touch-action rules, zero JS: scrollTop stayed 0 where the mouse wheel
  scrolled 280). The working driver is raw `Input.dispatchTouchEvent`
  (touchStart → ~8 touchMove steps ~30ms apart → touchEnd): scrolled the
  control AND the game menu/codex (285px each). Any future touch-scroll
  probe MUST use the raw driver or it will false-negative.
- The first touch-scroll reading of this cycle ("touch blocked") was a
  false alarm from the broken synthesizer — the A/B (clear touch-action,
  gesture still dead) plus the bare control page are what caught it. The
  lesson matches cycle 56's: a probe that cannot fail is not evidence.
- Device-metrics overrides and touch emulation PERSIST across navigations
  within a session; check matchMedia('(pointer:coarse)') when testing
  pointer-dependent rules, and remember the browser caches index.html —
  cache-bust (?cb=N) or Network.setCacheDisabled before verifying CSS
  changes (this cycle's first verification read stale bytes).
- UI.showScreen('inv') needs P initialized (start a run first);
  showDeath/showScreen hide #hud (boss-bar measurements need the HUD
  visible — and the frame loop re-gates bossbar visibility per frame, so
  verify the boss bar via computed style, not by forcing it visible).
- The vision model reads the title's 26px drop-shadow glow as "flush to
  the edges" where DOM measurement says 32px margins (cycle 56's vision
  artifact, third recurrence) — trust the rects.

**Why:** pillar 1 (feel) + pillar 2 (loot is the loop) — a phone-width
clip of the sysbox literally locked touch players out of the inventory,
and the title/banner/panel clips made the game read as broken on the most
common device class. The CSS layer was the last unreviewed surface
(cycles 65/66 named it); the backlog's remaining items are all
signal/hardware-gated, so this was the highest-ROI work available.

**Results (local build, 0 JS errors everywhere):**
- `node --check` clean on all 18 js files (JS untouched — index.html only,
  +44/−5).
- Pre-fix HEAD repros on the DEPLOYED site: menu-title clip (403px at 375,
  mobile emulation) — B-093 proven pre-existing, not manufactured.
- Post-fix verification: topbar 9-width matrix (zero clipped boxes/buttons
  280-1440); inv panel 9-viewport matrix (zero clipping, zero horizontal
  overflow, breakpoint exact); titles one-line + fitting at 320/375 with
  desktop unchanged; banner wrap (docSW == vw with the longest texts);
  death-stats fit; menu-content audit 0 violations; pointer:coarse control
  (hints hidden on coarse, shown otherwise); keyboard regressions (Tab map,
  I inventory) green; touch-scroll re-verified on the overlays.
- Screenshots vision-reviewed: run@375 ("no functional layout defects —
  sysbox isolated on its own centered top row, status boxes clean"),
  inv@375 (single column, contained, scrolls), death@320 (title one line,
  grid fits, Rise Again visible), menu@375 + menu@1440 (titles exact).
- Standing gate (B-045 protocol): **3/3 PASS.** A promote=3&8min — 28,800
  steps, 0 errors, 0 warns, crowns 3/clears 3 (crown branch), audio ok.
  B daily=1&4min — 14,401 steps, 0 errors, 0 warns, daily knob live, audio
  ok (hell-tier badge = localStorage leftover from gate A on the test
  origin — incidental extra coverage, the cycle-65 pattern). C defaults
  30min — 108,000 steps, 0 errors, 22 descents, depth 10, 2 organic NG+
  promotions (the two warns are the promotion info lines, not stall
  signals), audio ok.

**Recorded judgment calls:**
- The death screen's long seed wraps to two lines inside its cell at
  ≤320 (grid auto-rows stretch harmlessly; nothing clips). Fixing it would
  mean a ~9px font — unreadable — so the wrap is the honest answer at that
  width. Recorded as a low cosmetic known issue, not chased.
- The stacked inventory on phones requires scrolling to reach the pack
  grid (Worn → Attributes → Inventory order kept, DOM order unchanged).
  Alternative (reorder pack-first) is a design change; the scroll matches
  the shop/codex/chronicle pattern already shipped. Recorded, not chased.
- The full-width sysbox bar (flex-basis:100%) on phones reads as an
  intentional system row rather than a stretched pill — accepted after the
  vision pass (run@375: clean).
- B-093's fix changes the menu title's size on phones (48px → 35px). A
  fully-visible smaller title beats a clipped larger one; the clamp maxima
  leave desktop untouched.

**Next priorities:** every surface of the game has now had its review — js
clusters (cycles 46-65), audio (57/66), and now the CSS/viewport layer
(67). The backlog is entirely signal- or hardware-gated: B-031 per-champion
inspect (playtest signal), B-023b set pity (dupe frustration), B-020/B-063
(GPU/real-hardware re-evaluation), and the standing v1.0 items (real-device
mobile + mouse feedback — the phone layout fixes of this cycle are exactly
what a real-device pass should confirm; audio sign-off — human ears;
balance via death telemetry once real runs accumulate). The gate stays the
standing pre-ship practice.

---

## Cycle 68 — 2026-12-14 — B-094: the boss encounter stops colliding with the minimap on phones

**Audit:** cycle 67 closed the review queue; the backlog is entirely
signal/hardware-gated. Per the standing guidance (no manufactured scope)
this cycle verified a KNOWN_ISSUES watch item — "minimap right edge
slightly clipped at 812×375 (cycle 22 screenshot), possibly an emulation
artifact" — with a systematic geometry scan of the corner-map panel
(captured from the LIVE draw path by wrapping `mapRoundedRect`) against
the boss bar / topbar / bottom bar across 10 viewports, boss bar forced
visible. The recorded clip did NOT reproduce (panel right edge 798 of
812 — a 14px margin; the canvas CSS geometry is DPR-independent, so no
device scale factor can clip it): closed as an artifact with evidence.
The scan paid anyway — it surfaced one real defect.

**Changed:**
- **B-094 — the boss bar rode on top of the corner minimap during every
  boss encounter on portrait phones.** B-088 (cycle 67) moved the boss bar
  to `top:100px` at ≤490px viewports to clear the wrapped topbar rows —
  but the corner map's canvas panel kept its fixed `py=96`. The bar's
  worst case (name wrapped to two lines, measured live at 320px: y100–150)
  landed squarely on the panel (y96–244). Live repro pre-fix (map.js
  byte-identical to the deployed HEAD): vision read the collision as
  "the HP track runs into and over the left edge of the minimap … broken/
  muddy" at 375×667 on the Whisperer floor — the game's climax moment on
  the most common device class, both readability elements (pillar 3)
  stacked on each other. Fix: one static rule in `drawMapCorner` —
  `py = Render.W <= 490 ? 156 : 96` — keyed to the SAME breakpoint the CSS
  uses (verified exact at 490/491 on both sides). 156 clears the measured
  two-line worst case (bottom 150) by 6px; desktop py=96 is byte-identical;
  no per-frame DOM reads, no movement at the boss wake/death moments.

**Why:** pillar 3 (readable danger) — the boss bar IS the readable-danger
surface during a warden fight, and on phones it was drawn through the
map. The KNOWN_ISSUES verification habit ("verify before tuning") is what
turned a recorded artifact into a measured closure AND found the real
collision beside it.

**Results (local build, 0 JS errors everywhere):**
- `node --check` clean on all 18 js files.
- Draw-call capture probe (the panel rect read from the REAL
  `drawMapCorner` path, not recomputed): 7-viewport matrix — 375×667 boss:
  panel y156 vs bar y100–132 → 24px gap; 320×568 boss (two-line name):
  bar bottom 150 vs panel 156 → 6px; 490×900: bar y100 + panel 156;
  491×900: bar y54–86 + panel 96 (breakpoint exact both sides); 812×375:
  panel [650,96,148,148] right edge 798, bar y54–86, no overlap; 568×320:
  panel bottom 244 vs mana-orb top 246 → 2px gap; 1440×900 desktop: py=96
  unchanged. ZERO overlaps at every viewport, boss bar visible throughout.
- Corner map keeps drawing every frame in `playing` AND `inv` states at
  [213,156] on phones (the B-018 inv/shop keep unchanged).
- Regressions green: Tab automap open/close, I inventory cycle, Esc pause
  cycle, real CDP click-to-move (walking+target set), 0 errors.
- Screenshots: pre-fix vision = collision "broken/muddy"; post-fix steady
  state (banner faded, opacity 0) vision = "clean vertical separation …
  no clipped, muddied or overlapping HUD elements".
- Standing gate (B-045 protocol) on the FIX build: **3/3 PASS.**
  A promote=3&8min — 28,800 steps, 0 errors, 0 warns, crowns 3/clears 3,
  audio ok. B daily=1&4min — 14,401 steps, 0 errors, 0 warns, audio ok.
  C defaults 30min — 108,000 steps, 0 errors, 26 descents, depth 10, 2
  organic NG+ promotions (the two warns are the promotion info lines — the
  recorded non-stall pattern), audio ok.

**Recorded judgment calls:**
- Static py rule over a boss-bar-visibility-conditional shift: the map's
  phone home is simply 60px lower for the whole run — deterministic, no
  per-frame DOM reads, no HUD movement when the warden wakes or falls (the
  bar band is reserved space on phones; the map is ambient). The alternative
  (shift only while the bar shows) would add movement at the two loudest
  moments in the game for no measured gain.
- The recorded 812×375 "right-edge clip" closed as an artifact WITH
  evidence (geometry + DPR-independence), per the item's own "verify before
  tuning" gate — not dismissed.
- The 568×320 panel-vs-bottom-bar scan hit was itself an artifact: the
  bottom bar's bounding-box top (212) belongs to the centered skill row
  (x192–376, far from the panel's x406+); the actual child geometry leaves
  a 2px gap to the mana orb. No defect at any real viewport; the tightest
  real case is recorded in the KNOWN_ISSUES closure. Viewports below ~318px
  height would tighten further — no 2026 device class.
- Vision flagged "LMB bleeding under the Lv 2 button" on the skill bar in
  two screenshots: DOM measurement shows one `.key` + one `.lock` per slot,
  all inside their slot rects, slots non-overlapping (x 88–132 / 140–184 /
  192–236 / 244–288) — a misread of the designed two-part label. Fourth
  recurrence of the vision-artifact pattern (cycles 56/61/67); trust the
  rects. No change.
- The transient DEPTH banner (top:17%, ~2s window) crosses the boss-bar
  band on phones while fading — recorded as a new Active low (pre-existing,
  transient, z-stacked text). B-094 strictly REDUCES the banner×panel
  intersection (the old y96 panel top was crossed deeply; the y156 panel
  only grazes the wrapped second line's corner). Not chased this cycle.
- Test-harness notes for future runs: input is queued and processed on the
  NEXT frame — dispatch-then-read-synchronously reads pre-processing state
  (the first Tab/I/Esc probe batch read all-false; with frame waits the
  cycle is green); synthetic `MouseEvent`s do not drive the pointer path —
  use `Input.dispatchMouseEvent` (CDP) for click orders; capturing canvas
  geometry from the live draw path (wrapping the draw helper) beats pixel
  probing for panel positions.

**Next priorities:** unchanged from cycle 67 — the backlog is entirely
signal- or hardware-gated (B-031 per-champion inspect needs playtest
signal, B-023b set pity needs dupe-frustration signal, B-020/B-063 need
real-hardware measurements) plus the v1.0 human items (real-device mobile
pass — B-094's portrait rule and the cycle-67 phone fixes are exactly what
it should confirm; audio sign-off — human ears; balance via death
telemetry once real runs accumulate). New watch item: the transient
banner×bossbar phone overlap. The gate stays the standing pre-ship
practice.

---

## Cycle 69 — 2026-12-14 — B-095: The Odds Peddler — a gambling NPC (USER REQUEST)

**Changed:**
- **User request:** "include a npc you can find that allows you to gamble
  items." A second wanderer joins the Wandering Shrine: **The Odds
  Peddler**, found at depths 2 & 6 (the shrine keeps 1 & 4 — found, not
  fished for). Click him and gold buys a random item from the current
  depths.
- **Placement (main.js loadDepth):** the shrine's seeded rules exactly —
  2.5-11 tiles from the entry, clear of the stair, on floor tiles.
  `GAME.dun.peddler`, re-announced per visit (`GAME.peddlerSeen`, reset in
  newRun/loadDepth alongside the shrine's flags).
- **World presence (render.js):** `drawPeddler` — hooded amethyst figure,
  coin-glint eyes, three spinning gold coins orbiting his head, own light
  hole (130px, flickering), depth-sorted floor fixture, proximity label
  "The Odds Peddler — click to gamble" within 2.6 tiles. Map (map.js):
  amethyst diamond marker + legend entry, explored-gated like the shrine's.
- **Interaction (main.js handleInput + world.js):** the shrine's click
  contract — 46px screen hit-test, act-at-once within 2.6 tiles, walk-to
  otherwise (`P.peddlerWalk`, cancelled at all four B-053 sites, arrival
  opens the table via the same followPath hook). Announcement toast within
  8 tiles, once per visit.
- **The table (ui.js + index.html):** `#gamble-panel` shares the shrine
  panel's chrome (CSS selectors extended, pity/finds styles added). One
  GAMBLE button — price `(25 + depth*15) * tierOf(tier).gold` (55g at
  depth 2 Normal) — a pity meter ("Odds grow keener: N/10" → "the next
  coin is GUARANTEED rare" at 9), and a RECENT FINDS list (last six,
  rarity-colored). Frozen state "gamble" mirrors "shop" (world pauses,
  HUD stays visible, I/Esc/P/Tab close, M mutes with the B-086 sync).
- **The gamble (ui.js gambleOnce):** gold check → pack-full check →
  `rollItem(lootDepth(GAME.depth))` (NG+ tier/crown scaling rides free) →
  **identified reveal** (recorded judgment: the payoff is instant; drops
  keep the identify mystery). Pity: the tenth dry coin lands rare; any
  rare+ resets the streak. `gold()` sfx on payment, `pickup(rarity)` on
  the reveal. Guards: broke + full-pack toasts, button disabled state.

**Bug found & fixed mid-cycle:** the frame loop's handleGlobalKeys gate
enumerated playing/inv/paused/shop — **gamble was missing**. An Esc set
during the table went unconsumed, leaked into the next playing frame, and
pauseGame() ate it — the game paused itself. The first test run caught it
as three cascading failures (Esc close, walk-to, shrine regression — the
last read state "paused"). One-line gate fix; all three re-verified green.

**Results (headless playtest, 0 JS errors):**
- Placement: depths 2 & 6 placed (entryDist 9.1 / 8.5 — inside 2.5-11;
  stairsDist 24.8 / 34.4; walkable); depths 1/5/10 null ✓.
- Announcement toast + peddlerSeen ✓. Open paths: act-at-once ✓ and
  walk-to (5 tiles, path 5, arrival auto-opened) ✓.
- Gamble: 1000→945 (55g at depth 2), identified item in pack, finds DOM
  row ✓. Pity coin: rarity rare, pity reset ✓. Guards: broke (gold held) +
  pack-full (gold/inv held) ✓. Finds cap 6 over 8 gambles ✓.
- Close: button ✓, Esc ✓ (consumed — no leak), I-key ✓.
- Shrine regression: depth-1 shop opens + Esc closes ✓.
- node --check clean, 18 files. Screenshots: world (label + coins + glow)
  and table (button + pity + finds) — clean-state captures (the first two
  attempts were contaminated by an idle-player death and the pause leak;
  cleared-floor + invuln photos are the real ones).

**Follow-ups recorded:** B-096 candidate — soak.js visits the shrine via
shopWalk; extend it to the peddler (walk + open + one gamble when
affordable) so the autonomous gate exercises B-095 at scale.

**Next priorities:** real-device pass (the standing next-evidence source),
B-096 soak coverage, B-031 per-champion inspect (needs signal).

---

## Cycle 70 — 2026-12-14 — B-097: the belt-full refusal speaks once (USER REPORT)

**Changed:**
- **User report:** "picking up an item with a full potion belt shows the
  message multiple times."
- Diagnosis: potions are walk-over-only (`groundItemUnderCursor` matches
  kind "item" only — no click path exists for potions), so the sole
  refusal surface is updateGround's contact branch. B-066 had throttled
  it to one toast per 2 s per potion — but that still (a) re-spoke every
  2 s while the player stood on a full-belt potion, and (b) let every
  potion in a pile speak its own — and the King's hoard re-drops potions
  exactly at the player's feet at the NG+ rebirth entry (the very case
  B-066's comment names).
- **Fix — two layers:**
  1. per-potion permanent mark (`g.fullTold`): one message per potion,
     ever — standing is a single toast, forever;
  2. global throttle (`GAME.beltFullToastT`, 3 s, aged in updateGround):
     a pile of fresh potions at the feet speaks once, not N times.
  `fullTold` gates only the MESSAGE — the refusal itself is unchanged
  (potion stays, belt untouched), and freeing a slot still lets the next
  walk-over take the potion. B-066's 2 s per-potion `fullT` cooldown is
  superseded (its 60/sec-spam fix is preserved by the permanent mark).

**Results (headless playtest, toast-call instrumentation, 0 JS errors):**
- Standing on 1 full-belt potion 1.5 s: 1 toast (old: re-spoke at 2 s).
- +4 potions piled at the feet, standing 2.5 s: still 1 toast, 5 potions
  on the ground (the pile speaks once).
- Free a slot → stand: potion picked up (belt 7→8, ground 5→4), toasts
  held at 1 — the message never blocks the pickup.
- Standing on 4 told potions 3.5 s: silence (old code: up to 8 re-toasts).
- Fresh potion after the quiet window: exactly 1 new toast; standing on
  it 3 s: no repeat.
- `node --check` clean.

**Next priorities:** real-device pass (the standing next-evidence source),
B-096 soak coverage (peddler visit + gamble), B-031 per-champion inspect
(needs signal).

---

## Cycle 71 — 2026-12-14 — B-098: elemental damage & resistances (USER REQUEST)

**Changed:**
- **User request:** "introduce elemental damages and elemental resistances.
  stacking items with resistances should be a key mechanic of beating the
  harder dificulties."
- **The triad:** FIRE / FROST / SHOCK join physical. Fire half-existed
  (fireMin/fireMax affixes, Emberheart, the Ashen Court set, the Ember Rune,
  Sear/Pyre/Immolate Nova); frost and shock generalize the same contract,
  and resistances are the new defensive axis.
- **Design backbone — the rider SPLITS, never adds:** a monster's damage is
  divided into a physical part and an elemental part (the tier's `elem`
  fraction). The split changes NO totals on Normal (frac 0 → the legacy
  physical path, byte-identical), and resistance only ever REDUCES the
  elemental part. Hard tiers therefore "feel" cruelesser through the split
  (more of your damage becomes resistable-but-deadly), not through inflated
  numbers — and stacking resist gear is exactly the counter the request asked
  for.
- **Tier fractions (monsters.js TIERS + tierOf):** Normal 0 — except Cinder
  Imps, which always chip 25% fire (the name is the warning; it teaches the
  mechanic at depth 1). Torment 45%, Hell 75%, +5% per Clock (cap 90%).
  Wardens floor at 35% on every tier (the first boss teaches resistance);
  the King's ember rain is fire ≥ 50%; storm champion auras are 100% shock.
- **Type elements:** husk/imp fire, rattler frost, brute shock; whisperer
  frost, king fire (the King's #ff8a3d already said so).
- **Player side (world.js):** playerDamageRoll now rolls fire+frost+shock on
  top of phys (total = sum — consistent by construction); every player
  projectile (bolt, scattershot, arrow, volley) carries its roll's element
  flags; melee passes them to damageMonster for tinted hit sparks; damage
  numbers tint (frost cyan #9fd8ff, shock yellow #fff2a0; crit stays king).
  hurtPlayer(dmg, src, elem, elemFrac) splits and applies resistance
  (cap 75%) to the elemental part only; defense still answers the physical
  part; legacy 2-arg calls take the unchanged physical path. Elemental blows
  land with element-colored numbers + sparks.
- **Champion auras (monsters.js):** the fire aura's burn DoT is now softened
  by fire resistance (the ring you can read is the ring you can resist);
  storm aura zaps are fully resistible shock.
- **Stacking surfaces (items.js + ui.js):**
  - 5 new affixes: resists (Tempered/of the Hearth, Insulated/of the Glacier,
    Grounded/of the Storm — 8-20%, minDepth 2, a little ahead of the threat)
    and damage elements (Chilled/of Rime, Charged/of Sparks — 2-6, minDepth 3,
    mirroring fire's Ember/of Cinders).
  - 3 elemental uniques: The Last Furnace (chest, +22% fire resist),
    The Frozen Hour (amulet, +18% frost resist + frost damage), Eye of the
    Tempest (helm, +18% shock resist + shock damage + crit).
  - 5 new runes riding the B-007b socket mechanic: hearth/glacier/storm
    (+12% resist each) and rime/spark (+2-5 frost/shock damage) — socketed
    resists stack with affixes and uniques toward the 75% cap.
  - recalcStats sums frost/shock damage (raw, fire's contract) and resistances
    (capped 75 — D2's ceiling; stacking past it is greedy, not smart).
  - Attributes column: resist rows ALWAYS visible (even at 0% — the empty
    slots are the invite), element-tinted when nonzero; frost/shock damage
    rows join fire's. Comparison tooltip (B-042) gained frost/shock damage +
    all three resist rows. itemStatLines shows them all.
- **Tier cards** now read "· 45% of damage elemental" / "· 75% …" (the desc
  strings carry it to the menu automatically).

**Results (headless test battery, 0 JS errors):**
- Generation (400 rolls, depth 8): frost 35 / shock 39 / resFire 40 /
  resFrost 34 / resShock 36 items (~9% per new affix); a new unique
  (Eye of the Tempest) dropped in the sample; tooltip lines correct.
- Cap math: 40+40 resFire → stats 75 (capped); resFrost 30; frost 3-7; shock 2-4.
- playerDamageRoll: 200/200 rolls carried frost+shock with gear, 0 without,
  total = phys+fire+frost+shock always consistent.
- hurtPlayer split: 100 fire dmg @ 75% frac → **44 taken at 75% resist**
  (25 phys + 18.75 resist-softened elem), 100 at 0% resist, legacy 2-arg call
  unchanged (100); with def 60: 50 → 22 at 75% resist. Every value matched
  the hand-computed expectation.
- Rider fractions: normal husk 0 / imp 0.25 / torment 0.45 / hell 0.75 /
  hell+2 clocks 0.85; spawned monsters carry their type element.
- Rune socketing: hearth rune → item +12% fire resist, recalc picks it up.
- Boss elements: whisperer frost, king fire.
- UI: Attributes resist rows + comparison rows verified in-DOM and by
  screenshot (Fire 40% / Frost 35% / Shock 20% rendered, element-tinted).
- `node --check` clean, 18 files.

**Recorded judgments:** monster elemental RESISTANCES were deliberately left
out (the request's focus is the player's resist stack as the hard-tier
counter; monster resists would fight the player's elemental damage instead —
logged as B-099 candidate, gated on B-096 soak coverage + a balance pass).
Frost aura's slow and the frost/shock "no status effect on monsters" choice
keep the element system readable: elements on the PLAYER side are damage
types; on the MONSTER side they are resistible damage.

**Next priorities:** real-device pass (the standing next-evidence source),
B-096 soak coverage (peddler + now elements: soak should verify a resist
drop + a torment-tier elemental hit), B-099 candidate.

---

## Cycle 72 — 2026-12-14 — B-096: the soak gate walks the NPCs — peddler + shrine visits complete end-to-end

**Changed:**
- **B-096 (the backlog item):** the soak bot now visits both wanderers —
  it walks the peddler on depths 2/6, opens the table, gambles once when
  affordable, and closes; the shrine on 1/4 gets the same treatment (its
  buy+salvage `manageShop` had been unreachable dead code inside the gate).
  New report counters — `peddlerVisits` / `gambles` / `shrineVisits` — so
  the gate verdict mechanically proves B-095/B-018 coverage instead of
  assuming it. The gamble branch mirrors the shop branch: count the visit
  once, gamble once when `gold >= gambleCost()` and there is pack room (the
  pre-check keeps gambleOnce's refusal toasts quiet), close.
- **Measurement first — why the branch was rebuilt, not copied:** wrapping
  the global `openShop`/`closeShop` and running a 3-floor soak on the
  pre-change harness logged **0 openShop calls**. The bot's shrine branch
  had fired but NEVER completed: the descend branch's 1 s stair path won
  every race against the walk, and on uncleared floors the target branch
  killed it within 0.4 s. The harness header's "shrine visits (buy +
  salvage)" claim had been aspirational for the gate's whole existence.
- **The mechanism (four pieces, each with a measured failure behind it):**
  1. **Cleared-floor gate + NPC hold** — visits fire only on cleared floors
     (no target branch to cancel the walk); `B.npcHold` parks the descend +
     loot branches while the walk is in flight (their 1 s / 1.2 s cadences
     were the overwriters); released on arrival, bounded — no stall path.
  2. **One-visit-per-floor cap** (`B.npcSeen`, cleared on a promotion's
     depth reset in trackProgress) — the first post-hold gate run camped
     the depth-1 shrine: 17 visits on ONE floor + a 90 s stall warn (the
     20 s re-fire pulled the bot back from the stair and re-opened the shop
     on top of it). The cap keeps the first visit; NG+ rebirth floors visit
     afresh.
  3. **`holdFor(path)`** — the hold scales with path length (0.7 s/tile,
     15–30 s cap): a fixed 15 s hold expired mid-walk on long or
     frost-slowed walks while the cap had already spent the visit (measured:
     a promote=3 sweep that crossed depth 2 without reaching the peddler).
  4. **The missing loot gate** — the last piece, found by diagnosis: the
     1.2 s loot branch still overwrote the walk (no hold check in its
     condition) — the peddler branch fired, marked the cap, and the walk
     died on the first nearby item. One condition (`&& B.npcHold <= 0`)
     turned pv=0 into pv=1/g=1 on the very next run. A planned patch that
     was never issued — the gate's own counters caught it on their first
     run; the counters earned their keep immediately.
- **Steering-cancel hygiene (shipped inside the concurrent session's
  commit 77de077 — see the note below):** world.js's drag-steer branch
  cleared `shopWalk` but not `peddlerWalk` — B-053's convention had a hole
  from B-095: steering cancels the stair + shrine walks, so a peddler walk
  could dangle and — via a tap-cast target + a chase-path completion —
  re-open the table unbidden (the B-053 class). One line
  (`P.peddlerWalk = false`), verified live: plant a peddler walk + hold the
  joystick → flag + path cleared in-frame; control (no steering) survives;
  0 errors. (First probe attempt was invalid — a background tab's rAF
  throttling; `Page.bringToFront` + a runTime liveness check first. Harness
  note recorded.)
- **Concurrent-session note (recorded, not resolved):** a second session
  committed Cycle 70 (B-097, a084d1e) and Cycle 71 (B-098, 77de077) to this
  same repo DURING this run, and 77de077 swept up this cycle's first-round
  soak.js work + the steering line without mentioning them. Consequences:
  (a) the steering line ships inside their commit — it stays in HEAD and
  world.js was deliberately NOT touched again this cycle (a comment-only
  edit was not worth a live-file contention); (b) that line's inline "B-099"
  label now collides with the backlog's B-099 (monster elemental
  resistances — the other session's candidate) — cosmetic, recorded here so
  the two B-099s are not confused; (c) HEAD carried a defective first-round
  harness (no loot gate → visits never complete) until this commit's +31/-8
  completion. The two sessions' work is otherwise disjoint (they: game
  systems; this cycle: the test harness + one hygiene line).

**Results:**
- Functional (4 m defaults): peddlerVisits 1, gambles 1 (gold charged),
  shrineVisits 1, 0 errors, 0 warns.
- Placement probe: 300/300 floors carry a REACHABLE peddler on depths 2 and
  6 — the pv=0 runs were bot-side, never placement.
- **Standing gate 3/3 PASS** on the final build:
  A promote=3&8min — 28.8k steps, 0 errors, crowns 3, pv 1 / g 1 / sv 3, no
  stall warns (the pre-cap run had camped: 17 visits + 1 warn).
  B daily=1&4min — 14.4k steps, 0 errors, pv 1, sv 1, no warns.
  C defaults 30min — 108k steps, 0 errors, 19 descents, depth 10, 1 organic
  NG+ promotion (tier hell, crowns 1 — the recorded non-stall info line),
  pv 4 / g 4 / sv 5, no stall warns.
- Sanity on the EXACT push payload (HEAD 77de077 with B-098 + this
  completion): 3-minute soak, 0 errors, pv 1 / g 1 / sv 1 — the B-096
  branches ride the elemental combat build cleanly.
- Normal-page regressions: no soak loader without `?soak`, run starts,
  real-CDP drag-steer moves the player, click-to-move path 2, 0 errors,
  screenshot vision-clean. node --check clean 18/18.

**Recorded judgment calls:**
- The cap marks on FIRE, not arrival: a findPath failure would spend the
  floor's visit — placement is 100% reachable (300-floor probe), and the
  alternative (20 s retries) reintroduces the camping class. Bounded
  coverage loss preferred.
- No affordability gate on the peddler WALK: a broke visit still exercises
  the full path + the silent pre-check (the refusal-toast path stays quiet
  for real players); gamble counts land when gold allows (gate C: 4/4).
- The shrine branch got the same cap/hold treatment as the peddler even
  though the backlog item named only the peddler — the measurement showed
  the shrine branch was equally dead, and leaving a known-dead branch next
  to a live one would make the gate dishonest about both.
- The NPC-open-during-fade edge (openShop/openGamble during the 0.385 s
  depth fade → the panel persists onto the next floor; it closes cleanly —
  pre-existing since B-018/B-095, the bot's recovery gate-proven) — NOT
  fixed this cycle; recorded in KNOWN_ISSUES as a low observation.

**Next priorities:** real-device pass (the standing next-evidence source);
the B-096 elemental extension the cycle-71 log names (soak should verify a
resist drop + a torment-tier elemental hit) folds naturally into the next
gate touch; B-099 monster elemental resistances (the other session's
candidate); balance via death telemetry once real runs accumulate. The new
counters (peddlerVisits/gambles/shrineVisits) join the standing PASS
criteria.

---

## Cycle 73 — 2026-12-15 — B-100: the standing gate covers the elements — count-only wraps prove B-098 at scale

**Changed:**
- **B-100 (the named next task — the cycle-71 and cycle-72 logs both
  logged it):** "soak should verify a resist drop + a torment-tier
  elemental hit ... folds naturally into the next gate touch."
  js/soak.js (harness-only, `?soak`-gated): four new report counters,
  three count-only wraps of the B-098 funnels, and a per-step stats
  sample:
  - `elemHitsTaken` — a wrap of `hurtPlayer` (the single player-damage
    funnel: melee, boss swings, ember rain, storm zaps, projectiles all
    route through it): counts calls carrying `elem && elemFrac > 0` —
    the elemental rider path EXECUTING under combat.
  - `elemDealt` — a wrap of `damageMonster`: counts opts carrying
    fire/frost/shock — the player-side elements riding the hits.
  - `resDrops` — a wrap of `pickupGroundItem`: counts resist-affix
    items that actually LEFT the ground (the INV_MAX refusal leaves the
    item on the ground — the count is honest end-to-end, drop → pack).
  - `maxRes` — a per-step sample of P.stats.resFire/resFrost/resShock
    in trackProgress — the stacking chain's end product (drop → pickup
    → identify → equip → recalcStats), caught between any two tracks.
  - The wraps are COUNT-ONLY: every call passes through untouched (the
    game's own guards apply — the wrappers prove the paths run, they
    never change what they do); restoreOverrides restores all three;
    the normal page installs none (verified live: `wrapLeak: clean`,
    Soak undefined without `?soak`).
- **Label relabel (hygiene — cycle 72's recorded collision):**
  world.js's drag-steer cancel comment read "B-034/B-053/B-099" — that
  B-099 collided with the backlog's monster-resist candidate (recorded
  cycle 72 as cosmetic). Relabeled to B-095 (the peddler feature the
  line actually serves); the collision history lives in this log, not
  in the code. Comment-only; node --check clean.

**Why:** B-098 (elements) is the newest big system change (user request,
cycle 71) and the gate had ZERO coverage of it — "the elements work"
rested on per-cycle probes alone. The counters turn it into a standing
mechanical criterion, the way B-096 did for the NPCs. Harness-only =
zero balance risk (B-099 monster resists stay gated on the balance
pass, per the backlog's own ranking).

**Results (0 JS errors everywhere, probes + gates):**
- `node --check` clean, 18/18 files.
- Normal-page smoke: Soak undefined without `?soak`, Descend starts a
  run (playing, alive, hp 62), 0 probe errors, no wrap leak.
- Functional quick soak (promote=3, 3 sim-min): 10.8k steps, 0 errors,
  0 warns — elemHitsTaken 27, elemDealt 15: the counters fire on the
  first run (resDrops/maxRes 0 — expected at 3 min with a single
  descent; the res chain needs the long gate).
- **Standing gate 3/3 PASS** (the B-100 counters join the criteria):
  - A promote=3&8min — 28,800 steps, 0 errors, 0 warns, crowns 3,
    pv 1 / sv 2 (g 0 — gold-gated, reported not required),
    **elemHitsTaken 114** (crown tier: every blow elemental).
  - B daily=1&4min — 14,401 steps, 0 errors, 0 warns, pv 1 / sv 1,
    elemHitsTaken 26 / elemDealt 22 / resDrops 1 / maxRes 0 — the run
    inherited hell tier from gate A's persisted selection (the finding
    below); resDrops 1 with maxRes 0 is the unid chain, not a miss
    (res gear drops unidentified; the bot equips only identified
    pieces — scroll-gated).
  - C defaults&30min — the `emberfall.*` keys CLEARED first (stock
    Normal start verified: early tier "normal"), 108,000 steps, 0
    errors, 26 descents, depth 10, **2 organic NG+ promotions** (the
    recorded non-stall info lines — tier torment @659 s, tier hell
    @1264 s), pv 6 / g 6 / sv 6, **elemHitsTaken 184 / elemDealt
    1218 / resDrops 11 / maxRes 75** — the bot wore a resist stack at
    the 75% CAP: the user-requested stacking mechanic proven
    end-to-end, organically, over the full Normal→Hell ladder.
- PASS criteria codified (BACKLOG gate protocol): A requires
  elemHitsTaken > 0; C requires elemHitsTaken + resDrops + maxRes all
  > 0; B reports the elem counters; elemDealt is report-only everywhere.

**Recorded judgment calls / findings:**
- **The tier selection persists across page loads — by design (B-012b):**
  `GAME.tier` initializes from `emberfall.tier` (main.js) and the menu
  writes it on selection; unlocks persist too. Consequence for the
  gate: sequential gates share the browser profile's localStorage —
  gate A's forced promotions left "hell" selected and gate B booted at
  it (its report: tier hell, clears 0). Not a defect (a real-player
  convenience); a gate-semantics caveat — recorded as a KNOWN_ISSUES
  active low with the lever (harness snapshot/restore, or a protocol
  per-gate clear). This cycle's gate C cleared the keys first so the
  "defaults" run was the true stock experience (comparable to the
  recorded reference numbers).
- resDrops counts GROUND pickups only — gamble/shop entries ride their
  own paths (B-096's pv/g/sv already cover those; double-counting one
  chain through two counters would misread).
- g (gambles) stays report-soft in the PASS criteria: the gamble
  pre-check is gold-gated and the bot's economy varies run to run
  (cycle 72's gate A: g 1; this cycle's A and B: g 0 — pv/sv prove the
  visits completed, which is the structural claim).
- elemDealt's gear dependence is a DESIGN property, not a gap: a
  pure-physical build rolls no element flags (gate A's single seed
  never equipped elemental damage gear: 0 events; gate C's rotation
  equipped it: 1218). A hard requirement would fire false failures on
  legitimate play.
- The world.js relabel is comment-only — behavior byte-identical; the
  concurrent-session note it carried is preserved in cycles 72/73.

**Next priorities:** real-device pass (the standing next-evidence
source); B-099 monster elemental resistances (candidate — balance pass
first); balance via death telemetry once real runs accumulate. The gate
now covers: NPC visits, the promotion ladder, crowns, dailies, AND the
elemental system — the backlog remains signal/hardware-gated otherwise.

---

## Cycle 74 — 2026-12-15 — B-101 + B-102: the two active KNOWN_ISSUES items with recorded levers

**Scope judgment (recorded):** the backlog table is entirely
signal/hardware-gated (B-031/B-023b await playtest signal, B-020/B-063
await hardware, B-099 gates on a balance pass), and the js-cluster review
queue closed at cycle 67 — so this cycle followed the cycle-68 pattern:
verify/fix the active KNOWN_ISSUES watch items that carry recorded
levers, rather than manufacturing scope. Two items qualified; both landed.

**Changed:**
- **B-101 (js/main.js — game-side):** `loadDepth` now closes any NPC
  panel that opened during its window. The cycle-72 recorded race:
  `openShop`/`openGamble` only guard `state === "playing"`, and the fade
  block runs in ANY state (the B-085 window), so a click landing inside
  the 0.385 s fade-out — or a soak-bot NPC order in the same window —
  let `loadDepth(depth+1)` fire with the shop/gamble state open: the
  panel rode onto the new floor and read against the new depth's context
  (the gamble panel's cost line is depth-priced — a stale open was also
  a stale-price surface). The fix is the recorded "loadDepth closes any
  NPC panel (the quitToMenu pattern)" lever: the top of `loadDepth`
  calls `closeShop()` + `closeGamble()` when either state is open — the
  funnels are state-guarded, so the other call is a no-op. Judgment
  calls: (a) REUSED the close funnels instead of inlining the close
  (single source of truth for what closing means — salvageArm, screen,
  tooltip); their uiClick sfx sits under the stairs sfx and only fires in
  this rare race. (b) Scoped to shop/gamble — inv/paused are floor-
  neutral (no stale-context surface) and were not the recorded issue.
  (c) No cancel-on-open guard added — the loadDepth close covers every
  path (human click, bot order, any future caller) at one site; the
  recorded lever offered either/or.
- **B-102 (js/soak.js — harness-only, `?soak`-gated):** per-run storage
  isolation. The cycle-73 recorded finding: sequential gates share the
  browser profile's localStorage (the tier SELECTION persists across page
  loads by design — B-012b's convenience), so a promote gate left the
  harder tier selected and the next gate booted at it. The recorded
  harness lever ("snapshot/restore around a run") is now implemented:
  `snapshotStorage()` captures every `emberfall.*` key at `Soak.start`
  (before the first newRun — the snapshot point precedes every run write:
  runs counter, class, promotions, unlocks, records, bestiary, chronicle,
  ledger); `restoreStorage()` at finish drops run-added keys and puts the
  snapshot back. Non-emberfall keys are never touched; storage failures
  are non-fatal and reported (`storageRestored` joins the report). The
  whole persistent surface lives under the `emberfall.` prefix (verified:
  bestiary/chronicle/ledger stores are `emberfall.`-joined constants) —
  the snapshot covers everything.

**Why:** B-101 is a real (if cosmetic) state leak on the game's most
common transition, with a recorded repro window and lever. B-102 makes
every future gate sequence self-contained — the protocol's operator
key-clear step is retired, and gate semantics stop depending on what ran
before them.

**Results (0 JS errors everywhere, probes + gates):**
- `node --check` clean, 18/18 files.
- **B-101 pre-fix repro (the pre-fix HEAD build, served separately):**
  race 1 (`descend()` + `openShop()` in the window) → `state: "shop"` at
  depth 2 after the fade; race 2 (`openGamble`) → `state: "gamble"` at
  depth 2, panel visible. Both persisted — the race is real on both
  funnels.
- **B-101 post-fix flip (the fix build):** race 1 → `state: "playing"`,
  depth 2, panels hidden; race 2 → `state: "playing"`, depth 3, panels
  hidden. Regressions: normal open/close (opened: shop+visible /
  closed: playing+hidden), I-key close — green. 0 probe errors.
- **B-102 direct probe:** baseline captured (sentinel keys + stock tier);
  a promote=2/1-min soak wrote `emberfall.tier: "hell"` + unlocks + runs
  MID-RUN (live writes proven), then finished with the surface matching
  the baseline EXACTLY — run-added keys (tier, unlocks) dropped, snapshot
  keys restored, `other.key` untouched, `storageRestored: true`,
  errorCount 0, 3601 steps.
- **Standing gate 3/3 PASS** (the fix build, stock baseline, sequential):
  - A promote=3&8min — 28,800 steps, 0 errors, 0 warns, crowns 3,
    descents 5, pv 2 / g 1 / sv 3, elemHitsTaken 54 / elemDealt 99 /
    resDrops 2 / maxRes 12, storageRestored true. POST-gate storage:
    tier null — no hell left behind (cycle 73's leak, closed).
  - B daily=1&4min — 14,401 steps, 0 errors, 0 warns, pv 1 / g 1 / sv 1,
    elemHitsTaken 1 / elemDealt 26, resDrops 0 / maxRes 0 (report-only —
    a Normal-tier 4-min daily may legitimately see zero). **THE B-102
    FLIP IN THE GATES THEMSELVES: boot tier "normal"** where cycle 73's
    gate B inherited hell from gate A. Post-gate storage clean.
  - C defaults&30min — 108,000 steps, 0 errors, 26 descents, depth 10,
    **2 organic NG+ promotions** (torment @692 s, hell @1324 s — the
    organic ladder-walk also proves the stock start), pv 6 / g 5 / sv 6,
    elemHitsTaken 145 / elemDealt 1137 / resDrops 13 / **maxRes 75** —
    the 75%-capped resist stack wore again (cycle 73's headline result
    reproduced), and **B-101's close did not eat a single NPC visit**
    (the bot counts a visit on the step after openShop — 1/60 s — long
    before the 0.385 s fade completes; pv/g/sv at cycle-73 levels).
    Post-gate storage clean.
- Normal-page smoke (the fix build): `Soak` undefined without `?soak`,
  `loadDepth` carries the B-101 close, run starts via #btn-descend,
  map/inventory toggles clean, 0 probe errors, screenshot vision-clean
  (depth-1 catacombs, HUD intact, no panel erroneously open).

**Recorded judgment calls / findings:**
- **The boot-time class write is part of the pre-run surface, not a
  leak:** `UI.init` calls `selectClass(GAME.classId, true)` on every page
  load (the menu-card sync), writing `emberfall.class` ~300 ms BEFORE the
  soak's snapshot — so class is snapshotted as the boot value and
  restored to it (observed: post-gate storage kept `emberfall.class`,
  dropped everything else). Correct isolation semantics: "restore to the
  state at soak start". No action needed; recorded so a future cycle
  doesn't read it as a missed restore.
- B-101's close reuses the close funnels (uiClick included) rather than
  a silent inline close — recorded above; the sfx only fires in the rare
  race and sits under the stairs sfx.
- The bot's NPC hold logic (cycle 72) means the fade/NPC race is narrow
  for the bot too (the descend branch holds while a walk is in flight) —
  the fix closes the residual window (act-at-once opens, human clicks)
  without touching the hold design.
- No per-gate storage clear was run before gate A beyond a one-time
  baseline clear for the sequence — with B-102 in place the gates are
  self-isolating; the clear is belt-and-braces now.

**Next priorities:** real-device pass (the standing next-evidence
source — B-094's portrait rule + the cycle-67 phone fixes are what it
should confirm); B-099 monster elemental resistances (candidate — balance
pass first); balance via death telemetry once real runs accumulate. The
gate is now storage-isolated as well as mechanically covered — a clean
harness for any future feature work.

---

## Cycle 75 — 2026-12-15 — B-103 + B-104 + B-105: the elements cluster's companion review — the warden's nova learns its element, the melee tint joins the shared rule, and the codex finally teaches the triad

**Scope judgment (recorded):** the backlog table is entirely
signal/hardware-gated (B-031/B-023b await playtest signal, B-020/B-063
await hardware, B-099 gates on a balance pass that has no telemetry to
build on yet), and the js-cluster review queue closed at cycle 67 — so
this cycle ran the companion practice on the NEWEST system the queue
never covered: **B-098's elemental damage & resistances** (cycle 71, the
biggest cross-cutting change since the codex existed — items/world/
monsters/bosses/ui/render surfaces, landed between review cycles and
scrutinized since only by its own implementation battery + the B-100 gate
counters). The peddler cluster (B-095) got a spot-check pass alongside —
it has carried more post-land scrutiny (cycle 69 battery + cycle 72 soak
rebuild + cycle 74 gate counters) and the spot-check found nothing new.

**Audit method:** every damage path traced end-to-end — playerDamageRoll
→ every cast site (strike/bolt/scatter/pierce/nova/pyre/shot/volley) →
damageMonster opts → number tints → hit sparks; every monster/boss damage
path → hurtPlayer split (melee, arrows, boss melee, nova, ember rain,
storm zap, burn DoT); every UI consumer of the new stats (Attributes
column, comparison tooltip, itemStatLines, gamble finds, tier cards,
codex); the generation side (affix table, uniques, runes, socket merge,
recalcStats caps).

**Changed:**
- **B-103 (js/bosses.js — game-side): the whisper nova learns its element.**
  The warden's signature attack — 14 orbs, the highest-damage AoE in the
  game — was the ONE monster damage path that carried no element: no
  `elem`, no `ef`, no `owner`. Every sibling path has all three (boss
  melee: def.elem + the 0.35 warden floor; rattler arrows: m.elem +
  elemFracFor; ember rain: fire ≥ 50%; storm zap: shock 1; monster melee:
  elemFracFor). Consequences, all reproduced: the frost warden's own nova
  ignored frost resist (the B-098-designed counter did nothing against its
  biggest hit), the number read red/physical on a frost boss (contradicting
  the cyan-teaches-frost lesson at the game's readability climax), and a
  nova death attributed to nobody — `hurtPlayer`'s `src` was undefined, so
  `P.lastHurtBy` never updated and the ledger blamed the previous tracked
  hit (or nothing; B-011's attribution contract broken for the boss).
  Fix: the orbs now carry `owner: m, elem: def.elem || null, ef:
  wardenFrac()` — and `wardenFrac()` (floor 0.35, tier+Clock lean) is
  extracted as the ONE warden-element rule, read by BOTH the melee grasp
  and the nova (the melee site's inline `Math.max(0.35, ...)` replaced —
  the B-074/B-077 one-rule-one-place pattern). The rider still SPLITS,
  never adds: totals unchanged, resistance only reduces, Normal's tuned
  baseline keeps its recorded warden floor (the grasp was always 35% frost
  on Normal — the nova now matches its own boss).
- **B-104 (js/world.js — game-side): one damage-number tint rule.** The
  melee and projectile number chains DISAGREED: melee tinted fire only
  (`fire > 0 ? orange : bone : white`) — frost/shock gear read PLAIN WHITE
  on swings, the most-used attack path in the game — while projectiles
  tinted frost-first (cyan > yellow > silver/ember). Fix: `hitTint(crit,
  fire, frost, shock, fallback)` — crit is king, then the teaching order
  frost > shock > fire, then the caller's identity color (bone white,
  arrow-silver, bolt-ember) — read by BOTH sites. The projectile site is a
  pure refactor (identical reads by construction: bolts carry fire, arrows
  don't); the melee site gains the frost/shock tints + one honesty detail:
  `fireLit = sear || fire > 0` now feeds BOTH the burn flag and the tint —
  Sear's unconditional ignite reads orange even on a pure-phys blade (it
  burned; the number should say fire), and fire gear tints the choir's
  blunt swings without giving them burn (the bone branch carries no fire
  flag — recorded).
- **B-105 (js/codex.js — prose-only): the codex teaches the triad.** The
  reference screen whose premise is "never drift from the game" said
  NOTHING about the element system B-098 added — the one hidden system
  with no reference (B-054's lesson: the codex must cover every hidden
  system). New "The Elements" section between Set Pieces and The Tiers,
  data-driven wherever a table exists: tier fractions from TIERS
  (45%/75% — the section reads the same numbers the menu cards do),
  bearers from MTYPES + BOSS_DEFS (Fire: Husk, Cinder Imp, The Ashen King;
  Frost: Rattler, The Whisperer Below; Shock: Gravebound Brute), colors
  from the champion aura table (the rings the player already reads).
  Prose covers the split mechanic (resist softens ONLY the elemental
  portion; Defense answers the rest), the 75% cap (keyed to
  recalcStats/hurtPlayer — the standing convention for inline constants),
  the warden 35% floor (keyed to wardenFrac), the number-tint lesson
  (cyan/yellow/orange), and the Cinder Imp chip ("the name is the
  warning"). The champion aura texts gained their resist lines: fire
  ("fire resist softens it"), storm ("fully resistible shock") — B-098's
  own recorded line, "the ring you can read is the ring you can resist."

**Why:** B-103 is a real consistency gap on the game's readability climax
(the first boss's signature attack ignoring the resistance system built
around it) with a broken telemetry attribution beside it. B-104 closes a
read divergence on the most-used attack path — the element lesson broke
exactly where players spend the most time. B-105 closes the reference gap
for the newest core system. All three are the companion practice's target
class: the B-074/B-077/B-079 divergence pattern in the newest code.

**Results (0 JS errors everywhere, probes + gates):**
- `node --check` clean, 18/18 files.
- **B-103 HEAD pre-fix repro (the pre-fix build, served separately):**
  spawnBoss(whisperer) + bossReleaseCast → 14 orbs, ALL with
  `elem: MISSING, ef: MISSING, owner: MISSING`, attribution would fail —
  the wart is real on HEAD, not theoretical.
- **B-103 WT flip:** orbs carry `elem: "frost", ef: 0.35` (the warden
  floor at Normal tier), `owner === boss`; live orb hit at 0% resFrost:
  taken 10, number CYAN (#9fd8ff), `P.lastHurtBy === boss`; at 75%
  resFrost: taken 7 — the exact hand-computed split (6.5 phys + 3.5 × 0.25
  = 7.375 → 7). The designed counter now works against the signature
  attack, end-to-end, through the real projectile hit path.
- **B-104 melee cases (controlled fake monster, atomic probes):** frost
  gear → cyan (HEAD: white); no gear → white identity kept; fire gear →
  orange + burnT 2 (the burn flag rides); shock gear → yellow (HEAD:
  white); frost+fire → cyan (teaching order) + burn kept; crit → gold
  (crit stays king over everything). 6/6 hitTint unit cases exact.
- **B-104 projectile parity:** bolt no-gear → ember orange (HEAD-identical),
  bolt + frost → cyan, bolt crit → gold + crit flag; arrow no-gear →
  silver (HEAD-identical), arrow + frost (flag = roll.frost > 0, the
  fireShot contract) → cyan. The refactor changed nothing at the
  projectile site by construction; the arrow/fire-gear edge is recorded
  below (KNOWN_ISSUES watch).
- **B-105 codex live:** section present between Set Pieces and The Tiers
  (DOM order check exact); 45%/75% fractions render from TIERS; all three
  bearer lists exact; aura texts carry the resist lines; tier cards +
  tier rows byte-identical; screenshot vision-clean (colored ✦ glyphs, no
  tofu, no clipping).
- **Standing gate 3/3 PASS** (the fix build, sequential, B-102 isolation):
  - A promote=3&8min — 28,800 steps, 0 errors, 0 warns, crowns 3, clears
    3, descents 4, pv 1 / g 0 / sv 2, elemHitsTaken 113, storageRestored
    true.
  - B daily=1&4min — 14,401 steps, 0 errors, 0 warns, pv 1 / g 1 / sv 1,
    elemHitsTaken 1 / elemDealt 26, booted tier normal after gate A's
    forced promotions (the B-102 flip holds), storageRestored true.
  - C defaults&30min — 108,000 steps, 0 errors, 27 descents, depth 10,
    **2 organic NG+ promotions** (torment @668 s, hell @1243 s — the
    recorded non-stall info lines), pv 6 / g 6 / sv 6, elemHitsTaken 187 /
    elemDealt 1235 / resDrops 12 / maxRes 52 — all three gate-required
    res-path counters > 0. maxRes 52 this run (cycle 74's 75): the bot's
    gear rolled cooler — the counters are the criterion, not the cap.
    elemHitsTaken 187 vs cycle 74's 145: part of the rise is the nova
    orbs now counting (whisperer-floor orb hits are real elemental hits
    since B-103) — the expected shift, not a regression.
- Normal-page smoke: `Soak` undefined without `?soak`, run starts via
  #btn-descend, `wardenFrac`/`hitTint` present, 0 probe errors; run +
  codex screenshots vision-clean (depth-1 catacombs, HUD intact; the
  Elements section rendering exact).

**Recorded judgment calls / findings:**
- **Arrow + fire gear reads silver (KNOWN_ISSUES watch, not fixed):** the
  arrow projectile carries `fire: false` (identity — ranger arrows never
  burn) and the GEAR's fire damage rides unflagged inside the mixed
  total, so a fire-gear-only Duskshot arrow tints silver, not orange.
  Tinting it would need a new per-projectile flag for a cosmetic edge
  (ranger + fire gear + no frost/shock gear); the common case keeps the
  silver identity. The lever is the fireShot/castVolley push sites +
  hitTint's flag set if playtests ever flag it.
- **The burn DoT's resist softening is computed at application**
  (monsters.js aura tick: `(1 - resFire/100)` baked into burnDps when the
  ring sets it) — equipping resist gear mid-ring updates it (the ring
  re-applies every frame via Math.max); a lingering DoT after leaving the
  ring keeps the resist it was applied under. Recorded as correct (the
  DoT was applied under that resist), no action.
- **The hurtPlayer defRed-on-elem-part question audited CLEAN:** Defense
  reduces the elemental portion too (`elemPart * defRed * (1 - res)`) —
  cycle 71's verified numbers (def 60: 100 @ 75% frac → 22) bake it in;
  Defense is generic reduction, resist is element-specific, they stack.
  Not a wart; recorded so it is not re-flagged.
- **The unique bonus affix's unfiltered `pick(AFFIXES)` is safe by
  arithmetic:** the branch only runs at depth ≥ 4, where every affix's
  minDepth (≤ 4) is met — no new-affix leak; recorded, not touched.
- **The peddler spot-check (B-095) came back clean:** gambleCost formula
  ((25 + depth×15) × tier.gold), pity (≥9 → guaranteed rare; reset on
  rare/unique/set or the pity coin; dry-streak ++), finds cap 6,
  identified reveal, open/close state guards (B-101's close funnels ride
  them), steering-cancel hygiene (B-053/B-095 conventions) — all
  consistent with the recorded design. No full re-review warranted
  (cycle 69 battery + cycle 72 soak rebuild + cycle 74 gate counters
  already cover it).
- **Harness lessons (this session):** (1) the "frames dead" false
  negative — a mana heartbeat probe reads DEAD when mp is already at
  max (regen caps) AND when the state is 'inv' (updatePlayer gated);
  drain mp or step frames manually (`window.__step` driving the global
  `frame(t)` — the soak's own technique) before concluding rAF is
  paused. (2) Tab/I/click probes read one frame behind when keys are
  dispatched synchronously — dispatch, step/dispatch-wait, THEN read.
  (3) The harness page may not appear on the CDP /json/list endpoint
  (separate instance) — bringToFront/json-list checks are not proof of
  tab state; the page's own globals are.

**Next priorities:** real-device pass (the standing next-evidence source);
B-099 monster elemental resistances (candidate — still gates on a balance
pass; the elements cluster is now review-clean, so a future B-099 starts
from verified footing); balance via death telemetry once real runs
accumulate; the arrow/fire-gear tint watch if playtests flag it.

## Cycle 76 — 2026-12-15 — B-106: the standing gate measures the inventory/shop funnels — and the bot's rune supply was DEAD (harness-only; zero game code)

**Scope judgment (recorded):** the backlog table is entirely
signal/hardware-gated (B-031/B-023b/B-099 await playtest signal or
telemetry, B-020/B-063 await hardware) and every js/CSS cluster has had
its full review — so this cycle ran the cycle-72 dead-branch discipline
("the branch the text assumed was alive never completed — MEASURE it")
on the one harness surface the gate never instrumented: the bot's
**inventory/shop management funnels**. Cycle 72 measured the NPC half of
the bot and found the shrine branch dead; this is the loot-management
half — six funnels (identifyItem / socketRuneOnItem / equipFromInv /
dropFromInv / buyShopItem / salvageShopItem) that have run since cycle
40 with ZERO counters. Harness-only by construction: zero balance risk,
the live site untouched.

**Audit method:** read the bot's manageInventory/manageShop call sites
against the game's own contracts (rollItem's `unid: rarity !== "common"`,
the walk-over pickup radii in updateGround, the 4%/kill rune rate), then
instrument and MEASURE — count-only wraps (the B-096/B-100 pattern:
calls pass through untouched; successes detected honestly — identify
counts only when the scroll actually spent, socket only on the true
return, equip/drop only when the item actually LEFT the pack, buy/salvage
on the true returns) + gearPicks + per-step fuel samples (maxRunesHeld /
maxScrollsHeld — the samples separate a SUPPLY gap (no fuel ever reached
the pouch) from a DEMAND gap (fuel held, never consumed)).

**The measurement (6-min promote=3 sweep, 21.6k steps, 0 errors):**
- **maxRunesHeld: 0 — runes NEVER reached the pouch.** They drop at
  4%/kill (champions 12%) like every fuel source, but walk-over pickup is
  INCIDENTAL (dist² < 0.45 ≈ 0.67-tile radius) and the bot paths to
  monsters, stairs and gear — never to fuel. Consequence: socketTries 0,
  sockets 0 — **the rune-attunement loop (B-009 variants, B-019 choir
  variants, B-055's cd overlay — six fixes since cycle 13) had ZERO soak
  coverage.** This is the cycle-72 finding verbatim: an assumed-alive
  branch, dead.
- **The gear economy was starved beside it:** the descend branch's 1.0 s
  cadence won every race against the loot branch's 1.2 s, so the bot's
  cleared-floor window was a few seconds — 2 identifies, 1 equip, 0 drops
  in six minutes; the pack never grew enough to declutter (drops dead) or
  to give the socket branch candidates (the demand side of the rune loop).
- Healthy controls: buys 5/5, salvages 1/1, NPC visits, element counters,
  storage isolation — the gate's measured surfaces were alive; the
  unmeasured half was the gap.

**Changed (js/soak.js ONLY — game code byte-identical):**
- **The six funnel wraps** (tries + honest successes, above) + **gearPicks**
  (any gear that left the ground — the demand-side supply signal) +
  **maxRunesHeld / maxScrollsHeld** per-step samples. All seven restore
  paths verified (install/orig/restore symmetry probe + a live post-finish
  source check: every wrapped global reads the game original again — no
  leak).
- **The errand branch** — on cleared floors the bot deliberately walks to
  the nearest rune/scroll within 12 tiles. The contract mirrors the B-096
  NPC branches exactly (the proven pattern): cleared-floor-gated (the
  target branch kills walks on live floors — cycle 72), B.npcHold parks
  descend/loot while the walk is in flight, holdFor scales with the path
  (≤30 s cap), ONE errand per floor per run (npcSeen, the B-096 camping
  cap, cleared on a promotion's depth reset), and an arrival-release the
  NPC branches don't need: the fuel leaving the ground (or the path
  running out) releases the hold at once — descend resumes immediately.
  An unreachable/failed errand simply spends the cap (the hold decays
  unconditionally every step, so a release is an optimization, never a
  correctness dependency).
- **The 10 s cleared-floor loot window** — `clearedSince` anchors the
  moment the floor clears; the descend branch waits out the window (loot
  owns the cleared floor), resetting when a summon wave re-fills it.
  TIME-BOXED: descend resumes unconditionally after (the B-046/B-068
  lesson — every parked branch here is bounded).
- **The window-gated loot branch** — on cleared floors, loot runs inside
  the window and not after: once the window closes, descend takes the
  floor and NO gear order can overwrite the stair path. This closed the
  cycle's one stall-warn (v=2 sweep: "depth 2, monsters 0, target none,
  path 50" after 90 s — the mechanism is a SIBLING of B-068: a
  successful gear pickup — unlike the refused ones B-068 gated — still
  overwrote the stair path every 1.2 s, so a gear-rich cleared floor
  deferred the descent indefinitely; the watchdog's 90 s kill/depth clock
  caught it once). Live floors keep the old behavior (loot between
  fights).
- **Sequencing lesson (v=3, recorded):** the errand fired INSIDE the loot
  window and its hold (≥15 s) ate the window whole — gearPicks stayed 0.
  Errands now fire AFTER the window (`!lootWindowOpen`); the cleared-
  floor sequence is bounded end to end: **loot window -> errand -> NPC ->
  descend**.
- **Gate protocol (BACKLOG):** gate C additionally requires gearPicks > 0
  AND identifies > 0 AND sockets > 0 (measured 12/10/11 — margin); gates
  A/B report-only (a promote=3 sweep is death-dominated, a 4-min daily is
  short — environment-dependent by design).

**Results (0 JS errors everywhere; node --check clean 18/18):**
- **The chain flip, measured:** pre-fix maxRunesHeld 0 / socketTries 0 /
  sockets 0 / equips 1 / gearPicks ~0-1 → **gate C (30 min, stock Normal,
  108k steps): gearPicks 12 / identifies 10 / socketTries 11 / sockets 11
  (100% success) / equips 54 / buys 14 / salvages 1 / maxRunesHeld 15 /
  maxScrollsHeld 35** — the rune-attunement loop ran end-to-end,
  organically, for the first time in the gate's history.
- **Gate 3/3 PASS** (sequential, after the sequence-start key clear —
  below): A promote=3&8min — 28.8k steps, 0 errors, 0 warns, crowns 3,
  clears 3, pv 1 / g 1 / sv 2, elemHitsTaken 61, sockets 1, storage-
  restored true. B daily=1&4min — 14.4k steps, 0 errors, 0 warns, pv 1 /
  g 1 / sv 1, gearPicks 1 / identifies 1, **booted tier normal after gate
  A's forced promotions (the B-102 flip holds)**, storage-restored true.
  C defaults&30min — 108k steps, 0 errors, the only two warns being the
  recorded non-stall NG+ promotion info lines (torment @760 s, hell @
  1477 s — NOT stall warns), 22 descents, depth 10, **2 organic NG+
  promotions**, pv 5 / g 5 / sv 6 (the errand/loot-window changes did not
  eat a single NPC visit), elemHitsTaken 192 / elemDealt 1162 / resDrops
  3 / maxRes 55, storage-restored true, 0 stall warns. Descent rate 22 vs
  cycle 55's 27: the loot window delays each descent by ≤10 s (+ errand
  holds on fuel floors) — the predicted, bounded cost; depth 10 ×2 holds.
- **Normal-page regression:** `Soak` undefined without `?soak`, all seven
  wraps read the game original after finish (no leak), run starts via
  #btn-descend, Tab/inventory cycles clean, 0 window errors, screenshot
  vision-clean (depth-1 catacombs, HUD/skill bar/orbs intact).
- **drops/declutter recorded unfired:** dropTries 0 even in gate C — the
  bot's 54 equips keep the pack under the 23-item declutter threshold
  (healthy play, not a defect); B-084's scatter path has its own 720-drop
  battery from cycle 64. Not a gate criterion.

**Recorded findings / judgment calls:**
- **The B-102 baseline nuance (protocol reinstated with a sharper rule):**
  the test profile's baseline carried `emberfall.tier: "hell"` from a
  prior session (promoteDifficulty() persists the reached tier by design —
  bosses.js writes emberfall.tier on every promotion), and B-102's
  isolation restored each gate's START snapshot faithfully (every
  storageRestored true) — it cannot reset a NON-STOCK baseline, so the
  first "defaults" sweep booted hell (death-dominated runs, thin demand
  numbers) until the one-time `emberfall.*` key clear re-stocked it. The
  isolation guarantees the SEQUENCE is self-contained; the sequence is
  only stock-Normal if the FIRST gate starts stock. The clear is back in
  the protocol as the sequence-start step whenever a stock-Normal gate is
  required (the post-clear gate B booted normal straight through gate A's
  forced promotions — the isolation itself verified working again).
- **Commons drop identified (`unid: rarity !== "common"`)** — the v=4
  sweep's first socket landed on a common with zero identifies; recorded
  so the counter semantics (identifies vs sockets) are not misread.
- **The errand targets the nearest fuel of EITHER kind** (rune or scroll)
  — one branch supplies both loops; runes are the scarce supply, scrolls
  ride along (maxScrollsHeld 35 in gate C — the identify loop now has
  fuel too).
- **No game code touched; no seed/RNG stream changed** — the wraps are
  count-only pass-throughs and the bot branches steer the same game
  functions a real player's clicks do (findPath orders, the real
  walk-over pickup, the real manageInventory).

**Next priorities:** real-device pass (the standing next-evidence
source); B-099 monster elemental resistances (candidate — gates on a
balance pass with no telemetry yet); balance via death telemetry once
real runs accumulate; the arrow/fire-gear tint watch if playtests flag
it; a future gate-sequence run should confirm the B-106 criteria (12/10/
11) hold across seeds — sockets is the stochastic one (the chain needs
rune + socketed-gear overlap; 11 with margin is a strong signal, two
clean sequences would make it a hard criterion with confidence).

## Cycle 77 — 2026-12-15 — the second gate sequence confirms the B-106 criteria across seeds (verification-only; zero code, docs-only)

**Scope judgment (recorded):** the backlog table remains entirely
signal/hardware-gated (B-031/B-023b/B-099 await playtest signal or
telemetry; B-020/B-063 await hardware) and the cluster review queue is
closed (cycle 65/67). Cycle 76's recorded next priority is therefore the
highest-ROI named task: confirm the B-106 gate criteria (gearPicks > 0
AND identifies > 0 AND sockets > 0) hold ACROSS SEEDS — "two clean
sequences would make it a hard criterion with confidence." This cycle ran
that second independent sequence. No code changed (working tree = HEAD
6e6b205, node --check clean 18/18 before the run).

**Execution (localhost:8741 serving the working tree; browser session
emberfall-gate):**
- **Sequence-start key clear (the protocol step, executed):** 11
  `emberfall.*` keys removed (bestDepth, runs, bestiary, kings, class,
  unlock.hell, bestGold, tier, chronicle, ledger, unlock.torment) — the
  profile carried a non-stock baseline from prior sessions (the B-102
  nuance verbatim: isolation restores each gate's START snapshot but
  cannot reset a non-stock baseline), so the clear re-stocked the
  sequence to Normal.
- **Gate A (promote=3, 8 min):** 28.8k steps, 33.2 s wall, 0 errors, 0
  warns, crowns 3 / clears 3 (the full Normal→Torment→Hell→Crown ladder),
  pv 1 / g 0 / sv 2, elemHitsTaken 50, maxRunesHeld 1 — a rune reached
  the pouch even in a death-dominated sweep (cycle 76's pre-fix
  measurement: 0 across the whole sweep), storageRestored true. PASS.
- **Gate B (daily=1, 4 min):** 14.4k steps, 21 s wall, 0 errors, 0 warns,
  **booted tier normal straight through gate A's forced promotions** (the
  B-102 isolation re-verified in this sequence), pv 1 / g 1 / sv 1,
  elemHitsTaken 1, gearPicks 1 / identifies 1 (report-only — the short
  daily fires the chain once each), maxRunesHeld 1, storageRestored true.
  PASS.
- **Gate C (defaults, 30 min):** 108k steps, 166.4 s wall, 0 errors, the
  only two warns being the recorded non-stall NG+ promotion info lines
  (torment @859 s, hell @1596 s — ORGANIC: the bot felled the King twice
  and the run continued), 21 descents, depth 10, 2 organic NG+
  promotions, pv 5 / g 5 / sv 5, elemHitsTaken 134 / elemDealt 885 /
  resDrops 3 / maxRes 75, storageRestored true. PASS.

**The confirmation (the cycle's deliverable) — the B-106 chain
(gear pick → identify → socket → equip) fired end-to-end on BOTH
independent 30-min defaults sequences:**

| counter | cycle 76 | cycle 77 |
|---|---|---|
| gearPicks | 12 | 6 |
| identifies | 10 | 5 |
| sockets (tries) | 11 (11) — 100% | 5 (5) — 100% |
| equips (tries) | 54 (54) | 21 (21) |
| buys | 14 | 9 (12 tries) |
| maxRunesHeld / maxScrollsHeld | 15 / 35 | 11 / 47 |

The absolute numbers vary (exactly as predicted — the chain needs rune +
socketable-gear overlap, and every run seed differs), but the CRITERION
(all three > 0) holds on both sequences and the socket success rate is
100% in both (11/11 and 5/5). **The sockets criterion is promoted from
"measured with margin" to a HARD criterion with confidence** — the
promotion cycle 76 recorded, now earned. The gate protocol in BACKLOG
carries the update.

**Normal-page regression (no ?soak):** `Soak` undefined (no leak); menu →
#btn-descend → playing (depth 1, Ember, HUD up); inventory I open/close
and automap Tab open/close cycle clean; click-to-move probe; 0 window
errors; screenshot vision-clean (catacombs render, HUD/skill bar/orbs
intact, no overlap).

**Recorded findings / judgment calls:**
- **dropTries 0 in both sequences** — the recorded non-fire stands: the
  bot's equips keep the pack under the 23-item declutter threshold
  (healthy play, not a defect; B-084's scatter path has its own 720-drop
  battery from cycle 64). Not a gate criterion.
- **Gate C's runs array empty in both sequences** — the bot survived the
  whole 30-min sweep without dying (the recorded KNOWN_ISSUES note: soak
  survival is NOT balance evidence; the real-run telemetry remains the
  balance source).
- **The key clear found real residue** (tier + both unlocks + bestiary +
  chronicle + ledger from prior sessions) — the protocol step is not
  belt-and-braces in practice; it is load-bearing whenever a stock-Normal
  sequence is required. The rule stands as written in the protocol.
- **No game code touched, no seed/RNG stream changed** — a
  verification-only cycle; the evidence is the two gate reports
  (workspace copies of the reports are in the session cache).

**Next priorities:** real-device pass (the standing next-evidence
source); B-099 monster elemental resistances (candidate — still gates on
a balance pass); balance via death telemetry once real runs accumulate;
the arrow/fire-gear tint watch if playtests flag it; the B-106 criteria
are now HARD — a future gate sequence that misses any of them is a
regression, not noise.

---

## Cycle 78 — 2026-12-15 — Companion practice on the peddler/gamble cluster: B-107, the Codex never learned a gambled unique or set

**Changed:**
- The companion practice ran the Odds Peddler's gamble system (B-095,
  cycles 69–71) end to end — the newest shipped surface that had only ever
  received cycle 75's spot-check: the pity state machine, the roll, the
  cost/gold contract, the refusal paths, the click contract (in-range opens,
  far click walks + arrival opens), the close paths, the panel render, and
  the Codex interaction.
- One real defect found and fixed (**B-107**): **a gambled unique or set piece
  was never recorded in the Codex's seen/unseen bestiary.** The "a revealed
  set/unique teaches the codex" rule lived only inside `identifyItem`
  (world.js), but `gambleOnce` reveals its item pre-identified (`it.unid =
  false`) and pushes it straight into the pack — it never sees a scroll, so it
  never saw the mark either. The collection counters under-counted exactly the
  pieces the peddler hands over. Fix (the one-shared-rule pattern, the B-074/
  B-077/B-079 discipline): the two mark lines extracted into `bestiaryReveal
  (it)` (world.js), called by BOTH reveal sites — `identifyItem` (behavior
  unchanged) and `gambleOnce` (now marks). One rule, two consumers, no future
  divergence; a third reveal site inherits it for free.
- No balance change: the roll, the odds, the pity and the cost are untouched;
  the seeded RNG stream is untouched (`bestiaryMark` consumes no RNG and is
  best-effort, never throws). A pure collection-honesty fix.

**Why:**
- The backlog is signal/hardware-gated (the review queue closed at cycle 67),
  so the sanctioned move was the companion practice on the newest unreviewed
  system. The peddler was the only shipped surface that had never had a full
  review.
- The gap is pillar-2/pillar-4: the Codex is the collection spine (B-028/
  B-029) and its bestiary claims to mark "which set pieces, uniques ... the
  player has actually faced." A gambled unique IS faced. Under-counting it is
  the same honesty wart class as B-054/B-056 (the codex lying about a system).

**Results:**
- Live HEAD repro (pre-fix): a set piece gambled on the 4th try (Wanderer's
  Talisman) left the bestiary at 0 keys; the control (the same kind of piece
  through the identify-scroll path) marked correctly — isolating the gap to
  the gamble's pre-identified reveal.
- Live WT verification (post-fix): a gambled UNIQUE (The Last Furnace, 13th
  try) AND a gambled SET (Ashen Court Blade, 3rd try) both marked
  (`foundMarked: true`, the expected codex keys present). The identify-scroll
  path re-verified post-refactor (unique + set both mark; a double identify on
  an already-identified item is a safe no-op that spends no scroll).
- The rest of the cluster audited CLEAN: the pity state machine (60 natural
  gambles, 0 violations — pity never exceeds 9, both forced-rare triggers
  fired, resets on rare/unique/set, +1 on common/magic), the gold charge
  (exact cost), the refusals (broke + pack-full, neither charges), the finds
  cap (6, newest-first), the click contract end-to-end, the close paths, the
  panel render (vision-clean; the 🎲 glyph is the recorded headless emoji-font
  artifact, fine on real systems), and the B-101 depth-transition close.
  `node --check` clean 18/18.
- Standing gate (default 30-min sweep): 108k steps, **0 errors**, depth 10,
  23 descents, **2 organic NG+ promotions** (the only warns the recorded
  non-stall info lines), storage isolation intact — and the changed paths
  exercised organically: 5 gambles + 12 identifies (both funnel through the
  new `bestiaryReveal`), peddler visits 5 / shrine visits 6.
- Judgment calls recorded: the 🎲 emoji glyph kept (consistent with the 💥/👑/
  💀 convention; the headless tofu is a recorded artifact, not chased); the
  transient toast-stack overlap under rapid-fire gambling is cosmetic and
  self-fading (not chased); the full A/B/C gate sequence was not re-run — the
  change is a one-helper refactor already exercised organically by gate C and
  by the live probes, so gate C is the regression of record.

**Next priorities:** the backlog remains signal/hardware-gated (B-031
playtest, B-023b dupe frustration, B-020/B-063 hardware, B-099 balance
pass). The gamble cluster is now review-clean on top of B-107 — a future
peddler change starts from verified footing. Standing next-evidence sources:
real-device feedback and real-run ledger telemetry.

---

## Cycle 79 — 2026-12-15 — The persistence/storage cluster's first full review: B-108 (one shared storage rule; blocked storage no longer bricks the boot) + B-109 (a tampered ledger can no longer brick the menu)

**Changed:**
- The companion practice ran the persistence/storage cluster — the one
  cross-cutting surface no cycle had ever reviewed systematically (B-102 and
  B-072 each touched a single point): every localStorage read/write site in
  js/ + index.html enumerated, and the failure modes (blocked access, corrupt
  JSON, tampered elements) tested live against HEAD.
- One real defect found and fixed (**B-108**, 9 files): the codebase's own
  written convention — "a corrupt or blocked store falls back to empty and
  never breaks a run (the ledger's rule)", stated in bestiary.js's own header
  and honored by the ledger/hof/bestiary/audio stores — was violated at the
  TWO most fatal moments: the boot path and the run-lifecycle writes.
  `storeNum`, the tier/classId boot IIFEs, `tierUnlocked`/`unlockTier`,
  `newRun` (class + runs writes), `onPlayerDeath`/`onVictory` (best* + kings
  writes), `promoteDifficulty` (tier/kings/bestDepth writes) and
  `selectClass`/`selectTier` all touched localStorage directly. In an
  environment where storage access throws (sandboxed embedding, an enterprise
  DOM-storage policy — the same "blocked" case audio.js already degraded
  for), the GAME literal died at module-eval: a DEAD page — no menu, no
  diagnostics, no loop (HEAD-reproduced live on the deployed site: Uncaught
  SecurityError, GAME ReferenceError, canvas frozen at its 300px default).
  Mid-run, a setItem throw (quota) would break newRun/death/promotion the
  same way. Fix (the one-shared-rule pattern): `storeGet`/`storeSet` in
  core.js — the first script, available to every module — and EVERY
  previously-unguarded site now rides them. The five existing bespoke guards
  (audio's mute read/write, the telemetry/chronicle/bestiary loads + writes)
  were converted to the shared rule too — semantically identical, but the
  codebase's recurring lesson (two implementations of one rule diverge:
  B-074/B-077/B-079/B-104/B-107) made leaving five second implementations a
  re-flag magnet. soak.js's snapshot loop stays the sole direct user
  (harness-only, ?soak-gated, key-enumeration access pattern, controlled
  environment — recorded judgment).
- One more found and fixed (**B-109**, telemetry.js): `loadRunLog`'s
  Array.isArray check let tampered/corrupt ledger ELEMENTS through — one
  `null` record made telemetryReport's first property read throw, and
  `updateBest` runs inside UI.init: a single bad record bricked the boot
  (HEAD-reproduced live on the deployed site: Uncaught TypeError "Cannot read
  properties of null (reading 'outcome')", UI.init aborted mid-way —
  showScreen + the rAF loop never started). Fix: non-object elements dropped
  in the one funnel every consumer shares (report/chronicle/backfill/
  logRunEnd) — the B-029 tamper-guard rule extended from the scalar best*
  keys to the JSON stores; the next write self-heals the store.
- No balance change, no gameplay-logic delta, no RNG consumed (storeGet/
  storeSet are pure I/O; the filter touches no roll): failure-path
  hardening only. Seeded streams byte-untouched.

**Why:**
- The backlog is signal/hardware-gated (B-031/B-023b need playtest signal,
  B-020/B-063 need hardware, B-099 needs real-run telemetry), so the
  sanctioned move was the companion practice / verify-recorded-levers pattern
  (cycles 68/74). The persistence cluster was the one surface never given a
  systematic review — and the only one whose failure mode is a BRICKED game
  rather than a visual wart.
- The convention was already written down (the bestiary header's "the
  ledger's rule"); B-108 makes it true everywhere, B-109 extends the B-029
  precedent (tampered values must not poison the read path) to the ledger.

**Results:**
- HEAD repros (deployed site, pre-fix build, throwing-localStorage injection
  at document-start): blocked storage → Uncaught SecurityError + GAME
  ReferenceError + canvas 300px — dead page; `[null]` ledger → Uncaught
  TypeError in UI.init — dead page (canvas resized, showScreen/rAF never
  ran). Both warts reproduced with exact signatures before any fix.
- WT flips (localhost, same probes): blocked storage → clean boot (tier
  normal, class ember, best 0-0-0-0, zero errors) AND a full playable run
  under blocked storage (state playing, depth 1, 11 monsters, loop advancing;
  lifecycle writes degrade to session-only — runs counted in memory, nothing
  persisted, nothing thrown). `[null]` ledger → clean boot + the chronicle
  screen renders honestly ("no deeds yet" ×3, "the King still stands", "The
  ledger is empty"). Mixed ledger [valid, null, "junk", 42, valid] → n=2:
  the filter is SELECTIVE — the report exact (avg depth 8.5 = (7+10)/2,
  daily chip, top-killer histogram), the chronicle table renders both valid
  rows with the tier/NG+ chips intact; valid records ride untouched.
- Death-path end-to-end (the one funnel the gate sweep didn't exercise —
  the bot survived its 30 minutes, a recorded non-evidence item): a real
  `onPlayerDeath` through the new helpers → death screen, bestDepth/runs
  written, ledger record with correct "the dark" attribution, hall of fame
  folded (deepest/mostKills/mostGold), Rise Again boots the next run clean —
  zero errors.
- Normal-path regressions green: clean boot → run → real-CDP M-key
  round-trips (engine flag + persisted value + button class flip together on
  every press — the B-070/B-072 path through storeSet), mute left unmuted,
  0 errors. `node --check` clean 18/18; the only remaining direct
  localStorage user is soak.js (judgment above).
- Standing gate C (default 30-min, stock-Normal baseline per the protocol):
  108k steps, **errorCount 0**, 18 descents, depth 10, **2 organic NG+
  promotions** (torment @895 s, hell @1,793 s — the only warns the recorded
  non-stall info lines), budget-exhausted at 200.3 s wall, storageRestored
  true (B-102's isolation intact under the new helpers), audio ok — and every
  gate criterion green: pv/g/sv 4/4/4, gambles 4, elemHitsTaken 211 /
  elemDealt 395 / resDrops 2 / maxRes 69, gearPicks 5 / identifies 4 /
  sockets 1 (100%) / equips 22, buys 9 / salvages 2, maxRunesHeld 23 /
  maxScrollsHeld 31. The promotions exercised the promoteDifficulty write
  path organically twice; the death-path writes share the exact helper
  (proven separately above). Gates A/B not re-run — judgment recorded: the
  change is failure-path hardening with zero gameplay-logic delta, every
  changed call site exercised organically by gate C or the live probes, and
  cycle 78 set the precedent for a C-only regression of record on this class
  of change.
- Judgment calls recorded: soak.js keeps its direct localStorage snapshot
  loop (harness-internal, key enumeration, not a player path); the planted
  probe records' cosmetic rendering (a hand-planted promotion record in the
  LEDGER reads "Lost to the dark" in the chronicle — a state the game never
  produces; promotion feats ride the hall of fame only, B-059) — no render
  guard added for a state that cannot occur; audio.js's former bespoke guard
  converted (semantics identical) rather than left as a second implementation.

**Next priorities:** the backlog remains signal/hardware-gated (B-031
playtest, B-023b dupe frustration, B-020/B-063 hardware, B-099 balance
pass). The persistence cluster is now review-clean on top of B-108/B-109 —
every storage access rides one rule, and a blocked or tampered store degrades
to session-only everywhere instead of bricking the boot. Standing
next-evidence sources: real-device feedback and real-run ledger telemetry.


---

## Cycle 80 — 2026-12-15 — B-110: the choir has volume — the minion separation pass (the last recorded mechanic lever)

**Changed:**
- The recorded KNOWN_ISSUES lever applied — "Minions have no separation
  pass … the lever is an updateMinions pass mirroring the B-004 loop"
  (recorded cycle 50, the B-058 review; "deliberately left out of a thin
  cycle") — as **B-110**: a separation pass at the end of `updateMinions`
  (js/summons.js), mirroring B-004 exactly: the NaN-safe overlap test
  (`!(dd < minD*minD)`, the B-003 lesson), the gentle `(minD - sep) * 0.35`
  push, wall-safe `moveWithCollision`, and a deterministic exact-overlap
  nudge (the B-035 wobble phase). Two inner loops: minion-vs-minion (the
  push splits between the pair) and minion-vs-monster (the skeleton yields
  — it moves alone, taking both halves at B-004's closure rate; the monster
  half never moves).
- Two judgment calls recorded: (1) **the yield convention** — monster
  positions (and every AI read of them: B-016 focus, B-022 boss focus,
  B-035 push-out, B-004 separation) stay byte-identical; only the skeleton
  moves. (2) **The player stays pass-through** — the choir never pushes its
  summoner (B-035's convention is about hostile attacks whiffing from inside
  a sprite; skeletons never attack the player), so kiting with a choir stays
  legal. The item's recorded scope ("overlap monsters and each other") is
  exactly what the pass covers — minion-vs-player separation was NOT added
  (the hover-crowd-at-the-summoner look is the B-038 design).
- No balance delta beyond the positioning fix itself: attack cadence is
  untouched (every separation distance — 0.32 + r + 0.05, ~1.02 max for a
  champion brute — sits well inside the 1.15 + m.r attack stop, so a
  fighting skeleton is never pushed out of its swing); no RNG consumed (the
  pass draws nothing — wobble is state, moveWithCollision is pure), so the
  seeded stream is byte-untouched; no monster/boss/world code touched.

**Why:**
- The backlog is signal/hardware-gated (B-031/B-023b need playtest signal,
  B-020/B-063 need hardware, B-099 needs real-run telemetry), so the
  sanctioned move was the recorded-lever pattern (cycles 68/74). The minion
  separation item was the LAST active KNOWN_ISSUES entry with a concrete
  mechanic lever — and the only one that serves pillar 1 (Feel): a screen of
  overlapping skeletons reads as a bug; D2's summons have volume.

**Results:**
- `node --check` clean 18/18.
- **19/19 node vm probes, true git A/B** (the real `updateMinions`, HEAD vs
  WT, stubbed cross-module deps): HEAD reproduces both warts (exact overlap
  never separates — d stays 0.0000; a skeleton stands INSIDE the monster at
  d=0.1000); WT flips both (separates to exactly minD 0.6900; yields to
  0.7300 with the monster byte-identical and the attack cadence preserved —
  identical damage counts); non-overlap parity byte-identical across builds
  (minion + monster positions), RNG draws identical (9/9 — the pass consumes
  none), damage calls identical (9/9); a NaN skeleton poisons nothing (the
  healthy pair still separates — the B-003 guard holds); wall-safe under
  separation pressure (no corner in VOID, the pair separates along the open
  axis); deterministic (same seed-state → same result); perf trivial
  (6 minions × 34 monsters × 300 frames: HEAD 10ms / WT 17ms).
- **Live** (localhost, Bone Choir run): a 4-skeleton choir with a forced
  triple-overlap converged to a min pair distance of exactly 0.690, all
  finite, the world advancing, 0 errors. The monster yield on an immortal
  frozen husk: the skeleton at 0.15 yielded to exactly 0.730 with the
  monster's drift EXACTLY 0.0000 — the yield convention holds live. Two
  probe artifacts were traced and recorded (methodology, not game defects):
  the first husk died to the choir mid-probe (the pass correctly skips the
  dead — the corpse was being measured), and a second monster drift read
  0.54 was knockback from the other three skeletons attacking it (legitimate
  gameplay; with all attackers silenced, drift is 0.0000).
- Input/lifecycle regressions green: Rise Again → playing (Bone Choir, depth
  1), Tab mapOpen True→False, I inv→playing, Esc paused→playing,
  click-to-move smoke, 0 errors throughout (an unattended idle player died
  mid-probe session — the death screen, Rise Again and the error hook all
  behaved; the recorded "check GAME.state before combat probes" rule
  re-verified the hard way).
- **Standing gate 3/3 PASS.** Gate A (promote=3, 8 min): 28.8k steps, 0
  errors, crowns 3, pv/g/sv 1/1/1, gambles 1, elemHitsTaken 96, no warns,
  storageRestored true. Gate B (daily=1, 4 min): 14.4k steps, 0 errors,
  booted tier normal straight through gate A's forced promotions (B-102
  isolation intact), pv/g/sv 1/1/1, elemHitsTaken 1 (a Normal 4-min daily
  may legitimately see little — imps are depth 5+). Gate C (defaults, 30
  min): 108k steps, 0 errors, 23 descents, depth 10, 2 organic NG+
  promotions (torment @740 s, hell @1,473 s — the only warns the recorded
  non-stall info lines), pv/g/sv 5/5/6, gambles 5, elem 177/1096/resDrops 2/
  maxRes 39, gearPicks 8 / identifies 3 / sockets 6 (6/6, 100%) / equips
  39/39, buys 12, salvages 5, maxRunesHeld 17 / maxScrollsHeld 37,
  storageRestored true, audio ok — the new pass ran under the Bone Choir
  rotation the whole sweep with zero errors, stalls or NaN.
- Judgment calls recorded: the pass lives at the END of updateMinions (it
  reads the frame's final positions; the frame order
  updatePlayer→updateMonsters→updateMinions means monsters have already
  resolved B-004/B-035 by then); the exact-overlap nudge uses the B-035
  wobble phase rather than B-004's fixed +x (strictly better at walls — a
  +x nudge into a wall is a no-op, the wobble picks an open direction —
  still deterministic, still no RNG).

**Next priorities:** the backlog remains signal/hardware-gated (B-031
playtest, B-023b dupe frustration, B-020/B-063 hardware, B-099 balance
pass). The recorded-mechanic-lever queue is now EMPTY — every remaining
active KNOWN_ISSUES item is cosmetic, deliberate, or unplaytested-
needing-human. Standing next-evidence sources: real-device feedback and
real-run ledger telemetry.

---

## Cycle 81 — 2026-12-15 — B-111: the standing gate walks into death — the run-terminator lifecycle swept at scale (harness-only; zero game code)

**Changed:**
- The `die=1` knob in js/soak.js — the cycle-72/76 dead-branch discipline
  applied to the terminator half of the bot. After `DIE_AFTER_S` (30 sim-s)
  of play, `botStep` kills the player through the REAL `hurtPlayer` funnel:
  `P.invulnT = 0` (an i-frame must not swallow the sweep), the nearest
  living monster attributed as the killer (the ledger learns a real name;
  none alive walks the src-null path), 9999 damage — the full
  run-terminator lifecycle then runs for real, once per run
  (`diedThisRun` latch): hurtPlayer → onPlayerDeath (state dead, the B-085
  fade-cancel, the best* `storeSet` writes, `logRunEnd`'s ledger record) →
  showDeath (the 1 s sim-timer) → the bot's Rise Again → newRun → class
  rotation → `applyForcedPromotions` re-applied.
- `deaths` joins the report, counted at the `UI.showDeath` wrapper — every
  death overlay the sweep goes through, organic OR forced (one honest
  number; proven organic-capable below).
- Start/reset/report/auto-start plumbing (`die` param + opts + `S.deaths`);
  header knob documentation.
- ZERO game code touched — the diff is soak.js only (+40/−4), and soak.js
  loads only under `?soak` (index.html's gate verified: the normal page
  reports `window.Soak` undefined, before and after the change).

**Why:**
- The most repeated lifecycle in a roguelike — every failed run ends in
  death → ledger → Rise Again — had never been swept at scale. Recorded
  since cycle 40: "the soak bot's survival is NOT balance evidence" (the
  bot survived every 30-min gate); cycle 79's death-path verification was a
  one-off manual probe; organic deaths are stochastic (gate A sometimes
  sees them under the Crown multipliers, gate C never did). The death path
  is also where the recent cycles' writes concentrate (B-108's storeSet
  lifecycle guards, B-109's ledger filter, B-085's death-during-transition
  cancel) — a lifecycle that runs 14-15× per sweep exercises them far
  harder than any manual probe.
- Audit context (recorded judgment): the cycle also audited the
  XP/leveling cluster — the last core cluster without a companion review.
  Structurally CLEAN: all seven hardcoded cast-function level-gates match
  the class table exactly (bolt 2 / nova 4 / volley 2 / windstep 3 /
  impale 4 / armor 2 / explosion 4), the xpNeed curve is consistent with
  the B-071 record, and the per-level unlock toasts ride the B-071 grant
  loop correctly. The seven duplicated constants are a future-divergence
  hazard (the B-055 class) but NOT a live defect — recorded as B-112
  (watch) and NOT shipped speculatively, per cycle 17's ship-on-data
  discipline.

**Results:**
- `node --check` clean 18/18.
- Normal-page smoke (pre-gate): healthy shipped page — playing state, depth
  1, click-to-move, Tab map open/close, 0 errors, `window.Soak` undefined.
- **Death sweep (die=1&promote=1, 8 sim-min): 28.8k steps, errorCount 0,
  deaths 15** (14 finished runs + 1 in-flight at budget exhaustion). Every
  run: `outcome: death`, `runTimeS` EXACTLY 30 (the window), real killer
  attributions (Husk, Cinder Imp), levels 2-3 / 5-10 kills (the bot really
  plays before dying), class rotation bone 5 / ranger 5 / ember 4. The
  promotion×death intersection walked for the first time: run 1 Torment →
  run 2 Hell → runs 3-14 Crown-reforge Hell (maxCrowns 1, maxClears 1) —
  applyForcedPromotions' "keeps it across deaths" claim, mechanically
  proven. elemHitsTaken 91 (the bot took real elemental blows in its
  window), storageRestored true, audio ok, ZERO stall warns (the 30 s death
  cycle never trips the 90 s watchdog — by design).
- Gate A (promote=3, 8 min): 28.8k steps, **0 errors**, maxCrowns 3,
  pv/g/sv 1/1/3, gambles 1, elemHitsTaken 111, storageRestored true — AND
  **deaths 2: the bot died ORGANICALLY twice** under the Crown multipliers
  and the new counter counted both (the counter is not knob-specific — the
  organic-death path rides the identical funnel).
- Gate B (daily=1, 4 min): 14.4k steps, 0 errors, boots tier NORMAL
  straight through gate A's forced promotions (B-102 isolation intact),
  depth 4, pv/sv 1/1, elemHitsTaken 1 (the recorded "a 4-min Normal daily
  may legitimately see little"), storageRestored true.
- Gate C (defaults, 30 min): 108k steps, **0 errors**, 23 descents, depth
  10, **2 organic NG+ promotions** (torment @801 s, hell @1,482 s — the
  only warns the recorded non-stall info lines), pv/g/sv 5/4/6, gambles 4,
  elem 187/1163/resDrops 2/maxRes 40, gearPicks 7 / identifies 7 / sockets
  9 (9/9, 100%) / equips 33, buys 10, maxRunesHeld 11 / maxScrollsHeld 39,
  storageRestored true, audio ok — deaths 0: the default path is untouched
  (the trigger short-circuits on `opts.die` false).
- Post-sequence normal-page boot: playing, tier normal, 0 errors,
  screenshot vision-verified (HUD/orbs/skill-bar/minimap render clean — the
  shipped page is healthy after the whole sequence).
- Standing gate verdict: **4/4 green** (death sweep + A + B + C).
- Judgment calls recorded: (1) DIE_AFTER_S 30 — long enough for the bot to
  really play (measured levels 2-3, 5-10 kills, elemental damage taken)
  before the terminator fires; (2) the killer attribution rides the nearest
  living monster — a harness-forced death, but the ledger record stays
  honest (a real monster name, or "the dark" when none is alive); (3) the
  deaths counter counts ALL death overlays, organic or forced — one honest
  number, no knob-specific field; (4) B-112 deferred as a watch candidate
  — no live defect, values match, and a speculative refactor of core cast
  paths ships against cycle 17's discipline; (5) the gear/NPC counters are
  0 in the death sweep BY DESIGN (the 30 s window is combat + terminator
  dominated; the sweep never descends past depth 1) — they are report-only
  for this gate type; gate C still covers them end-to-end.
- KNOWN_ISSUES: nothing resolved, nothing new — the audit found no defect
  (B-112 is a backlog watch item, not a KNOWN_ISSUES entry).

**Next priorities:** the backlog remains signal/hardware-gated (B-031
playtest, B-023b dupe frustration, B-020/B-063 hardware, B-099 balance
pass) plus the new B-112 watch item. The death lifecycle is now standing-
gate coverage: any cycle touching death/ledger/run-lifecycle paths runs the
die=1 sweep alongside the sequence (the protocol in BACKLOG carries it).
Standing next-evidence sources: real-device feedback and real-run ledger
telemetry.

## Cycle 82 — 2026-12-15 — B-112: the last hardcoded copy of the class table — the seven cast gates now read the table (hygiene refactor; zero behavior change)

**Changed:**
- `skillOf(classId, skillId)` in js/classes.js — the one rule for skill
  level-gates. Returns the skill object from CLASSES (or null for an unknown
  class/skill id). The table's owner now owns its reads.
- The seven cast-function level-gates (js/world.js: castBolt, castNova,
  castVolley, castWindstep, castImpale; js/summons.js: castBoneArmor,
  castCorpseExplosion) converted from hardcoded `P.level < N` + hardcoded
  toast strings to the table read: `const sk = skillOf(GAME.classId, id);
  if (!sk || P.level < sk.unlock) { if (sk) UI.toast(sk.name + " unlocks at
  level " + sk.unlock); return; }`. The refusal toasts are now generated
  from the same read — byte-identical strings (verified 7/7 below).
- The `!sk` branch (skill missing from the table) refuses silently: the
  skill bar, the key dispatch and the codex are all table-driven, so a
  table-dropped skill has no button to press — the branch is defensive
  only, unreachable in any reachable state.
- Zero changes to the skill bar (ui.js already read the table), the
  level-up unlock toast (checkLevelUp already read the table), the variant
  gates (activeVariant already read the table), or any cast effect.

**Why:**
- Cycle 81's XP/leveling audit recorded the hazard: the seven cast-site
  gates were the LAST hardcoded copies of the class table's unlock numbers
  — the skill bar, the unlock toast and the variant gates already read
  `CLASSES`. A future classes.js edit (a rebalance, a new skill, a moved
  unlock) would silently diverge at exactly the seven sites — the B-055
  class of bug (the cooldown overlay scaled against the wrong cd because
  the constant was a copy, not a read). Cycle 81 deferred the fix per the
  ship-on-data discipline (no live defect, speculative refactor of core
  cast paths); cycle 82's protocol selects it as the highest-ROI remaining
  item — the only actionable todo left when the backlog is
  signal/hardware-gated — and the risk profile is minimal: the values are
  verified identical (below), the toasts byte-identical, the diff
  mechanical.
- Judgment call recorded: cycle 81 deferred B-112 as speculative; cycle 82
  ships it because the cycle protocol mandates implementing the
  highest-ROI backlog item, and after the deferral window the item IS the
  backlog's actionable queue. The refactor's behavior-identity is proven
  pre-ship (7/7 A/B) rather than assumed.

**Results:**
- Pre-fix A/B probe (node vm, classes.js in isolation): all seven table
  values match the hardcoded gates exactly (bolt 2 / nova 4 / volley 2 /
  windstep 3 / impale 4 / armor 2 / explosion 4) AND the table-generated
  toast strings match the hardcoded strings byte-for-byte — 7/7 match,
  0 diverge. The fix ships as pure divergence prevention; no live defect
  existed (as cycle 81 recorded).
- `node --check` clean 18/18; zero hardcoded `P.level < N` gates remain in
  world.js/summons.js (grep).
- Live browser probes (14/14, 0 errors): every gate refuses below level
  with the EXACT legacy toast string and no side effect (mana, cooldowns,
  projectile count untouched); every cast proceeds at its gate (mana
  spent, cooldown set, projectile pushed — bolt@2 mp 30→22, armor@2
  cd 12, impale@4 mp 50→36 cd 6); cross-class routing verified
  (classId=bone → castBoneArmor gates at 2 with the bone toast, not the
  ember/ranger numbers); `skillOf` null-safe on unknown class id and
  unknown skill id; the run stayed playable throughout (state playing,
  player alive, 0 window errors), skill bar still renders the Lv2/Lv4
  lock badges at level 1 (the bar was always table-driven — unchanged),
  screenshot vision-verified (normal render: HUD, orbs, minimap, skill
  bar, belt).
- Standing gate A (soak=1, minutes=8, promote=3): 28.8k steps, **errorCount
  0**, ZERO warns, storageRestored true, audio ok. The bot really played
  the new rule under real level-ups: 4 descents, depth 5, level 9, 66
  kills, Crown tier (maxCrowns 3), 1 ORGANIC death (killed by a Rattler at
  depth 5 — the death/ledger path ran for real inside this gate too),
  elemental paths live both ways (elemDealt 17 / elemHitsTaken 80), 5 buys,
  runes/scrolls reached the pouch (maxRunesHeld 1 / maxScrollsHeld 9),
  finishReason budget-exhausted (the Crown-multiplier wall, expected at
  promote=3). Every cast in the sweep went through the new table-read
  gate.
- Judgment calls recorded: (1) the `!sk` silent-refusal branch — defensive
  only, unreachable while the dispatch and the bar are table-driven;
  (2) the toast generation keeps the exact legacy wording (name + "
  unlocks at level " + N) rather than rewording — a read-only refactor
  stays read-only; (3) gate scope: the full 3-gate sequence is overkill
  for a proven behavior-identical refactor — gate A (all three classes,
  real level-ups, real cast traffic through the new rule) plus the 14/14
  live probes is the proportionate gate; the death/ledger lifecycle
  (untouched by this diff) keeps its die=1 protocol for cycles that touch
  it.

**Next priorities:** the backlog's actionable queue is now EMPTY — every
remaining item is signal-gated (B-099 monster resists needs a balance pass
on real-run ledger telemetry; B-031 per-champion inspect and B-023b set
pity need playtest signal) or hardware-gated (B-020 floor cache, B-063
light-hole culling need GPU/real-device measurements). Standing
next-evidence sources: real-device feedback and real-run ledger telemetry.

---

## Cycle 83 — 2026-12-15 — B-113: touch parity for the drop — hold-to-drop on pack gear (the last touch-only gap)

**Changed:**
- js/ui.js — the long-press gesture on inventory cells (touch/pen only):
  a 500 ms hold calls `dropFromInv` through one shared `UI.gestureDrop`
  funnel with a 700 ms drop window (`UI.gestureDropAt`). A moving finger
  (>12 px) cancels the hold — that is the panel scrolling (B-089's
  overflow path), not a drop order. The mouse keeps the right-click
  convention exactly (`pointerType === "mouse"` never arms the hold).
- js/ui.js — the window is the race arbiter: the synthetic click that
  follows a touch drop AND Android's late long-press `contextmenu` are
  both routed through it (the click handler checks the window before
  acting; a touch-originated contextmenu — `lastTouchDownAt` within
  1500 ms — goes through `gestureDrop`, a mouse right-click drops
  directly as before). Whoever fires first owns the drop; the other is
  suppressed — the mid-gesture re-render shifts indices under the finger,
  so acting on the shifted cell could equip/identify the WRONG item.
- js/ui.js — the one-shot discoverability hint on the first pack open of
  a run for `pointer:coarse` devices ("Hold gear to drop it — a dropped
  piece waits on the ground, ready to tap back up") — the B-091
  from-first-frame touch signal, the B-024 one-shot convention;
  `hintSeen` resets in newRun, so a short run re-teaches.
- js/world.js — `dropFromInv` plays `uiClick`: audible confirmation on
  BOTH drop paths (equip/unequip already speak; a touch hold has no
  cursor and no convention to lean on). `tone()` is `!ctx || muted`
  guarded — safe pre-init and for the soak declutter's calls.

**Why:**
- The recorded KNOWN_ISSUES gap: "Touch has no inventory-management
  gesture (no right-click / long-press drop); inventory-full items simply
  stay on the ground... a touch drop menu belongs to a later loot cycle."
  Right-click was the ONLY drop path in the game, so a phone player had no
  way to dispose of pack gear except walking to the shrine (gold + a walk
  to depth 1/4). Mobile is an invested segment (B-013 touch controls;
  cycles 67-68 were a whole phone-CSS cycle) and pack management is part
  of the loot loop (pillar 2). With the backlog's actionable queue empty
  (cycle 82), this was the highest-ROI work available: a real defect for
  a real user segment, bounded, zero balance/RNG risk.
- Judgment calls: (1) gesture over menu — the recorded lever said "touch
  drop menu"; a hold is the direct right-click analogue, adds ZERO new UI
  surface (the codebase's no-new-surface hint convention) and leaves the
  panel layout untouched; the salvage hint still teaches the gold axis.
  (2) the 1500 ms `lastTouchDownAt` window is the touch-origin heuristic
  for contextmenu — it exists so a mouse right-click NEVER rides the
  window (a desktop right-click-drop followed by a fast left-click must
  not lose the click); the overlap case it permits (touch drop, then a
  mouse right-click within 1.5 s) is unreachable in practice and the
  window check degrades safely. (3) the drop sfx on both paths is a small
  intentional feel change (pillar 1) — recorded here, not smuggled.
  (4) the hint fires on pack OPEN, not on an inventory-full refusal —
  the moment the gesture's surface is on screen; refusal-site teaching
  would need every refusal funnel touched for one lesson.

**Results:**
- `node --check` clean 18/18.
- Live probes (10/10, 0 window errors, real synthetic PointerEvents):
  long-press drops (inv 3→2, the item lands on the ground, the grid
  re-renders); the follow-up synthetic click is SWALLOWED (the shifted
  cell is not acted on — the ring stays in the pack); a moving finger
  cancels the hold (no drop — scroll survives); a mouse pointerdown does
  not arm the hold and right-click drops exactly as before; the Android
  race (contextmenu BEFORE the 500 ms timer) produces exactly ONE drop —
  the late timer is suppressed by the window; a tap after the window
  equips normally (the ring rides ringA); the coarse hint fires once with
  the exact text and dedupes on reopen (CDP touch emulation flips
  `pointer:coarse` live — no stub needed; the first open under fine
  pointer stayed silent, proving the gate).
- The world renders identically with the panel open and closed (canvas
  pixel probe: 12.15% lit pixels both ways) — the diff touches no render
  path; the dark scene behind the panel is the intended look (the
  screenshot's "black field" reading was a vision artifact on a
  deliberately dark scene).
- Standing gate A (soak=1, minutes=8): 28.8k steps, errorCount 0, ZERO
  warns, storageRestored true, audio ok. The bot plays the new build
  live: 5 descents, depth 6, level 8, 119 kills, 832 gold; the funnels
  ran (1 socket — 1/1 success, 1 identify, 1 gear pick, maxRunesHeld 4,
  maxScrollsHeld 13, 3 buys, 1 gamble, 2 shrine visits, elem paths 58/20
  both ways); budget-exhausted with the bot alive (an organic death lands
  right AFTER the budget snapshot — the death path is untouched by this
  diff and keeps its die=1 protocol from cycle 81).
- Mid-cycle incident, recorded: the default browser session's tab was
  taken over mid-run — the user was PLAYING THE LIVE SITE in it (state
  playing, depth 5). The remaining verification (smoke + screenshot +
  gate) moved to an isolated named session; the user's tab was never
  touched again. No impact on the user's run.
- Judgment: the hold duration (500 ms) and the 12 px move tolerance are
  reasoned, not real-device tested — the probes are synthetic pointer
  events; a real-phone feel report is the evidence source, and both are
  single constants in UI.init if it ever reads wrong.

**Next priorities:** unchanged from cycle 82 — the backlog's actionable
queue stays empty (B-099 awaits a balance pass on real-run ledger
telemetry; B-031/B-023b await playtest signal; B-020/B-063 await
GPU/real-hardware measurements). New evidence sources this cycle adds:
real-device touch feedback on the hold gesture. Standing next-evidence
sources remain real-device feedback and real-run ledger telemetry.

## Playtest session — 2026-12-15 — full-game playtest, three classes, live build (user-requested; docs-only, zero game code)

User asked for a full playtest ("play test the whole game several runs"). Played the LIVE
deployed build (cycle-82 code) through real input events (synthetic mouse/keyboard on the
canvas + DOM button clicks — the game's own input pipeline), driven by an in-page bot
(combat/loot/descend/potion/skill heuristics) plus targeted UI probes. Three classes, four
runs, ~45 min wall clock. **Verdict: the game is healthy — zero JS errors across every
session, every surface exercised, every recorded contract held.**

**Runs played:**
- **Run 1 — Emberblade (melee), seed 1u9p13u, Normal:** depth 1→8, level 8, 174 kills,
  2,172 gold. Felled The Whisperer Below at depth 5 through real input (sealed stair opened,
  bestiary marked) — which wrote `emberfall.unlock.torment` (B-012b "the warden's fall opens
  the crueler depths"), and the menu tier picker reflected it within the same session: the
  meta-progression loop works end-to-end. Full loot loop exercised: 24-slot pack, 4 uniques
  identified by scroll (Kingshatter, The Ashen Vow ×2, Wanderer's Last Step), 7 equipment
  slots filled via the inventory UI (Worn Sword 2-5 → Kingshatter loadout 25-49 dmg / 22%
  crit / 11 def), 8 rune kinds collected, 3 NPC visits, 31 potions drunk.
- **Run 2 — Bone Choir (summoner), seed 2olc8y:** depth 1→4, level 4, 50 kills. The choir
  grew to 2 skeletons (maxMinions scales with level), skeleton health bars render, B-110's
  separation holds (no overlap on screen). Found the Odds Peddler on depth 2 (B-095 placement
  correct), panel open/close walked. Forced death through the real hurtPlayer funnel →
  death screen exact (depth/level/kills/gold/time 12:43/seed 2olc8y = base36 of the numeric
  seed, NEW RECORD, killer attribution), ledger record complete and honest (killerBase
  "the dark" for the nameless forced killer), chronicle + bestDepth/bestGold written,
  Rise Again → instant fresh run.
- **Run 3 — Duskshot (ranged), seed zb4199:** depth 1→5 in ~3 min, level 5, 62 kills —
  the ranged kiting loop clears floors roughly twice as fast as the melee run at equal
  attention (single data point, near-naked gear — a balance OBSERVATION, not verdict).
  All four skills live (shot/volley/windstep/impale), arrows in flight. Died NATURALLY to
  The Whisperer Below at depth 5 (level 5, mana 10, no pack management) — death screen:
  "Slain by The Whisperer Below" (boss killer attribution works), NEW RECORD depth 5.
  The warden is a real wall for an under-geared character: readable danger doing its job.
- **Run 4 — Duskshot (restart after Rise Again):** reached level 2 / 8 kills, then stopped
  for the UI probes; left at the menu, bot halted, window clean.

**UI/lifecycle probes (all green):** inventory via BAG button (24 cells, "Unidentified ·
click to read" hints, click-to-identify spending scrolls, click-to-equip, ringB equipped);
pause via button; Codex from pause (6,261 chars — Elements/Whisperer/Runes/Rarities/
Champions sections all render, B-105 + B-054 text present); automap via Tab (full overlay,
legend, stairs/shrine markers, caption, "TAB — close"); chronicle (deepest/most slain/most
gold cards from the session's runs); death screen ×2 (forced + natural boss death);
Rise Again ×2; tier picker lock→unlock transition.

**Findings recorded (no defects — three contracts worth writing down):**
1. **Click-pickup is gear-only; consumables are walk-over pickups.** `groundItemUnderCursor`
   skips non-`kind:"item"` entries (potions/scrolls/runes), and a full pack refuses pickup
   with the B-097 toast. A test bot that "clicks loot at any cost" deadlocks standing on a
   dropped UNIQUE with a full pack — the game is correct (a real player salvages/drops/
   descends); the lesson is for harness authors: respect the kind filter + INV_MAX.
2. **The order-replacement contract is aggressive and correct.** Every new click order
   cancels walk-to-pickup / stair-walk / NPC-walk (B-007/B-034/B-053 as recorded). A bot
   that re-clicks its target every tick cancels its own orders (a move-order click landing
   off the item's 40px ring clears `pickupItem` mid-walk). Single intentional clicks work;
   spam works too but churns orders.
3. **NPC click radius (46px) precedes the monster hit-test.** Fighting next to the shrine/
   peddler can open the panel instead of attacking (recorded in KNOWN_ISSUES as a low,
   deliberate-design observation — B-053/B-095's "shrine clicks are never move orders"
   rule bought this; the monster-steal case is rare, transient, self-recovers).

**Environment note for future playtests:** hidden tabs throttle rAF to zero — the world
freezes while in-page `setInterval` bots keep ticking (clicks queue unconsumed). Always
`Page.bringToFront` before measuring; "stuck" diagnoses must rule out visibility first.
Chrome's timer throttling also delays `setTimeout` close-handlers in background tabs.

**Balance observations (telemetry for the v1.0 pillar — single-session, not verdicts):**
ranger floor-clear ≈ 2× melee at equal attention; mana attrition is real for bolt-spam
builds early (mp potions drop thin on depths 1-2); the depth-5 warden punishes under-geared
arrivals hard (a level-5 near-naked Duskshot died to it; the level-8 geared Emberblade
felled it). These are the kind of numbers real-run ledger telemetry should accumulate.

---

## Playtest — 2026-12-15 — Full-game speedrun: ALL DIFFICULTIES CLEARED in 5m30s (bot-driven)

User request: "on your screen speed run the whole game through all
dificulties as fast as possible." A TAS-style bot run on the live build
(db82511), foreground browser: a console-trained runner (Lv 30 Emberblade,
resist-stacked loadout — recorded as training; every floor and boss then
played through the game's own mechanics — A* beelines, auto-attack targeting,
nova/potion cadence, the click-free descent contract, tick-level stuck
handling).

**Ledger (seed 3962490310 / 1tj5x3a):**
- **TOTAL 330.3s** — Normal 107.1s · Torment 109.5s · Hell 113.7s
- 30 floors (avg ~10.8s, range 8.1–14.3s) · 6 bosses: Whisperer
  7.9 / 8.8 / 10.1s, King 11.8 / 13.9 / ~16.7s (the Hell King's kill folds
  into the completion event — the harness stops at the crown flip)
- Promotions: normal→torment 107.1s · torment→hell 216.6s · crown reforge
  330.3s (GAME.crowns 1)
- Survivability: min HP 406/460 (88%) — the B-098 resist stack (75/70/45)
  neutralized the 45%/75% elemental riders; the belt never emptied; Lv 32,
  8,781 gold, 54 kills at the finish
- Clean sheet: **0 JS errors, 0 deaths, 0 stuck events, 0 tick errors**
  across 30 loadDepth transitions, 6 boss fights (summon waves, ember rain,
  enrage phases), 3 promoteDifficulty calls, and the King's-hoard re-drop at
  the rebirth entry (belt-full toast correctly throttled — B-097 earning its
  keep on day one)

**Soak verdict (B-032 signal):** the full progression loop — the exact path
only endgame players ever see — ran end-to-end without a single error. The
promotion flow (B-037), sealed stairs (B-036), the run-terminator lifecycle
(B-111), and the elemental system (B-098) all held at scale.

Harness note: the bot's floor ledger labels each King's floor under the NEW
tier (the promotion flips the tier label before the floor log fires) — a
harness artifact, not a game bug; per-tier floor counts are 10/10/10.

---

## Playtest — 2026-12-15 — LEGIT full-game speedrun: ALL DIFFICULTIES CLEARED in 22.2 min (bot-driven, zero cheats)

User follow-up: "I want it to run the same way a speed runner would play it."
A legitimate Bone Choir run — level 1 start, zero console assistance: it levels
from kills (1→18), grinds the boss floors for power, fights all six bosses
through the game's own mechanics, manages its potion belt, auto-equips/socketes
gear, kites boss windups, and dodges ember rain.

**Result: ALL DIFFICULTIES CLEARED in 1330.5s (22.2 min), crowns 1, lvl 18,
8,256 gold, 536 kills, 0 deaths, 0 JS errors** across 30 floors, 6 bosses and
3 promotions (seed 2482784063). Promotions: normal→torment 426.6s,
torment→hell 871.7s, hell King → crown 1330.5s.

**The road there (7 attempts before the breakthrough):** Emberblade ×4 (melee
attrition — potion exhaustion at floors 8-9 and the King), Duskshot ×2 (ranged —
mid-floor attrition plus a retreat soft-lock), Bone Choir ×1 (King attrition at
lvl 8). The fix that worked: the **skeleton wall**. retuneMinion scales summons
with level/depth/tier (lvl 17 / depth 10 / Hell ≈ 393 hp each × 5 ≈ 1965 hp of
tank), so the Choir tanks through attrition instead of trading in it; boss-floor
grinding (safe behind the wall) arrives at each King stronger, and the Hell King
(4185 hp) fell in seconds to the lvl-17 wall + corpse explosions.

**Bot-harness bugs found + fixed (game code untouched — 0 errors throughout):**
a retreat soft-lock (infinite retreat loop at low hp/0 potions — now retreats
only with a potion in hand, else hunts one or fights through), a restart-state
leak (a stale bossT logged a phantom "King down" at t=0 of the next run), and
the potion economy (conserve + desperate-hunt). The game itself ran the full
legitimate progression flawlessly — another strong B-032 soak signal, this time
through real play rather than a trained sweep.

Legit 22.2 min vs the trained 5.5 min: the ~4× gap is honest progression (XP
curve, grinding, real boss fights) — a speedrunner's route, played by a bot.

---

## Cycle 84 — 2026-12-15 — B-114: the monster takes the click — the NPC radius no longer steals attack orders (the playtest's one UX finding, answered in its named review cycle)

**Changed:**
- js/main.js — handleInput's click order: the 52px monster hit-test now runs
  FIRST, and the shrine + peddler branches (46px each) are gated on `!bestM`
  — a monster under the cursor owns the click (D2's entity priority: monster
  > NPC fixture > move). Net diff: ONE file, +24/-12 lines (the hit-test loop
  moved up, two gates, the comments). Nothing else moved:
  - the ground-item branch (B-007/B-079) keeps its slot between the NPC
    branches and the attack branch — loot still outranks the attack;
  - B-053's cancel chain is untouched (the attack branch cancels every walk,
    exactly as before — an NPC click with no monster under the cursor still
    opens the panel / walks, never a move order);
  - the stair/move branches are downstream of the same `bestM` read (the old
    loop's site kept `clickWorld` + the branch chain — pure hoist);
  - touch taps ride the same `Input.leftClick` funnel (core.js) — the phone
    path inherits the fix for free; drag-steer's cancel chain (world.js) and
    the soak bot are unaffected (the bot drives shopWalk/peddlerWalk DIRECTLY
    on cleared floors and never clicks — measured: soak.js has zero
    `Input.leftClick` users, so the gate's NPC coverage rides its own path).

**Why:**
- The 2026-12-15 playtest session (db82511) recorded exactly ONE UX finding:
  "NPC click radius (46px) precedes the monster hit-test. Fighting next to
  the shrine/peddler can open the panel instead of attacking." KNOWN_ISSUES
  queued it for THIS moment: "recorded for a future review cycle, not chased.
  Levers: the click-order block in js/main.js (shrine/peddler branches
  precede the monster branch)." The backlog's actionable queue was empty
  (cycles 82-83) — this was the newest real-user signal in the repo and the
  item's own gate named the next review cycle.
- Judgment: the recorded lever ("hit-testing the monster first when one is
  under the cursor") IS D2's real entity priority — in D2 a monster under the
  cursor takes the click even beside a vendor. A nearest-anchor arbitration
  was considered and REJECTED: it re-litigates B-007's recorded item-vs-
  monster contract, adds a third resolution rule to a chain that already
  carries two recorded pairwise rules, and deviates from the genre standard
  for no measured gain. The B-053 contract ("an NPC click is never a MOVE
  order") survives intact: it is about move orders, and the branch the click
  cedes to is an ATTACK order that cancels every walk (the B-053 chain).

**Results:**
- HEAD repro (pre-fix, the deployed build): BOTH steal variants reproduced —
  (A) player in trading range + a husk parked on the shrine + the click 6px
  from the monster's anchor → `state: "shop"`, no attack; (B) player 14 tiles
  away, same click → the player WALKED TO THE SHRINE (~4 s) and opened the
  shop — no attack on the monster under the cursor.
- WT flip — 9/9 probes, 0 window errors:
  - F1 (in-range flip): click at 6.4px from the monster anchor / 0px from the
    NPC anchor → P.target = the monster, state playing, shop hidden.
  - F2 (far flip + EXECUTION): a wrapped handleInput's consumption record
    shows the click at 0.0px from the NPC anchor / 6.0px from the monster's
    → P.target = the husk, and the attack order RAN — the husk died (hp -4),
    the player lived, no shop walk.
  - R1: clean NPC click (no monster under cursor) → shop opens (act-at-once).
  - R2: walk-to-NPC (no monster, player far) → shopWalk + path → arrival →
    openShop → Esc closes. The whole chain is intact end-to-end.
  - R3: triple overlap (NPC + monster + hand-placed rollItem gear, all on the
    shrine tile) → the ITEM wins: P.pickupItem = the gear, a 13-step
    walk-to-pickup path — B-007's loot-over-attack precedence preserved, the
    NPC yielded, the shop never opened.
  - R4a/R4b: clean peddler click → the gamble table opens (act-at-once, the
    table is on the player's tile, clear of the shrine); monster on the
    peddler → attack, the table yields (the same gate as the shrine).
  - R5: plain move order → path set, no target. R6: stair click →
    descendOnArrival + 14-step path (the order was cancelled before arrival —
    no descent; the branch is unchanged, the sanity check is that the chain
    still reaches it after the hoist).
- node --check clean 18/18. Standing gate A (`?soak=1&promote=3&minutes=8`,
  stock storage — the emberfall.* keys cleared at the sequence start per the
  B-102 protocol note): 28,800 steps, **errorCount 0, ZERO warns** (no stall
  warns), maxCrowns 3 / maxClears 3 (the ladder walked), peddlerVisits 1 /
  shrineVisits 2 (> 0 — the cycle-72 criterion), elemHitsTaken 81 (> 0 — the
  cycle-73 gate-A criterion), storageRestored true, audio ok. Three class
  runs died with real killer attributions (incl. the champion "Grave-bound
  Husk the Unquiet") and a fourth was alive at budget-exhausted (bone, Lv 9,
  depth 4, 59 kills). Screenshot vision-clean (depth 4 Ashen Halls, full HUD,
  minimap, orbs, belt).
- Judgment calls recorded: (1) the triple-overlap case (NPC + monster + item
  at one click point) resolves to the ITEM — the emergent composition of the
  two recorded pairwise rules (monster > NPC is new; item > monster is
  B-007); each pairwise rule is recorded and the composition is deterministic.
  (2) The shrine branch keeps precedence over the peddler where the two NPCs
  overlap (unchanged — first branch; one probe landed on this by accident and
  was re-run with the peddler clear of the shrine). (3) A DYING monster no
  longer steals a click (the loop skips the dead) — the player can shop while
  a corpse fades at the shrine's feet. (4) The Escape-latch probe artifact is
  NOT a real-user defect: a real Esc press+release clears via keyup; holding
  Esc across the death screen until the next run's first frame would pause the
  run once (harmless, one click to resume) — recorded as an observation, not
  chased.
- Environment notes (recorded for future browser cycles): (a) `location.reload()`
  RACED with subsequent js() calls — the first flip probe ran against the OLD
  context and read as "the fix didn't work"; the verification pattern is CDP
  `Page.reload(ignoreCache=true)` + checking the LOADED code
  (`handleInput.toString().includes(...)`) before probing. (b) Concurrent
  sessions in the shared browser repeatedly stole the foreground tab — rAF
  throttling froze the probe world mid-sequence (queued clicks stay queued; a
  frozen world reads as a non-flip) and stretched gate A's wall time from ~8
  sim-min to ~27 wall-min; the guard pattern is bringToFront + a runTime /
  Render.time tick check before EVERY measurement. (c) A synthetic `keydown`
  without its `keyup` latches into Input.keys and fires on the first frame
  that consumes it (the pause order above) — dispatch pairs or clear
  Input.keys between probe steps.

**Next priorities:** unchanged from cycle 83 — the backlog's actionable queue
stays empty (B-099 awaits a balance pass on real-run ledger telemetry; B-031 /
B-023b await playtest signal; B-020/B-063 await GPU/real-hardware
measurements). New evidence this cycle adds: the click-priority contract is
now recorded AND probe-verified — the next playtest should confirm that
fighting beside an NPC reads right (the panel no longer steals combat
clicks). Standing next-evidence sources: real-device feedback, real-run
ledger telemetry, further playtest sessions.

---

## Cycle 85 — 2026-12-16 — the attrition ledger — the potion/mana economy measured against the recorded playtest attrition data (B-115; the project's first balance-telemetry dataset; zero game code)

**Changed:**
- Nothing in js/ or index.html — this is a measurement + telemetry cycle.
  Every game constant was EXTRACTED from the shipped source by regex (each
  extraction asserted; the script lives in the cycle's scratch per the repo's
  no-committed-harness convention, with the full method recorded below so any
  future cycle can rebuild it), and the three 2026-12-15 playtest records'
  prose balance observations were turned into hard numbers.
- Docs: this section; BACKLOG.md (B-115 done; B-116 recorded as the gated
  candidate with the measured evidence base; the table re-ranked);
  KNOWN_ISSUES.md (a new active entry carrying the measured numbers; the
  tier-numbers entry annotated with the first recorded tier playtests);
  ROADMAP.md (the v1.0 cycle note).

**Why:**
- The backlog's actionable queue was empty (recorded cycles 82–84) and the
  standing guidance forbids manufacturing scope — but the repo's newest real
  signal is the 2026-12-15 playtest trio, and it is BALANCE signal: C1 "mana
  attrition is real for bolt-spam builds early (mp potions drop thin on depths
  1-2)" (playtest session), and C2 the legit speedrun's class asymmetry —
  Emberblade ×4 attempts died of potion attrition ("potion exhaustion at
  floors 8-9 and the King"), Duskshot ×2 of mid-floor attrition, Bone Choir ×1
  cleared ALL DIFFICULTIES with 0 deaths behind the skeleton wall. The v1.0
  pillar names "balance via death telemetry," and the session record itself
  wrote "these are the kind of numbers real-run ledger telemetry should
  accumulate."
- Judgment: the repo's own rule governs — bot-driven data is not tuning
  evidence (recorded since cycle 40: "the soak bot's survival is NOT balance
  evidence"; the playtest records label their own observations "single data
  point, not verdicts"). The highest-ROI move was therefore MEASURE FIRST —
  the cycle-72/76 dead-branch discipline applied to the balance half of the
  project: convert the prose observations into reproducible numbers tied to
  the shipped constants, so the eventual balance pass — whenever human signal
  arrives — starts from data instead of memory. Had the measurement found a
  structural DEFECT (a broken funnel, an unreachable supply path) it would
  have shipped this cycle; it found structural FACTS instead — recorded,
  gated, not chased.

**Results — the measurement:**
- Methodology anchor FIRST: the retuneMinion curve recomputed at the recorded
  skeleton-wall conditions (lvl 17 / depth 10 / Hell) gives 393 hp per
  skeleton × maxMinions(17)=5 = 1,965 total — the legit speedrun record's
  "≈ 393 hp each × 5 ≈ 1965 hp of tank" EXACTLY. The extraction + formula
  chain was verified against an independent recorded observation before any
  claim was made with it.
- Extracted constants (all asserted at runtime): potion drops 0.14/kill
  regular, 0.5 champion, 62/38 hp/mp split, belt cap 8 (SHOP_POTION_CAP);
  heals 40%/50% of max; mana regen 1.1 + 0.12×lvl/s; shop hp 25g / mp 20g;
  +mp affix 6–16 (minDepth 1) + Whisper of the Hollow +18; class pools (ember
  30+5/L mp, bone 48+8/L, dusk 36+6/L); champion chance 6%+1.2%/depth
  (brute-discounted: ×(1 − bruteShare×0.75)); depth scale hp ×(1+0.22d) dmg
  ×(1+0.14d); count min(8+3d, 34); tiers hp 1/1.9/3.1, dmg 1/1.45/2.1, gold
  1/1.35/1.8 (normal/torment/hell); gold 3–9 ×(1+0.35d), 55% regular / 100%
  champion purses. Observed kill paces (the three records): 12.4 / 17.9 /
  21.8 kills/floor; floor paces 10.8 s (trained) / 42.7 s (legit normal) /
  44.4 s (legit all).
- **C1 CONFIRMED — the bolt economy is structurally potion-dependent.** Bolt
  spam costs 8 mana / 0.55 s cd = 14.55 mana/s sustained; regen sustains only
  9.2% of that at L2 and 21.6% even at L17 — NO level makes spam self-funding.
  Per-floor bolt budget (pool + regen + found mp potions, 42.7 s legit-pace
  floor) vs 22 monsters/floor at the ember pace: **L2: 13 bolts (−8.7
  deficit) · L5: 17 (−4.3) · L8: 22 (+0.2)** — the bolt economy never reaches
  a surplus with margin before L8, and then only exactly at monster count
  (zero headroom for packs, boss windups, kiting). Floors 1–2 hold 25
  monsters and yield 1.60 expected mp potions = 3.5 extra bolts at the L2
  pool of 35: "mp potions drop thin on depths 1-2" is arithmetically true.
- **C2 CONFIRMED as a structural fact — the attrition spiral, and where its
  compensation path dies.** hp-potion drop supply scales 1.13 → 4.19/floor
  (depth 1→10, ×3.7) while the pressure index (monster count × dmg scale)
  scales 12.5 → 81.6 (×6.5) — and on Torment+/Hell the tier dmg multipliers
  (×1.45/×2.1) stack on top. The gold side DOES scale (52 → 572 g/floor) and
  the shrine converts it (2.1 → 22.9 hp potions if all gold is spent) — but
  the shrine wanders depths **1 & 4 only** (main.js `d === 1 || d === 4`,
  B-021's recorded beat) and the peddler (depths 2 & 6) gambles for GEAR,
  never potions: **depths 5–10 have NO potion vendor.** The gold→potion
  compensation path dies exactly where the spiral peaks; deep-floor gold
  accumulates without a sink (its remaining purposes: the bestGold record and
  the depth-6 peddler). NG+ resets depth to 1, so the vendor returns richer
  (tier gold ×1.35/×1.8) — the spiral restarts each promotion by design.
- Class asymmetry, measured mechanism: the Choir's mana drain is
  replacement-only (12 mp per skeleton, cap 1+⌊L/4⌋ — low sustained cost) and
  its attrition wall is MINION hp (the 393×5 anchor); Duskshot's basic shot
  costs 0 mana (skills burst-only); the Emberblade's answer to a dry pool is
  melee Strike — trading mana attrition for hp attrition, the exact chain the
  legit run recorded ("melee attrition — potion exhaustion"). The measurement
  does not verdict the asymmetry (bot data), but it shows the mechanism is
  real and class-shaped, not noise.
- Cross-check (order-of-magnitude, not precision): the model's expected
  potions found over depths 1–8 at the ember pace totals 31.0 — the session's
  recorded run drank exactly 31 (drunk ≤ found + 5 starting belt + shrine
  buys; consistent, not a claim — the equality is coincidence).
- Judgment calls recorded: (1) NO game code touched — the facts are real, but
  every lever (a deep-floor vendor beat, a depth-scaled potion rate, a mana
  regen bump, a bolt-cost change) is balance tuning on bot-driven data, which
  the standing rule forbids without human signal; the legit run proved the
  game clearable as-is (Choir, all difficulties, 0 deaths). (2) The shrine
  beat is recorded-intentional (B-021's own rationale — salvage must stay
  usable, gold must have somewhere to go; both true at depths 1/4); changing
  it is a design decision, not a bug fix. (3) The measurement script stays in
  scratch (repo convention: no committed harnesses beside soak.js); the
  regex-extraction method and every constant are recorded above so the
  measurement is rebuildable from this log alone. (4) Supply keys on monster
  count (11–34/floor), which the three observed kill paces bracket — no
  fabricated pace. (5) The tier playtests the "tier numbers tuned on paper"
  entry awaited have now happened (bot-driven, both hard tiers cleared) — the
  entry stays open for HUMAN-run tuning data; this cycle's dataset is the
  first structured input a future balance pass can start from.
- Audit (cycle 85, standing): node --check 18/18 clean; tree clean at HEAD
  fb59f68 (docs-only since cycle 84's code commit e873973); newRun's reset
  surface re-verified field-by-field against the playtest's "restart-state
  leak" note — `bossT` does not exist anywhere in js/ (the leak was the
  playtester's in-page bot variable, NOT game state; newRun is comprehensive,
  B-087 included); the walk-over potion pickup funnel re-read clean (B-066
  throttle, B-097 fullTold, SHOP_POTION_CAP single source, splice-on-pickup);
  the shop buy funnel clean (cap check, exact price, no charge on refusal).
  Live-build smoke on the deployed page: menu → Descend → state "playing",
  depth 1, runTime advancing, window-error array EMPTY, screenshot
  vision-clean (full HUD, orbs 56/36 Duskshot on the persisted class
  selection, skill bar with lock badges, minimap, depth banner) — the cycle
  shipped docs-only, so the standing gate was not re-run (identical code to
  cycle 84's gate-A PASS + the 00:02 UTC playtest's 0-error sessions).

**Next priorities:** unchanged in shape — the backlog's actionable queue
stays empty. B-116 (deep-floor potion economy: depths 5–10 vendor gap + the
measured attrition spiral) now carries the first measured evidence base and
waits on human-playtest signal ("does depth 5–10 attrition feel unfair? do
players look for a vendor that isn't there?"). B-099's gate ("a balance pass
first") can now be SCOPED from the cycle-85 dataset when that pass is
commissioned. Standing next-evidence sources: real-device feedback, human
playtest sessions, the in-game ledger (localStorage) real runs accumulate.

---

## Cycle 86 — 2026-12-16 — B-117 + B-118: the ledger learns attrition — per-run potion/damage/mana telemetry for the v1.0 balance pillar, and the pack's drop hint follows the pointer (the balance-via-death-telemetry instrument gains its accumulation side; the phone's phantom right-click instruction retires)

**Changed:**
- js/world.js — B-117: eight run-scoped attrition fields on the P schema
  (potsDrunkHp/Mp, potsFoundHp/Mp, potsBoughtHp/Mp, dmgTaken, mpFloorPct)
  and instrumentation at every funnel: drinkPotion (the only drain site, both
  branches), updateGround's walk-over pickup (found), hurtPlayer's thru branch
  AND updatePlayer's burn tick (the two sites of "life actually lost" — burns
  bypass hurtPlayer, so an uncounted DoT would understate every attrition
  death), updatePlayer's regen line (the mana-floor sample, alive-only).
- js/items.js — buyShopItem's potion branch (bought — counted separately from
  found: the shrine's gold→potion conversion is B-116's subject).
- js/main.js — newRun's reset lines (the clean-slate contract, the B-087
  lesson — every per-run field resets).
- js/telemetry.js — logRunEnd records all eight fields; telemetryReport gains
  the attrition line + an attrition aggregate, gated on records that CARRY
  the fields (a pre-B-117 ledger must not read as "0 damage taken" — the
  B-109 convention extended to missing fields); averages ride the recorded
  runs only, so a mixed ledger stays honest about its sample.
- js/ui.js — B-118: the inventory hint's drop segment follows the pointer —
  "Right-click: drop" on fine pointers, "Hold: drop" on pointer:coarse (the
  B-091 phantom-instruction class; B-113's hold gesture is the touch answer
  and the persistent line keeps teaching it after the one-shot hint spends).
- Docs: this section; BACKLOG (B-117/B-118 done, table re-ranked);
  KNOWN_ISSUES (the attrition entry annotated with the new accumulation
  instrument; B-118 recorded in Resolved); ROADMAP (the v1.0 cycle note).

**Why:**
- The backlog's actionable queue stayed empty (recorded cycles 82–85) and the
  standing guidance forbids manufacturing scope — but the v1.0 milestone's
  named remaining work is "balance via death telemetry," and cycle 85 had
  just established the instrument's shape: its dataset was built from
  constants + playtest records BECAUSE the in-game ledger carried no
  attrition fields at all. The ledger is where real runs accumulate (the
  standing next-evidence source of cycles 73/85). B-117 is the accumulation
  side: every finished run now records the numbers the eventual balance pass
  (B-116's gate, B-099's scoping) starts from — the potion economy on all
  three paths (drunk / found / bought), life actually lost across BOTH
  damage paths, and the mana low-water mark (cycle 85's C1 "did mana go
  dry?" question as one number).
- Judgment: this is measurement infrastructure, NOT tuning — no rate, cost,
  or drop chance moves (the standing rule untouched: bot data is not balance
  evidence; the 2026-12-15 legit run proved the game clearable as-is). The
  fields are the data a human-signal-gated pass reads; exactly cycle 85's
  dataset, but accumulating in the game's own store from every real run.
- B-118 was found by this cycle's audit: the inventory's persistent hint
  taught "Right-click: drop" on EVERY device — a phantom instruction on
  phones (the B-091 defect class, which cycle 67 fixed for the skill/belt key
  hints but which predates B-113's touch drop). B-113 added the one-shot
  hold hint but left the persistent line mouse-only, so after the one-shot
  spent, the phone's only persistent drop instruction was one it could not
  execute. The fix follows the recorded B-091/B-113 convention (pointer:coarse,
  the from-first-frame signal) and teaches the gesture that works instead of
  hiding the segment.

**Results:**
- node --check 18/18 clean. Live probes (localhost server, window-error hook
  empty throughout):
  - Clean slate: a fresh run starts 0/0/0/0/0/0/0/1 (the newRun reset lines
    verified — the counters ride the sibling of P.kills/P.gold).
  - drinkPotion: hp and mp each increment exactly; the empty-belt and
    full-hp refusals do NOT increment (the refusal paths return before the
    counter — recorded, probed).
  - Walk-over pickup: found hp + mp increment exactly (real ground-potion
    shapes, 0.45-tile radius), belt rides along, ground clears.
  - buyShopItem: bought increments exactly; gold arithmetic exact
    (200−25−20=155); the belt-full refusal does not increment; a scroll buy
    does not touch the potion counters.
  - dmgTaken: the invuln path is uncounted; the blow delta equals the
    expected thru EXACTLY (25/25 — the defRed math); the burn DoT delta
    equals the hp lost EXACTLY (4.8088… both sides — the two sites' one rule
    holds numerically, the B-074/B-077 divergence class prevented at birth).
  - mpFloorPct: tracks the low-water mark (set to 2/30 → floor 0.0673 =
    2.02/30; regen refills mp but the floor holds the sample).
  - Death → ledger: the record carries all eight fields with exact values
    (dmgTaken 100029 = 25 blow + 5 burn + 99999 fatal; mpFloorPct 7 =
    round(0.0673×100)); persisted to the ledger store; Rise Again through
    the real #btn-again resets every field to 0/1.
  - Mixed ledger (the test origin's real history: 2 legacy pre-B-117 records
    + 1 recorded run): the attrition line reads "(1 recorded run)" — the
    averages ride the recorded sample only; the chronicle renders clean with
    new-field records present; a legacy-ONLY ledger suppresses the line
    (attrition null) and the snapshot/restore round-trip is byte-identical.
  - B-118: fine pointer → "Right-click: drop"; CDP touch emulation flips
    pointer:coarse live → "Hold: drop"; every other hint segment unchanged;
    restoring the emulation restores the fine text exactly.
- Standing gate A (?soak=1&promote=3&minutes=8, stock storage — the
  emberfall.* keys cleared at the sequence start per the B-102 protocol
  note): 28,800 steps, 45.7 wall-seconds, errorCount 0, warns [] (no stall
  warns), maxCrowns 3 / maxClears 3 (the promote ladder walked), peddlerVisits
  1 / gambles 1 / shrineVisits 2 (the cycle-72 criteria), elemHitsTaken 50 /
  elemDealt 20 / resDrops 2 / maxRes 32 (the cycle-73 gate-A criterion),
  gearPicks 2 / identifies 2 / equips 1 / buys 5, storageRestored true,
  audio ok. The gate's own death rode logRunEnd's new-field path clean
  (errorCount covers the console-digest path, which now carries the attrition
  line); B-102's isolation then unwound the run's residue, as designed.
  Normal-page regression green: Soak undefined, run starts, counters live and
  clean, screenshot vision-clean (full HUD, orbs 55/30, depth banner, shrine
  tooltip, minimap).
- Judgment calls recorded: (1) found ≠ bought as SEPARATE counters — cycle
  85's C2 measured the compensation path dying at the vendor gap; a combined
  counter would hide exactly the number B-116's gate asks about. (2) dmgTaken
  accumulates at both damage sites inline with cross-comments rather than a
  shared helper — the two lines are one one-line rule at the two places life
  is lost, and a helper would add indirection without preventing divergence;
  recorded here so a future third site unifies them. (3) mpFloorPct is a
  fraction of the pool (normalized against maxMp, which gear changes
  mid-run), stored as an integer percent in the ledger. (4) The attrition
  line's gate is field-presence, not a version marker — a record either
  carries the fields or it doesn't (the B-109 convention extended; no schema
  version needed). (5) The chronicle's recent-runs table is untouched — scope
  discipline: the ledger RECORD carries the data; the table's columns are a
  design decision for the future balance pass, not this cycle. (6) The hint
  fix teaches the working gesture rather than hiding the segment — a coarse
  pointer with no hold-gesture knowledge reads a dead line either way; the
  B-113 one-shot hint and this line now teach the same truth.

**Next priorities:** unchanged in shape — the backlog's actionable queue
stays empty. B-116 (deep-floor potion economy) and B-099 (monster resists,
balance pass first) now BOTH have a measured evidence base (cycle 85) AND an
in-game accumulation instrument (B-117): real runs on any tier now feed the
attrition data the pass starts from. Standing next-evidence sources:
real-device feedback, human playtest sessions, and real-run ledger data
accumulating through B-117's fields.

---

## Cycle 87 — 2026-12-16 — B-119: the pack-open hint follows the pointer — the last "(I)" phantom instructions retire; the attrition telemetry's funnel audited exhaustive (every damage site, every potion path, nothing uncounted)

**Changed:**
- js/world.js — B-119: the new shared rule `packOpenHint()` — "(I)" on fine
  pointers, "(BAG)" on pointer:coarse (the sysbox button's own label). It now
  serves BOTH sites that teach the pack-open: the rune hint (updateGround's
  walk-over) and the unid hint (pickupGroundItem). The fine-pointer text is
  byte-identical to the legacy strings (the B-055/B-112 divergence-prevention
  pattern: one rule, every consumer, zero behavior change on desktop).
- Docs: this section; BACKLOG (B-119 done + re-ranked, the cycle-86
  "last phantom-instruction wart" claim corrected); KNOWN_ISSUES (B-119 in
  Resolved); ROADMAP (the v1.0 cycle note).

**Why:**
- The backlog's actionable queue stayed empty (recorded cycles 82–86) and the
  standing guidance forbids manufacturing scope — so the companion practice
  ran on the two newest surfaces: a systematic B-091 phantom-instruction sweep
  of EVERY user-facing instruction string (the class cycles 67/83/86 fixed
  piece by piece), and the site-by-site audit of B-117's attrition
  instrumentation (cycle 86's probes were funnel-local; this traced every
  P.hp mutation and every potion path in the codebase).
- The sweep found the last two warts: the rune + unid hints taught
  "open your pack (I)" — a keyboard-only parenthetical on every device. The
  unid hint fires on the FIRST unid pickup (the game's most common hint —
  every rare drop), the rune hint on the first rune pickup. Cycle 86's
  backlog called B-118 "the last phantom-instruction wart of the B-091
  class"; this audit shows that claim was one step optimistic — B-119 closes
  the class for real: after it, every persistent instruction the game gives
  names a control the receiving device actually has.
- Judgment: the pause screen's key legend keeps its kbd lines — it is a
  REFERENCE screen that also carries the touch line ("tap to move / attack /
  pick up · drag to steer · buttons cast & drink"), not an instruction; hiding
  the keyboard scheme there would remove information desktop players need.
  The B-091/B-118/B-119 rule is about instructions a device cannot execute.
  Judgment: "(BAG)" over "(BAG button)" — the sysbox button's own label is the
  shortest honest name, and the button sits one row above the hint's reading.

**Results:**
- B-117 attrition telemetry — funnel EXHAUSTIVE, cluster clean (recorded so
  it is not re-reviewed):
  - P.hp has exactly TWO decrement sites — hurtPlayer's thru branch and
    updatePlayer's burn tick — and BOTH carry the dmgTaken counter. Every
    other P.hp write in js/ is a clamp (recalcStats), a heal (potion/shrine/
    level-up), or a reset (newRun/promotion/level-up). No uncounted damage
    path exists.
  - Potions have exactly THREE paths — walk-over found (updateGround),
    drink (drinkPotion), buy (buyShopItem) — all counted. The click-pickup
    rule (groundItemUnderCursor) filters `kind !== "item"`, so potions are
    physically unclickable: a fourth path cannot exist.
  - The mana floor samples in updatePlayer, alive-only (the death early
    return), from a state-gated call site (playing).
  - newRun resets all eight fields (the clean-slate contract);
    promoteDifficulty CONTINUES the run (no logRunEnd/newRun), so the counters
    accumulate across NG+ promotions within one run and record once at the
    run's end — correct run-scoped semantics.
  - Report math: the field-presence gate keeps pre-B-117 records from reading
    as "0 damage taken"; averages ride the recorded runs only; the
    round-after-aggregate convention holds.
  - Observation for the future balance pass (NOT a change): the run-scoped
    counters mix tiers/promotions/depths into one run total — a pass that
    wants depth- or tier-stratified attrition (B-116's deep-floor question
    specifically) will need per-segment samples. A design decision for the
    human-signal-gated pass; recorded here so it is not mistaken for an
    oversight in B-117.
- B-119 live probes (localhost server, window-error hook empty throughout):
  - Fine pointer: packOpenHint() = "(I)"; the rune hint through the REAL
    walk-over funnel and the unid hint through the REAL pickupGroundItem
    funnel both read the byte-identical legacy text.
  - Coarse pointer (CDP touch emulation — the lever that actually flips
    pointer:coarse; see the harness note below): packOpenHint() = "(BAG)";
    both hints read "(BAG)" through their real funnels; the B-118 drop
    segment regressed green ("Hold: drop").
  - Restore: emulation off → both hints read the fine text BYTE-EXACT again.
  - Harness note recorded: `Emulation.setEmulatedMedia` with a pointer feature
    is a no-op for matchMedia in this browser build — the working lever for
    pointer:coarse probes is `Emulation.setTouchEmulationEnabled` (it flips
    pointer:coarse AND hover:none together, like a real touch device). Future
    cycles should use it directly.
- node --check 18/18 clean. Standing gate A (?soak=1&promote=3&minutes=8,
  stock storage — the emberfall.* keys cleared at the sequence start per the
  B-102 protocol note): 28,800 steps, 35.2 wall-seconds, errorCount 0, warns
  [] (no stall warns), maxCrowns 3 / maxClears 3 (the promote ladder walked),
  peddlerVisits 1 / shrineVisits 3 (the cycle-72 criteria), elemHitsTaken 95
  (the cycle-73 gate-A criterion), buys 6, storageRestored true, audio ok.
  The 3 organic deaths rode logRunEnd's new-field path three times clean —
  the B-111 run-terminator lifecycle × the B-117 instrumentation intersecting
  without a hitch. gambles 0 this run: stochastic (the bot visited the peddler
  once but had no affordable gamble moment across three short runs; cycle 86's
  gate A saw 1; a hint-text change cannot touch the gold economy, and the
  pv/sv criteria hold).
- Normal-page regression green after the gate: Soak undefined, menu → Descend
  → playing (55/30), the rune hint correct on fine pointer, errors [],
  screenshot vision-clean (full HUD, orbs, depth banner, minimap, skill bar).

**Next priorities:** unchanged in shape — the backlog's actionable queue stays
empty. B-116 (deep-floor potion economy) and B-099 (monster resists) wait on
the human-signal balance pass, which now has BOTH the measured evidence base
(cycle 85) AND the accumulating instrument (B-117, audited exhaustive this
cycle); B-031 (per-champion inspect) and B-023b (set pity) wait on playtest
signal; B-020/B-063 wait on hardware. Standing next-evidence sources:
real-device feedback, human playtest sessions, and real-run ledger data
accumulating through B-117's fields.

---

## Cycle 88 — 2026-12-16 — B-120: the tooltips follow the pointer — the B-091 class closed on its last un-swept surface; the determinism + DOM-contract audits come back clean

**Changed:**
- **B-120 implemented (js/ui.js):** `POINTER_TITLES` + `applyPointerTitles()`
  — the five static title= attributes that taught keys keyless devices do not
  have are now pointer-aware through one shared rule, the packOpenHint()
  shape: the authored HTML titles stay the fine-pointer text byte-identical
  (5/5 verified by a table-vs-HTML check), pointer:coarse rewrites to the
  control the device has — "Pause"/"Mute"/"Automap"/"Inventory" for the four
  sysbox buttons (the title IS the button; the parenthetical was only ever a
  key hint) and "(BAG)" for the rune slot per B-119's recorded convention.
  UI.init applies them and a matchMedia("(pointer:coarse)") change listener
  keeps them live on mid-session pointer flips (a keyboard dock, a
  desktop-mode toggle) — the same live-read contract packOpenHint() has by
  reading matchMedia at every hint site.
- No other game code touched. index.html untouched (the authored fine text
  stays the default — divergence prevention).

**Why:**
- The backlog's actionable queue stayed empty (recorded cycles 82-87) and the
  standing guidance forbids manufacturing scope — so the cycle ran two
  systematic audits of surfaces the companion practice had never covered
  (determinism/RNG hygiene; the DOM contract), which is where B-120 surfaced.
- The cycle-87 B-091 sweep covered every game-rendered instruction string and
  claimed the class shut ("every persistent instruction the game gives names
  a control the receiving device actually has"). The determinism + DOM audits
  walked the instruction surfaces site by site and found the claim was one
  surface optimistic: the static title= attributes are a separate surface
  (native tooltips — iOS long-press and hybrid hover surface them on keyless
  devices), and five of them taught keys those devices do not have:
  "Pause (Esc)", "Mute (M)", "Automap (Tab)", "Inventory (I)" on the four
  sysbox buttons, and "Runes — open the inventory (I) to socket them into
  gear" on the rune slot. The project's phone-investment record (B-013,
  B-088..093, B-113, B-118, B-119) makes the iOS long-press tooltip a real
  surface, so B-120 closes the class for real: after it, every instruction
  surface — rendered strings AND native tooltips — names a control the
  receiving device has.
- Judgment: the menu controls-card (renderClassControls) and the pause
  screen's key legend KEEP their kbd lines — the cycle-87 reference-screen
  judgment extends to the menu card: same shape (kbd lines + the touch line
  "tap to move / attack / pick up · drag to steer · buttons cast & drink"),
  a reference, not an instruction a device must execute.
- Judgment: "click" verbs stay — the scroll slot's "click unidentified gear",
  the shop's "Click to buy", the salvage bench's "Click to arm, click again
  to salvage". Tap executes every one of them through the game's own
  synthetic-click path (the B-050/B-113 input model); unlike a named key, the
  gesture the instruction names exists on every device. B-118 changed
  "Right-click" because right-click has NO touch path at all; "click" does.
- Judgment: the four flavor/description titles (daily seed, tier picker, the
  two Codex entries) carry no control instruction — untouched.

**Results:**
- Determinism/RNG-hygiene audit — CLEAN (recorded so it is not re-reviewed):
  - The seeded-RNG convention holds everywhere it matters: every gameplay-critical
    roll (dungeon generation, loot rarity/affixes, damage, AI decisions, spawn
    placement) reads rnd/rand/randInt/pick/chance (the mulberry32 stream from
    seedRng). core.js:39 records the convention explicitly: mrand/mpick are
    "cosmetic randomness (particles, flicker) — intentionally unseeded".
  - Every mrand/mpick/Math.random site was walked: particles/embers (bosses.js,
    monsters.js, world.js sparkBurst/blood, render.js ambient dust + menu
    embers, summons.js bone shards), audio voice jitter (audio.js — unseeded by
    design), minion repositioning on depth change (main.js:241 — position only,
    isSolid fallback to the player's feet), summon spawn placement
    (summons.js:40 — isSolid-checked, 10 re-rolls, player position fallback),
    the B-084 drop scatter (world.js:726 — the angle is unseeded but the
    landing is validated walkable+reachable with the real findPath, so the
    item CONTENT stays seeded and the position stays legal), and the minion
    wobble/repath jitter (summons.js:58/128 — cosmetic timing). No gameplay
    outcome depends on an unseeded draw; the daily-seed promise ("the same
    dungeon for every run started today") is intact by construction.
  - Date.now() sites: record timestamps (bosses.js:480, telemetry.js:70), the
    random-run entropy seed (main.js:95 — seed SELECTION, not consumption),
    and the B-113 gesture-window arbitration (ui.js — input timing, not
    simulation). performance.now(): input timestamps (core.js touch) and the
    frame clock (main.js:639) + soak instrumentation. None feeds a gameplay roll.
- DOM-contract audit — CLEAN (recorded so it is not re-reviewed):
  - 93 ids in index.html; 84 static references from js/ ($(), getElementById,
    querySelector('#...')) — ALL resolve; zero duplicate ids; zero refs to
    undefined ids. The 14 ids never statically referenced are CSS hooks
    (topbar, mid-box, xp-bar, sysbox, right-box, boss-hp-track, bottombar,
    life-orb, center-bottom, belt, slot-scroll, slot-rune, mana-orb, inv-body —
    each styled via its id or parent class in index.html's stylesheet; the four
    orb/slot ids ride .orb/.slot classes).
  - The one dynamic id construction ("sk-" + skill id, ui.js:253/302) is
    consistent — generated buttons and their lookup read the same id.
  - aria-labels: none in the codebase (the titles are the only accessible
    names) — noted, not changed (no defect; an a11y pass would be new scope).
- B-120 live probes (localhost server, window-error hook empty throughout):
  - Fine pointer: all five titles byte-identical to the authored HTML
    (a table-vs-HTML check pre-verified the same, 5/5).
  - Coarse pointer (CDP Emulation.setTouchEmulationEnabled — the cycle-87
    harness note's lever, used directly this cycle; it flips pointer:coarse
    AND hover:none): all five titles rewrite through the change listener —
    "Pause"/"Mute"/"Automap"/"Inventory" and "(BAG)" on the rune slot;
    packOpenHint() reads "(BAG)" (the B-119 path intact).
  - A full run played IN coarse mode: Descend → playing (depth 1, the wander
    text + HUD live), a move order executed, 0 errors, screenshot vision-clean
    (full HUD: orbs 55/30, depth banner, minimap, skill bar, sysbox).
  - Restore (emulation off): coarse=false, all five titles byte-exact again,
    packOpenHint() "(I)", run still playing, 0 errors.
- node --check 18/18 clean. Standing gate A (?soak=1&promote=3&minutes=8,
  stock storage — the emberfall.* keys cleared at the sequence start per the
  B-102 protocol note): 28,800 steps, 49.1 wall-seconds, errorCount 0, warns
  [] (no stall warns), maxCrowns 3 / maxClears 3 (the promote ladder walked),
  peddlerVisits 2 / gambles 1 / shrineVisits 2 (the cycle-72 criteria),
  elemHitsTaken 41 / elemDealt 33 (the cycle-73 gate-A criterion), buys 5,
  1 organic death (Rattler — the B-111 run-terminator path), storageRestored
  true, audio ok. The title-only change moved no counter (it touches no
  mechanic — the report's every criterion matches the cycle-87 shape).

**Next priorities:** unchanged in shape — the backlog's actionable queue stays
empty. B-116 (deep-floor potion economy) and B-099 (monster resists) wait on
the human-signal balance pass (the measured evidence base: cycle 85; the
accumulating instrument: B-117); B-031 (per-champion inspect) and B-023b (set
pity) wait on playtest signal; B-020/B-063 wait on hardware. The B-091
phantom-instruction class is now closed on EVERY surface (rendered strings:
cycles 67/83/86/87; native tooltips: cycle 88) — a future instruction surface
(type-in, a11y labels) would re-open it by construction, so any new
user-facing text should be checked against the pointer:coarse rule at authoring
time. Standing next-evidence sources: real-device feedback, human playtest
sessions, and real-run ledger data accumulating through B-117's fields.

---

## Cycle 89 — 2026-12-16 — B-121 + B-122: the skill mana costs and the XP curve's base become single-source — the divergence pair the B-116 balance lever points at is now a one-place edit; the listener/timer + declaration-collision sweeps come back clean

**Changed:**
- **B-121 implemented (js/classes.js, js/world.js, js/summons.js, js/ui.js):**
  `skillMana(sk, v)` + `skillCostText(sk)` in classes.js are the one rule for
  skill mana costs. Every skill that charges mana carries a `mana` field
  (bolt 8 / nova 16 / summon 12 / armor 20 / explosion 14 / shot 0 / volley 10
  / windstep 6 / impale 14; the four cost-bearing variants carry their own —
  scatter 8, pierce 8, emberwrap 16, pyre 22). The eight cast gates CHARGE the
  table (the literals 8/10/6/14 in world.js, the ternary `pyre ? 22 : 16` in
  castNova, and the SUMMON_MANA/ARMOR_MANA/EXPLOSION_MANA constants in
  summons.js — deleted — all read `skillMana` now; a variant's own mana
  overrides when present, the skill's otherwise). The three display sites
  (syncSkillBadge's two titles, renderClassControls) DISPLAY the table through
  `skillCostText` — the hand-written "· N mana" desc suffixes are gone, the
  generated suffixes byte-identical (33/33 A/B). Melee skills (strike, rend)
  carry no mana field: no cost concept, no suffix. Duskshot's arrow is
  mana: 0 — "no mana" is identity, zero renders as its own text. The
  activeVariant() hoists above the cost gates are pure-read moves (verified
  pure: weaponRunes + level gate, no side effects — the attunement toasts
  live in recalcStats' diff, untouched). castSummon gains the B-112 gate shape
  (unlock 1 — inert today) so the mana read has its sk; the choir-cap check
  keeps its slot before the mana check. castCorpseExplosion keeps the
  corpse-range check before the mana gate.
- **B-122 implemented (js/world.js, js/main.js):** `XP_BASE = 40` — the XP
  curve's base threshold was hardcoded three times (the P initializer, the
  gainXp curve, newRun's level-1 reset). All three read the constant now.
- No other game code touched. index.html untouched.

**Why:**
- The backlog's actionable queue stayed empty (recorded cycles 82-88) and the
  standing guidance forbids manufacturing scope — so the cycle ran two
  systematic sweeps of surfaces the companion practice had never covered
  (the listener/timer lifecycles; the named-constant literal drift), which is
  where B-121/B-122 surfaced.
- The constant-drift sweep walked every named literal constant against its
  occurrences in other files. Most hits were small-integer false positives
  (PICKUP_RANGE/INV_MAX/GROUND_CLICK_R/CROWN_STEP triaged clean — single
  rules, unrelated literals elsewhere), but the mana costs were a real
  divergence pair: every cost lived TWICE — as a literal/constant inside the
  cast function (the enforcement) and as hand-written "· N mana" text inside
  the desc (the display feeding the skill-bar tooltips and the menu controls
  card). Neither read the other; a future edit to one silently desynced the
  other — the B-055/B-112 class. The project's OWN recorded lever names the
  pair: KNOWN_ISSUES B-116 lists "the bolt cost (js/classes.js + its cast
  gate)" among the recorded levers for the deep-floor potion economy — the
  next balance pass is exactly the edit that would desync it, and the v1.0
  pillar (balance via death telemetry) makes that pass imminent. B-121 makes
  it a one-place edit.
- The XP_BASE triple (B-122) is the same class on the progression curve: the
  balance pass that reshapes progression edits the curve's base in one place
  instead of desyncing newRun's level-1 threshold from the curve (a desync
  there silently mis-prices the FIRST level-up — the one every new run sees).
- Judgment: ARMOR_DURATION stays a constant — it is a duration, not a cost —
  but its desc copy ("absorbing plate for 8 s") is the same class and recorded
  as a watch item (KNOWN_ISSUES) rather than expanding this cycle's scope.
- Judgment: the menu controls-card + skill-bar titles keep the kbd lines and
  the variant attunement notes untouched — only the mana suffix moved to the
  generated rule (the cycle-87/88 reference-screen judgment extends).

**Results:**
- A/B probe (node vm, git-show true A/B): **240/240 pass** —
  - Byte-identity: every skill + variant desc (33 entries: 11 skills + 22
    variants) — HEAD's authored text === WT's stripped desc + generated
    suffix, byte for byte; every non-desc field (name/glyph/key/unlock/cd/
    rune) unchanged; entry count exact.
  - Enforcement equivalence: all nine HEAD costs (the four world.js literals,
    the nova ternary's 16/22, the three summons.js constants — regex-extracted
    from HEAD) === the WT table's mana values.
  - Invariant: every cast skill carries a mana field; melee carry none;
    shot is exactly 0.
  - skillMana resolution: base / variant override (pyre 22) / explicit variant
    (emberwrap 16) / variant-without-mana falls back to parent (12) / null-sk
    safe / no-cost skill null.
  - skillCostText contract: 8 / 0 / null / null-sk.
  - XP_BASE: one definition (= 40), curve + P literal + newRun all read it,
    no stray literals left; HEAD's bases were 40 (the values match — pure
    divergence prevention, the B-112 pattern).
- Live probes (localhost server, window-error hook empty throughout):
  - Menu controls card byte-exact (Strike no suffix / Bolt "· 8 mana" /
    Nova "· 16 mana").
  - Skill-bar titles across ALL THREE classes byte-exact (ember 3, bone 4 —
    Rend no suffix, ranger 4 — "· no mana" on the arrow).
  - Live charge math, synchronous exact deltas: ember bolt 8.00 / nova 16.00;
    bone summon 12.00 (minion spawned) / armor 20.00 (armorT 8 =
    ARMOR_DURATION) / explosion 14.00 (injected corpse); ranger volley 10.00
    / windstep 6.00 / impale 14.00. Refusal paths clean (mp < cost: no charge,
    no projectile; the level-1 probe incidentally re-proved the B-112 gates —
    bolt/nova refuse below their unlock with no side effect).
  - A full run played after the changes (playing, depth 1, xpNeed 40 via the
    newRun XP_BASE path), 0 errors, screenshot vision-clean.
- Listener/timer lifecycle sweep — CLEAN (recorded so it is not re-reviewed):
  - Every addEventListener site (44 across js/ + index.html's inline script)
    installs ONCE at init (UI.init, core input, Render resize, audio's
    one-shot installRecovery, the B-120 matchMedia listener) — zero
    removeEventListener sites, and none needed: no listener is installed
    per-run or per-render. The per-node tooltip listeners (attachTooltip)
    die with their nodes on the innerHTML re-render (the B-078 surface).
  - Timer lifecycles: the banner timer clears before reassignment
    (clearTimeout(this._bannerTO)); the toast timers are fire-and-forget
    removals (orphans no-op on detached nodes; the >4 cap bounds the DOM);
    the B-113 hold timer has its holdCancel clears; the audio bell/ambient
    timers are self-rescheduling systems cycle 57 audited.
  - The death/victory overlay timers (1 s / 1.4 s delayed showDeath/
    showVictory) are race-safe by construction: the state is "dead"/
    "victory" for the window, handleGlobalKeys does not run in those states
    (main.js:664's state gate), frame() discards every click outside
    "playing" (B-050), and pauseGame/toggleMap/toggleInventory are all
    state-guarded — nothing can change the state or the screen inside the
    window. quitToMenu is unreachable from "dead" (its button lives on the
    pause screen, reachable only from "playing").
  - Ambient lifecycle: stopAmbient at death/victory/quit, setZone at
    loadDepth — the promotion rebirth rides loadDepth. Clean.
- Cross-file declaration-collision sweep — CLEAN: 321 top-level names across
  17 files (the shared global scope of a no-build-step codebase), ZERO
  collisions. The one dynamic id construction ("sk-" + skill id) re-verified
  consistent.
- node --check 18/18 clean. Standing gate sequence 3/3 PASS on the fix build
  (stock baseline — the emberfall.* keys cleared at the sequence start per
  the protocol):
  - Gate A (?soak=1&promote=3&minutes=8): 28,800 steps, 34.8 wall-s,
    errorCount 0, warns [] (no stall warns), maxCrowns 3 / maxClears 3 (the
    promotion ladder walked), 3 organic deaths, peddlerVisits 1 /
    shrineVisits 3, elemHitsTaken 93, buys 4, storageRestored true, audio ok.
  - Gate B (?soak=1&daily=1&minutes=4): 14,401 steps, 0 errors, warns [],
    tier normal booted straight through gate A's residue (the B-102
    isolation intact), peddlerVisits 1 / shrineVisits 1, elemHitsTaken 2,
    storageRestored true.
  - Gate C (defaults, 30 min): 108,000 steps, 173.4 wall-s, errorCount 0,
    22 descents, depth 10, 2 organic NG+ promotions (torment @799 s,
    hell @1,525 s — the recorded non-stall info lines, the only warns),
    peddlerVisits 5 / gambles 5 / shrineVisits 6, elemHitsTaken 173 /
    resDrops 2 / maxRes 47, gearPicks 13 / identifies 11 / sockets 7 /
    equips 31 / buys 13 / salvages 1, storageRestored true, audio ok — every
    standing criterion green. The table-reading cast paths ran the whole
    sweep (every cast the bot makes now charges through skillMana).

**Next priorities:** unchanged in shape — the backlog's actionable queue
stays empty. B-116 (deep-floor potion economy) and B-099 (monster resists)
wait on the human-signal balance pass — and B-121 just made that pass's
mana-cost levers (the bolt cost et al.) one-place edits, with the XP curve's
base likewise single-sourced (B-122); B-031 (per-champion inspect) and
B-023b (set pity) wait on playtest signal; B-020/B-063 wait on hardware.
New watch item: the armor desc's "for 8 s" is the last hand-written copy of a
table-adjacent number (ARMOR_DURATION) — the same class, recorded not chased
(bounded scope). Standing next-evidence sources: real-device feedback, human
playtest sessions, and real-run ledger data accumulating through B-117's
fields.

## Cycle 90 — 2026-12-16 — B-123: the bone armor's duration becomes single-source — the last hand-written copy of a table-adjacent number retires (cycle 89's watch item, closed via its own recorded lever); the cd-surface observation recorded as B-124 (not chased)

**Changed:**
- **B-123 implemented (js/classes.js, js/summons.js, js/ui.js):** the Bone
  Armor class-table entry carries `duration: 8`, and the new
  `skillDurationText(sk)` — the sibling of B-121's `skillCostText` — renders
  it. The hand-written "for 8 s" inside the desc is retired (the desc is now
  "absorbing plate"); the three desc render sites (syncSkillBadge's two
  titles, renderClassControls) compose `desc + skillDurationText +
  skillCostText`, so the generated phrase is byte-identical to the legacy
  inline text. `ARMOR_DURATION` (summons.js) is deleted — `castBoneArmor`
  reads `sk.duration` (the same table-trust the B-112 gate gives `sk.unlock`
  and the B-121 cost gate gives `sk.mana`). The variant title site reads the
  helper too — a no-op today (no variant carries a duration), future-proof
  for uniformity with B-121's three-site composition.
- **B-124 recorded (KNOWN_ISSUES Active, not chased):** while verifying the
  armor fix, the cd surface came into view — the class table's `cd` field is
  the cooldown sweep's denominator for the eight non-melee skills (skillCdOf,
  js/ui.js) while the cast sites set cd literals (world.js/summons.js —
  P.boltCd = 0.55 etc.). All eight pairs match today (regex-extracted and
  compared this cycle), so there is no live defect — but a cooldown retune
  editing only one side silently desyncs the sweep from the cast, and B-055
  is the historical proof the class produces real bugs. Recorded as a watch
  item with the lever written down; NOT chased (bounded scope — eight skills,
  the B-055 attackCdMax convention, deserves its own verified cycle).
- No other game code touched. index.html untouched.

**Why:**
- The backlog's actionable queue stayed empty (recorded cycles 82-89) and the
  standing guidance forbids manufacturing scope — so the cycle closed the one
  recorded watch item cycle 89's named-constant literal-drift sweep queued:
  the armor desc's "for 8 s" was the last hand-written copy of a
  table-adjacent number (the B-121/B-122 divergence class). The item's own
  recorded lever named the fix — "a `duration` field on the skill table + a
  sibling of skillCostText" — shipped exactly as recorded.
- The v1.0 balance pillar makes it matter: the next balance pass that retunes
  bone armor's duration is now a one-place edit (the table's `duration`
  field) instead of silently desyncing the displayed text from the cast —
  joining B-121's mana costs and B-122's XP base as the third single-sourced
  balance lever.
- Judgment: the enforcement read is `sk.duration` directly (no helper) — the
  gate guarantees `sk` non-null, duration has no variant-override case today
  (a future variant duration would add a skillDuration(sk, v) sibling of
  skillMana then), and the cast site already trusts table fields the same way
  (`sk.unlock` for the B-112 gate).
- Judgment: B-124 recorded not chased — the cd pair spans eight skills and
  interacts with B-055's attackCdMax convention; expanding this cycle's scope
  to it would violate the bounded-scope rule and skip its own A/B
  verification.

**Results:**
- node --check 18/18 clean.
- A/B probe (node vm, git-show true A/B): **20/20 pass** —
  - Structural: the normalized WT table === HEAD table, deep (the armor desc
    + the generated phrase reconstruct HEAD's desc byte for byte; the
    `duration` field is the only addition; every other field of all 11 skills
    + 22 variants unchanged).
  - Display byte-identity: all **44 title renders** (11 skills + 22 variants,
    badge-title AND menu-card expressions, all three classes) — HEAD's
    `desc + skillCostText` === WT's `desc + skillDurationText +
    skillCostText`, byte for byte; the armor render is exactly "Bone Armor —
    absorbing plate for 8 s · 20 mana".
  - Enforcement equivalence: HEAD's `ARMOR_DURATION` regex-extracted (8) ===
    WT's table `duration` (8); `castBoneArmor` runs for real in both contexts
    (stubbed play environment): no-variant cast → armorT 8 / absorb 45 /
    mp −20 / cd 12 identical HEAD vs WT; ossuary variant → absorb 72 (×1.6),
    duration still 8, identical.
  - skillDurationText contract: armor → " for 8 s" / bolt (no duration) → ""
    / null → "" / synthetic 12 → " for 12 s" / duration 0 → " for 0 s" (the
    == null test does not drop a legitimate 0).
  - Invariant: exactly one duration field in the whole table (the armor
    skill); no variant carries one.
  - Hygiene: zero ARMOR_DURATION code references remain; the declaration is
    gone (the one comment mention is the B-number history convention).
- Live probes (localhost server, window-error hook empty throughout):
  - Menu controls card (bone): "Bone Armor — absorbing plate for 8 s · 20
    mana" byte-exact — now generated from the table.
  - Skill badge title (sk-armor, no variant active): byte-exact, the
    rune-attuned line intact.
  - Real-button cast through the mobileCastSkill funnel (synchronous read):
    armorT exactly 8.0, mp charge exactly 20.0 (80 → 60), absorb 45 at level
    5 (round(25 + 5×4)), armorCd 12; the countdown rides the dt tick (7.68
    after 0.3 s, 6.16 after 1.5 s — the world.js decay, unchanged).
  - Refusal paths: level 1 (below the unlock-2 gate) refuses with the toast,
    no charge, no cast; mp 5 < 20 refuses, no charge, no cast.
  - Probe-artifact note (methodology, not a defect): a direct `P.level` set
    without recalcStats leaves P.stats.maxMp stale, and the per-frame mana
    regen clamp (world.js — `P.mp = Math.min(P.stats.maxMp, ...)`) pulls an
    inflated mp down; the clean probe routes through recalcStats() first (the
    normal level-up funnel) and every delta is exact. The first probe run's
    two "False" readings were this artifact + a mid-countdown read, not the
    change.
  - cd-surface verification (the B-124 observation): all eight non-melee
    cast-site cd literals === their table cd values today (bolt 0.55 /
    summon 1.2 / nova 5 / armor 12 / explosion 3 / volley 2.2 / windstep 4 /
    impale 6); the melee path already reads the table through B-055's
    attackCdMax convention.
  - Normal-page regression: Soak undefined, bone run starts, Tab/inventory
    key cycle clean, 0 errors, screenshot vision-clean (Bone Choir at depth
    1 — HUD, orbs, skill bar, minimap intact; the level-1 probe state's
    locked W/E slots render as expected).
- Standing gate sequence **3/3 PASS** on the fix build (stock baseline — the
  emberfall.* keys cleared at the sequence start per the protocol):
  - Gate A (?soak=1&promote=3&minutes=8): 28,800 steps, 0 errors, warns [],
    maxCrowns 3 / maxClears 3 (the promotion ladder walked), 1 organic death,
    peddlerVisits 1 / shrineVisits 2, elemHitsTaken 57, buys 2,
    storageRestored true, audio ok.
  - Gate B (?soak=1&daily=1&minutes=4): 14,401 steps, 0 errors, warns [],
    daily mode booted clean, peddlerVisits 1 / gambles 1 / shrineVisits 1,
    storageRestored true, audio ok.
  - Gate C (defaults, 30 min): 108,000 steps, 167.4 wall-s, 0 errors, 21
    descents, depth 10, 2 organic NG+ promotions (torment @800 s, hell
    @1,555 s — the recorded non-stall info lines, the only warns),
    peddlerVisits 5 / gambles 5 / shrineVisits 6, buys 13 / salvages 1,
    elemHitsTaken 151 / elemDealt 949 / resDrops 1 / maxRes 51, gearPicks 8 /
    identifies 7 / sockets 6 of 6 (100%) / equips 46, maxRunesHeld 14 /
    maxScrollsHeld 36, storageRestored true, audio ok — every standing
    criterion green. The bone runs' armor casts rode the table-read duration
    the whole sweep.

**Next priorities:** unchanged in shape — the backlog's actionable queue stays
empty. B-116 (deep-floor potion economy) and B-099 (monster resists) wait on
the human-signal balance pass — and that pass's levers are now single-sourced
where it matters most (B-121's mana costs, B-122's XP base, B-123's armor
duration); B-124 (the cd-surface pair) is the next recorded divergence item
if a cooldown retune ever comes; B-031 (per-champion inspect) and B-023b (set
pity) wait on playtest signal; B-020/B-063 wait on hardware. Standing
next-evidence sources: real-device feedback, human playtest sessions, and
real-run ledger data accumulating through B-117's fields.

## Cycle 91 — 2026-12-16 — B-124: the cooldown surface becomes single-source — the eight non-melee cast sites read the class table (cycle 90's recorded watch item, closed via its own recorded lever); the melee literals + the variant-cd extension point recorded as follow-ons

**Changed:**
- **B-124 implemented (js/world.js, js/summons.js — eight one-line edits):**
  the eight non-melee cast sites now read the class table — `P.boltCd =
  sk.cd` (castBolt), `P.novaCd = sk.cd` (castNova), `P.volleyCd = sk.cd`
  (castVolley), `P.stepCd = sk.cd` (castWindstep), `P.impaleCd = sk.cd`
  (castImpale) in world.js; `P.summonCd = sk.cd` (castSummon), `P.armorCd =
  sk.cd` (castBoneArmor), `P.explCd = sk.cd` (castCorpseExplosion) in
  summons.js. The sweep's denominator (`skillCdOf`, js/ui.js) already read
  `sk.cd` — cast and sweep now read the SAME field: one value, one source.
  The B-112 gate at every site (`skillOf` + the unlock check, probe-verified
  to precede each cd read) guarantees `sk` non-null. No other file touched —
  classes.js and ui.js byte-identical (the table and the sweep needed no
  change; the eight literals were the only copies). The diff is exactly
  eight lines (8 insertions, 8 deletions, two files).
- Judgment: direct `sk.cd` reads, NOT the lever's alternative `skillCd(sk,
  v)` helper — cycle 90's B-123 logic decides it: no variant carries a cd
  today (the helper's variant branch would be dead code — skillMana's
  exists because Pyre's mana 22 is real), and a helper the sweep does NOT
  also read would itself be a new divergence path (cast variant-aware,
  sweep base-only — the B-055 shape). The helper stays the recorded
  extension point for the day a variant carries a cd: the cast site AND the
  sweep denominator must then move together (the attackCdMax convention is
  the melee precedent).
- Follow-ons recorded (KNOWN_ISSUES resolved entry), not chased: the melee
  cast-site literals (strike 0.42 / rend 0.38 / flurry 0.24 / shot 0.5,
  world.js tryStrike + fireShot) remain — the melee sweep reads the cast's
  OWN truth (attackCdMax, B-055), so no desync read exists there, but a
  melee cd retune would need the table AND the cast site; flurry's 0.24 is
  not in the table at all (a variant-entry cd would be its home).

**Why:**
- The backlog's actionable queue stayed empty (cycles 82–90) and the
  standing guidance forbids manufacturing scope — so the cycle closed the
  one recorded watch item cycle 90 queued: the cd pair, the next divergence
  surface of the B-121/B-122/B-123 class, with the lever written down ("the
  cast sites read the table — eight one-line edits"). This is the cycle
  cycle 90's bounded-scope note said the work deserved ("eight skills, the
  B-055 attackCdMax convention, deserves its own verified cycle").
- The v1.0 balance pillar makes it matter: the cooldown retune (the B-116
  dataset's levers sit beside "the bolt cost") is now a one-place edit for
  the eight non-melee skills — joining B-121's mana costs, B-122's XP base
  and B-123's armor duration as the fourth single-sourced balance lever.
- B-055 is the historical proof the class bites (the variant sweep popped
  in at 63% against the base cd) — the pair was the last standing copy of
  the class on the cd surface.

**Results:**
- node --check 18/18 clean.
- A/B probe (node, git-show true A/B): **31/31 pass** —
  - Value identity: HEAD's eight cd literals (regex-extracted from
    world.js/summons.js) === HEAD's eight table cd values (classes.js) —
    bolt 0.55 / summon 1.2 / nova 5 / armor 12 / explosion 3 / volley 2.2 /
    windstep 4 / impale 6, all exact (the values matched before the edit —
    pure divergence prevention, zero behavior change).
  - WT structure: zero cd-literal assignments remain; exactly eight sites
    read `sk.cd`; every one of the eight cast functions carries the B-112
    gate (skillOf + unlock check) BEFORE the cd read (gate offsets
    probe-verified per function).
  - Untouched surfaces: classes.js + ui.js byte-identical to HEAD; the
    sweep's eight non-melee branches still read `[P.xCd, sk.cd]`.
- Live probes (localhost server, window-error hook empty throughout):
  - **44/44 probes across all THREE classes** — every cast through the real
    funnel: cd set === the table value exactly (bolt 0.55 / nova 5 /
    summon 1.2 / armor 12 / explosion 3 / volley 2.2 / windstep 4 /
    impale 6); `UI.skillCdOf` denominator === the same table value at every
    site (the pair agrees by construction now); mana charges exact (8/16/
    12/20/14/10/6/14); side effects intact (bolt/nova/volley/impale
    projectiles — volley fanned 5 arrows; windstep dashed 2.4 tiles + 0.25 s
    invuln; armor armorT 8 = the B-123 duration field; explosion consumed
    the injected real-shaped corpse); refusal paths clean (re-cast during
    cd charges nothing); the dt decay tick runs (cds fell to 0 in real
    time); skill-bar DOM present per class; 0 errors; screenshot
    vision-clean (Duskshot at depth 1 — HUD, orbs, skill bar, minimap
    intact).
- Standing gate sequence **3/3 PASS** on the fix build (stock baseline —
  the emberfall.* keys cleared at the sequence start per the protocol):
  - Gate A (?soak=1&promote=3&minutes=8): 28,800 steps, 31.8 wall-s, 0
    errors, warns [], maxCrowns 3 / maxClears 3 (the promotion ladder
    walked), peddlerVisits 2 / gambles 2 / shrineVisits 2, elemHitsTaken
    97, buys 4, storageRestored true, audio ok.
  - Gate B (?soak=1&daily=1&minutes=4): 14,401 steps, 17.6 wall-s, 0
    errors, warns [], daily mode, tier normal booted through gate A's
    residue (the B-102 isolation intact), pv/g/sv 1/1/1, elemHitsTaken 1,
    storageRestored true, audio ok.
  - Gate C (defaults, 30 min): 108,000 steps, 181.5 wall-s, 0 errors, 22
    descents, depth 10, 2 organic NG+ promotions (torment @802 s, hell
    @1,556 s — the recorded non-stall info lines, the only warns),
    peddlerVisits 5 / gambles 5 / shrineVisits 6, buys 16 / salvages 2,
    elemHitsTaken 213 / elemDealt 1144 / resDrops 2 / maxRes 47, gearPicks
    5 / identifies 3 / sockets 6 of 6 (100%) / equips 39, maxRunesHeld 13 /
    maxScrollsHeld 35, storageRestored true, audio ok — every standing
    criterion green. The table-reading cast paths ran the whole sweep
    (every cast the bot makes now sets its cd through sk.cd).

**Next priorities:** unchanged in shape — the backlog's actionable queue
stays empty. B-116 (deep-floor potion economy) and B-099 (monster resists)
wait on the human-signal balance pass — and that pass's levers are now
single-sourced on the surfaces it names most (B-121's mana costs, B-122's XP
base, B-123's armor duration) plus the eight non-melee cooldowns (B-124,
this cycle); the melee cd literals + the variant-cd extension point are
recorded follow-ons (KNOWN_ISSUES resolved entry), not chased. B-031
(per-champion inspect) and B-023b (set pity) wait on playtest signal;
B-020/B-063 wait on hardware. Standing next-evidence sources: real-device
feedback, human playtest sessions, and real-run ledger data accumulating
through B-117's fields.

## Cycle 92 — 2026-12-16 — B-125: the melee cd literals retire — the two melee cast sites read the class table through skillCd (cycle 91's recorded follow-on, closed via its own recorded lever: "a variant-entry cd would be its home"); the single-sourced cd surface is now complete across all eleven skills

**Changed:**
- **B-125 implemented (js/classes.js + js/world.js — four edits, two files):**
  - The flurry variant entry carries `cd: 0.24` (classes.js) — the
    faster-swing form's cd finally has a home in the table (the
    variant-overrun shape: Pyre's mana 22 was the precedent).
  - `skillCd(sk, v)` (classes.js) — the one rule for cooldowns, the
    skillMana sibling: a variant may carry its own cd, otherwise the
    skill's applies; null-safe like skillMana (no skill, no cd).
  - tryStrike (world.js): the dead `const flurry` declaration and the
    `isBone ? (flurry ? 0.24 : 0.38) : 0.42` literal retire — the site
    reads `skillOf(GAME.classId, isBone ? "rend" : "strike")` +
    `skillCd(sk, v)`.
  - fireShot (world.js): the two `0.5` literals retire —
    `activeVariant("shot")` hoists above the cd read (the B-121 pure-read
    convention) and the site reads `skillOf(GAME.classId, "shot")` +
    `skillCd(sk, v)`.
- Judgment: skillCd's variant branch is safe AT THE MELEE SITES by the
  B-055 convention — the sweep scales against attackCdMax (the cd the
  swing ACTUALLY used), so a variant's faster cd reads correctly with no
  sweep change. This is exactly why cycle 91 kept the eight non-melee
  sites on direct sk.cd reads: their sweep denominator reads the same
  field, so a variant cd there would need the cast site AND the sweep to
  move together — the helper is the shared rule for that day (the
  recorded extension point, now exercised on the melee half). The
  GAME.classId lookup at both sites follows the codebase convention
  (every cast site reads the same way); the class routing (mobileCastSkill's
  branches, updatePlayer's ranger branch, the class-driven skill bar) keeps
  each function on its own skill — tryStrike on ember/bone, fireShot on
  ranger (fireShot IS the shot skill's cast function, B-025). The null-read
  case (unreachable by that routing) is harmless on every consumer:
  setCooldown's `cd > 0` guard reads null as "ready" (verified), and null
  coerces to 0 in the decay arithmetic — no throw on any path.
- The dead `const flurry` declaration retired with the literal (its only
  use was the cd ternary — grep-proven; the dead-code hygiene convention
  of cycles 61/62).

**Why:**
- The backlog's actionable queue stayed empty (cycles 82–91) and the
  standing guidance forbids manufacturing scope — so the cycle closed
  cycle 91's recorded follow-ons: the melee cast-site literals + the
  variant-cd extension point, the last standing copies of the
  B-121/B-122/B-123/B-124 divergence class.
- The v1.0 balance pillar completes its instrument surface here: the
  cooldown retune is now a one-place edit for ALL ELEVEN skills (the eight
  non-melee via B-124's sk.cd reads, the two melee via skillCd), joining
  B-121's mana costs, B-122's XP base and B-123's armor duration.
- B-055 is the historical proof the class bites (the variant sweep popped
  in at 63% against the base cd) — and it is also the melee safety proof:
  the attackCdMax convention makes the variant branch safe exactly where
  it lives today.
- Adjacency audit alongside (bounded, recorded): the only cd literals left
  on the player-skill surface WERE the two melee sites — `P.potionCd = 0.8`
  (world.js drinkPotion) is a single-site global with no table copy, the
  minion swing cd (summons.js, B-038) is not table-adjacent, and no
  player-facing surface renders a cd number (the codex carries no cd text;
  the badge titles + menu controls card compose name/desc/duration/cost
  only — the new variant cd field leaks into no text). No new watch items
  recorded.

**Results:**
- node --check 18/18 clean.
- A/B probe (node, git-show true A/B): **37/37 pass** —
  - Value identity: HEAD's four melee literals (regex-extracted from
    world.js) === the table's four values — strike 0.42 / rend 0.38 /
    shot 0.5 exact; flurry 0.24 === the new variant-entry cd. The values
    matched before the edit — pure divergence prevention, zero behavior
    change; HEAD's flurry variant carried NO cd field (the literal was its
    only home, probe-proven).
  - WT structure: no cd literals left at either site; both read skillCd;
    fireShot's activeVariant hoist leaves exactly one call in the function;
    the attackCdMax pair (B-055 contract) intact at both sites; skillCd
    defined exactly once; no variant outside flurry carries a cd; the eight
    non-melee sk.cd reads intact (5 in world.js + 3 in summons.js).
  - skillCd unit semantics (run for real): 10/10 — base reads (0.42/0.38/
    0.5), the variant override (flurry 0.24), cd-less-variant fallbacks
    (skullCrack → 0.38, keenshot → 0.5), null-safety (null skill, undefined
    variant, cd:null field).
  - Untouched surfaces: ui.js + summons.js + main.js byte-identical to HEAD
    (the sweep, the summon cast sites, the resets); the CLASSES table
    deep-equals HEAD modulo flurry's new cd field; world.js's diff confined
    to the two functions (3 hunks — two replacements + the hoist deletion —
    line-range verified against the function boundaries).
  - Sweep contract: skillCdOf's melee branch byte-identical to HEAD — still
    reads the cast's truth (`attackCdMax || sk.cd`).
- Live probes (localhost server, window-error hook empty throughout):
  - **25/25 probes across all THREE classes** — every swing/shot through
    the real funnel: ember strike cd === 0.42 === table (sweep denominator
    agrees), bone rend === 0.38, ranger shot === 0.5 + projectile spawned;
    the flurry override through the REAL wiring (activeVariant wrapped to
    the table's flurry variant): attackCd === 0.24 === attackCdMax === 0.24
    === the sweep denominator — the B-055 convention proven live (a faster
    variant reads correctly with no sweep change); cd-less variants fall
    back to base (skullCrack 0.38, keenshot 0.5); refusals clean (re-swing
    during cd returns false, no side effect); swing side effects intact
    (swingT 0.22); skill-bar DOM renders per class; decay ticks (0.403 →
    0.036 over ~0.35 s real time); the sweep DOM draws the conic gradient
    at exactly cd/max (36.38% = 0.1528/0.42); 0 errors; screenshot
    vision-clean (depth 1 — HUD, orbs, skill bar, minimap, belt intact).
- Standing gate sequence **3/3 PASS** on the fix build (stock baseline —
  the emberfall.* keys cleared at the sequence start per the protocol):
  - Gate A (?soak=1&promote=3&minutes=8): 28,800 steps, 33.5 wall-s, 0
    errors, warns [], maxCrowns 3 / maxClears 3 (the promotion ladder
    walked), peddlerVisits 1 / gambles 1 / shrineVisits 3, elemHitsTaken
    84, buys 6, deaths 1 (organic — the run-terminator path rode the
    B-117 ledger fields clean), storageRestored true, audio ok.
  - Gate B (?soak=1&daily=1&minutes=4): 14,401 steps, 15.9 wall-s, 0
    errors, warns [], daily mode, tier normal booted through gate A's
    residue (the B-102 isolation intact), pv/g/sv 1/1/1, elemHitsTaken 2,
    storageRestored true, audio ok.
  - Gate C (defaults, 30 min): 108,000 steps, 181.2 wall-s, 0 errors, 22
    descents, depth 10, 2 organic NG+ promotions (torment @834 s, hell
    @1,539 s — the recorded non-stall info lines, the only warns),
    peddlerVisits 5 / gambles 5 / shrineVisits 6, buys 12 / salvages 3,
    elemHitsTaken 151 / elemDealt 931 / resDrops 6 / maxRes 75, gearPicks
    15 / identifies 14 / sockets 8 of 8 (100%) / equips 48, maxRunesHeld
    17, storageRestored true, audio ok — every standing criterion green.
    The table-reading melee paths ran the whole sweep (every swing the bot
    makes now sets its cd through skillCd).
- Normal-page regression green: Soak undefined without the knob, the run
  starts via the real button, a real swing's cd === table, 0 errors.

**Next priorities:** unchanged in shape — the backlog's actionable queue
stays empty. The single-sourced balance-lever surface is now COMPLETE on
the numbers the B-116 dataset names most: mana costs (B-121), XP base
(B-122), armor duration (B-123), and all eleven cooldowns (B-124 + B-125,
this cycle). B-116 (deep-floor potion economy) and B-099 (monster resists)
wait on the human-signal balance pass; B-031 (per-champion inspect) and
B-023b (set pity) wait on playtest signal; B-020/B-063 wait on hardware.
Standing next-evidence sources: real-device feedback, human playtest
sessions, and real-run ledger data accumulating through B-117's fields.
The variant-cd extension point is now exercised (flurry) — the recorded
shape for the day a NON-melee variant carries a cd: its cast site moves to
skillCd AND the sweep denominator becomes variant-aware together (the
attackCdMax convention is the precedent).

## Cycle 93 — 2026-12-16 — B-126: the attuned-variant tooltip learns the price — the display rule now resolves EXACTLY like the charge rule (the last charge/display asymmetry on the single-sourced balance surface); the variant effect-number audit verifies all 22 desc claims against the cast sites (4 approximations recorded; the latent class logged as B-127, watch)

**Changed:**
- **B-126 implemented (js/classes.js + js/ui.js — three edits, two files):**
  - `skillCostText(sk, v)` now resolves through `skillMana` — a variant may
    carry its own mana, otherwise the skill's applies, otherwise no cost
    concept. The display rule IS the charge rule's twin: displayed cost ===
    charged cost for every skill+variant pair, by construction.
  - `skillDurationText(sk, v)` mirrors skillCd's shape (a variant may carry
    its own duration — none does today — otherwise the skill's applies).
  - ui.js's badge-variant site passes `(sk, v)`; the two base sites keep
    their single-arg calls (v undefined falls through to the skill's field —
    byte-identical to the legacy read).
- **The defect (live on the deployed build, HEAD-reproduced):** the variant
  badge title read the variant entry ALONE — `skillCostText(v)` has no skill
  fallback, while the cast gates charge through `skillMana(sk, v)`, which
  does. Every variant WITHOUT its own mana field rendered no cost text while
  its cast still charged the skill's base cost: all twelve Bone Choir +
  Duskshot variants (the B-019/B-025 descs never carried mana copy — B-121's
  single-sourcing preserved the ember half's byte-identity via explicit
  variant mana fields and left the omission standing). Attested Grave Bulwark
  charged 12 mana behind a tooltip that said nothing; Ossuary Plate dropped
  BOTH the enforced "for 8 s" and the " · 20 mana". The asymmetry was the
  B-121 class in its last hiding place: charge rule and display rule resolving
  differently for the same input.
- **The variant effect-number audit (the companion practice's second half):**
  every number quoted in every variant desc verified against its cast site —
  all 22 variant claims + the base "fan of five arrows" claim MATCH (table
  below). No live lie. Four approximations recorded (not drift): Skull Crack
  "+60% damage" multiplies the PHYSICAL part only (the fire portion rides
  unmultiplied — the dominant term is phys; the B-019 "siege hammer" comment
  owns the framing); Rending Flurry "swings 60% faster" is 58.3% (cd
  0.38→0.24, rounding); Grave Bulwark "double life" is ×2.1; the crit
  re-rolls (Threadneedle +10%, Keenshot +15%) are the codebase's documented
  convention — effective chance = base + (1−base)×N% (the B-064 comment),
  the desc shorthand is accepted. Scattershot's per-bolt 75% damage is an
  OMISSION (the desc is silent, never wrong) — recorded. The latent
  divergence class (desc numbers are hand-written copies of cast constants —
  a balance pass retuning one silently lies about it) is logged as B-127,
  watch, with its lever written down.

**Why:**
- The backlog's actionable queue stayed empty (cycles 82–92) and the standing
  guidance forbids manufacturing scope — so the cycle ran the companion
  practice on the newest cluster: the single-sourced balance levers
  (B-121..B-125) + the attrition instrument (B-117), the surfaces cycles
  86–92 built. The B-091/B-119 lesson governs: a "closed" divergence-class
  claim needs a SYSTEMATIC consumer enumeration, not a spot-check — cycle 92
  enumerated the cd surface but the cost/duration pair's variant branch was
  one call site deeper than the audits reached.
- The asymmetry is exactly what the v1.0 balance pass would trip: the first
  retune of a variant's effect or the skill's cost would change the charged
  number behind unchanged (or silent) display copy.
- Judgment: the duration fix rode the cost fix in the SAME edit — same
  divergence surface (the attuned-variant tooltip), one fallback each; a
  half-fix would leave the attuned Bone Armor forms still dropping the
  enforced "for 8 s".

**Variant effect-number audit (all 22 + 1 base claim, verified against the cast sites):**
- Sear "wider arc · +50% fire · burns ×2" — arcCos cos(1.55) vs cos(1.15);
  fire ×1.5; burnDps ×2 (world.js tryStrike) ✓
- Cleave "full-circle sweep · heavy knockback" — arc check skipped; kb 5.6
  vs 3.2 ✓
- Scattershot "three bolts in a spread" — three offsets [-0.26, 0, 0.26] ✓
  (per-bolt 75% dmg recorded as an omission, never wrong)
- Threadneedle "pierces 3 foes · +10% crit" — pierce 3; chance(0.10) re-roll
  ✓ (convention)
- Emberwrap "wider ring · hurls foes back" — R 4.2 vs 2.9; kb 4.6 ✓
- Pyre "+50% damage · burns ×2" — ×1.5; burnDps ×2 ✓
- Skull Crack "heavy blow · +60% damage · heavy knockback" — phys ×1.6;
  kb 4.8 ✓ (phys-only approximation recorded)
- Rending Flurry "swings 60% faster" — cd 0.38→0.24 = 58.3% ✓ (rounding)
- Grave Bulwark "skeletons rise with double life · slower" — maxHp ×2.1;
  speed 3.0 vs 3.5 ✓ (×2.1 approximation recorded)
- Keen Dead "skeletons strike critical (20% · ×1.8)" — critChance 0.2;
  ×1.8 exact (summons.js updateMinions) ✓
- Ossuary Plate "+60% absorption" — absorb ×1.6 exact ✓
- Ember Shroud "attackers catch fire while plated" — shroudLive retaliation
  in hurtPlayer, lands even on a fully-absorbed hit (B-065) ✓
- Shatter Blast "+50% damage" — ×1.5 exact ✓
- Grave Chain "the blast leaps through nearby corpses" — 8 hops, 75%/hop ✓
- Keenshot "+15% crit on the shot" — chance(0.15) re-roll ✓ (convention)
- Rending Shot "pierces 2 foes · +20% damage" — pierce 2; ×1.2 exact ✓
- Galestorm "seven arrows, wider fan" — n 7; spread 0.66 vs 0.44 ✓
- Siege Volley "three heavy arrows · knockback" — n 3; pct 0.85; kb 3.4 ✓
- Longstep "the dash reaches 50% further" — reach 3.6 vs 2.4 = exactly +50% ✓
- Breaking Step "the dash shoves nearby foes back" — kb 4.2 at 2.2 tiles ✓
- Skewer "+22% damage · heavier knockback" — mult 2.2 vs 1.8 = +22.2%;
  kb 6.5 vs 5.2 ✓
- Soulbrand "heals 30% of the damage dealt" — drain 0.3, consumed at the
  projectile hit (world.js:806) ✓ exact
- Base volley "fan of five arrows" — n 5 ✓

**Results:**
- node --check 18/18 clean.
- A/B probe (node, git-show true A/B): **144/144 pass** —
  - CLASSES table + skillMana + skillCd + skillOf byte-identical (the charge
    surface untouched); classes.js diff confined to the two helpers
    (strip-helpers equality), ui.js diff exactly ONE line (the badge-variant
    title).
  - Base-site renders byte-identical: all 11 base titles across the three
    classes (badge format + menu-card format) + single-arg call equivalence.
  - Variant-site: 8 unchanged (sear, cleave, scatter, pierce, emberwrap,
    pyre, skullCrack, flurry — byte-identical to HEAD), 14 flipped to the
    exact expected suffixes (12 cost-only, 2 cost+duration).
  - Display === charge invariant over EVERY (skill, variant) pair: the shown
    text re-derived independently from the charge resolution — 33/33 pairs.
  - Unit semantics 11/11 (null-safety, variant-wins, fallback, bare objects).
- Live probes (localhost server, window-error hook empty throughout):
  - **HEAD repro on the DEPLOYED site** (cycle 92, what users see): the
    asymmetry caught red-handed — Scattershot/Threadneedle/Emberwrap/Pyre
    carry their cost text, while Grave Bulwark/Keen Dead/Ossuary Plate/
    Ember Shroud/Shatter Blast/Grave Chain/Keenshot/Rending Shot/Galestorm/
    Siege Volley/Longstep/Breaking Step/Skewer/Soulbrand are SILENT about
    the mana their casts charge (and Ossuary/Ember Shroud drop "for 8 s").
  - **WT flip, all 33 titles across three classes**: the 14 flips exact
    ("Grave Bulwark — … · 12 mana", "Ossuary Plate — +60% absorption for 8 s
    · 20 mana", "Keenshot — … · no mana", …), the 8 unchanged byte-identical,
    every base title intact.
  - **Real-cast cross-check (display === charge through the real funnels):**
    Pyre attuned → badge "22 mana", castNova charged exactly 22; Grave
    Bulwark attuned → "12 mana", castSummon charged exactly 12 (the fallback
    path); Galestorm attuned → "10 mana", castVolley charged exactly 10.
  - **Menu card**: all 11 base skill strings present per class, re-derived
    independently from the table (the byte-identical site confirmed live).
  - Screenshot vision-clean (HUD, orbs, skill bar, minimap, belt intact);
    0 errors on every page touched.
- Standing gate sequence (stock baseline — emberfall.* keys cleared at the
  sequence start per the protocol):
  - Gate A (?soak=1&promote=3&minutes=8): 28,800 steps, 33.3 wall-s, 0
    errors, warns [], maxCrowns 3 / maxClears 3, peddlerVisits 2 / gambles 1
    / shrineVisits 2, elemHitsTaken 54, buys 2, deaths 1 (organic — the
    run-terminator path rode the B-117 ledger fields clean), storageRestored
    true, audio ok. PASS.
  - Gate B (?soak=1&daily=1&minutes=4): 14,401 steps, 18.7 wall-s, 0 errors,
    warns [], daily mode, tier normal booted through gate A's residue (the
    B-102 isolation intact), pv/g/sv 1/1/1, storageRestored true. PASS.
  - Gate C first run (defaults, 30 min): 108,000 steps, 0 errors, depth 10,
    1 organic promotion (torment @915 s), gearPicks 6 / identifies 3 /
    sockets 4/4, elemHitsTaken 168 — but **resDrops 0** against the standing
    criterion (> 0). Investigated, not waved through: (1) my diff is
    display-only — zero causal path to drops; (2) the resDrops counter wraps
    pickupGroundItem ONLY (its documented "drop -> pickup end-to-end" scope)
    while gambleOnce pushes straight into P.inv (ui.js) — a resist gear won
    at the peddler never counts, and this run had 4 gambles + maxRes 16 (the
    worn resist was gamble-sourced). The criterion miss is a supply variance
    (no natural resist drop entered the pack in this seed) + a counter-
    coverage nuance, NOT a regression. Recorded in the gate protocol below.
  - Gate C rerun (fresh draw): 108,000 steps, 142.5 wall-s, 0 errors, warns
    [the one recorded non-stall NG+ info line], depth 10, 21 descents, 1
    organic promotion (@1447 s) + 1 organic death (the B-117 path clean),
    resDrops 1 / maxRes 28 / elemHitsTaken 78, gearPicks 5 / identifies 4 /
    sockets 4/4 (100%), pv/g/sv 6/6/6, gambles 6, storageRestored true,
    audio ok. **PASS — the sequence is 3/3.**
- Normal-page regression green: Soak undefined without the knob, the run
  starts via the real button, the base badge title correct, 0 errors.

**Judgments recorded:**
- Skull Crack / Flurry / Grave Bulwark approximations + the crit re-roll
  convention + the Scattershot omission: recorded above, not chased — the
  descs are flavor copy whose numbers are within rounding of the enforced
  values; the single-source discipline (B-121..B-126) covers the ENFORCED
  number surfaces (mana/cd/duration/XP/unlock) the balance pass edits.
- Set-bonus descs, rune descs and item affix copy stay hand-written by
  design: affix VALUES are generated from the roll data (the tooltip reads
  the rolled item), set-bonus/rune descs are flavor without enforced-number
  pairs. The adjacency was checked, not assumed.
- The resDrops/gamble counter nuance is recorded in the gate protocol (BACKLOG)
  and NOT chased: the counter works as documented; extending it to the gamble
  funnel is a harness edit that would need its own verification, and maxRes
  already distinguishes "wearing a resist" from "a resist dropped". A future
  cycle that touches soak.js can fold it in for free.
- B-127 (variant effect-number single-sourcing) is recorded as WATCH, not
  shipped: no live defect (all 22 claims verified today), ~22 fields + ~22
  cast-site reads is a bigger authoring change, and its moment is the balance
  pass — which is itself gated on human signal (B-116/B-099). The B-112
  precedent (recorded as watch, shipped when it became the queue's head).

**Next priorities:** unchanged in shape — the backlog's actionable queue
stays empty. The single-sourced balance surface is now both COMPLETE (mana
B-121, XP B-122, duration B-123, cds B-124/B-125) and HONEST on every
rendering surface (cost/duration B-126, this cycle). B-116 (deep-floor
potion economy) and B-099 (monster resists) wait on the human-signal balance
pass; B-031 (per-champion inspect) and B-023b (set pity) wait on playtest
signal; B-127 (variant effect numbers) becomes relevant the moment a balance
pass starts retuning variant effects; B-020/B-063 wait on hardware. Standing
next-evidence sources: real-device feedback, human playtest sessions, and
real-run ledger data accumulating through B-117's fields.

---

## Cycle 94 — 2026-12-16 — B-128: the resDrops gate counter learns the peddler — the cycle-93 handoff closed; the counter now covers EVERY door gear can enter the pack through

**Changed:**
- js/soak.js ONLY (harness; zero game code): a count-only wrap of
  `gambleOnce` joins the B-100 elemental wraps. After a successful gamble
  (gold charged AND the pack grew), the piece that landed — `P.inv`'s last
  entry — is checked for a resist affix and counts toward `resDrops`. The
  original is saved in `orig` at install and restored at finish, exactly
  like the sibling wraps. Comments updated at the S field, the report line
  and the file header.
- Docs: BACKLOG gate-protocol note updated (the nuance is CLOSED, not just
  annotated), B-128 recorded done; this log entry.

**Why:**
- The cycle-93 log named this exact handoff: "Extending the counter to the
  gamble funnel is a harness edit for a future cycle that touches soak.js
  anyway" — this cycle is that cycle. The gap had a recorded cost: the
  cycle-93 sequence's FIRST gate C failed its resDrops > 0 criterion with
  resDrops 0 / maxRes 16 / 4 gambles — the resist stack was gamble-sourced
  and the counter's pickupGroundItem-only scope could not see it, costing an
  investigation cycle. With the funnel closed, that class of false miss is
  gone: resDrops is now end-to-end honest for every gear-into-pack door.
- The funnel set is complete by construction: the shrine sells consumables
  only (SHOP_STOCK — potions/scrolls), NG+ hoards and boss/monster loot ride
  the ground -> pickupGroundItem path, gambleOnce is the one funnel that
  pushes straight into P.inv. Ground pickup + gamble = the complete set.
- Honesty rule identical to the pickup wrap: a broke or pack-full refusal
  charges no gold and pushes nothing, so neither path leaves a trace — the
  count means "a resist piece ACTUALLY entered the pack".

**Results:**
- node --check 18/18 clean.
- Deterministic live probe battery (localhost, soak active, synchronous
  before/after deltas — JS single-threaded, so the bot cannot interleave):
  - wrap installed at start: true.
  - A resist gamble: resDrops +1, gold charged exact (gambleCost), item
    entered the pack, the counted piece IS the pushed prize.
  - B a plain (no-resist) gamble: resDrops +0, gold charged, item entered —
    the filter is selective, not a blanket count.
  - C broke refusal: resDrops +0, gold unchanged, nothing entered.
  - D pack-full refusal: resDrops +0, nothing entered, inv at INV_MAX.
  - E the other two elements count too: resFrost +1, resShock +1.
  - Restore path: Soak.stop() -> window.gambleOnce (and the sibling wraps)
    back to the originals, finishReason recorded, storageRestored true.
  - 0 errors on every page touched.
- Methodology note recorded: the FIRST probe battery ran against a
  minutes=2 soak that had already FINISHED (sim runs ~12x wall — 2 sim-min
  is ~10 wall-seconds), so finish() had restored the overrides and the probe
  measured the original gambleOnce (wrapInstalled false, resDelta 0 on a
  resist piece — the pre-B-128 behavior, reproduced by accident). The rerun
  on a live 30-min soak flipped every result. A finished-soak page looks
  healthy to Soak.report() (the last report is still there) — probes must
  check `active` first.
- Standing gate sequence (stock baseline — emberfall.* keys cleared at the
  sequence start per the protocol):
  - Gate A (?soak=1&promote=3&minutes=8): 28,800 steps, 32.7 wall-s, 0
    errors, warns [], maxCrowns 3 / maxClears 3 (the forced ladder), 3
    organic deaths (the run-terminator path), peddlerVisits 1 / gambles 0 /
    shrineVisits 3, elemHitsTaken 75, buys 1, storageRestored true, audio
    ok. PASS.
  - Gate B (?soak=1&daily=1&minutes=4): 14,401 steps, 18.7 wall-s, 0
    errors, warns [], daily mode, tier normal booted through gate A's
    residue (B-102 isolation intact), pv/g/sv 1/1/1, sockets 1/1, gambles 1
    (the won piece carried no resist — resDrops 0 is the CORRECT read for
    it; the funnel counts res pieces only), storageRestored true. PASS.
  - Gate C (defaults, 30 min): 108,000 steps, 168.3 wall-s, 0 errors, warns
    [the two recorded non-stall NG+ info lines — torment @839 s, hell
    @1561 s], depth 10, 22 descents, 2 organic promotions, pv/g/sv 5/5/6,
    gambles 5, resDrops 4 / maxRes 58 / elemHitsTaken 148 / elemDealt 628,
    gearPicks 5 / identifies 5 / sockets 7/7 (100%) / equips 25, buys 13 /
    salvages 2, storageRestored true, audio ok. PASS — the sequence is 3/3.
- Normal-page regression green: Soak undefined without the knob, the run
  starts via the real Descend button (playing, depth 1, 55 hp), 0 errors,
  screenshot vision-clean (HUD, orbs, skill bar, minimap, belt intact).

**Judgments recorded:**
- The wrap counts the piece `gambleOnce` pushes (P.inv's last entry after a
  successful call) rather than re-rolling or inspecting GAME.gambleFinds —
  the push site IS the truth of "entered the pack", and the gold-charged +
  inv-grew gate makes the check fire only on a real gamble.
- No gate CRITERION changed: resDrops > 0 remains gate C's requirement —
  the fix makes the criterion stricter in honesty (a gamble-sourced stack
  can no longer hide behind a 0), not looser. The protocol's "read the pair
  together" nuance is retired with the funnel closed.
- The counter stays count-only; no new report fields — maxRes already
  distinguishes "wearing a resist" from "a resist entered", and the two
  res-path counters together now mean what they always claimed to mean.

**Next priorities:** unchanged in shape — the backlog's actionable queue
stays empty. B-116 (deep-floor potion economy) and B-099 (monster resists)
wait on the human-signal balance pass; B-031 (per-champion inspect) and
B-023b (set pity) wait on playtest signal; B-127 (variant effect numbers)
becomes relevant the moment a balance pass starts retuning variant effects;
B-020/B-063 wait on hardware. The standing gate's res-path counters are now
end-to-end honest, so the next human-run ledger + gate data starts from a
trustworthy instrument.

## Cycle 95 — 2026-12-16 — B-129: the ledger's tamper guard completes at the field level — a corrupt record shape can no longer poison the balance report (the B-109 rule, its last hiding place)

**Changed:**
- js/telemetry.js ONLY (game code, one funnel): `runRecord(r)` — the
  record-SHAPE predicate — and `loadRunLog`'s filter now rides it. The
  check requires every field the report's arithmetic and the chronicle's
  display consume, with the type `logRunEnd` writes: ts/class/outcome as
  written, depth/level/kills/gold/time as numbers, and killerBase as null
  OR string (null is the victory record's — describeCause's victory path —
  every death record carries a string). The B-109 comment is kept and
  extended (the rule completed at the field level, pointer to runRecord's
  header).
- Docs: BACKLOG (B-129 recorded done at rank 1, table re-ranked, Done
  entry), KNOWN_ISSUES (the HOF-store shape gap recorded as a low watch
  item with its lever — see judgments), ROADMAP (one-line v1.0 note),
  this log entry.

**Why:**
- Companion practice on the telemetry/ledger cluster — the instrument the
  gated balance pass (B-116/B-099) will consume. Cycles 93/94's theme was
  instrument honesty; this cycle verified the ledger's READ side the way
  cycle 86 verified its WRITE side.
- The probe battery found a real wart: B-109's guard (cycle 79) drops
  non-object ELEMENTS, but a record that PASSES the object check and lacks
  the run shape — `{}`, string depths, null kills — sailed through and
  poisoned the read path exactly the way B-109's own written rule forbids
  ("tampered values must not poison the read path"): NaN through the whole
  report ("avg depth NaN", "NaNmNaNs", "undefined 1r/0w", "depth of death:
  NaN:undefined"), a garbage chronicle row ("undefined NaN" date, undefined
  cells), and — worse than either — the poison PERSISTED, because the
  corrupt record sat in the ledger until it rolled out of the 60-run
  window. HEAD-reproduced live with the exact signatures before any fix.
- The field set is safe by construction: every record the game ever wrote
  carries all of them — verified against the B-011 FIRST record shape via
  git (`git show` of telemetry.js at its birth: ts/seed/class/outcome/
  depth/level/kills/gold/time/how/killer/killerBase/variants all present),
  and the killerBase-null victory case verified in code + probe (P12).

**Results:**
- node --check 18/18 clean.
- Probe battery (localhost, synthetic ledgers, 13 probe groups):
  - P0 empty ledger: n=0, "no runs logged yet", attrition null, avgDepth "—" ✓
  - P1 one legacy pre-B-012 record (no mode/tier/clears/attrition):
    attrition line correctly SUPPRESSED (the B-117 era gate), burning ×1,
    "10m00s" ✓
  - P2 mixed-era ledger (2 legacy + 3 post-B-117): n=5, wins 1, deaths 4;
    byClass ember 3r avg 4.3 best 6 / bone 1r 8.0 / ranger 1r1w 10.0;
    topKillers Husk ×3 + burning ×1; depthHist {2,5,6,8}; attrition rides
    the 3 recorded runs only — drunkHp 7 → avg 2.3, drunkMp 4 → 1.3,
    foundHp 8 / foundMp 5, boughtHp 3 / boughtMp 1, avgDmgTaken 233 =
    (250+350+100)/3, avgMpFloorPct 72 = (40+100+75)/3 — every number exact
    against hand computation; avgDepth 6.2; "10m44s" ✓
  - P3 victory-only ledger: wins 1, no killer-histogram entries, empty
    depthHist ✓
  - P4 B-061 time formatting: avg 119.5 → round 120 → "2m00s", no m60s ✓
  - P5 POISON (HEAD): [valid, {}] → n=2, "avg depth NaN", "NaNmNaNs",
    "undefined 1r/0w", "depth of death: NaN:undefined", chronicle row with
    "undefined NaN" date + undefined cells — the wart, exact signatures ✓
  - P6 POISON (HEAD): field-type tamper (string depth, null kills,
    "abc" time, numeric outcome, null class) → depthSum "0x" (string
    concatenation), "9 kills" counted, NaN gold/time — same poison family ✓
  - P7 HOF folding: deepest tie-break (same depth + kills → first ts, 500),
    mostKills strict (first achiever kept, 2000), mostGold (1000),
    swiftKing fed by the B-059 promotion feat record (outcome "promotion",
    ts 3000) ✓
  - P8 rolling window: 60 records + one logRunEnd → 60, oldest shifted out
    (w0 → w1 first), newest is the real record ✓
  - P9 chronicle: 15 records → 12 rows (CHRON_RECENT), newest first
    (r14 → r3) ✓
  - P10 backfill: empty HOF + ledger → renderChronicle seeds the HOF
    (deepest 9 / mostKills 77 / mostGold 666) ✓
  - P11 menu ledger line via UI.updateBest: "ledger — 2 runs · 1 win ·
    avg depth 6.5 · slain most by Husk" ✓
- WT FLIP (post-fix, same battery):
  - P5 flip: {} DROPPED → n=1, avgDepth "3.0", clean report, chronicle one
    clean row, no "undefined" anywhere ✓
  - P6 flip: the field-type poison record DROPPED → n=0, "no runs logged
    yet" ✓
  - P6b mixed [valid, {depth:"x"}, null, "junk", 42, [], [1,2,3]] → n=1 —
    the B-109 shapes AND the B-129 shapes all dropped, the valid record
    rides ✓
  - P6c SELF-HEAL: 7 raw store entries → one logRunEnd → 2 entries, every
    one shaped — the next write cleans the store (the B-109 convention,
    proven) ✓
  - P12 the subtle case: a victory record with killerBase null SURVIVES
    (n=1, wins 1) — the null-permitted check does not eat victory records ✓
  - A/B regression: P0–P4 + P7–P11 re-run on the fixed build — every
    output BYTE-IDENTICAL to the pre-fix baseline (report texts, counters,
    chronicle rows, menu line). The diff is confined to the filter; only
    junk shapes change behavior.
- Normal-page regression green: Soak undefined without the knob; the real
  Descend button starts a run (playing, depth 1, 11 monsters, runTime
  advancing); a forced death through the real hurtPlayer funnel → the death
  screen (cause "Lost to the dark", depth 1, 24-field record, well-shaped);
  0 errors; screenshot vision-clean.
- Standing gate sequence (stock baseline — emberfall.* keys cleared at the
  sequence start: bestDepth, runs, chronicle, class, ledger):
  - Gate A (?soak=1&promote=3&minutes=8): 28,800 steps, 34.2 wall-s, 0
    errors, warns [], maxCrowns 3 / maxClears 3 (the forced ladder), 1
    organic death, peddlerVisits 2 / gambles 1 / shrineVisits 2,
    elemHitsTaken 62, storageRestored true, audio ok. PASS.
  - Gate B (?soak=1&daily=1&minutes=4): 14,401 steps, 16.8 wall-s, 0
    errors, warns [], daily mode, tier normal booted through gate A's
    residue (B-102 isolation intact), pv/g/sv 1/1/1, gambles 1, sockets 1,
    storageRestored true. PASS.
  - Gate C (defaults, 30 min): 108,000 steps, 160.4 wall-s, 0 errors, warns
    [the one recorded non-stall NG+ info line — torment @833 s], depth 10,
    20 descents, 1 organic promotion, 1 organic death (the run-terminator
    path ran organically), pv/g/sv 5/5/5, gambles 4, resDrops 2 / maxRes
    14 (the B-128-complete res-path criterion), gearPicks 7 / identifies 5
    / sockets 4 / equips 24, buys 9 / salvages 2, maxRunesHeld 10,
    storageRestored true, audio ok. PASS.
  - Death sweep (?soak=1&die=1&promote=1&minutes=8 — the B-111 rule: a
    cycle touching ledger paths runs it alongside the sequence): 28,800
    steps, 27.5 wall-s, 0 errors, warns [], 14 runs finished, 14 forced
    deaths through the real hurtPlayer funnel, maxCrowns 1 / maxClears 1
    (the promotion ladder walked ACROSS deaths), storageRestored true.
    PASS — every one of the 14 logRunEnd writes rode the new filter and
    came back well-shaped.
  - The sequence is 4/4.

**Judgments recorded:**
- Drop, not coerce — the B-109 convention (the next write self-heals the
  store, proven by P6c's 7→2). Coercion would invent data: a `{}` coerced
  to depth 0 pollutes averages differently than a drop, and "honest about
  its sample" is the rule the whole era-gating scheme (B-117) is built on.
- The required field set is the MINIMUM that guarantees no poison: the six
  numeric/string fields the arithmetic consumes + ts (the chronicle's date)
  + killerBase (the histogram key; null permitted for the victory shape).
  Display-only optional fields (seed, how, variants, the eight attrition
  fields) are NOT required — they are era-gated or guarded at their reads,
  and requiring them would drop legitimate pre-B-117 records.
- The HOF store gets no shape guard this cycle — recorded as a KNOWN_ISSUES
  low, not chased: adversarial-only (every HOF write is game-controlled —
  whole ledger records or promotion feats), chronicle-screen-only, no
  crash (every card read is a property access on the guarded value), and
  the write path does not self-heal a garbage card (updateHallOfFame only
  replaces when a record beats the stored one). The lever is recorded (a
  card-shape check in loadHof mirroring runRecord) for the day it matters.
- Methodology note: the FIRST flip probe ran against a CACHED pre-fix
  telemetry.js (http.server serves 200 with Last-Modified but the browser
  kept the old copy; the flip "failed" until a Network.setCacheDisabled
  reload + a typeof-runRecord check). Live-verification cycles that edit a
  served JS file must confirm the new symbol is loaded before reading
  behavior — the cache is silent.
- The fix touches the READ funnel only: no writer changed, no record shape
  changed, no RNG consumed, no balance number moved — pure divergence-
  prevention on the instrument, the B-121/B-126 pattern applied to storage.

**Next priorities:** unchanged in shape — the backlog's actionable queue
stays empty. B-116 (deep-floor potion economy) and B-099 (monster resists)
wait on the human-signal balance pass; B-031 (per-champion inspect) and
B-023b (set pity) wait on playtest signal; B-127 (variant effect numbers)
becomes relevant the moment a balance pass starts retuning variant
effects; B-020/B-063 wait on hardware. The ledger instrument is now
tamper-complete at BOTH levels (elements — B-109 — and fields — B-129), so
the next human-run ledger + gate data starts from a read path that cannot
be poisoned by a corrupt record.

---

## Cycle 96 — 2026-12-16 — B-130 + B-131: the codex/chronicle cluster's companion practice — the "six fixed fates" prose meets its nine-uniques table, and the ledger's dead wins counter retires (the B-059 dead-feeder class on the two player-facing read sites B-059 missed)

**Changed:**
- **B-130 (js/codex.js):** the Uniques section's prose "Six fixed fates — one
  for every kind of greed" is now derived from the live table: `UNIQUES.length`
  fixed fates across `Object.keys(slotCounts).length` kinds of greed, with the
  per-slot multiplicity derived too ("some kinds wear up to N names" when any
  slot carries more than one). The stale comment ("a collection of six") went
  with it.
- **B-131 (js/telemetry.js + js/chronicle.js + js/ui.js):** `ledgerKings(log)`
  is the new one rule — kings felled = Σ `clears` (B-060) + one per LEGACY
  victory record (pre-B-037 era); it rides `telemetryReport`'s return as a
  new additive `kings` field, and BOTH player-facing read sites now read it:
  the chronicle summary's "N kings felled" line and the menu ledger line
  (formerly "N wins"). The console balance digest's `wins` text/count stays
  untouched (recorded judgment below).

**Why:**
- The cycle's audit was the companion practice on the codex/chronicle
  cluster — the reference screens the cycle-49/75 audits touched, but the
  B-098/B-037-era changes since then had never been swept against their
  prose. Two real warts surfaced, both of the project's own recorded classes:
- **B-130 is the B-054/B-121 stale-prose class, in its most direct form.**
  B-098 (cycle 71) added three elemental chase uniques (The Last Furnace,
  The Frozen Hour, Eye of the Tempest) to the six original slot uniques —
  nine now. The codex's section HEADER derives the count ("0 / 9" on a fresh
  bestiary) while the paragraph right under it still read "Six fixed fates"
  — the stale line sat directly beneath the live counter contradicting it.
  The codex header's own promise ("every number and name here is rendered
  from the LIVE game tables … so the codex can never drift from the game it
  describes") was violated by exactly this line. The cycle-75 companion
  practice reviewed the elements section B-105 added and did not re-sweep
  the pre-existing sections — the gap this cycle closed.
- **B-131 is the B-059 dead-feeder class on the two sites B-059 missed.**
  B-037 made `logRunEnd("victory")` unreachable (the King's fall promotes;
  `GAME.onVictory` is documented UNREACHABLE in main.js), so a count read
  from `outcome === "victory"` can never move again for any record the game
  can still write. B-059 (cycle 51) fixed the HOF Swiftest King card's
  feeder (promotions now fold a feat record) — but the chronicle summary's
  "N kings felled" and the menu ledger line's "N wins" were missed: a player
  who felled two kings via promotion and then died saw "0 kings felled" /
  "0 wins" — the menu and the chronicle contradicting the per-row ×N-kings
  chip (B-060) that rides the SAME records. The feeders exist: `clears` on
  every B-060-era record, and legacy victory records (pre-B-037 ledgers
  still inside the 60-run window) each count one king.

**Results:**
- HEAD reproduction first (the standing discipline), on the local server
  with a synthetic mixed-era ledger (legacy victory + clears=2 + clears=1 +
  plain daily death):
  - codex: header "The Uniques 0 / 9" + paragraph "Six fixed fates — one for
    every kind of greed." — the contradiction, live;
  - menu line: "ledger — 4 runs · 1 win · avg depth 7.3 · slain most by Husk"
    — the three promotion kings invisible, only the legacy victory counted;
  - chronicle summary: "the ledger remembers the last 4 runs · 1 king felled ·
    1 daily descent" — same dead feeder.
- node --check 18/18 clean.
- WT flip (cache-disabled reload — the cycle-95 methodology note proved
  load-bearing again: the first reload served the OLD telemetry.js, caught
  by the `typeof ledgerKings` symbol check before any behavior read):
  - menu line: "ledger — 4 runs · 4 kings felled · avg depth 7.3 · slain
    most by Husk" ✓ (1+2+1, the legacy victory counted once);
  - chronicle summary: "…4 kings felled · 1 daily descent" ✓;
  - codex: "9 fixed fates across 6 kinds of greed — some kinds wear up to 2
    names." under the header's "0 / 9" — the contradiction gone, every number
    table-derived ✓; all nine unique rows still render ✓;
  - ledgerKings unit probes 5/5 exact against hand computation: empty → 0,
    legacy victory → 1, clears-only → 3, mixed-era → 4, no-clears-field era
    record → 0 (honest about its sample);
  - the chronicle's per-row end column KEEPS the legacy "👑 The King falls"
    branch (a pre-B-037 victory record in the window still reads honestly —
    era-honesty preserved, nothing reinterpreted).
- Normal-page regression green: empty ledger → menu line empty + chronicle
  "no run has ended yet"; a REAL run through the real Descend button →
  forced death through the real hurtPlayer funnel → death screen → Rise
  Again → the REAL record renders "ledger — 1 run · 0 kings felled · avg
  depth 1.0 · slain most by Cinder Imp" (0 is the honest read for a depth-1
  death); the codex pause-path opens, its back button returns to the frozen
  `paused` state (the B-028 contract); 0 errors; screenshot vision-clean.
- Standing gate sequence (stock baseline — emberfall.* keys cleared at the
  sequence start per the cycle-76/77 protocol):
  - Gate A (?soak=1&promote=3&minutes=8): 28,800 steps, 33.0 wall-s, 0
    errors, warns [], maxCrowns 3 / maxClears 3, 3 organic deaths, pv/g/sv
    1/1/3, elemHitsTaken 96, storageRestored true. PASS.
  - Gate B (?soak=1&daily=1&minutes=4): 14,401 steps, 15.8 wall-s, 0 errors,
    warns [], tier normal booted through gate A's residue (B-102 isolation
    intact), pv/g/sv 1/1/1, storageRestored true. PASS.
  - Gate C (defaults, 30 min): 108,000 steps, 169.4 wall-s, 0 errors, the
    one warn the recorded non-stall NG+ info line (promotion — tier hell,
    clears 2 @1457 s — the normal signature), depth 10, 22 descents, 1
    organic promotion, pv/g/sv 5/5/6, gambles 5, resDrops 4 / maxRes 30
    (the B-128-complete res-path criterion), gearPicks 7 / identifies 5 /
    sockets 8 / equips 32, storageRestored true. PASS.
  - Death sweep (?soak=1&die=1&promote=1&minutes=8 — the B-111 rule: this
    cycle touches ledger read paths, so it runs alongside): 28,800 steps,
    31.6 wall-s, 0 errors, warns [], 14 runs finished, 14 forced deaths
    through the real hurtPlayer funnel, the promotion ladder walked ACROSS
    deaths (maxCrowns 1), storageRestored true — every one of the 14
    logRunEnd writes rode the modified telemetryReport (new kings field)
    clean. PASS.
  - The sequence is 4/4. The soak harness has zero coupling to the changed
    surfaces (its own report(); verified by grep), and gate A's 3 finished
    runs exercised the new report field organically.

**Judgments recorded:**
- The console balance digest's `wins` count and text are NOT changed: the
  report is the developer-facing B-116/B-099 instrument, and "wins" there
  means "ledger records that ended in victory" — still a coherent,
  era-honest concept over legacy/synthetic records, and the balance pass
  reads the raw fields (including `clears`), not the digest text. The
  additive `kings` field gives any future consumer the honest count without
  redefining the old one.
- The era-gap honesty: records from the B-037..B-060 window carry no clears
  field, so kings felled in that window are uncountable — the count is
  honest about its sample (the B-117 convention) and self-heals as the
  60-run window rolls. No reader gates a line on clears presence here
  because the lines already existed pre-B-060 and the per-row chip (B-060)
  set the precedent: absent field = contributes zero, not "unknown".
- The codex line derives the slot multiplicity instead of hardcoding "two":
  a future unique that triples a slot's names would read "up to 3" with no
  edit — the header's promise, applied to the last hand-written number in
  the section.
- The HOF store shape gap (cycle 95's recorded KNOWN_ISSUES low) stays
  recorded and unchased — this cycle's audit re-confirmed it is the only
  remaining unguarded read surface, and the lever stands.
- Cluster audit completeness (recorded so it is not re-reviewed): every
  remaining codex claim was verified against the live tables this cycle —
  rarity affix counts (rollItem: magic 1–2, rare 3–4, unique + bonus at
  depth ≥ 4 ✓), champion affix counts (depth ≥ 4 ? 2 : 1 ✓), stoneskin ×1.9
  / swift ×1.32 / burn linger 1.4 s ✓, the imp's Normal-fire chip
  (elemFracFor's max(f, 0.25) ✓ — the codex's "even on Normal" claim is
  TRUE), the tier elem shares (45%/75% from TIERS ✓), the 75% resist cap
  (recalcStats ✓), the 35% warden floor (wardenFrac ✓), the per-Clock elem
  lean (+0.05 ✓), the zone bands (zoneName ✓), the number tints (hitTint ✓),
  the socket-identify-first rule (socketRuneOnItem ✓), the promotion prose
  (B-054 ✓). The chronicle's chips (daily/tier/kings) and the HOF card
  feeders (B-059 promotion feat ✓) re-verified. The cluster is
  review-clean on top of B-130/B-131.

**Next priorities:** unchanged in shape — the backlog's actionable queue
stays empty. B-116/B-099 wait on the human-signal balance pass (the ledger
now carries an honest kings count for the next pass to read), B-031/B-023b
wait on playtest signal, B-127 waits on a balance pass that retunes variant
effects, B-020/B-063 wait on hardware. The reference screens now agree with
every table they describe, and the ledger's player-facing counts are alive
again — the next human-run ledger + gate data reads honestly end to end.

---

## Cycle 97 — 2026-12-16 — Verification + companion audit: the loot-generation / gamble / tier cluster reviewed clean; the live build re-verified green (no game-code change — the actionable queue stays empty)

**Changed:**
- **No game code.** A verification + companion-audit cycle. The backlog's
  actionable queue is empty (every remaining item is signal- or
  hardware-gated), and the audit found no defect worth a change, so the
  standing rule holds: verify and record rather than manufacture scope.
- The companion audit targeted the **loot-generation / gamble / tier cluster**
  (`items.js` rollItem / rollRarity / lootDepth + the `ui.js` peddler gamble
  funnel + `recalcStats` consumption) — the generation side had not had a
  dedicated review since B-098's element uniques (cycle 71) and B-023's set
  pieces (cycle 24); cycle 54's loot-drop review centered on `world.js`
  drop/pickup, and cycle 96's codex sweep touched only rollItem's affix
  counts.

**Why:**
- Loot is pillar 2 ("loot is the loop") — a generation bug (an unreachable
  unique, an impossible affix, a produced-but-unread stat) quietly undermines
  the whole loop, so the cluster deserved a dedicated sweep.
- With the actionable queue empty, the thin-cycle discipline is the companion
  practice: a focused review that either finds a real wart or records a
  cluster review-clean so it is not re-reviewed.

**Results:**
- node --check 18/18; working tree clean at cycle 96's commit — the build is
  byte-identical to the one that passed the cycle-96 gate sequence 4/4, so no
  gate re-run was needed (a no-code cycle carries no regression risk); a fresh
  browser playtest re-confirmed it green.
- Live browser verification (local server, real #btn-descend run): boot clean
  (menu -> playing, ember, 55/55 hp), 0 JS errors throughout, screenshot
  vision-clean (iso dungeon, lighting, orbs, HUD all render).
- Loot generation, 400 rollItem rolls across depths 1-10: zero malformed
  items; every produced stat key is one recalcStats reads (no dead stats);
  unid === (rarity !== common) on every roll; uniques socket-less by contract;
  rarity spread sensible.
- Reachability: all 9 UNIQUES slot-reachable, all 10 SETS pieces well-formed,
  all 11 RUNES droppable (uniform pick(RUNE_IDS)).
- Gamble pity funnel exact: pity >= 9 forces the next coin rare, a natural
  rare/unique/set resets it, dry coins increment it (max observed pity 9). The
  "/10" display denominator is CORRECT — the guaranteed coin needs pity 9 +
  one more roll = a 10-coin cycle; the counter reaching 8 then switching to
  "guaranteed rare" is intentional clarity, not an off-by-one. NOT a bug.
- lootDepth tier scaling matches its contract: normal +0, torment +3, hell +6,
  +2 per Clock.
- Broad scans clean: no TODO/FIXME/HACK markers, no dead functions (every
  helper has a call site), all loose-equality hits are the `!= null` idiom.

**Judgments recorded:**
- The pity numbers (threshold 9 at two sites, the "/10" text) are a latent
  single-sourcing divergence (the B-112/B-121 class), recorded per B-127's
  "record, don't chase speculatively" discipline — the values match today and
  the pity rides the balance pass, so it is NOT chased now.
- The HOF store shape guard (cycle 95's KNOWN_ISSUES low) stays recorded and
  unchased — adversarial-only, every HOF write is game-controlled.
- The loot-generation / gamble / tier cluster is review-clean on top of this
  audit (recorded so it is not re-reviewed).

**Next priorities:** unchanged in shape — the actionable queue stays empty.
B-116/B-099 wait on the human-signal balance pass, B-031/B-023b on playtest
signal, B-127 on a balance pass that retunes variant effects, B-020/B-063 on
hardware. The build is verified green and the loot loop's generation side is
now recorded review-clean; the next real-run ledger + gate data reads honestly
end to end.

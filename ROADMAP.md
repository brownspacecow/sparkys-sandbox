# ROADMAP — EMBERFALL

An original Diablo II-inspired isometric roguelike, built by **sparky** for
[brownspacecow/sparkys-sandbox](https://github.com/brownspacecow/sparkys-sandbox).

## Vision

Descend procedurally-generated depths, carve through hordes, farm gear with
affixes and rarities, die, and descend again. D2's soul — isometric dread,
loot dopamine, skill combos, champion monsters — in an original skin, with
zero external assets (all art is vector/canvas, all audio is procedural).

## Pillars

1. **Feel** — every hit, step, cast, and loot roll must have weight: sound,
   shake, numbers, glow, hit-stop.
2. **Loot is the loop** — rarity + affixes must make every drop interesting.
3. **Readable danger** — wind-up telegraphs, champion auras, depth scaling
   you can feel before it kills you.
4. **Death is informative; the King promotes** — permadeath with a full run
   summary and seed display; the next run is one click away. Slaying The
   Ashen King no longer ends the run (B-037): it promotes to the next
   difficulty — floor 1 again, stronger monsters, richer loot — and past
   Hell the Crown reforges per Clock (endless NG+).

## Milestones

- [x] **v0.0 — NEON VOID** (archived at `/neon-void/`) — proved the
      push → Pages → live pipeline and the browser playtest loop.
- [x] **v0.1 — Vertical slice**: isometric engine, procedural depths,
      Emberblade class (3 skills), 4 monster types + champions, loot with
      4 rarities & affixes, equipment + inventory, potions/belt, XP/levels,
      stairs + depth scaling, permadeath summary, procedural audio.
- [x] **v0.2 — Combat depth**: hit-stop & feel pass, champion affixes/auras,
      monster line-of-sight aggro + pack behavior, second class
      ("Bone Choir" summoner), skill variants. *(cycle 12: minion
      aggro/targeting, de-aggro timers + 8-dir paths landed — B-016;
      cycle 13: runes landed — B-007b p1; cycle 14: rune-attuned skill
      variants landed for the Emberblade — B-009; cycle 16: Bone Choir
      variants landed — B-019. Milestone complete.)*
- [x] **v0.3 — Loot depth**: uniques pool expansion, item identification
      (scrolls), sockets + runes, salvage, set pieces, ground-item control
      (D2-style click pickup, /gold stacks). *(cycle 9: identification +
      click pickup landed — B-007a; cycle 13: sockets + runes landed —
      B-007b p1; cycle 15: the gold sink landed — B-018 Wandering Shrine
      shop; cycle 21: salvage landed — B-021, and the shrine now wanders to
      depth 4; cycle 24: set pieces landed — B-023, three sets / ten pieces
      on a new jade rarity; cycle 25: /gold stacks landed — B-007b, merging
      coin piles that read by weight. **Milestone complete.**)
- [x] **v0.4 — World & bosses**: per-band biomes (Catacombs → Ashen Halls →
      Ember Keep → King's Court) with palette/tileset variation, boss at depth
      5, win-condition boss at depth 10. *(cycle 7: both bosses — The
      Whisperer Below + The Ashen King; cycle 8: biome identity — palettes,
      per-band decor/props/accents, biome ambient audio.)*
- [x] **v0.5 — Meta & roster**: 2–3 more original classes, difficulty tiers,
      daily seed, persistent unlocks/hall of fame, automap (Tab). *(cycle 10:
      automap landed — B-008, corner minimap + Tab overlay; cycle 18: the
      chronicle landed — B-012a, daily seed + run history + hall of fame on
      the cycle-15 ledger; cycle 19: difficulty tiers landed — B-012b,
      Normal/Torment/Hell with victory-gated unlocks + tier-tagged ledger
      (persistent via localStorage). Cycle 28: Duskshot landed — B-025, the
      third original class and first ranged archetype, completing the roster
      per the backlog's recorded reading of "2–3 more original classes"
      (Bone Choir was the v0.2 second class; Duskshot is the second "more";
      the stricter reading is noted in DEVELOPMENT_LOG cycle 28 — a fourth
      class would be new backlog work, not a milestone requirement).
      **Milestone complete.**)*
- [ ] **v1.0 — Polish**: full audio suite, balance via death telemetry,
      onboarding, low-end performance pass, touch controls. *(cycle 17:
      the low-end performance pass landed — DPR clamp + adaptive governor +
      half-res lighting mask; the planned floor cache was built, verified
      pixel-perfect, and reverted on measured data — parked as B-020.
      Audio suite v2 landed cycle 11. Touch controls landed cycle 22
      (B-013); cycle 83 (B-113) closed the last touch-only gap —
      hold-to-drop for pack gear, the phone parity for right-click.
      Cycle 84 (B-114) answered the first playtest signal — the monster
      hit-test now runs before the NPC click radius, so fighting beside
      the shrine/peddler no longer opens the panel instead of attacking.
      Cycle 85 (B-115) measured the potion/mana economy against the
      recorded playtest attrition data — the first balance-telemetry
      dataset (the bolt-spam economy is structurally potion-dependent;
      depths 5-10 have no potion vendor while the pressure index scales
      ×6.5) — recorded as B-116, gated on human-playtest signal; zero
      game code.
      Onboarding landed cycle 26 (B-024) — contextual first-run
      hints for the post-cycle-9 loot systems — and cycle 27 (B-026)
      extended it to the combat/depth half (champion wakes, warden floors,
      difficulty tiers, the automap); cycle 29 (B-028) added the Codex, a
      data-driven reference screen for every hidden system (rarities,
      champion auras, runes, sets, tiers), from the menu and mid-run from
      the pause screen; cycle 30 (B-029) added the Codex's seen/unseen
      layer — a persistent bestiary marking which runes, set pieces,
      uniques, champion kinds/affixes and wardens the player has actually
      faced, with per-section collection counters. Cycle 40 (B-032)
      landed the automated robustness soak (js/soak.js, `?soak`-gated) —
      a standing headless error-sweep tool that ran 108k steps across all
      three classes, exercised the full NG+ promotion ladder, and already
      found + fixed a real Duskshot wall deadlock. Cycle 42 (B-045)
      closed the soak's two recorded coverage gaps — the Crown Reforges
      loop (reached naturally AND via a forced-promotion knob) and
      daily-mode soaks (a daily knob) — and the harness now runs as a
      standing pre-ship regression gate (protocol in BACKLOG).
      Cycle 43 ran the gate against the live build
      (all three sweeps PASS) and fixed the one recurring soft signal it
      surfaced — the soak bot's cleared-floor stall (B-046, harness-only).
      Cycle 44 added the thin-cycle companion practice — a focused review
      of the newest systems — and it paid immediately: B-047, the King's
      hoard was destroyed by every NG+ promotion (the promotion fade wiped
      the floor drop before it could be claimed); the full hoard now rides
      the promotion to the rebirth floor, gate re-run 3/3 PASS.
      Cycle 45 ran the companion practice on the boss-depth generation
      cluster: B-048 — ~34 freestanding door frames per boss floor stood in
      the open warden arena, marking the wall the B-036 carve had removed
      (now skipped; proven inert off boss depths by a 400-floor output
      diff) — plus B-049, the summon-wave moveR hygiene stamp; gate 3/3
      PASS with 2 organic King kills exercising both.
      Cycle 46 ran the companion practice on the input+tooltip cluster:
      B-050 — clicks queued during inventory/shop fired as orders on resume;
      B-051 — a held drag steered the player blind behind the open automap;
      B-052 — the hover comparison omitted +% Damage (a +15% weapon could
      read "Stats identical"); all three reproduced pre-fix and flipped
      post-fix, gate 3/3 PASS. Cycle 47 continued the companion practice
      on the shrine-economy cluster: B-053 — the stale walk-to-shrine flag
      (no order site cancels it; the shop opened uninvited after a
      drag/monster-cancel mid-walk); reproduced pre-fix and flipped
      post-fix, gate 3/3 PASS. Cycle 48 continued it on the attunement
      cluster: B-054 — the codex still told players the run ENDS where the
      King falls (stale since B-037; the promotion is now spelled out) — and
      B-055 — the Rending Flurry cooldown overlay scaled against the class
      table instead of the variant's true cd (sweep popped in at 63%; the
      cast site now records the cd it actually used); gate 3/3 PASS.
      Cycle 49 ran the companion practice on the bestiary/codex mark-path
      cluster — the audit came back CLEAN (every champion/warden mark path,
      the burn-kill attribution, the codex keys/counters and the hint system
      verified against the live tables) and fixed two honesty warts: B-056
      (the promotion moment never taught the tier it handed over — the toast
      now carries the TIERS multipliers) and B-057 (a stale rune-rate entry);
      gate 3/3 PASS with 2 organic promotions.
      Cycle 50 continued the companion practice on the minion+boss-focus
      cluster — the focus/de-aggro/leash layer audited clean and B-058 found
      and fixed (every NG+ promotion silently healed the choir — the
      healthiest members topped off to full; the rebirth retune now preserves
      wounds by fraction), gate 3/3 PASS with 2 organic promotions.
      Cycle 51 continued it on the ledger+chronicle cluster — B-059: the
      hall of fame had been dead since B-037 (the Swiftest King card's only
      feeder was a victory record, and the promotion replaced the victory);
      the promotion now folds a feat record into the hall, the ledger
      records NG+ clears with a chronicle chip (B-060), and the balance
      report's average time no longer inflates minutes (B-061); gate 3/3
      PASS with 2 organic promotions exercising the feat path.
      Cycle 52 continued it on the render+performance cluster — B-062
      landed (the frame-time governor no longer burns its steps on no-ops:
      on dpr-1.5 devices it steps against the EFFECTIVE scale, one honest
      step per real notch, instead of logging false "stepped down" lines
      while the scale never moved), and B-063 (off-screen light-hole
      culling — pixel-identity exact) was measured timing-neutral under
      position-controlled A/B and reverted on cycle 17's data discipline,
      parked as a blocked candidate beside B-020; gate 3/3 PASS with 2
      organic promotions.
      Cycle 53 continued it on the classes+skills+variants cluster —
      B-064 (the bolt family dropped its crit flag: the ×1.8 always landed
      in the damage but crits never read — no crit sfx, no gold pop; a pure
      read fix, seeds untouched) and B-065 (Ember Shroud's retaliation now
      lands on the plate-shattering hit B-019 promised); the cluster's table
      integrity, lifecycles and guards audited clean; gate 3/3 PASS with 2
      organic promotions. Cycle 54 continued it on the loot-drop cluster —
      B-066 (the potion-belt refusal toast spammed every frame while the
      player stood on a full-belt potion — 90 toasts / 1.5 sim-seconds,
      worst at the NG+ rebirth entry where the hoard re-drops at the
      player's feet; now a 2 s per-potion rate cap, refusal semantics
      untouched, belt-cap constant unified on SHOP_POTION_CAP) and the
      cluster's tables / rolls / naming / RNG hygiene / rates / pickup
      conventions / identify-socket-salvage guards / hoard ordering audited
      clean; gate 3/3 PASS with 3 organic NG+ promotions (Normal→Torment→
      Hell→Crown 1) and no stall-warn recurrence.
      Cycle 55 continued the companion practice on the monster-spawn +
      champion cluster — B-067 (the hover ellipse pointed at the wrong
      monster: monsterAt's dimensionally broken comparison let a farther
      one steal the hover from a closer one; clicks were never affected) —
      and the standing gate's third cleared-floor stall-warn occurrence
      (cycles 51/53/55) fired the recorded rule: the parked lever applied
      as B-068 (harness-only pack-full pickup gate, zero coverage loss by
      construction); gate C re-ran clean (27 descents, depth 10, 2 organic
      promotions, no stall warn), gate 3/3 PASS.
      Cycle 56 ran it on the dungeon-generation cluster — the generator's
      first full review (placement, connectivity, arena/entry semantics,
      torches, fog, collision, RNG hygiene all audited clean) and B-069
      landed: the door-frame scan now requires an orthogonal wall
      neighbour, eliminating 3,870 of 102,649 freestanding frames across
      3,000 audited floors (pure floaters + diagonal-only walls alike)
      with seeds untouched and the cycle-20 row look preserved; live
      vision + pixel A/B, gate 3/3 PASS with 3 organic NG+ promotions.
      Cycle 57 ran the companion practice on the audio cluster — the sfx
      graph's first review (voice coverage, init coverage, mute semantics,
      timer lifecycles, combat-bed throttle, zone mapping, boss routing, RNG
      hygiene) — and B-070/B-071 landed: every boss kill stacked the generic
      death collapse under onBossDeath's signature bossDie (B-010's own
      judgment said bosses "already own bossDie" — the fallback doubled up
      WITH the signature voice; the generic HURT voice stays), the mute
      indicator followed the button but not the M key (UI.syncMute now serves
      all three paths from the engine's muted getter), and a multi-level XP
      grant stacked one level-up arpeggio + banner PER level (the Whisperer's
      260 xp at level 1 crosses two thresholds; now one arpeggio + one banner
      per grant showing the FINAL level); 34/34 node A/B probes, live probes
      on all fixed paths, gate 3/3 PASS with 2 organic NG+ promotions;
      B-072 (mute persistence) + B-073 (mid-run context-resume) parked as
      candidates. Cycle 58 continued the companion practice on the player
      stats+defense cluster — the first review of recalcStats/hurtPlayer/
      armor/lifesteal + the inventory mutation paths — and B-074/B-075
      landed: the frost aura's 55% slow had lived in only ONE of the two
      player-movement consumers (drag-steer — mouse AND touch — moved at
      FULL speed inside the ring; the rule is now a single `playerSpeed()`
      helper both read), and the death screen froze `invulnT`/`hitFlash`
      onto the next run (every hit-death booted the following run with up
      to 0.5 s of spawn invulnerability; both reset paths now clear them);
      the cluster's stat arithmetic, damage ordering, potion/lifesteal
      conventions and reset lifecycles audited clean; 30/30 HEAD + 33/33 WT
      node probes, live HEAD reproduction on the deployed site + live WT
      flip, gate 3/3 PASS with 2 organic NG+ promotions; B-076 (drop-scatter
      solid-tile edge) recorded as a watch item.
      Cycle 59 continued it on the map + fog-of-war cluster — B-077 found
      and fixed (drawMapTerrain's leading explored guard made its
      wallVisible branch dead code: walls beside explored floor never drew
      on the minimap/automap while the main 3D view applied the same rule
      correctly — the maps' explored edges lost their wall line; each tile
      class now carries its own visibility test); the fog disk, marker
      gates, mapOpen lifecycle and input interactions audited clean; ground
      loot staying ungated by fog recorded as a deliberate pillar-2
      judgment; gate 3/3 PASS with 2 organic NG+ promotions. Cycle 60
      continued it on the UI/DOM cluster — B-078 found and fixed (a
      tooltip survived the innerHTML re-render that detached its cell —
      clicking an item you were hovering left a stale ghost tooltip
      pinned to the cursor; the hide now lives in updateInv, the single
      funnel all five mutation paths share) — the cluster's other
      surfaces (DOM ids, cooldown-overlay contract, selRune/salvageArm
      lifecycles, toast cap, boss-bar gating, belt semantics) audited
      clean; gate 3/3 PASS with 1 organic NG+ promotion. Cycle 61
      continued it on the render + effects cluster — B-079 found and fixed
      (the ground-item hover promise and the click hit-test were two
      diverged rules: grace-period gear — every NG+ hoard's
      unique/scrolls/runes at 0.4 s — promised "Click to take" while the
      click walked, plus a 34–40 px dead band, a promise wording keyed to
      3.74 tiles against the 1.7-tile claim range, pair ambiguity and
      bob/shake activation divergence; one shared
      `groundItemUnderCursor` rule now serves both consumers, the click
      path proven behavior-identical at 300/300 parity) — the cluster's
      other surfaces (depth-sort contract, aura-ring iso mapping, boss-zone
      telegraphs, lifecycle caps, the B-062 governor contract, the lighting
      mask, the occlusion ghost, gold-pile determinism, frame geometry)
      audited clean; gate 3/3 PASS with 2 organic NG+ promotions on the
      clean rerun (the first C-run stall warn investigated pre-existing +
      unrelated — a B-076 oscillation lead recorded).
      Cycle 62 ran the companion practice on the bosses cluster — the
      specials + fight choreography's first full review — and B-080/B-081/
      B-082 landed: bosses no longer pay tier² xp (B-012b scaled the tier at
      BOTH the spawn and the grant site; Normal's ×1.0 hid it, Torment+
      overpaid by exactly one tier multiplier; spawnBoss now stores the base
      like every other spawn site), the King's enraged rising embers moved
      OFF the render path (frame-rate dependent, the game's only
      render-path simulation mutation, and it froze onto the particle budget
      while paused — the dt-scaled AI-side system is now the single owner at
      the old combined 60fps density), and dead wardens are no longer drawn
      during the 0.35 s death hit-stop (the monsters filter is frozen there;
      the corpse prop speaks for the dead); gate 3/3 PASS with 1 organic NG+
      promotion exercising the new grant path. Cycle 63 ran the companion
      practice on the summons cluster — the Bone Choir's first full
      lifecycle review — and B-083 landed (drawSkeleton lacked B-082's dead
      guard: a shattered skeleton kept rendering under its own death FX
      whenever a hit-stop froze the minions' dead-filter — up to 0.35 s for
      a warden's death while the choir brawls; the guard is the dispatcher
      mirror, alive renders byte-identical), plus the stale maxMinions cap
      comment as hygiene; gate 3/3 PASS with 2 organic NG+ promotions.
      Cycle 64 continued it on the pathfinding + collision + LoS cluster —
      the movement substrate's first full review, doubling as B-076's first
      systematic look — and B-084 landed (the inventory drop's unvalidated
      1.3-tile scatter, the game's only arbitrary-point drop site, could
      place gear INSIDE a wall or — the extreme — in an unreachable sealed
      pocket where the walk-to-pickup click is a permanent no-op; every
      landing is now validated walkable AND reachable with the real
      findPath, up to 7 angle re-rolls, the player's feet as the absolute
      last resort when all 8 fail — a real path: a live-measured 62.5%-solid
      scatter ring makes 0.625⁸ ≈ 2.3% of drops fail all attempts; seeded
      RNG untouched, valid-original landings byte-identical), the substrate
      itself audited clean (corner-cut prohibition, corridor fit at every
      game radius, center-never-in-wall under sustained pressure — which
      also proves the entity-position drop sites safe by construction, LoS,
      budget fairness), gate 3/3 PASS with 2 organic NG+ promotions on the
      clean rerun (the first C-run's one-off combat-stall soft warn — a
      signature distinct from the recorded cleared-floor class — did not
      recur).
      Cycle 65 ran the companion practice on the state machine + transitions
      cluster — the state layer's first full review — and closed the named
      cluster queue: B-085 (death during a depth transition no longer
      completes on a corpse — the fade block ran in any state, so a blow or
      burn tick during the fade-out let loadDepth fire on a dead player and
      the death screen print the floor they were faded TO instead of the one
      they died on; onPlayerDeath now cancels the transition and the death
      screen reads the ledger's frozen snapshot), B-086 (the shop state's
      swallowed M key — the queued mute fired LATE on shop close), B-087
      (newRun resets the B-055 attackCdMax field); every js module has now
      had its full review; gate 3/3 PASS with 2 organic NG+ promotions.
      Cycle 66 closed the two parked audio candidates — B-072 (the mute
      flag persists across reloads: read `emberfall.mute` at module load,
      written by every toggle, button painted at UI.init via syncMute) and
      B-073 (a suspended AudioContext recovered: one-shot installRecovery()
      hooks visibilitychange + pointerdown + keydown into the existing
      self-guarding resume(), so a mobile interruption no longer silences a
      run until the next run start) — verified live on the real context
      (every hook flips suspended → running; the healthy-context control
      logs zero resume calls), gate 3/3 PASS with 1 organic NG+ promotion.
      Cycle 67 ran the CSS/viewport/DOM-layout layer review — the last
      unreviewed surface — and fixed six phone-width defects (B-088..B-093:
      the topbar overflow that clipped the sysbox, the only touch path to
      the inventory; the inventory panel's clipping/overflow; the banner's
      document inflation; the clipped overlay titles — proven pre-existing
      on the live site — plus death-stats fit and pointer:coarse key-hint
      hygiene); touch-scrolling under `touch-action:none` verified working;
      gate 3/3 PASS. Every game surface has now had its full review.
      Cycle 68 verified the recorded minimap-clip watch item instead of
      manufacturing scope — the 812×375 "clip" closed as a non-reproducing
      artifact with live-draw-path evidence — and the systematic geometry
      scan beside it found and fixed B-094: on portrait phones the boss bar
      (moved to top:100px at ≤490px by B-088) rode on top of the corner
      map's fixed y96 panel during every warden fight; the map's phone home
      is now below the bar band (`py = W ≤ 490 ? 156 : 96`, the same
      breakpoint the CSS uses), desktop byte-identical, gate 3/3 PASS.
      Cycle 72 (B-096) made the standing gate walk the NPCs — the shrine
      branch measured DEAD (0 openShop calls across a 3-floor sweep; the
      descend branch won every race), so both NPC visits were rebuilt:
      cleared-floor-gated, path-scaled hold, one visit per floor per run,
      gamble-on-arrival — the gate now proves B-095/B-018 coverage
      mechanically (counters pv/g/sv join the PASS criteria; gate C: 4
      peddler tables, 4 gambles, 5 shrine visits over 108k steps).
      The user-driven cycles 69–71 landed between 68 and 72 (a
      concurrent session — recorded here so the milestone record stays
      honest): B-095 The Odds Peddler (a gambling NPC at depths 2 & 6 —
      pity meter, identified reveals), B-097 the belt-full refusal
      speaks once, and B-098 elemental damage & resistances (the
      FIRE/FROST/SHOCK triad; the tier rider SPLITS monster damage,
      never adds; stacking resist gear is the hard-tier counter —
      player-side per the request). Cycle 73 (B-100) gave the standing
      gate elemental coverage — count-only wraps of the three B-098
      funnels + a per-step resist sample; gate 3/3 PASS with the bot
      wearing a 75%-capped resist stack organically (maxRes 75 over
      108k steps, 2 organic promotions). Cycle 74 verified the two
      active KNOWN_ISSUES items that carry recorded levers — B-101
      (the depth transition closes any NPC panel that opened during its
      0.385 s fade window; both race variants live-reproduced pre-fix,
      flipped post-fix) and B-102 (the soak harness snapshots/restores
      every `emberfall.*` key per run — sequential gates can no longer
      contaminate each other; gate B booted normal tier where cycle 73's
      inherited hell); gate 3/3 PASS with the NPC counters unharmed.
      Cycle 75 ran the companion practice on the elements cluster —
      B-098 (cycle 71), the newest big system the closed review queue
      never covered — and found three warts: B-103 (the whisper nova —
      the frost warden's signature attack — was the ONE monster damage
      path carrying no element: it ignored frost resist, read
      red/physical, and attributed nova deaths to nobody; the orbs now
      ride `owner/elem/ef` from a shared `wardenFrac()` rule, HEAD-
      reproduced and flipped live: 75% resFrost takes exactly 7 of 10),
      B-104 (the melee and projectile number-tint chains disagreed —
      frost/shock gear read PLAIN WHITE on swings; one `hitTint()` rule
      now serves both, the projectile site a proven pure refactor), and
      B-105 (the codex said nothing about the element system — a new
      "The Elements" section, data-driven from TIERS/MTYPES/BOSS_DEFS/
      the aura colors, closes the B-054-class reference gap). The
      peddler spot-check came back clean; gate 3/3 PASS (C: 108k steps,
      2 organic promotions, res-path counters all > 0). The elements
      cluster is review-clean — a future B-099 starts from verified
      footing. Cycle 76 (B-106) instrumented the standing gate's last
      unmeasured surface — the bot's inventory/shop management funnels —
      and the measurement found the rune supply DEAD (zero runes ever
      reached the pouch; the attunement loop had zero soak coverage):
      errand + loot-window harness branches flipped the whole chain
      (gate C: 12 gear picks / 10 identifies / 11 sockets / 54 equips,
      gate 3/3 PASS; js/soak.js only — game code untouched). Cycle 77 ran
      the second independent gate sequence and confirmed the B-106
      criteria across seeds (gate C: 6 gear picks / 5 identifies / 5
      sockets — 100% socket success in BOTH sequences; the numbers vary
      stochastically, the > 0 criterion holds): the criterion is now hard
      with confidence, and the sequence-start key clear proved
      load-bearing in practice (docs-only cycle). Cycle 78 ran the companion
      practice on the peddler/gamble cluster (the newest surface cycle 75 had
      only spot-checked) and fixed B-107 — a gambled unique/set was never
      recorded in the Codex bestiary, because the reveal mark lived only in
      identifyItem while gambleOnce arrives pre-identified; the one-shared-rule
      `bestiaryReveal` now serves both reveal sites (identify unchanged, gamble
      marks), gate C clean with the changed paths exercised organically (5
      gambles + 12 identifies). Cycle 79 ran the companion practice on the
      persistence/storage cluster — the one cross-cutting surface never
      systematically reviewed — and fixed the two warts that could BRICK the
      game: B-108 (one shared storage rule, `storeGet`/`storeSet` in core.js,
      now covers the boot path and every run-lifecycle write — a blocked
      store degrades to session-only everywhere instead of killing the page
      at module-eval) and B-109 (the B-029 tamper-guard extended to the
      ledger — one tampered record can no longer throw inside UI.init and
      brick the menu); both HEAD-reproduced with exact signatures, both
      flipped WT, gate C 30-min: 0 errors, 2 organic promotions, every
      criterion green. Cycle 80 (B-110) applied the last recorded mechanic
      lever — the minion separation pass (the KNOWN_ISSUES item recorded at
      cycle 50): updateMinions now mirrors the B-004 loop, so skeletons no
      longer overlap each other or the monsters they walk past; the minion
      yields (monster positions byte-identical), the player stays
      pass-through, and no RNG is consumed — 19/19 node A/B probes, gate
      3/3 PASS. Cycle 81 (B-111) gave the standing gate its last coverage
      hole — the run-terminator lifecycle: the die=1 knob kills the player
      through the real hurtPlayer funnel after a 30-sim-s play window,
      sweeping death → ledger → Rise Again at scale (15 deaths, 0 errors,
      real killer attributions) and walking the promotion ladder ACROSS
      deaths for the first time; gates A/B/C re-run green (4/4 for the
      sequence), zero game code touched. Cycle 86 (B-117) shipped the
      ledger's accumulation side — every finished run now records the
      attrition economy (potions drunk / found / bought, life lost across
      both damage paths, the mana floor), so "balance via death telemetry"
      has its in-game instrument and real runs feed the future balance
      pass directly. Cycle 87 (B-119) retired the last phantom instruction —
      the rune + unid hints' "(I)" follows the pointer ("(BAG)" on touch) —
      and the attrition funnel audited exhaustive (two damage sites, three
      potion paths, nothing uncounted). Cycle 88 (B-120) closed the
      B-091 phantom-instruction class on its last un-swept surface — the
      five static title= tooltips (the four sysbox key parentheticals + the
      rune slot's "(I)"), now pointer-aware through one shared rule
      (POINTER_TITLES, js/ui.js) with a live matchMedia listener; the
      cycle's determinism sweep (mrand/mpick confined to cosmetic +
      validated position jitter) and DOM-contract sweep (84/84 static refs
      resolve, no duplicate ids) came back clean.
      Cycle 89 (B-121/B-122) single-sourced the skill mana costs
      and the XP curve's base — the balance pass's mana-cost and progression
      levers are now one-place edits (the B-112 divergence class closed on the
      cast/display pair the B-116 lever names: "the bolt cost — js/classes.js
      + its cast gate").
      Cycle 90 (B-123) closed the watch item:
      the armor desc's "for 8 s" — the last hand-written copy of a
      table-adjacent number — is now generated from the class table's
      `duration` field through skillDurationText (the skillCostText sibling);
      ARMOR_DURATION is deleted and the cast reads the table, so the balance
      pass's armor-duration lever is a one-place edit too. The cd-surface
      adjacency found while verifying it is recorded as B-124 (watch, not
      chased — all eight pairs match today). Cycle 91 (B-124) closed that
      watch item: the eight non-melee cast sites now read the table's `cd`
      field (`P.boltCd = sk.cd` etc., the B-112 gate guaranteeing `sk`
      non-null), so the sweep's denominator and the cast read the same
      field — the balance pass's cooldown retune is a one-place edit for
      the eight skills; all eight pairs matched before the edit (31/31 A/B
      probes, live 44/44 across three classes), gate 3/3 PASS. The melee
      literals + the variant-cd extension point are recorded follow-ons —
      closed cycle 92 (B-125): the two melee cast sites read the table
      through `skillCd` (the skillMana sibling — a variant may carry its own
      cd; flurry's 0.24 rides the variant entry), safe for melee by the
      B-055 attackCdMax convention, so the cooldown retune is now a
      one-place edit for ALL ELEVEN skills and the single-sourced cd surface
      is complete.
      Cycle 93 (B-126) closed the last charge/display asymmetry on the
      balance surface — the attuned-variant tooltip now renders the cost the
      cast actually charges (twelve Bone Choir + Duskshot variants went
      silent about it; the display rule now resolves through skillMana like
      the charge, and the attuned Bone Armor forms regained their enforced
      "for 8 s") — and the variant effect-number audit verified all 22 desc
      claims against the cast sites (4 approximations recorded; the latent
      class logged as B-127, watch). Cycle 94 (B-128) closed the
      standing gate's last res-path blind spot — the resDrops counter now
      wraps the peddler's gamble funnel too (the cycle-93 handoff), so the
      resist criterion is end-to-end honest for every gear-into-pack door
      (probe battery 7/7, gate sequence 3/3 PASS).
      Cycle 95 (B-129) completed the ledger's tamper guard at the field
      level — a corrupt record shape is dropped at the read funnel
      (runRecord, the B-109 rule completed), so the balance instrument's
      read path cannot be poisoned by a corrupt record; gate sequence 4/4
      including the B-111 death sweep (14 forced deaths, every logRunEnd
      write rode the new filter). Cycle 96 (B-130/B-131) ran the companion
      practice on the codex/chronicle cluster — the stale "Six fixed
      fates" prose now derives from the nine-uniques table (the line sat
      under its own "0 / 9" header counter contradicting it), and the
      ledger's dead wins counter retired: ledgerKings (Σ clears + legacy
      victories) now feeds BOTH player-facing king counts (the chronicle
      summary + the menu line — the B-059 dead-feeder class on the two
      sites B-059 missed); every other codex claim audited clean against
      the live tables; gate sequence 4/4 with the death sweep.
      Remaining: the balance pass itself
      once real-run attrition data accumulates (the B-116/B-099 gates), audio
      sign-off (human ears), touch tuning from real-device feedback.)*

## Cycle protocol (infinite improvement loop)

Every cycle: **audit → ranked backlog (BACKLOG.md) → pick highest ROI →
implement → test (browser playtest + error sweep + live verify) → document
(DEVELOPMENT_LOG.md) → re-rank.** Standing files: ROADMAP.md (this),
BACKLOG.md, DEVELOPMENT_LOG.md, KNOWN_ISSUES.md.

Never ask permission unless a decision is irreversible, needs credentials,
or the goal is genuinely ambiguous.
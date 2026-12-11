# BACKLOG — EMBERFALL

Ranked by ROI (impact on "is this a compelling D2-like" ÷ effort).
Status: `todo` / `doing` / `done` / `blocked`. Re-ranked every cycle.

| # | ID | Task | Why (ROI rationale) | Status |
|---|----|------|---------------------|--------|
| 1 | B-007b | Loot v2 remainder: **/gold stacks** (sockets+runes landed cycle 13; the gold sink landed cycle 15 — salvage is now unblocked as a future slice) | Demoted again — gold already drops as scaled stacks with amounts and the shrine sink closes the loop; the display/pickup remainder is the lowest-value slice left | todo |
| 2 | B-014 | Performance pass: offscreen-cached floor layer, culling, low-end DPR clamp | 60fps on weak machines; 8-dir A* (cycle 12) slightly widens the search fan and cycle-16 chain blasts add particle bursts — the cache pass pays off more now | todo |
| 3 | B-012 | Meta: daily seed, run history, hall of fame, difficulty tiers (Normal/Torment/Hell-ish) | Replayability endgame; the kings counter is the seed of a hall of fame — and the cycle-15 run ledger is now the natural store for run history | todo |
| 4 | B-017 | Door frames / corridor-mouth architecture (posts + lintels) | Pairs with the now-shipped biome identity (B-006); frames could carry per-band trim | todo |
| 5 | B-013 | Touch controls + mobile layout | Reach; D2-likes on phones are underserved | todo |

## Done (this file's history)

- C-001 (cycle 1): Repo restructure — NEON VOID archived to `/neon-void/`
- C-002 (cycle 1): EMBERFALL v0.1 vertical slice (see DEVELOPMENT_LOG.md)
- **B-001 (cycle 2): Combat feel pass** — hit-stop, knockback, lunge, shake
  tuning, blood decals, crit pop. Also fixed the missing-monster-radius bug
  that silently broke all projectile collisions + contact damage.
- **B-004 (cycle 3): Monster AI v2** — LoS-gated aggro, pack alert,
  separation force, wall-aware A* pathfinding with repath budget, sight-gated
  ranged attacks/imp dashes, aggro "!" pop. See DEVELOPMENT_LOG cycle 3.
- **B-015 (cycle 4): Visual fidelity pass** — corpse props (25 s fade, cap
  24), floor wear/stains/cracks + static skull/rubble/bone props, wall brick
  courses/joints/drips/moss (near-player gated), ambient dust motes, richer
  husk/rattler/imp/brute silhouettes. Door frames split out as B-017
  (iso artifact risk; pairs with B-006). See DEVELOPMENT_LOG cycle 4.
- **B-002 (cycle 5): Champion affixes & auras** — Ember/Frost/Storm auras
  (burn DoT / 55% slow / LoS zap) + Stoneskin/Swift stat mods, 1 affix early
  depths, 2 from depth 4; pulsing danger-radius rings (storm rim only when
  player in range); name + affix label stack; zap sfx; guaranteed champion
  item drops with better rarity odds. See DEVELOPMENT_LOG cycle 5.
- **B-003 (cycle 6): Bone Choir second class** — class picker + class-driven
  skill bars; skeleton minions (hunt/follow/soak/descend with you), Bone
  Armor absorption, Corpse Explosion; monsters' melee swings hit skeletons;
  NaN-safe separation guard fix. See DEVELOPMENT_LOG cycle 6.
- **B-005 (cycle 7): bosses** — The Whisperer Below (depth 5: whisper nova,
  summon waves, enrage) + The Ashen King (depth 10: ember rain, crown charge,
  Crown of Cinders enrage); warded stair until the warden falls; boss hp bar;
  victory state + kings counter. See DEVELOPMENT_LOG cycle 7.
- **B-006 (cycle 8): biome identity per depth band** — re-tuned per-band
  palettes, per-band floor decor + prop sets (ash/soot, ember seams/vents,
  gold inlays/banners), per-band wall accents (moss/soot/ember/gold),
  biome-character ambient motes (rising embers in the Keep), per-band ambient
  drone tuning + bell scales via `AudioEngine.setZone`. Also fixed the King's
  ember-rain scatter zones landing on walls (floor re-roll). See
  DEVELOPMENT_LOG cycle 8. Completes the v0.4 milestone.
- **B-007a (cycle 9): loot v2 part 1 — identification + click pickup** —
  non-common gear drops unidentified (base name only, no stats, can't equip);
  Identify Scrolls (belt counter, 2 to start, ~6%/30% normal/champ drops, boss
  hoards +2) are read by clicking unidentified gear; ground gear is now
  click-pickup D2-style (in-reach click takes it, far click walks over &
  claims) with hover labels + take-me ring; gold/potions/scrolls stay
  walk-over. Also fixed the pre-existing ring-slot "undefined" tooltip label.
  See DEVELOPMENT_LOG cycle 9. Remainder split out as B-007b.
- **B-008 (cycle 10): minimap corner + full automap (Tab)** — new js/map.js:
  always-on 148px north-up corner minimap (fog-of-war memory, player/stairs/
  awake-boss markers) + Tab full-screen automap with depth title, legend, and
  the explored map scaled to the middle screen band. Clicks swallowed while
  mapped (potions still work), Tab preventDefaulted, inventory closes the
  map, boss bar + depth banner yield to it, maps persist across descents.
  Two in-cycle layout fixes (legend vs bottom HUD; boss bar vs title).
  See DEVELOPMENT_LOG cycle 10.
- **B-010 (cycle 11): audio suite v2** — combat-intensity tension bed under
  the biome drone (swells with awake monsters in earshot + recent bloodshed,
  heartbeat LFO quickens with danger); per-type monster voices (hurt/die/wake
  growl for husk/rattler/imp/brute + skeleton shatter, generic fallback
  for bosses); per-biome ambient event loops (drips/creaks, wind/ash-grit,
  coal pops, distant choir) on an 8–20 s scheduler. `AudioEngine.intensity`
  exported for future telemetry. See DEVELOPMENT_LOG cycle 11.
- **B-016 (cycle 12, scoped): monster AI v3 — the choir draws a fight** —
  monster *focus* system: skeletons strike-draw aggro (`damageMonster`
  `byMinion`) and pull idle monsters within ~6.5 tiles on sight; focused
  monsters chase/windup/hit the skeleton, rattlers aim arrows at it, and
  monster projectiles now collide with skeletons (were player-only).
  De-aggro timers: 6 s without sight of the target → back to idle (bosses
  excluded). 8-dir A* (√2 diagonals, no corner cutting, octile heuristic)
  replaces the boxy 4-dir grid for player/monsters/minions alike. Flanking
  approaches dropped (recorded judgment — separation + focus already spread
  packs); boss-vs-minion targeting logged as a KNOWN_ISSUE follow-up. See
  DEVELOPMENT_LOG cycle 12.
- **B-007b part 1 (cycle 13): sockets + runes** — six original runes drop
  from kills (2.5% normal / 12% champion / every boss hoard) into a typed
  rune pouch (new belt slot shows the total); common/magic/rare gear rolls
  0–2 sockets (uniques/starter gear socket-less; unid gear teases its socket
  count D2-style). Inventory panel gains a Rune Pouch: click a chip to hold a
  rune, click identified gear with an open socket to seat it — stats merge
  into the item permanently, picked up by recalcStats/tooltips/combat for
  free. Ground runes render as glowing stone tablets; new `rune()`/`socket()`
  sfx. Socketing is inventory-only and permanent (recorded judgment calls).
  Remainder (/gold stacks) demoted in the ranking; salvage still waits on a
  gold sink (B-018). See DEVELOPMENT_LOG cycle 13.
- **B-009 (cycle 14): rune-attuned skill variants — Emberblade slice** —
  shared attunement system (level gate + rune socketed in the equipped
  weapon; first-match wins; weapon-only, never consumed) + six Emberblade
  variants: Sear (◆ wider arc, +50% fire, burns ×2, unconditional ignite) /
  Cleave (▲ full-circle sweep, heavy knockback), Scattershot (✦ three-bolt
  fan at 75%) / Threadneedle (✚ pierces 3 foes, +10% crit re-roll),
  Emberwrap (■ radius 4.2 + shove) / Pyre (● +50% dmg, burns ×2, 22 mana).
  Attune/fade toasts diff through recalcStats; rune-colored badge + tooltip
  on the skill button; controls-card teaching line. Bone Choir variants
  split out as B-019 (system is class-agnostic). See DEVELOPMENT_LOG cycle 14.
- **B-011 (cycle 15): balance telemetry — the run ledger** — every finished
  run (death or victory) logs to a rolling 60-record localStorage ledger:
  depth/level/kills/gold/time/seed/class, outcome, the killing blow (who +
  how — wired through every damage path: melee, arrows (`owner`), ember rain
  (`src`), burn DoTs (`P.burnBy` from champion auras + the King's crown)),
  and the active rune-variant loadout. Death overlay names the killer ("Slain
  by …" / "Burned down by …"); the menu shows a ledger digest; the auto-
  balance report (`telemetryReport()` + console digest at run end +
  `EmberfallTelemetry.report()`) aggregates per-class stats, top killers,
  depth-of-death histogram and per-run averages. Also hardened `hurtPlayer`
  knockback against NaN sources. See DEVELOPMENT_LOG cycle 15.
- **B-018 (cycle 15): the Wandering Shrine — gold sink** — a merchant at the
  threshold (depth 1 only, deterministic placement 2.5–11 tiles from entry,
  clear of the stair, monsters avoid its tile): pedestal + floating gold
  oracle-orb with its own light, D2 vendor rules (click in reach opens, far
  click walks over and opens on arrival; frozen "shop" state, I/esc/P/Tab
  close), consumables-only wares (Health Potion 25g / Mana Potion 20g /
  Identify Scroll 40g; belt cap 8 mirrors drops; disabled rows when
  unaffordable/full), first-approach toast, gold-diamond minimap + automap
  markers with legend entry. Gear/runes stay drop-only. Unblocks salvage as
  a future slice. See DEVELOPMENT_LOG cycle 15.
- **B-019 (cycle 16): Bone Choir skill variants — v0.2 complete** — eight
  rune-attuned forms on the cycle-14 system (data + effect hooks only;
  badges/toasts/tooltips/telemetry rode in free): Rend → Skull Crack
  (▲ Lv3, phys ×1.6, kb 4.8) / Rending Flurry (✦ Lv6, cd 0.38→0.24);
  Summon → Grave Bulwark (● Lv3, ×2.1 life, slower) / Keen Dead (✚ Lv6,
  20% crit ×1.8); Bone Armor → Ossuary Plate (■ Lv3, absorb ×1.6) / Ember
  Shroud (◆ Lv6, plated attackers catch fire — burns even on fully-absorbed
  hits, `monsters.includes` guarded); Corpse Explosion → Shatter Blast
  (▲ Lv5, dmg ×1.5) / Grave Chain (✦ Lv7, the blast leaps through corpses at
  75%/hop, 8-hop cap). Runes pair into builds: ▲✦ offense, ●✚ tanky crit
  choir, ■◆ guarded choir. `corpseBlastAt` refactor + `P.armorVariant`
  tracking. Completes the v0.2 milestone. See DEVELOPMENT_LOG cycle 16.
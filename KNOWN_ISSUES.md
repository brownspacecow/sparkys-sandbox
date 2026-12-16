# KNOWN_ISSUES — EMBERFALL

Defects and known gaps. Feature requests live in BACKLOG.md.
Format: `[severity] description — context/workaround`. Severity: high/med/low.

## Active

- [low] The hall-of-fame store has no record-shape guard (cycle 95, B-129
  audit) — `loadHof` (js/chronicle.js) accepts any non-array object, so a
  tampered HOF (`{deepest: {}}` etc.) renders garbage cards on the
  chronicle screen and never self-heals (updateHallOfFame only replaces a
  card when a new record beats the stored one). Recorded judgment, not
  chased: adversarial-only (every HOF write is game-controlled — whole
  ledger records or promotion feats), chronicle-screen-only surface, no
  crash (every card read is a property access on the guarded value). B-129
  closed the LEDGER side at both levels (elements — B-109, fields —
  B-129); if the HOF surface ever matters, the lever is a card-shape check
  in loadHof mirroring runRecord (js/telemetry.js).
- [low] Deep-floor attrition is MEASURED, not judged (cycle 85, B-115/B-116)
  — the project's first balance-telemetry dataset: depths 5-10 have NO
  potion vendor (the shrine wanders depths 1&4 only, the peddler 2&6
  gambles gear — main.js's NPC placement block), hp-potion drop supply
  scales ×3.7 depth 1→10 while the pressure index (monster count × dmg
  scale) scales ×6.5 with tier dmg ×1.45/×2.1 on top, and the bolt-spam
  mana economy is structurally potion-dependent (regen sustains ≤21.6% of
  spam drain at any level; the L2 bolt budget runs −8.7 bolts/floor).
  Deliberately not chased: every lever is balance tuning on bot-driven
  data (the standing rule — "the soak bot's survival is NOT balance
  evidence"), and the 2026-12-15 legit speedrun proved the game clearable
  as-is (Bone Choir, all difficulties, 0 deaths). If a HUMAN playtest
  flags deep-floor attrition as unfair ("do players look for a vendor
  that isn't there?"), the levers are recorded in B-116: a deep-floor
  vendor beat (the NPC placement block in js/main.js), a depth-scaled
  potion rate (dropLoot, js/world.js), the mana-regen constant (js/world.js
  updatePlayer), the bolt cost (js/classes.js + its cast gate). Full
  numbers + method: DEVELOPMENT_LOG cycle 85. Cycle-86 addendum (B-117):
  the in-game ledger now accumulates the attrition data itself — every
  finished run records potions drunk/found/bought, dmgTaken (both damage
  paths — blow + burn DoT) and the mana floor, and the balance report
  carries the aggregate (gated on records that carry the fields) — so
  real runs feed the future pass directly instead of the dataset being
  rebuilt from constants each time. The entry stays open for the HUMAN
  tuning signal; B-117 moved no rate, cost, or chance.
- [low] A Duskshot arrow carrying GEAR fire damage tints silver, not orange
  (cycle 75, B-104 audit) — the arrow projectile carries `fire: false`
  (identity: ranger arrows never burn) and the gear's fire rolls ride
  unflagged inside the mixed damage total, so the number-tint rule
  (`hitTint`, js/world.js) cannot see the fire. Cosmetic edge only: it
  needs ranger + fire gear + NO frost/shock gear to surface, and the
  common no-element arrow keeps its recorded silver identity (B-025).
  Fixing it would add a per-projectile tint flag at the fireShot/castVolley
  push sites — recorded as a judgment call, not chased. The frost/shock
  tints ride arrows correctly (the flags exist), and the melee/bolt paths
  are fully tinted since B-104.
- [low] The transient DEPTH banner crosses the boss-bar band on phones
  while it fades (cycle 68) — `#banner` sits at top:17% (wrapping to two
  lines ≤490px) and the boss bar at top:100px: waking a warden within the
  banner's ~2 s window stacks the boss name/HP track over the fading
  "DEPTH N — ZONE" text. Pre-existing, transient (opacity 0 after the
  fade — B-092's persistent-text note), z-stacked text, pointer-events
  none; B-094 strictly reduced the banner×minimap intersection beside it.
  Not chased: a ~2 s cosmetic window at one moment per boss floor. If it
  ever reads wrong in playtests, the levers are suppressing/shortening the
  banner on boss depths or offsetting the phone banner top above the bar
  band (`#banner` rules in index.html).
- [low] The death screen's seed value wraps to two lines inside its grid
  cell at ≤320px viewports (cycle 67) — the seed is the widest stat and the
  cell is ~85px there; grid auto-rows stretch harmlessly (nothing clips, the
  row alignment just goes slightly uneven). A single-line fit would need a
  ~9px font — unreadable — so the wrap is the recorded answer at that width.
  Cosmetic-only; the knob is `#d-seed` (inline font-size in index.html) if a
  future design ever wants it shrunk or the grid re-flowed.
- [low] Ground loot is the one depth-sorted draw path NOT gated by the
  fog-of-war memory (cycle-59 map cluster audit) — an item whose tile was
  never explored still draws (faintly, under the lighting mask). Deliberate
  recorded judgment: pillar 2 (loot is the loop) + Duskshot's ARROW_RANGE (8)
  exceeds the 6.5-tile fog radius, so an explored gate would make a legal
  bow-shot drop VANISH mid-fight; the hover/click hit-tests are screen-space
  and stay consistent with what draws. If playtests ever read
  loot-through-fog as an information leak, the lever is an explored gate in
  `drawGroundItems` (js/render.js) — the monsters/minions/walls convention.
- [low] The automap subtitle ("the map remembers only what you have seen")
  is flavor text over PROXIMITY memory (cycle-59 audit) — `updateExplored`
  marks the 6.5-tile disk around the player with no line-of-sight check, so
  tiles across a wall mark when the player is near. Deliberate (a forgiving
  D2-style memory); LoS-gated marking would be a design change (much harsher
  fog), not a bug fix. The lever is the radius + a LoS test in
  `updateExplored` (js/dungeon.js) if a future design ever wants strict
  sight-memory.
- [low] The soak bot's survival is NOT balance evidence — a geared bot
  character survived 30 sim-minutes on Hell tier without a death (it
  potions, kites and re-targets every 0.4 s with machine consistency).
  Real-run telemetry (the cycle-15 ledger) remains the balance source;
  do not read soak outcomes as difficulty tuning data.
- [low] The Codex's seen/unseen layer (cycle 30, B-029) is probe- and
  vision-verified but unplaytested — counters, ✓/· tags, the Wardens and
  Uniques sections and every mark path are exact, but the *feel* needs live
  play: does the collection pull read, does "· not yet" feel like an
  invitation or noise, is the Wardens section the right home for the two
  bosses? Knobs: renderCodex in js/codex.js, the hook call sites, the
  bestiary store in js/bestiary.js.
- [low] Duskshot (cycle 28, B-025) is probe-verified but unplaytested — every
  number is exact (gates, ×1.2/×1.8/×2.2 bands, pierce 2, dash 2.4/3.6 +
  0.25 s invuln, knockback 3.4/5.2/6.5, drain 30%, Keenshot 25% vs 9% base
  crit over 120 shots), but the *feel* needs live play: is the ranged basic
  (ARROW_RANGE 8, auto-fire on a targeted monster) comfortable, does the
  five-arrow volley read as a clear, does the 0.25 s invuln dash feel like a
  dodge or an exploit, is the frailty (56 hp) fair at depth? Single knobs:
  `ARROW_RANGE` + the cast-function constants in js/world.js, the variant
  table in js/classes.js; the ledger tracks the class + variant loadouts, so
  real tuning data accumulates from the first Duskshot run.
- [low] The Codex (cycle 29, B-028) is probe- and vision-verified but
  unplaytested — every rendered number comes from the live game tables and
  the menu/pause paths are exact, but the *feel* needs live play: does the
  menu button findable below the fold on short viewports hurt discoverability
  (the menu scrolls at 741 px height), is the pause entry the right mid-run
  moment, does the reference actually get read? Knobs: the `btn-codex`
  placement in index.html, the `renderCodex` sections in js/codex.js.
- [low] The B-026 combat/depth hints are probe-verified but unplaytested
  (cycle 27) — the four new hints (champion wake / warden-floor arrival /
  tier run-start / first Tab open) fire at the right moments, dedupe
  once-per-run, and reset with the run, but the *feel* needs live play:
  do they land while the player is paying attention (a champion waking
  mid-fight may be the worst moment to teach)? The tier hint's placement
  at run start (judgment call — see DEVELOPMENT_LOG cycle 27) is the one
  to watch. Single knobs: the `hint()` call sites in js/monsters.js,
  js/main.js, js/map.js.
- [low] The B-024 hints are probe-verified but unplaytested (cycle 26) —
  the six first-run hints (unid / scroll-source / rune / set / salvage /
  merge) fire at the right moments, dedupe once-per-run, and reset with
  the run, but the *feel* needs live play: do they read as helpful or as
  noise, and do they land while the player is paying attention? Hints are
  deliberately per-run (a short first run re-teaches). Single knobs: the
  `hint()` call sites in js/world.js (text, color, trigger condition).
- [low] Gold-stack tuning is screenshot-verified but unplaytested (cycle 25,
  B-007b) — the merge radius (0.9 tiles), the four tier thresholds
  (<20/<80/<250/≥250) and the mound dimensions (coin count/height per tier)
  are exact and vision-reviewed, but the *feel* needs live play: does a
  fortune halo read across a room, do merged piles collect satisfyingly,
  does the tier ramp feel earned? Knobs: `GOLD_MERGE_R2` (js/world.js),
  the `GOLD_TIERS` table (js/render.js).
- [low] Set tuning is probe-verified but unplaytested (cycle 24, B-023) —
  the ten pieces' fixed stats, the stacking bonus tiers and the drop rates
  (rarity weight 2+shift×0.12, champion 13.6%, boss hoard 35%) are exact,
  but the *feel* needs live play: are the three sets worth hunting against
  random rares/uniques, does the jade read clearly? Knobs: the `SETS` table,
  the set weight in `rollRarity`, and the champion/boss chances (js/items.js,
  js/world.js, js/bosses.js).
- [low] Duplicate set pieces count toward the set bonus (wearing two copies
  of the same ring = 2 pieces — D2-faithful, probe-verified cycle 24). If
  it ever reads exploitable (ring-centric sets especially), the counter is
  the single loop in `recalcStats` (js/world.js); the alternative lever is
  a missing-piece bias in `rollItem` (backlog B-023b).
- [low] Set stats do NOT scale with depth/ilvl — fixed items stay evergreen
  (a depth-2 drop is as strong as a depth-9 one; D2-faithful, recorded
  judgment). If early sets trivialize the mid-game, per-depth stat scaling
  is the lever — but it would deviate from the D2 fixed-set model.
- [low] The victory overlay/state (GAME.onVictory, UI.showVictory) is
  unreachable since B-037 — the King's fall promotes the run instead of
  ending it. Kept intentionally for a future true-ending/achievement; the
  Kings counter + best-depth records moved into promoteDifficulty.
- [low] Depth sorting gives the player a +0.3 k bias, so a wall block
  directly at (+1,0)/(0,1) of the player draws BEHIND the player even
  though it is geometrically in front (pre-existing since v0.1; minor
  visual inaccuracy). Full-occlusion cases (diagonal-front walls) are
  covered by the cycle-22 x-ray ghost; fixing the bias itself would need
  a re-verification pass over every depth-sorted visual (door frames,
  corpses, minions).
- [low] Door frames stand on the corridor side of the room's wall line
  (cycle 20) — QA says the join "could be tightened by a pixel or two";
  the frameGeom offsets in js/render.js are the single tuning knob. Also:
  where a corridor grazes a room wall for several tiles, each tile gets
  its own small frame (a row of frames instead of one wide span-frame) —
  current look verified clean in screenshots; a merged span-frame for
  wide openings is the follow-up lever if it ever reads cluttered. Cycle
  56 addendum: a vision pass on a wide 2-tile mouth read the kept frames
  as "posts without a visible lintel / not joined to the wall" — a pixel
  A/B vs HEAD proved the render byte-unchanged (0.059% crop diff = ambient
  dust; those frames exist in both builds), and three vision passes gave
  three verdicts on the same dark-scene geometry; treated as a vision
  reliability artifact + this entry's known join imprecision, no code
  change. If a human eye ever confirms a lintel/join defect, frameGeom is
  the knob.
- [low] Tier numbers (Torment ×1.9/×1.45/×1.5/×1.35, Hell ×3.1/×2.1/×2.2/
  ×1.8) are tuned on paper against depth-1..10 scaling, not playtested —
  the single constants live in the `TIERS` table (js/monsters.js); the
  ledger tracks `tier` per run, so real tuning data accumulates from the
  first Torment/Hell playtest. Cycle-85 addendum: the first Torment/Hell
  playtests are recorded (2026-12-15, bot-driven — both hard tiers cleared;
  not tuning evidence per the standing rule), and the cycle-85 attrition
  ledger (B-115) is the first structured balance dataset a pass can start
  from; the entry stays open for HUMAN-run tuning data.
- [low] Tier damage scales monster/boss damage, auras' burn DoTs, nova and
  ember rain — but NOT the frost slow / storm zap strengths or potion
  drop rates (deliberate cycle-19 scope: Normal stays byte-identical and
  the slice stayed on the damage/reward axes). If playtests say the slow/
  zap feel unchanged on Torment+ reads wrong, they are single-constant
  fixes in the champion aura code (js/monsters.js).
- [low] Boss-vs-minion focus (cycle 23, B-022) is probe-verified but
  unplaytested — the warden's answer to the choir (strike-drawn focus, the
  player-reach gate at `atkRange + 0.6`, the 6 s / 14-tile leash) is
  mechanically exact, but the *feel* needs live play: does the warden punish
  choir-kiting enough, does first-comer focus read right with two skeletons
  attacking? Single constants in `updateBossAI` (js/bosses.js) if tuning is
  needed.
- [low] The overlay overflow fix (`justify-content: safe center` +
  `overflow-y: auto` on `.overlay`, index.html) is a global CSS rule
  touching every overlay — verified on the menu at 741/1000 px; the other
  overlays (pause/dead/chronicle) are far shorter and inert at any
  realistic viewport, but it is recorded as a global change. Browsers
  without `safe center` keep the previous centering declaration (the
  fallback line is preserved), so nothing regresses there.
- [low] The menu credit line hides below 900 px viewport height (cycle
  19) — decorative trade to stop it colliding with scrolled menu content
  on short viewports. On tall screens the pinned footer is unchanged.
- [low] The frame-time governor's thresholds (26 ms avg over 120 frames,
  6 s cooldown, 1× floor) are reasoned, not playtested on real weak
  hardware — the step-down direction is always safe (fewer pixels), but a
  too-eager threshold could soften the image on a machine that is merely
  busy. Single constants in `Render.qualityTick` (js/render.js) if tuning
  is needed.
- [low] The low-end heuristic (`hardwareConcurrency <= 4 || deviceMemory
  <= 4`) can misclassify some devices; the clamp only ever reduces
  resolution, so a false positive costs sharpness, never correctness.
- [low] The lighting mask renders at half resolution and upscales
  (cycle 17): pixel parity vs full-res is max 2/255 and vision review found
  no pronounced banding, but on a real display the darkest falloff might
  show a hint of it — the single knob is the `/ 2` in `Render.resize`
  (js/render.js).
- [low] Bone Choir variants (cycle 16) are probe-verified but unplaytested —
  the eight forms' numbers are exact (gates, ×1.6/×2.1/×1.8/×1.5, 0.24 cd,
  7.8 burn dps, chain geometry) but their *feel* needs live play: is Keen
  Dead's 20% crit readable, does Ember Shroud's retaliation fire often
  enough to matter, does Grave Chain's corpse-cluster overlap (verified:
  dense clusters eat multiple blasts) over- or under-deliver? The ledger
  tracks variant loadouts per run — tune the single constants in
  classes.js/summons.js if playtests flag it.
- [low] Only one variant per skill is active (first-match in list order) —
  a two-socket weapon can't stack Sear+Cleave on Strike. Deliberate
  (loadout, not accumulation); documented in the classes.js comment.
- [low] Socketed runes cannot be removed and gear cannot be socketed while
  worn (inventory-only, no Horadric Cube) — deliberate cycle-13 scope call;
  unequip → socket → re-equip works. If playtests flag rune regret as
  punishing, an un-socket cost (gold, via the B-018 sink) is the follow-up.
- [low] Rune drop rates (4% normal / 12% champion / boss hoard +1 — the
  normal rate was raised 2.5%→4% by B-040; re-verified against `dropLoot`
  cycle 49, this entry had gone stale) are probe-verified but unplaytested —
  the *feel* of rune scarcity against the socket appetite of real gear needs
  live play; rates are single constants in `dropLoot`/`bossLoot` if tuning
  is needed.
- [low] Inventory is a list, not D2's grid — deliberate v0.1 simplification.
- [low] Audio starts only after the first user gesture (browser autoplay
  policy) — handled: AudioEngine.init() runs on the Descend click.
- [low] Storm-aura zaps route through hurtPlayer's 0.5 s invuln window, so
  overlapping zaps from multiple storm champions partially absorb each other.
  Deliberate (prevents zap-lock); the cycle-15 ledger can now weigh it —
  revisit if death causes show storm champions over-represented.
- [low] Champion affixes are random per spawn — there is still no in-run
  per-champion preview of what THIS champion's affixes mean before it wakes;
  the cycle-29 Codex (B-028) covers the general "what does each affix do"
  need (menu + pause), and the cycle-30 seen/unseen layer (B-029) tracks
  which champion kinds, affixes, wardens, runes, sets and uniques have been
  faced — a hover/inspect surface for a specific champion is the remaining
  sliver (backlog B-031, candidate — thin win, needs playtest signal).
- [low] Bone Choir's Corpse Explosion needs a corpse within 5.5 tiles — on a
  fresh depth with nothing dead yet the skill is unusable until the first
  kill. By design (necromancer loop), but a "bone shard" fallback could be
  considered if playtests flag it.
- [low] The Whisperer's nova needs 1.5–10 tiles + line of sight; glued to the
  boss in melee it prioritizes swings and never casts. Deliberate (spacing is
  the counterplay), but worth watching with the cycle-15 ledger — a boss that
  never uses its signature attack at close range may feel one-note.
- [low] Champion name/affix labels can overlap a boss's name/title labels when
  a champion spawns adjacent to the boss (seen in cycle-7 testing at depth 10).
  Pre-existing stacking behavior; D2 has the same clutter. Cosmetic.
- [low] Audio suite v2 (B-010) is verified structurally, not aurally — headless
  testing confirms the graph builds, values ramp/clamp correctly, and every
  voice path is exception-free, but the *mix* (combat bed level under the
  drone, voice distinctness, ambient-event volume) needs human ears on the
  live site. If the bed reads too loud/quiet, the single knob is the 0.085
  gain ceiling in `setCombatIntensity` (js/audio.js).
- [low] Champion auras (ember/frost/storm) and the King's crown burn only
  tick on the player — skeletons are aura-immune. Deliberate for now (the
  choir has its own hp economy and melee exposure); revisit if the Bone
  Choir reads too safe against champions in playtests.
- [low] Salvage judgment calls are unplaytested (cycle 21) — unid gear
  pays as common (the shrine hedges), rune-bound gear is refused outright
  (runes are permanent), values carry no tier scaling (shop prices don't
  either). If playtests flag rune regret or unid-salvage cheapness, the
  levers are single constants in `SALVAGE_BASE`/`salvageBlock`
  (js/items.js) plus a possible un-socket cost at the shrine.
- [low] The shrine's second visit is a FIXED depth (4) — deterministic by
  design, but placement can silently yield no shrine if a map ever had no
  valid candidate tile (2.5–11 tiles from entry, clear of the stair);
  verified across 5 seeds × depths 1+4, never observed.
- [low] Shop prices and salvage values do not scale with difficulty tier,
  while tier gold income does (×1.35/×1.8) — pre-existing B-018×B-012b
  interaction, made more visible by salvage: on Torment/Hell gold simply
  stretches further. If it reads wrong in playtests, the knobs are
  `SHOP_STOCK` prices + `SALVAGE_BASE` (js/items.js) — scale both axes
  together or neither.
- [low] The shop panel is top-anchored (`top:42px`, cycle 21) so a tall
  salvage bench never reaches the skill bar — on very tall viewports the
  panel sits high rather than optically centered. Deliberate trade for
  zero-overlap at every height; the anchor is the single `top` value in
  index.html if centering is ever preferred.
- [low] Shrine prices (25/20/40) are tuned on paper against depth-1 income
  (~4–8 gold/kill) — unplaytested. The ledger tracks per-run gold, so real
  tuning data accumulates from the first playtest.
- [low] The run ledger is a rolling 60-record window — deliberate (it is a
  tuning instrument, not a save file); the chronicle's hall of fame
  persists separately (cycle 18, B-012a), but the recent-runs table rolls
  with the window. Long-term per-run history beyond it would need its own
  store.
- [low] The daily seed is keyed to the UTC date (cycle 18) — the only
  unambiguous day boundary; a player near local midnight gets a dungeon
  keyed to the neighbouring UTC day. Deliberate; a local-day option would
  need a per-player day offset and breaks the "same dungeon for everyone"
  promise, so UTC is the recorded choice.
- [low] Daily retries share the seed (Rise Again on a daily run
  re-descends the same day's dungeon, no attempt cap) — deliberate daily-run
  convention: the seed is the fixed yardstick, skill is measured against
  it. If dailies ever want a one-attempt rule, the gate is one localStorage
  flag keyed by the day.
- [low] The chronicle's "the end" column uses 👑/💀 emoji — they render as
  tofu in the headless test browser (no emoji font) but fine on real
  systems (the game already ships 💥 on the skill bar). Cosmetic-only
  risk if a future environment lacks emoji fonts.

## Resolved

- [low] **The attuned-variant tooltip went silent about the price it charged**
  (fixed cycle 93, B-126 — found by the companion practice on the
  single-sourced balance surface; the B-091/B-119 lesson: a "closed"
  divergence-class claim needs a systematic consumer enumeration). The
  badge-variant title read the variant entry alone (`skillCostText(v)`, no
  skill fallback) while every cast gate charges through `skillMana(sk, v)`
  (variant-wins, skill-fallback) — so all twelve Bone Choir + Duskshot
  variants (the B-019/B-025 descs never carried mana copy; B-121's explicit
  variant mana fields preserved the ember half's byte-identity and left the
  omission standing) rendered NO cost text while charging the skill's base
  mana, and the attuned Bone Armor forms dropped the enforced "for 8 s"
  too. Live on the deployed build: attested Grave Bulwark charged 12 mana
  behind a silent tooltip (HEAD-reproduced). Fix: the display rule IS the
  charge rule's twin — `skillCostText(sk, v)` resolves through skillMana,
  `skillDurationText(sk, v)` mirrors skillCd's shape, the badge-variant site
  passes (sk, v); displayed cost === charged cost for every skill+variant
  pair by construction, base sites byte-identical. Verified: 144/144 node
  A/B probes; live HEAD repro + WT flip across 33 titles + real-cast
  cross-checks (Pyre 22=*** Grave Bulwark 12=*** Galestorm 10=10) +
  menu card re-derived; gate 3/3 PASS. The companion practice's second half
  verified all 22 variant effect-number claims against the cast sites (no
  live lie; 4 approximations recorded; the latent class logged as B-127,
  watch in BACKLOG). See DEVELOPMENT_LOG cycle 93.
- [low] **The melee cd literals were the last copies of the cd class**
  (fixed cycle 92, B-125, closing cycle 91's B-124 follow-on via its own
  recorded lever: "a variant-entry cd would be its home"). The two melee
  cast sites still held cd literals — tryStrike's `isBone ? (flurry ? 0.24 :
  0.38) : 0.42` and fireShot's `0.5` (js/world.js) — and flurry's 0.24 had
  no home in the class table at all. No live desync existed (the melee sweep
  reads the cast's own truth, attackCdMax, B-055), but a melee cd retune
  would have needed the table AND the cast site. Fix: the flurry variant
  entry carries `cd: 0.24`; `skillCd(sk, v)` (js/classes.js, the skillMana
  sibling) is the one rule — a variant may carry its own cd, otherwise the
  skill's applies — and both melee sites read it through skillOf per the
  codebase convention. The variant branch is safe HERE by the B-055
  convention (the sweep scales against attackCdMax, the cd the swing
  actually used) — which is exactly why cycle 91 kept the eight non-melee
  sites on direct sk.cd reads; they keep it (their sweep denominator reads
  the same field; the day a non-melee variant carries a cd, its cast site
  AND the sweep denominator must move together — the recorded extension
  shape). All four values matched before the edit (probe-proven), so the
  fix is pure divergence prevention: the balance pass's melee cd retune is
  now a one-place edit, completing the single-sourced cooldown surface
  across all eleven skills. Verified: node --check 18/18; 37/37 node A/B
  probes (HEAD's four literals === the table's four values; skillCd unit
  semantics 10/10; ui.js + summons.js + main.js byte-identical; the eight
  non-melee sk.cd reads intact; the diff confined to the two functions);
  live — 25/25 probes across three classes (every swing/shot's cd ===
  table; flurry's override 0.24 through the real wiring with the sweep
  denominator following; cd-less variants fall back to base; refusals
  clean; decay ticks; the sweep DOM at exactly cd/max; 0 errors;
  vision-clean screenshot); gate sequence 3/3 PASS (C: 108k steps, depth
  10, 2 organic promotions, sockets 8/8). See DEVELOPMENT_LOG cycle 92.

- [low] **The cooldown pair was the next divergence surface of the same
  class** (found cycle 90 while verifying B-123; fixed cycle 91, B-124, via
  the item's own recorded lever). The class table's `cd` field was the
  cooldown sweep's denominator (`skillCdOf`, js/ui.js) while the eight
  non-melee cast sites set cd literals (world.js/summons.js — `P.boltCd =
  0.55` etc.) — a cooldown retune editing only one side silently desynced
  the sweep from the cast (the B-055 class; B-055 is the historical proof:
  the variant sweep popped in at 63%). All eight pairs matched today
  (regex-extracted and compared, cycles 90 + 91), so the fix is pure
  divergence prevention: the eight cast sites now read `sk.cd` (the B-112
  gate at every site guarantees `sk` non-null), and the sweep keeps reading
  the same field — one value, one source. Judgment: direct `sk.cd` reads,
  NOT a skillCd(sk, v) helper — no variant carries a cd today (cycle 90's
  B-123 logic), and a helper the sweep does not also read would itself be a
  new divergence path (cast variant-aware, sweep base-only); the helper is
  the recorded extension point for the day a variant carries a cd — the
  cast site AND the sweep denominator must then move together. Follow-ons
  recorded, not chased: the melee cast-site literals (strike 0.42 / rend
  0.38 / flurry 0.24 / shot 0.5) remain — the melee sweep reads the cast's
  own truth (attackCdMax, B-055), so no desync read exists, but a melee cd
  retune would need the table AND the cast site (flurry's 0.24 is not in
  the table at all; a variant-entry cd would be its home). (Both follow-ons
  closed cycle 92, B-125 — the entry above.) Verified: node
  --check 18/18; 31/31 node A/B probes (HEAD's eight literals === the
  table's eight cd values; WT's eight sites read sk.cd with the gate
  preceding; classes.js + ui.js byte-identical); live — 44/44 probes across
  three classes exact (every cast's cd === table, sweep denominator agrees,
  mana charges exact, refusals clean, decay ticks, 0 errors, vision-clean
  screenshot); gate sequence 3/3 PASS (C: 108k steps, depth 10, 2 organic
  promotions, sockets 6/6). The balance pass's cooldown lever is now a
  one-place edit for the eight non-melee skills. See DEVELOPMENT_LOG cycle
  91.

- [low] **The armor desc's "for 8 s" was the last hand-written copy of a
  table-adjacent number** (found cycle 89, B-121 audit; fixed cycle 90, B-123,
  via the item's own recorded lever). ARMOR_DURATION (js/summons.js) was the
  enforcement constant; Bone Armor's class-table desc repeated "8 s" by hand —
  a future armor-duration retune desynced the displayed text from the cast
  (the B-121/B-122 divergence class). Fix: the class table carries
  `duration: 8`; `skillDurationText(sk)` (js/classes.js, the skillCostText
  sibling) renders it at all three desc sites (syncSkillBadge's two titles +
  renderClassControls); ARMOR_DURATION is deleted and castBoneArmor reads
  `sk.duration`. The generated phrase is byte-identical to the legacy inline
  text (44/44 title renders A/B-proven; normalized-table deep-equality; the
  cast equivalence proven by running castBoneArmor for real on both sides —
  armorT 8 / absorb 45 + 72 with the ossuary variant / mp −20). Verified:
  node --check 18/18; 20/20 node A/B probes (structural, display
  byte-identity, enforcement equivalence, contract, hygiene); live — menu
  card + badge title byte-exact, real-button cast exact deltas (armorT 8.0 /
  mp 80→60), countdown rides the dt tick, refusal paths clean, 0 errors; gate
  sequence 3/3 PASS (C: 108k steps, depth 10, 2 organic promotions). The
  balance pass's armor-duration lever is now a one-place edit.

- [low] **The five static title= tooltips taught keys keyless devices do not
  have — the B-091 class's last un-swept surface** (found + fixed cycle 88,
  B-120, by the cycle's determinism + DOM-contract audits). Cycle 87's B-091
  sweep covered every game-rendered instruction string and claimed the class
  shut; it missed the native tooltip surface — the static `title=` attributes
  (iOS long-press and hybrid hover surface a title on keyless devices):
  "Pause (Esc)", "Mute (M)", "Automap (Tab)", "Inventory (I)" on the four
  sysbox buttons and "open the inventory (I)" in the rune slot's title. The
  fix follows the recorded B-091/B-118/B-119 convention: one shared rule
  (`POINTER_TITLES` + `applyPointerTitles()`, js/ui.js) — the authored HTML
  titles stay the fine-pointer text byte-identical (5/5 verified),
  pointer:coarse rewrites to the control the device has (the button's own
  name for the sysbox four; "(BAG)" for the rune slot per B-119), and a
  matchMedia change listener keeps them live on mid-session pointer flips.
  Recorded judgments: the menu controls-card + pause legend KEEP their kbd
  lines (the cycle-87 reference-screen judgment extends to the menu card —
  same shape, touch line present); "click" verbs stay (tap executes them
  through the synthetic-click path — unlike a named key). Verified: live —
  fine byte-identical / coarse rewritten via the change listener / restore
  byte-exact (CDP touch emulation, the cycle-87 harness note's lever used
  directly); a coarse-mode live run played 0 errors with a vision-clean
  screenshot; node --check 18/18; gate A 28.8k steps 0 errors 0 warns
  crowns 3/3 pv/g/sv 2/1/2 elemHitsTaken 41 storageRestored true. See
  DEVELOPMENT_LOG cycle 88.

- [low] **The rune + unid hints taught "open your pack (I)" on phones — a
  keyboard-only parenthetical in the game's two most common persistent hints**
  (found + fixed cycle 87, B-119, by the cycle's B-091 sweep of every
  user-facing instruction string). The unid hint fires on the FIRST unid
  pickup — the most common hint in the game — and the rune hint on the first
  rune pickup; both parentheticals taught a key a phone does not have. The
  fix follows the recorded B-091/B-118 convention: one shared rule,
  `packOpenHint()` (js/world.js) — "(I)" on fine pointers, "(BAG)" on
  pointer:coarse (the sysbox button's own label) — serving both sites, the
  fine-pointer text byte-identical to the legacy strings. The pause screen's
  key legend KEEPS its kbd lines as a recorded judgment: it is a reference
  screen that also carries the touch line, not an instruction. Verified: live
  — both real funnels (rune walk-over, unid pickup) read "(I)" fine / "(BAG)"
  coarse (CDP touch emulation) and byte-exact on restore; the B-118 drop
  segment regressed green; node --check 18/18; gate A 28.8k steps 0 errors 0
  warns. See DEVELOPMENT_LOG cycle 87.

- [low] **The pack's persistent hint taught "Right-click: drop" on phones —
  a phantom instruction the touch player could not execute** (found + fixed
  cycle 86, B-118, by the cycle's audit). The B-091 class (phantom
  mouse/key hints on touch devices — cycle 67 fixed the skill/belt key
  hints) had one survivor: the inventory panel's persistent hint line.
  B-113 (cycle 83) added the touch drop gesture and its one-shot hint, but
  the persistent line stayed mouse-only — so after the one-shot spent, a
  phone's only persistent drop instruction was one no phone can perform.
  Fix: the drop segment follows the pointer that CAN drop — "Right-click:
  drop" on fine pointers, "Hold: drop" on pointer:coarse (the recorded
  B-091/B-113 from-first-frame signal; updateInv is event-driven, so the
  per-open matchMedia read is no hotter than the panel's own renders).
  Teaching the working gesture beats hiding the segment: the B-113
  one-shot hint and the persistent line now teach the same truth.
  Verified: live — fine pointer reads "Right-click: drop"; CDP touch
  emulation flips pointer:coarse and the line flips to "Hold: drop"; every
  other hint segment untouched; restoring the emulation restores the fine
  text exactly. See DEVELOPMENT_LOG cycle 86.

- [low] **The shrine/peddler's 46px click radius preceded the monster hit-test — a
  monster standing next to an NPC could steal attack clicks and open the panel
  instead** (recorded as a deliberate-design observation, playtest session
  2026-12-15) — resolved cycle 84 (B-114). The monster hit-test now runs FIRST
  in handleInput's click order (js/main.js) and both NPC branches are gated on
  `!bestM` — a monster under the cursor owns the click (D2 entity priority:
  monster > NPC fixture > move). "An NPC click is never a MOVE order" (B-053)
  is unchanged — with no monster under the cursor the NPC branch still owns the
  click; the ground-item precedence (B-007/B-079) is preserved — loot still
  outranks the attack; touch taps ride the same funnel for free. Verified: both
  steal variants HEAD-reproduced (in-range → shop opens; far → the player walks
  to the shrine and opens it), WT flipped 9/9 probes (the attack EXECUTES — the
  targeted husk died; a clean NPC click still opens; the walk-to-NPC arrival
  chain is intact; a triple overlap resolves to the ITEM; the peddler flips +
  act-at-once; move + stairs orders), gate A 28.8k steps 0 errors 0 warns.

- [low] **Touch had no inventory-management gesture — right-click was the
  game's only drop path, so phone players could not dispose of pack gear
  at all** — recorded as an active gap ("a touch drop menu belongs to a
  later loot cycle"), resolved cycle 83 (B-113). Inventory-full items
  simply stayed on the ground and the shrine (B-021) — gold + a walk to
  depth 1/4 — was the only disposal. Fix: a 500 ms hold on an inventory
  cell (touch/pen only — the mouse keeps the right-click convention
  exactly) drops the item through one shared `UI.gestureDrop` funnel
  (js/ui.js) with a 700 ms drop window (`UI.gestureDropAt`) that
  arbitrates the two follow-up events a touch drop produces: the
  synthetic click (swallowed — the mid-gesture re-render shifts indices
  under the finger, so acting on the shifted cell could equip/identify
  the WRONG item) and Android's late long-press `contextmenu` (routed
  through the same window when touch-originated — `lastTouchDownAt`
  within 1500 ms — so the timer and the contextmenu race resolves to
  exactly ONE drop; a mouse right-click is not touch-originated and
  drops directly, never riding the window). A moving finger (>12 px)
  cancels the hold — that is the panel scrolling (B-089's overflow
  path), not a drop order. Judgment calls: gesture over menu (the
  recorded lever said "menu"; a hold is the direct right-click
  analogue, zero new UI surface, panel layout untouched); the hint fires
  on first pack open for `pointer:coarse` devices (the B-091
  from-first-frame signal, the B-024 one-shot convention — "Hold gear to
  drop it — a dropped piece waits on the ground, ready to tap back
  up"), not at an inventory-full refusal; `dropFromInv` gained the
  `uiClick` confirmation on BOTH paths (equip/unequip already spoke;
  `tone()` is !ctx-guarded — safe pre-init and for the soak declutter).
  Verified: node --check 18/18; live 10/10 probes with real synthetic
  PointerEvents (long-press drops; the follow-up click is swallowed —
  the shifted cell is not acted on; move-cancel leaves the scroll
  intact; mouse right-click parity exact; the Android race produces
  exactly one drop; tap-after-window equips normally; the coarse hint
  fires once with exact text and dedupes — CDP touch emulation flips
  pointer:coarse live, and the first open under fine pointer stayed
  silent); the world renders identically panel-open/closed (canvas
  pixel probe); gate A 28.8k steps, 0 errors, 0 warns. The hold duration
  (500 ms) and move tolerance (12 px) are reasoned constants pending
  real-device feel — single knobs in UI.init if a phone playtest ever
  flags them. See DEVELOPMENT_LOG cycle 83.

- [low] **Minions had no separation pass — skeletons overlapped each other
  and the monsters they walked past** — found cycle 50 (B-058 review), fixed
  cycle 80 (B-110, the last recorded mechanic lever). The item's recorded
  lever — "an updateMinions pass mirroring the B-004 loop" — landed as a
  separation pass at the end of updateMinions (js/summons.js): the NaN-safe
  overlap test (the B-003 lesson), the gentle (minD - sep) * 0.35 push,
  wall-safe moveWithCollision, a deterministic wobble-phase exact-overlap
  nudge (the B-035 convention — never the seeded RNG stream). Two inner
  loops: minion-vs-minion (the push splits between the pair) and
  minion-vs-monster (the YIELD convention — the skeleton moves alone at
  B-004's closure rate; the monster half never moves, so monster positions
  and every AI read of them stay byte-identical). Judgment calls: the
  player stays pass-through — the choir never pushes its summoner (B-035's
  convention is about hostile attacks whiffing from inside a sprite;
  skeletons never attack the player), kiting with a choir stays legal, and
  minion-vs-player separation was NOT added (the item's recorded scope is
  "overlap monsters and each other"; the hover-crowd look is the B-038
  design). No balance delta beyond positioning: attack cadence untouched
  (every separation distance — 0.32 + r + 0.05, ~1.02 max — sits well
  inside the 1.15 + m.r attack stop); no RNG consumed (seeded streams
  byte-untouched). Verified: 19/19 node vm probes with a true git A/B (HEAD
  reproduces both warts — 0.0000 exact overlap, 0.1000 inside-monster; WT
  flips both — 0.6900/0.7300 exactly with the monster byte-identical and
  identical damage counts; non-overlap parity byte-identical; RNG 9/9;
  NaN-safe; wall-safe; deterministic; perf trivial), live (a triple-
  overlap choir converged to 0.690; an immortal-husk yield measured monster
  drift EXACTLY 0.0000 — after tracing two probe artifacts, a corpse
  measurement and knockback from three sister skeletons, as methodology
  rather than defects), input/lifecycle regressions green, gate 3/3 PASS
  (C: 108k steps, 0 errors, 2 organic NG+ promotions, every criterion
  green). See DEVELOPMENT_LOG cycle 80.

- [low] **Blocked storage bricked the boot; a mid-run storage failure would
  break the run lifecycle** — found + fixed cycle 79 (B-108, the persistence/
  storage cluster's first full review). The codebase's own written rule — "a
  corrupt or blocked store falls back to empty and never breaks a run" (the
  ledger's rule, stated in bestiary.js's header and honored by the
  ledger/hof/bestiary/audio stores) — was violated at the TWO most fatal
  moments: the boot path (`storeNum`, the tier/classId IIFEs, `tierUnlocked`)
  and every run-lifecycle write (`newRun`'s class+runs, `onPlayerDeath`/
  `onVictory`'s best*+kings, `promoteDifficulty`'s tier/kings/bestDepth, the
  menu pickers). In an environment where storage access throws (sandboxed
  embedding, an enterprise DOM-storage policy — the same "blocked" case
  audio.js already degraded for), the GAME literal died at module-eval: a
  dead page — no menu, no diagnostics, no loop (live HEAD repro on the
  deployed site: Uncaught SecurityError + GAME ReferenceError + canvas frozen
  at its 300px default); mid-run, a setItem throw (quota) would break
  newRun/death/promotion the same way. Fix: the one-shared-rule pattern —
  `storeGet`/`storeSet` (core.js, the first script, available to every
  module) — every previously-unguarded site converted, and the five existing
  bespoke guards (audio's mute read/write, the telemetry/chronicle/bestiary
  loads + writes) folded into the same rule (semantics identical; one rule in
  one place is the codebase's recurring lesson — B-074/B-077/B-079/B-104/
  B-107). soak.js's snapshot loop stays the sole direct user (harness-only,
  ?soak-gated, key-enumeration access pattern — recorded judgment). Verified:
  WT boots clean under blocked storage (normal/ember/0-0-0-0, zero errors)
  AND a full run plays under it (state playing, depth 1, loop advancing —
  lifecycle writes degrade to session-only); the death path end-to-end
  (death screen, bestDepth/runs writes, ledger "the dark" attribution, hall
  of fame folded, Rise Again clean); real-CDP M-key round-trips (engine +
  persisted + button class flip together — the B-070/B-072 path through
  storeSet); gate C 30-min: 0 errors, 2 organic promotions (the
  promoteDifficulty write path exercised twice), storageRestored true. See
  DEVELOPMENT_LOG cycle 79.
- [low] **One tampered ledger record bricked the menu** — found + fixed
  cycle 79 (B-109, the same review; the B-029 tamper-guard precedent extended
  from the scalar best* keys to the JSON stores). `loadRunLog`'s Array.isArray
  check let tampered/corrupt ledger ELEMENTS through: a single `null` record
  made telemetryReport's first property read throw, and `updateBest` runs
  inside UI.init — so one bad record aborted the boot before showScreen/rAF
  (live HEAD repro on the deployed site: Uncaught TypeError "Cannot read
  properties of null (reading 'outcome')", dead page). Fix: non-object
  elements dropped in loadRunLog — the one funnel every consumer shares
  (report/chronicle/backfill/logRunEnd); the next write self-heals the store.
  Verified: the filter is SELECTIVE — a mixed [valid, null, "junk", 42,
  valid] ledger renders exactly n=2 with the report exact (avg depth 8.5,
  daily chip, top-killer histogram) and the chronicle table rendering both
  valid rows with tier/NG+ chips intact; `[null]`-only boots + the chronicle
  renders honestly ("no deeds yet", "The ledger is empty"); valid records
  ride untouched. See DEVELOPMENT_LOG cycle 79.
- [low] **Gambled unique/set pieces never counted toward the Codex bestiary**
  — found + fixed cycle 78 (B-107, the companion practice on the
  peddler/gamble cluster). The "a revealed set/unique teaches the codex" mark
  lived only inside `identifyItem` (world.js), but `gambleOnce` reveals its item
  pre-identified (`unid=false`) and pushes it straight into the pack — it never
  sees an Identify Scroll, so it never saw the mark either. A unique or set the
  Odds Peddler handed over was therefore absent from the Codex's seen/unseen
  layer (B-029) even though the player plainly faced it — the collection
  counters under-counted the peddler's pieces (live HEAD repro: a set gambled on
  the 4th try left the bestiary at 0 keys; the identify-path control marked the
  same kind of piece correctly, isolating the gap to the pre-identified reveal).
  Fix: the one-shared-rule pattern — the two mark lines extracted into
  `bestiaryReveal(it)` (world.js), called by BOTH reveal sites: `identifyItem`
  (behavior unchanged) and `gambleOnce` (now marks). No balance change; the
  seeded RNG stream is untouched (`bestiaryMark` consumes no RNG, is
  best-effort). Verified: a gambled UNIQUE (The Last Furnace) AND a gambled SET
  (Ashen Court Blade) both mark post-fix; the identify-scroll path re-verified
  (unique + set mark; double-identify is a safe no-op spending no scroll);
  node --check 18/18; gate C (default 30-min) 0 errors with 5 gambles + 12
  identifies organic. See DEVELOPMENT_LOG cycle 78.
- [low] **Opening the shrine/peddler panel during the 0.385 s depth-fade
  carried the panel onto the next floor** — found cycle 72, fixed cycle 74
  (B-101). `openShop`/`openGamble` only guard `state === "playing"`, and
  the fade block runs in any state (the B-085 window), so a click landing
  inside the fade-out — or a soak-bot NPC order in the same window — let
  `loadDepth(depth+1)` fire with the shop/gamble state open: the panel rode
  onto the new floor and read against the new depth's context (the gamble
  panel's cost line is depth-priced — a stale open was also a stale-price
  surface). Live pre-fix repro on the pre-fix build: `descend()` +
  `openShop()` inside the window → `state: "shop"` at depth 2 with the
  panel visible (same for `openGamble` → `state: "gamble"` at depth 2).
  Fix (the recorded "loadDepth closes any NPC panel" lever): the top of
  `loadDepth` closes whichever NPC state is open through its own close
  funnel (state-guarded, so the other call is a no-op) — the quitToMenu
  pattern: the transition owns the moment. Post-fix flip on both race
  variants (`state: "playing"` at the new depth, panels hidden); normal
  open/close + I-key regressions green; the standing gate's NPC counters
  unaffected (the bot counts a visit on the step after openShop, long
  before the fade completes — gate C: pv 6 / g 5 / sv 6).
- [low] **Sequential soak gates shared the browser profile's localStorage**
  — recorded cycle 73, fixed cycle 74 (B-102, the recorded harness lever).
  The tier SELECTION persists across page loads by design (`emberfall.tier`
  read at module load — the menu remembers; unlocks persist too), so a
  gate that promotes left the harder tier selected and the NEXT gate in
  the same profile booted at it (cycle 73's daily gate ran at hell tier).
  Fix: the harness now snapshots every `emberfall.*` key at `Soak.start`
  and restores it at finish (run-added keys dropped, changed/removed keys
  put back; non-emberfall keys never touched; failures non-fatal and
  reported). Each gate run is now self-contained. Live verification: a
  promote=2 soak wrote tier/unlocks live mid-run and the post-run surface
  matched the baseline exactly (`storageRestored: true`); the sequential
  gate sequence then showed the flip IN the gates — gate B booted
  `tier: "normal"` where cycle 73's inherited hell. One recorded nuance:
  `UI.init` re-writes `emberfall.class` at every page load (the menu-card
  sync, ~300 ms before the snapshot), so class is part of the pre-run
  surface and is restored to its boot value — correct isolation semantics,
  not a leak.
- [low] **The boss bar rode on top of the corner minimap during every boss
  encounter on portrait phones** — found + fixed cycle 68 (B-094, by the
  systematic minimap-geometry scan that also closed the right-edge artifact
  below). B-088 (cycle 67) moved the boss bar to top:100px at ≤490px to
  clear the wrapped topbar rows, but the corner map's canvas panel kept its
  fixed py=96 — the bar's worst case (name wrapped to two lines, measured
  live at 320px: y100–150) landed on the panel (y96–244); live pre-fix repro
  at 375×667 on the Whisperer floor read as "broken/muddy" (vision). The
  game's climax moment, on the most common device class, stacked both
  pillar-3 readability elements on each other. Fix: one static rule in
  drawMapCorner — `py = Render.W <= 490 ? 156 : 96` — keyed to the same
  breakpoint the CSS uses (exact at 490/491 both sides); 156 clears the
  measured two-line worst case by 6px; desktop byte-identical; no per-frame
  DOM reads, no movement at the wake/death moments. Verified: draw-call
  capture probe across 7 viewports with the boss bar live (zero overlaps —
  24px gap at 375×667, 6px at the 320px two-line worst case, 490/491
  breakpoint exact, 812×375 and 568×320 clean, 1440×900 unchanged), corner
  map keeps drawing every frame in playing+inv at [213,156], Tab/I/Esc/
  click-to-move regressions green, pre/post screenshots vision-flipped,
  gate 3/3 PASS (2 organic NG+ promotions). See DEVELOPMENT_LOG cycle 68.
- [low] **Minimap right edge "slightly clipped" at 812×375** — closed cycle
  68 as a NON-REPRODUCING artifact, per the item's own "verify before
  tuning" gate. Measured from the live draw path (the panel rect captured
  from the real drawMapCorner calls, not recomputed): at 812×375 the panel
  is [650, 96, 148, 148] — right edge 798 of 812, a 14px margin — and the
  canvas CSS geometry is DPR-independent (style.width = innerWidth px at
  every scale factor), so no device pixel ratio can clip it. The cycle-22
  screenshot reading was an emulation/screenshot artifact. The same scan
  measured the tightest real case anywhere: 568×320 landscape leaves a 2px
  gap between the panel bottom (244) and the mana orb top (246) — clean;
  a container-bounding-box overlap reading there was itself an artifact
  (the box top belongs to the centered skill row, far from the panel's
  columns). No margin change made — the geometry was already correct.

- [high] **The topbar overflowed phone viewports and clipped the sysbox —
  touch users could not open the inventory at all** — found + fixed cycle 67
  (B-088, the CSS/viewport layer's first review). The four top-boxes total
  ~450px; measured 92px past a 375px viewport and 147px past a 320px one,
  with the sysbox (pause/mute/MAP/BAG — the ONLY touch path to the map and
  inventory, ui.js binds btn-sys-map/btn-sys-bag; a phone has no Tab/I
  keys) and the gold readout as the casualties — at 320px BAG was entirely
  off-screen. The whole loot loop (pillar 2) was locked on small phones.
  Fix: at ≤490px the topbar wraps — the sysbox gets its own centered row on
  top, the info boxes share the row below; the boss bar moves to top:100px
  to clear the two rows; the xp-bar shrinks at ≤360px so even 280px fits.
  Verified: zero clipped boxes/buttons at 280/320/375/390/430/490/560/768/
  1440, boss bar clears at every breakpoint, gate 3/3 PASS.
- [med] **The inventory panel clipped off short viewports and overflowed
  narrow ones** — found + fixed cycle 67 (B-089). No max-height/overflow:
  at 812×375 the 512px-tall panel bled 69px past the top AND bottom of the
  viewport (header + close button and the bottom inventory rows
  unreachable); the fixed 210px+190px grid columns then overflowed the
  panel horizontally — 260px of content past a 320px panel, the inventory
  column crushed to 17px cells below 560px. Fix: the B-021 shop pattern
  verbatim (max-height:calc(100vh - 24px) + overflow-y:auto) plus
  #inv-body stacking to one column at ≤700px (measured: the 3-col layout
  only becomes sane at ~700+). Verified: no clipping at 9 viewports, zero
  horizontal overflow, breakpoint exact at 700/701, vision-confirmed.
- [low] **The death-stats grid overhung 320px viewports by 2px a side** —
  found + fixed cycle 67 (B-090). Tightened gap/padding at ≤400px
  (324px → 291px). Verified at 320/375.
- [low] **Phantom key hints on touch devices until the first canvas touch**
  — found + fixed cycle 67 (B-091). The touch-device class only lands on
  the first CANVAS touch (core.js) — a phone run started by tapping Descend
  showed the skill/belt key hints until the first in-game touch. Fix:
  @media (pointer:coarse) hides them from the first frame; the JS class rule
  stays (redundant, harmless). Control verified: non-coarse pointers keep
  the hints.
- [low] **The banner inflated the document 137-306px past phone viewports**
  — found + fixed cycle 67 (B-092). #banner keeps its textContent after the
  fade (opacity 0, text stays) and white-space:nowrap made every major line
  512-681px wide on a 375px viewport — the document's scrollWidth grew
  permanently after the first banner of any run. Fix: wrap on phones at
  ≤490px (white-space:normal, max-width:92vw). Verified: docSW == vw with
  the longest banners loaded.
- [low] **Every overlay title clipped on phones** — found + fixed cycle 67
  (B-093, proven pre-existing on the DEPLOYED HEAD before the fix). The
  menu title's clamp floor (3rem) made EMBERFALL 403px wide — clipped ~22px
  a side at 375, ~49px at 320 — hidden inside the overlay's own scroll box
  (overflow-y:auto makes overflow-x auto too, which is why earlier
  docOverX-based audits read clean); THE CHRONICLE overhung 320 by 7px a
  side; YOU DIED/THE CODEX compressed to exactly the viewport width. Fix:
  per-title phone-fit clamps (menu floor 3rem→2.2rem; YOU DIED
  clamp(2rem,8.5vw,3.2rem); CHRONICLE/CODEX clamp(1.6rem,7vw,2.5rem)).
  Desktop byte-identical (maxima unchanged; the floors bite only below
  ~533px). Verified: one line + fitting at 320/375, desktop unchanged.
- [low] **Mute state did not persist across reloads** — found cycle 57,
  fixed cycle 66 (B-072). The engine flag was in-memory; a page load reset
  to unmuted against the player's choice. The flag now reads `emberfall.mute`
  at module load and every `toggleMute` writes it back (both guarded — a
  storage failure degrades to session-only); `ensure()` builds the master
  gain from the flag, so a persisted mute is silent from the first note;
  `UI.init` calls `UI.syncMute()` so the button paints the persisted state
  on load (B-070's every-path indicator rule extended to the load path).
  Verified live on all paths (menu button, in-run M both directions, reload
  persistence both directions); gate 3/3 PASS. See DEVELOPMENT_LOG cycle 66.
- [low] **A suspended AudioContext had no mid-run recovery path** — found
  cycle 57, fixed cycle 66 (B-073). `resume()` ran only at init (the
  run-start clicks), so a browser suspension mid-run (mobile interruption:
  screen lock, phone call, app switch) left the run silent until the next
  run start. One-shot `installRecovery()` from `AudioEngine.init()` hooks
  `visibilitychange` (when not hidden) + `pointerdown` + `keydown` (passive,
  on `document`), all calling the existing self-guarding `resume()`. Verified
  live on the real context (wrapped-constructor capture): each hook flips
  suspended → running; the healthy-context control logs zero resume calls.
  The OS-level interruption itself remains unsimulatable headless — the hook
  is the only place it can be addressed; a real-device report still closes
  the loop. Gate 3/3 PASS. See DEVELOPMENT_LOG cycle 66.

- [low] **Death during a depth transition completed on a corpse — the death
  screen lied about the floor** — found + fixed cycle 65 (B-085, the state
  machine + transitions cluster review). The fade block in frame() runs in ANY
  state, so a blow (or a burn tick) landing during the 0.385 s fade-out let
  loadDepth(depth+1) fire on a DEAD player: the world generated the next floor
  around the corpse (stairs sfx + DEPTH banner under the death moment), the
  death screen — shown 1 s later, reading the LIVE GAME.depth — printed the
  floor they were faded TO instead of the one they died on (live HEAD repro on
  the deployed site: died on floor 1, screen said 2, the ledger said 1), and on
  a promotion the King's hoard (B-047's pendingHoard) re-dropped at the
  corpse's feet, lost to the next newRun's ground wipe. Fix: onPlayerDeath
  cancels an in-flight fade (the quitToMenu pattern — death is the run's
  terminator, not a pause) AND showDeath/showVictory read depth from the ledger
  record (rec.depth — the frozen snapshot; the B-079 one-truth lesson). Both
  death paths funnel through onPlayerDeath; hit + burn variants reproduced and
  flipped live; judgment calls recorded (fade continues under inv/paused/shop;
  walking off the stair mid-fade still transitions; the promotion-hoard-on-death
  edge loses the hoard either way, now honestly). See DEVELOPMENT_LOG cycle 65.
- [low] **The shop state swallowed the M key — the mute fired LATE, on shop
  close** — found + fixed cycle 65 (B-086). The shop branch of handleGlobalKeys
  never consumed KeyM while the HUD (and its mute button) stayed visible in the
  shop: the flag sat queued in Input.keys and toggled mute the moment the shop
  closed — a queued action, the B-050 class (live HEAD repro: M in the shop →
  no mute; close shop → mute fired late, silently mutating the next state).
  Fix: the shop branch handles M exactly like the codex branch (toggle +
  UI.syncMute, consumed) — B-070's every-path rule completed. Verified live:
  immediate mute + consumed + button class synced; HEAD reproduced the late
  fire. See DEVELOPMENT_LOG cycle 65.
- [low] **newRun did not reset P.attackCdMax** — found + fixed cycle 65
  (B-087, the B-055 overlay field). Invisible today (paired with attackCd = 0;
  the sweep only draws while cd > 0; every swing site overwrites the field
  before it is read — live HEAD probe: planted 0.24 survived newRun, WT reads
  0), but newRun is the clean-slate contract and the field now rides its sibling
  on the same reset line (the B-075 reset-completeness class). See
  DEVELOPMENT_LOG cycle 65.

- [low] **Dropped gear could land inside walls or unreachable sealed
  pockets** — found + fixed cycle 64 (B-084, the movement-substrate cluster
  review; the B-076 lever, applied after its recorded repro gate was
  satisfied). `dropFromInv`'s 1.3-tile random scatter had NO validation —
  the game's only arbitrary-point drop site (the cycle-64 probe proves
  moveWithCollision's corner probes keep every entity center out of wall
  tiles at every game radius, so the entity-position drops — dropLoot/
  bossLoot/hoard — are safe by construction). Two defects reproduced
  deterministically: (1) the item lands INSIDE a wall tile — the sprite
  renders in the geometry while the B-079 hover still promises "Click to
  take"; (2) the extreme — a sealed pocket within 1.3 tiles — lands
  walkable but UNREACHABLE, so the walk-to-pickup click is a permanent
  no-op (findPath [] with no fallback, the target tile being floor) — the
  item uncollectable forever. The cycle-61 stall-warn oscillation
  hypothesis (solid-tile items feeding the soak bot's loot/descend branch
  fight) had its root cause closed at the source here. Fix: every candidate
  landing is validated WALKABLE and REACHABLE — isSolid + the REAL findPath
  (no new geometry code; own-tile landings are trivially reachable), up to
  7 angle re-rolls, and the PLAYER'S FEET as the absolute last resort when
  all 8 attempts fail — a real path, not a theoretical one: a live probe
  measured a 62.5%-solid scatter ring (0.625⁸ ≈ 2.3% of drops fail all
  attempts; the first reroll-only variant left exactly that residue —
  3/200 solid landings). mrand is the unseeded cosmetic stream and findPath
  consumes no RNG — the seeded drop stream is untouched; a valid original
  landing is byte-identical. Verified: node vm probes 32/32 HEAD + 34/34 WT
  (true git A/B), live 720-drop probe across six wall-adjacent sites (0
  solid / 0 unreachable / 0 errors), forced feet-fallback flip,
  walk-to-pickup end-to-end through the real click order, click-to-move
  regression, gate 3/3 PASS. See DEVELOPMENT_LOG cycle 64.

- [low] **Shattered skeletons kept rendering under their own death FX** —
  found + fixed cycle 63 (B-083, the summons cluster's first full review).
  `drawSkeleton` lacked the dead guard B-082 gave `drawMonster`: the
  `minions` array only sheds the dead inside `updateMinions`, which runs
  BEFORE `updateProjectiles` in the frame (a rattler arrow kills a skeleton
  after the frame's filter already ran) and is FROZEN by any hit-stop the
  same frame sets (player crit/kill 0.02–0.06 s; a warden's death 0.35 s —
  routine while the choir brawls beside the boss, the B-082 setup verbatim).
  The dead skeleton kept rendering — `hitFlash` frozen at the killing blow's
  white — for those frames, then popped out when the filter finally ran
  (live HEAD repro on the deployed site: 26 shadow-ellipse draws in 0.45 s
  of hit-stop; WT: 0). Fix: `if (s.dead) return;` at the top of
  `drawSkeleton` — the B-082 dispatcher mirror; the bone burst + shatter
  voice + "shattered" text are the death beat. Alive/hurt/hitFlash renders
  byte-identical across builds (probe-proven). See DEVELOPMENT_LOG cycle 63.
- [low] **Bosses paid tier² xp** — found + fixed cycle 62 (B-080, the bosses
  cluster's first full review). `spawnBoss` baked `tier.xp` into `m.xp` while
  `killMonster` applied `tierOf(GAME.tier).xp` AGAIN at grant — both
  additions landed in B-012b (cycle 19), the same cycle, two sites, one
  rule. Normal's ×1.0 hid it; Torment paid ×2.25 instead of ×1.5 (Whisperer
  585 not 390, King 1395 not 930), Hell ×4.84 instead of ×2.2 (King 3001
  not 1364), Crowns compounding on top (King at Hell+1: 5071 not 1773).
  Every other spawn site (regulars `t.xp`, champions ×3-on-base, summon
  waves `t.xp`) stores the BASE and the tier is applied exactly once at
  grant — spawnBoss was the outlier. Fix: `xp: def.xp`; Normal
  byte-identical. Live HEAD repro on the deployed site (base 390/grant 585
  at Torment) + 71/71 node probes with a HEAD A/B on the real
  spawnBoss/killMonster (every tier, overpay ratio = the tier at every
  step, husk/champion grant-side controls build-identical). See
  DEVELOPMENT_LOG cycle 62.
- [low] **The King's enraged rising embers were emitted from the render
  path** — found + fixed cycle 62 (B-081). `drawBoss` pushed into the
  simulation `particles` array at 50%/frame: frame-rate dependent (2.4×
  density at 144Hz), the game's ONLY render-path simulation mutation (menu
  embers are a separate array), and it kept firing while paused / hit-stop /
  the death screen froze `updateParticles` — frozen embers accumulated
  against the shared 650 cap (live HEAD repro: +76 particles in a 2.5 s
  pause; on resume they all animate at once and the cap suppresses
  blood/skill FX for ~0.5 s) — duplicating the dt-scaled AI-side ember
  system (8/s) that had run alongside it since B-011. Fix: the render-path
  emitter is gone; `updateBossAI`'s dt-scaled system is the SINGLE owner at
  8→38/s, carrying the old combined 60fps density (~30/s render + ~8/s AI) —
  the effect looks as it did, from one honest place. Live WT: density
  35.1 embers/simSec (≈38 target, Poisson noise), pause delta EXACTLY 0
  (HEAD +76), money shot vision-clean. See DEVELOPMENT_LOG cycle 62.
- [low] **Dead wardens were still drawn during the death hit-stop** — found
  + fixed cycle 62 (B-082). `drawMonster` had no dead check, and the
  `monsters` array only sheds the dead inside `updateMonsters` — which the
  boss's 0.35 s death hit-stop freezes (world updates paused, rendering
  continues). The dead King/Whisperer kept rendering ~21 frames — hitFlash
  frozen at the killing blow's white, name label and all — under his own
  death FX, then popped out of existence when the filter ran. Fix:
  `if (m.dead) return;` at the top of `drawMonster` (the dispatcher — covers
  bosses and regulars uniformly); the corpse prop (drawCorpses,
  CORPSE_COL.boss — the cycle-15 recorded death representation) is there
  from the killing frame. Live HEAD repro: 148 draw calls on a dead King;
  WT: 0 (alive: 148). See DEVELOPMENT_LOG cycle 62.
- [low] **The ground-item hover promise broke the click's own rule** — found
  + fixed cycle 61 (B-079, the render + effects cluster's first review). The
  take-me ring and "Click to take" hint were computed by `drawGroundItems`
  with its own hover test — 34 px around the BOBBING sprite under the
  shake-bearing offsets, NO `noPickup` gate — while `handleInput` hit-tested
  the click with a different rule — 40 px around the nominal center,
  shake-free, skipping grace-period items. Two consumers of one rule
  ("what does a click on this ground gear do"), diverged six ways (the
  B-074/B-077 class). The big one: grace-period gear — dropFromInv's 0.9 s
  re-drop guard and every NG+ hoard's unique/set/scrolls/runes at 0.4 s
  (re-dropped at the conqueror's feet on every promotion, B-047) — showed
  "Click to take" while the click WALKED (live HEAD repro on the deployed
  site: the label captured on a grace item, HEAD's own click rule returning
  bestG null for the same point). Plus: a 34–40 px dead band (click worked,
  no indicator); the promise wording keyed to the 3.74-tile `near` flag
  against the real 1.7-tile instant-claim range (PICKUP_RANGE); pairs both
  ringing while only the nearer was taken; activation tracking the ±2 px
  bob + shake offsets (boundary flicker, up to ~13 px of click
  disagreement). Fix: one shared `groundItemUnderCursor(px, py)` in
  world.js — the nearest TAKEABLE item (kind "item", grace elapsed) within
  GROUND_CLICK_R 40 px, on the shake-free camera convention `Input.world`
  aims by — read by BOTH the click order (a pure refactor: 300/300
  random-state parity with HEAD's inline loop) and the hover; the promise
  line now tracks `inReach = dist2 <= PICKUP_RANGE²`. Hygiene:
  `drawGroundItems`'s (ox, oy) params came off (the old hover test was
  their only consumer). Judgment calls recorded: shake-free convention
  (click stability beats indicator tracking); the name label keeps the
  proximity rule (information, not a promise); the promise describes the
  ORDER, not the outcome (the pack-full refusal toast stays the outcome's
  voice). Verified: 22/22 node probes with a HEAD A/B (all six divergences
  reproduced verbatim + every WT flip + click-path parity), live WT
  hover/click probes (grace → name only, no promise; wording bands exact;
  the dead band rings; instant pickup; the walk-claim loop), live HEAD
  repro on the DEPLOYED site, screenshots vision-clean, gate 3/3 PASS (the
  first C-run stall warn investigated pre-existing + unrelated — soak.js
  touches none of the changed code; a B-076 oscillation lead recorded in
  the Active section; clean rerun: 108k steps, depth 10, 2 organic NG+
  promotions, no stall warn). See DEVELOPMENT_LOG cycle 61.
- [low] **A tooltip survived the re-render that removed its cell and followed
  the cursor showing stale gear** — found + fixed cycle 60 (B-078, the UI/DOM
  cluster's first review). `attachTooltip` binds mouseleave→hide to inventory
  and equipment cells; every mutation path (equip/unequip/identify/socket/
  drop) ends with `UI.updateInv()`, which rebuilds both grids from innerHTML.
  Clicking the cell you are hovering (the normal way to equip/identify/drop)
  detaches that node WITHOUT firing mouseleave — the hide never runs — so the
  tooltip stays up showing the item that just left the grid while the document
  mousemove handler keeps it pinned to the cursor, until another cell's
  mouseenter overwrites it or the panel closes. Live HEAD repro: hover → click
  to equip → `tooltipStillVisible: true` with the old item's stats, ghost
  repositioned to the new cursor point. Fix: one `hideTooltip()` at the top of
  `updateInv()` — the single funnel all five mutation paths share; the next
  mouseenter re-shows the truth (D2 drops the tooltip on click — the hide
  rather than re-show is the recorded judgment). Verified: HEAD ghost repro +
  WT flips on all six paths (equip/unequip/identify/drop hide; re-hover
  re-shows; plain-hover control keeps the tooltip — no over-hiding), normal-
  page regressions green (0 errors), screenshot vision-clean, gate 3/3 PASS.
  Hygiene: a dead duplicate HUD-display line in `showScreen` removed (same
  cycle). See DEVELOPMENT_LOG cycle 60.
- [low] **The minimap/automap never drew walls beside explored floor** —
  found + fixed cycle 59 (B-077, the map + fog-of-war cluster's first
  review). `drawMapTerrain` opened with a blanket `if (!e[i]) continue;`
  BEFORE the VOID branch's `wallVisible` check — a wall tile itself
  unexplored but orthogonally adjacent to explored floor (the exact case
  wallVisible exists for) was skipped before the reveal branch could run;
  the call was unreachable by construction. The main 3D view
  (`drawDepthSorted`) applies the same rule correctly to walls and door
  frames — two consumers of one "seen" rule, one never taught it (the
  B-074/B-049 class). Symptom: the maps' explored edges lost their wall
  line — rooms read as floating checkerboards instead of walled spaces.
  Live HEAD repro on the deployed site (cache-disabled pixel probe of the
  real function): wall beside explored floor drew [0,0,0,0]; the WT build
  draws [36,29,46,255] = #241d2e exactly, with the floor-memory and
  never-seen-wall rules byte-identical across builds. Fix: each tile class
  carries its own visibility test — VOID through wallVisible (self or
  explored orthogonal neighbour, the main-view rule), floors/stairs through
  their own explored state. Map-render-only; no RNG. Verified: 68/68 node vm
  probes HEAD (wart + every null result) / 68/68 WT (exact flip), live pixel
  A/B, input/lifecycle regressions (Tab/hint, B-008 click-swallow, B-051
  drag-gate, I-closes-map, death clears mapOpen, Rise Again clean), 0
  errors, automap screenshot vision-verified (explored space now "framed by
  darker purple wall-like borders"), gate 3/3 PASS with 2 organic NG+
  promotions. See DEVELOPMENT_LOG cycle 59.
- [low] **Drag-steering bypassed the frost aura's slow entirely** — found +
  fixed cycle 58 (B-074, the player stats+defense cluster's first review).
  B-002's frost champion ring (radius 2.3, 55% slow) was applied in exactly
  ONE of the two player-movement consumers: `followPath` (click-to-move,
  target chase, shrine/stair walks) multiplied speed by `slowT > 0 ? 0.55 :
  1`, but the joystick branch — the consumer for BOTH mouse drag-steer
  (B-041, the primary desktop control since cycle 38) and touch drag
  (B-013) — used the raw `P.stats.spd`. Drag-steering players moved at FULL
  speed inside the ring: the pillar-3 readable-danger aura read as inert for
  them (live HEAD repro: a real CDP mouse drag with slowT 4.57 moved at
  4.10 = full `stats.spd`). Fix: the slow rule now lives in ONE place — a
  `playerSpeed()` helper both consumers read (the joystick branch keeps its
  `min(jm*1.5, 1)` ramp on top); the inline duplication is exactly what
  diverged, so the fix is structural. No RNG consumed; seeds untouched.
  Verified: node vm probes (HEAD reproduces the bypass at full speed; WT
  reads exactly 0.55×, no-slow drag unchanged at 1.0), live WT flip on a
  real CDP drag, gate 3/3 PASS. See DEVELOPMENT_LOG cycle 58.
- [low] **The death screen froze the i-frames onto the next run** — found +
  fixed cycle 58 (B-075). `hurtPlayer` sets `P.invulnT = 0.5` (+
  `P.hitFlash = 0.3`) on every landed blow — including the killing one — and
  death stops `updatePlayer` (the dead state updates particles/texts only),
  so both timers FREEZE at their death-frame values; `newRun` reset every
  other player field but not these two. Every hit-death therefore booted the
  NEXT run with up to 0.5 s of spawn invulnerability + a lingering red flash
  (live HEAD repro on the deployed site: synchronous read right after Rise
  Again → `{invulnT: 0.5, hitFlash: 0.3}`; they decay over the first 0.5 s
  of play, which is why the leak is invisible to a casual read). Same wart
  on the floor path: `loadDepth`'s clean-slate block reset burn/slow but not
  invuln/hitFlash — descending mid-i-frame carried the frames onto the new
  floor (0.099 s alive on depth 2 in the live repro). Fix: both timers reset
  in newRun AND loadDepth — the clean-slate convention extended to the two
  fields it missed. Pure state hygiene, no RNG. Verified: node A/B source +
  behaviour probes, live WT flip (fresh run boots 0/0; descent carries
  nothing), gate 3/3 PASS. See DEVELOPMENT_LOG cycle 58.
- [low] **Every boss kill stacked a second death voice under the warden's
  signature collapse** — found + fixed cycle 57 (B-070a, the audio cluster's
  first review). `killMonster` played the generic `monsterDie` for EVERY
  monster — bosses included (type "boss" has no VOICE_DIE entry, so the
  generic collapse fired) — and then routed to `onBossDeath`, whose `bossDie`
  (B-005) played on the same frame: a 0.35 s generic collapse (noise 900→90 +
  saw 115→42) layered under the first third of the 1 s boss collapse (noise
  1500→40 + saw 110→26 + sub). B-010's recorded judgment ("bosses already own
  bossRoar / bossDie — giving them a type voice would double up") had the
  right instinct; the fallback path doubled up WITH the signature one. Fix:
  `if (!m.boss)` guard — the warden's death beat is its own; the generic HURT
  voice stays (its only per-hit reaction). Regulars/champions keep per-type
  voices; skeletons die through summons.js. Verified: 21/21 node probes with
  a HEAD A/B on the REAL killMonster (HEAD reproduces the stacking; WT fires
  bossDie only, with onBossDeath/bossLoot/loot routing byte-identical), live
  (whisperer kill: monsterDie 0 / bossDie 1 / wardShatter 1 / stairs
  revealed; husk kill keeps its voice), gate 3/3 PASS. See DEVELOPMENT_LOG
  cycle 57.
- [low] **The mute indicator followed the button but not the M key** — found
  + fixed cycle 57 (B-070b). `handleGlobalKeys` toggles the engine flag from
  two places (the codex-open path and the normal path); only the button's own
  click handler flipped the strikethrough class — muting with M left the one
  indicator reading "unmuted". Fix: `UI.syncMute()` reads the engine's
  `muted` getter (one source of truth); the button handler and both M paths
  call it. Verified live: all three paths flip engine + class together (M
  key, button click, codex-open M), state returns to playing cleanly, 0
  errors. See DEVELOPMENT_LOG cycle 57.
- [low] **A multi-level XP grant stacked one level-up arpeggio + banner PER
  level** — found + fixed cycle 57 (B-071, fell out of the live boss-kill
  probe). `gainXp` played `sfx.levelUp()` + `UI.banner("LEVEL N")` inside the
  per-level while loop; a single grant crossing two thresholds (reachable:
  the Whisperer's 260 xp at level 1 crosses need(1)=40 + need(2)=101; the
  King's 620×tier at level 4 crosses 259 + 350) stacked two 4-note arpeggios
  on the same frame and restarted the banner mid-display. Fix: one arpeggio +
  one banner per GRANT, the banner showing the FINAL level (the honest
  summary); unlock toasts stay per level (distinct information); per-level
  stat refill / recalc / particles unchanged. Verified: 13/13 node probes
  with a HEAD A/B on the REAL gainXp (HEAD reproduces 2 arpeggios + 2 banners;
  WT 1 + final level, with xp/level/refill parity and single-level, no-level,
  zero-grant and unlock-toast controls identical), live (+160 xp at level 1 →
  1 arpeggio + "LEVEL 3"), gate 3/3 PASS. See DEVELOPMENT_LOG cycle 57.
- [low] **Freestanding door frames on ordinary floors** — found + fixed
  cycle 56 (B-069, the dungeon-generator cluster's first review). B-017's
  mouth scan framed every corridor tile touching a room 4-way, but a mouth
  only reads as a doorway when a wall block shares the tile's edge: the
  posts stand ON the mouth tile's edge, and only an ORTHOGONAL (4-way) VOID
  neighbour puts a wall block beside them. Measured over 3,000 audited
  floors: 1,011 frames with NO VOID anywhere in the 8-neighbourhood (corridor
  crossings / wide junctions eating every flank — a doorway through a wall
  that was never there; ~10% of floors carried one) and 2,859 with only
  DIAGONAL voids (2.8% — the wall a full tile away; vision: "a clear gap of
  one or more floor tiles"). Same defect class as B-048 (arena variant),
  on every depth. Fix: the frame scan requires ≥1 in-bounds orthogonal VOID
  neighbour; the B-048 arena-circle skip stays. Pure render data, no RNG
  consumed — seeds, torch phases and every downstream roll untouched; the
  cycle-20 row look preserved by construction (3/3 grounded rows kept in
  probe). Verified: node A/B (HEAD 102,649 frames / 3,870 no-ortho → WT
  98,779 / 0; removed set exactly the no-ortho class, order preserved,
  everything else byte-identical), in-page 500 floors / 0 floats, live
  vision + pixel A/B on the staged float-row geometry (central band cleans;
  kept frames render identically to HEAD), regressions green, gate 3/3 PASS
  with 3 organic NG+ promotions. See DEVELOPMENT_LOG cycle 56.
- [low] **The soak bot's cleared-floor stall warn — the parked lever APPLIED**
  — resolved cycle 55 (B-068, harness-only). Occurred three times: cycle 51
  (depth 6, ~22 sim-min), cycle 53 (depth 2, ~27 sim-min), cycle 55 (depth 2,
  path 8, ~27 sim-min — the strongest instance: 1 descent in 30 sim-min).
  Mechanism (recorded cycle 51): on a cleared floor the loot branch re-issues
  pickup orders every 1.2 s, running AFTER the descend branch in the same
  step — overwriting the stair path with descendOnArrival = false — while
  full-pack pickup is refused (item stays) and the declutter drops re-feed
  the branch: self-sustaining. The cycle-55 third occurrence fired the
  recorded rule ("if a third shows up, the repro effort is finally worth
  more than the parked lever"), and the lever was applied: the loot branch's
  pickup order is gated on `P.inv.length < INV_MAX` (js/soak.js). Zero
  coverage loss BY CONSTRUCTION — pickupGroundItem always refuses at INV_MAX
  (item stays, pickupItem clears, toast), so a full-pack order was never
  collectable; its only effect was the stair-path overwrite. Declutter
  (invT, 25 s) reopens the branch when there is room. No deterministic HEAD
  repro was chased (cycle 51's two forced-repro probes escaped — the state
  is chaotic/emergent); the fix ships on the structural argument + probes +
  gate. Verified: forced conflict state ×2 (pack pinned full + planted item
  → clean descent, 0 violations), coverage probe (loot fires with room),
  gate C re-run on a fresh origin: 108k steps, 0 errors, 27 descents, depth
  10, 2 organic NG+ promotions, NO stall warn. If the warn class ever
  recurs a FOURTH time with the lever applied, the remaining overwrite
  sources are the shrine-visit branch (time-boxed) and the target branch
  (requires a live monster — contradicts "monsters 0"); that would justify
  a deterministic repro hunt. See DEVELOPMENT_LOG cycle 55.
- [low] **The hover ellipse pointed at the WRONG monster in a pack** —
  found + fixed cycle 55 (B-067). `monsterAt` (drawCursor's hover-target
  pick) compared `d2 < rr * rr && d2 < bd + rr` — a linear radius added to
  a SQUARED distance; the `bd + rr` term let a farther (often bigger)
  monster replace the closer one (probe: two husks 0.2/0.6 tiles from the
  cursor — the FAR one won when second in the array; reversing the order
  flipped the answer; a near husk always lost to a far champion brute).
  Clicks were never affected — click-to-attack runs its own screen-space
  nearest test (main.js) — the red indicator lied about what was under the
  cursor. Fix: nearest squared distance wins within the generous radius
  (`max(tol, r + 0.25)`); lone-monster hover reach unchanged (rr still
  gates the first pick). Found by the monster-spawn + champion cluster
  review. Verified: 8/8 node probes with a HEAD A/B, live real-mousemove
  contest geometry (NEAR wins; vision-confirmed ellipse on the near
  monster), click-to-move/Tab/I regressions green, gate 3/3 PASS. See
  DEVELOPMENT_LOG cycle 55.
- [low] **The potion-belt refusal toast spammed every frame** — found +
  fixed cycle 54 (B-066). updateGround's walk-over pickup refuses a potion
  at the belt cap (item stays on the ground — correct), but the refusal
  toast had no throttle and the check is per-frame CONTACT: standing within
  0.67 tiles of a potion with a full belt fired "Potion belt full" every
  frame (~60/sec — 90 toasts / 1.5 sim-seconds in probe, 300 / 5 s): DOM
  churn plus a torrent that buried every other toast, hints included.
  Reachable in ordinary play (the cap of 8 is hit often; potions drop at
  14%/50% per kill); worst stage the NG+ rebirth entry, where the B-047
  hoard re-drops potions at exactly the player's feet. It was the loop's
  only per-frame toast source. Fix: a per-potion refusal cooldown
  (g.fullT, 2 s — a rate cap, not a mute: the rhythm keeps at most one
  toast visible, and leave-and-return re-toasts at once); the refusal
  mechanic, pickup flow and every rate are untouched. Belt-cap hygiene:
  the magic 8 in updateGround became SHOP_POTION_CAP (one source of truth
  for shop + walk-over) and the constant's stale comment (pointing at
  dropLoot, which has no cap check) is corrected. Verified: 12/12 node
  probes with a HEAD A/B (real updateGround in a vm — HEAD reproduces the
  spam, WT caps at exactly 3 / 5 s; refusal + control + per-type cap
  semantics identical across builds), live (2 toasts / 2.8 s real frames
  where HEAD showed ~168; drinking re-opens the belt and the ground potion
  rides walk-over), gate 3/3 PASS with 3 organic NG+ promotions. See
  DEVELOPMENT_LOG cycle 54.
- [low] **The bolt family's crits never read as crits** — found + fixed
  cycle 53 (B-064). playerDamageRoll's ×1.8 crit was always baked into the
  projectile's damage, but castBolt set no `crit` field on any of its three
  forms (base Cinder Bolt, Scattershot, Threadneedle's +10% re-roll), so a
  crit bolt read as a plain hit downstream: plain-hit sfx instead of the crit
  sfx, an 8-particle blood burst instead of 14, and 13px orange text instead
  of the gold 16px+ pop. Every sibling cast set the flag correctly
  (fireShot/volley/impale carry `crit: roll.crit`; Keenshot sets
  `proj.crit = true`) — castBolt was the outlier from B-009. Fix: the flag
  rides all three projectile sites; the re-roll branch sets `proj.crit = true`
  when it fires. Damage numbers are byte-identical across builds (probe A/B)
  and the RNG draw order is unchanged — a pure read fix, seeds untouched.
  Verified: 16/16 node probes (HEAD repro + WT fix + damage parity + control
  seed), live (31/300 Threadneedle re-rolls all flagged), gate 3/3 PASS. See
  DEVELOPMENT_LOG cycle 53.
- [low] **Ember Shroud never burned the attacker on the plate-shattering hit**
  — found + fixed cycle 53 (B-065). hurtPlayer's retaliation check ran AFTER
  the absorb block, which zeroes armorT when the plate empties ("Bone Armor
  shattered") — so the hit that broke the plate never retaliated, contradicting
  B-019's own comment ("the retaliation lands on every connected hit, even one
  the armor absorbs completely"). Fix: capture `shroudLive` before the absorb
  block; the honesty guards (src exists, !src.dead, roster membership) are
  unchanged. Verified: node A/B (HEAD repro "shatter hit never burns" → WT
  burns at exact math; plate-survives/no-armor/roster-guard/dead-src/
  plain-armor parity), live shatter-hit burn (burnT 2, burnDps 7.8 at Lv6),
  gate 3/3 PASS. See DEVELOPMENT_LOG cycle 53.
- [low] **The frame-time governor burned its most valuable steps on no-ops**
  — found + fixed cycle 52 (B-062). On a device with devicePixelRatio 1.5
  (Windows 150% scaling — common), the effective render scale is
  min(1.5, maxDPR), so the governor's first two "step-downs" (maxDPR 2→1.75→
  1.5) changed NOTHING on screen — yet each consumed the 6 s cooldown and
  logged a false "render scale stepped down" line: the machine stayed slow
  for 12+ s while the adaptation "worked". The naive fix deadlocks (a
  "step only if the new maxDPR < DPR" test can never fire on such devices —
  the ceiling never starts falling). Fix: resize() records baseDpr (the
  native ratio after the low-end clamp, live-updated on zoom); qualityTick
  steps against the EFFECTIVE scale — target = max(1, min(baseDpr, maxDPR) −
  0.25) — and logs the DPR the frame now uses. One step, one cooldown, an
  honest log on every device class; the dpr=2 ladder is behavior-identical;
  floor devices still never step. Verified: 20/20 node probes with a HEAD A/B
  (wart reproduced + fix exact + guardrails), live simulated-1.5×-device
  exercise through the real resize()+qualityTick() (traj [1.25, 1], two
  honest logs, state restored), click-to-move/Tab/I regressions green, gate
  3/3 PASS with 2 organic NG+ promotions. See DEVELOPMENT_LOG cycle 52.
- [low] **The hall of fame stopped recording feats at B-037** — found + fixed
  cycle 51 (B-059 + B-060 + B-061). The "Swiftest King" card was fed only by
  `outcome: "victory"` records, and the only producer of one (`logRunEnd(
  "victory")` via `GAME.onVictory`) became unreachable when the King's fall
  turned into the promotion — the card could never update again. And the
  promotion left NO trace in the chronicle: a promoted run that died on a
  shallow NG+ floor reported that shallow depth on the "Deepest descent" card
  while the menu's own best-depth record showed the true high-water mark.
  Fix: `promoteDifficulty` folds a FEAT record (tier as it FELL, the King's
  floor, level/kills/gold, the run's clock, the variant loadout, clears) into
  the hall via `updateHallOfFame` — whose swiftKing branch now accepts
  `outcome: "promotion"` alongside the legacy `"victory"` — and the feat never
  touches the rolling ledger (the run continues; deepest/mostKills/mostGold
  fold with max semantics, so the depth-10 moment surfaces even when the run
  dies shallow later). B-060: ledger records carry `clears` (NG+ context for
  the balance data) and the chronicle renders a `· ×N king(s)` chip. B-061:
  the report rounded min/sec independently — "2m60s" (119.6 s avg) and, worse,
  "2m30s" (90 s avg, `Math.round(1.5)` = 2) — it now rounds once, then splits.
  Verified: 42/42 node probes with a HEAD A/B (dead-feeder reproduction +
  the real promoteDifficulty integration + every guardrail), live chronicle/
  DOM probes (chips + cards exact, vision-clean), gate 3/3 PASS with 2 organic
  NG+ promotions exercising the feat path. See DEVELOPMENT_LOG cycle 51.
- [low] **Every NG+ promotion silently healed the choir** — found + fixed
  cycle 50 (B-058). retuneMinion's "gain the bonus, keep the damage" rule
  only held when the new max was higher; the one case where it falls is the
  promotion (the depth factor resets ×1.8 at floor 10 → ×1.08 at floor 1;
  sqrt(tier) doesn't cover the gap), where the old code kept hp absolute and
  clamped to the shrunken ceiling: every skeleton gained relative life and
  the healthiest topped off to FULL (2,000-sample probe: 2000/2000 healed,
  worst +17.8 points) at the exact moment the choir should inherit its
  crueler context. Fix: the growth path is byte-identical; the shrink path
  rescales the wounds BY FRACTION — nobody heals, nobody dies on the stair.
  Post-fix probe: healthy 96.0% → 96.2%, wounded 39.7% → 39.4% through the
  real promoteDifficulty → loadDepth path; gate 3/3 PASS with 2 organic
  promotions. See DEVELOPMENT_LOG cycle 50.
- [low] **The Codex still told players the run ENDS where the King falls** —
  found + fixed cycle 48 (B-054). The codex renders from the live tables so it
  "can never drift from the game," but its hand-written King row predated B-037
  and still read "the run ends where he falls," and nothing mentioned the
  promotion, the Crown Reforges, or that the run ends only in death — a
  pre-King-fight player got the one wrong mental model of the core loop
  (pillar 4). Fix: the King row now reads "his fall PROMOTES the run — floor 1
  again, crueler and richer," and The Tiers section spells the promotion out.
  Prose-only; no table or mechanic touched. Post-fix probe: promotion line in,
  stale line gone, back-button path exact. See DEVELOPMENT_LOG cycle 48.
- [low] **The Rending Flurry cooldown overlay lied** — found + fixed cycle 48
  (B-055). `skillCdOf` scaled the basic-attack buttons against the class
  table's `sk.cd` (rend 0.38), but the B-019 Rending Flurry variant swings on
  0.24 — every flurry swing started the button's cooldown sweep at 63% instead
  of 100% (the overlay popped in wrong on every hit). Fix: `P.attackCdMax`
  records the cd a swing ACTUALLY used at both attack cast sites (tryStrike +
  fireShot); the overlay reads `P.attackCdMax || sk.cd` — one source of truth,
  and any future attack-speed variant inherits the honesty. No balance change
  (the cd values are untouched; the faster swing is the variant's point).
  Post-fix probe: cdPair [0.24, 0.38] → [0.24, 0.24], overlay 100%, ✦ badge +
  tooltip exact; ember/ranger parity unchanged (0.42/0.5). See DEVELOPMENT_LOG
  cycle 48.
- [low] **A stale walk-to-shrine order opened the shop uninvited** — found +
  fixed cycle 47 (B-053). `P.shopWalk` is the one arrival-order flag no order
  site cancels (B-018 introduced it after the B-007/B-034 cancel convention
  was set): the joystick branch, monster-click, stair-click, plain-move and
  far-ground-item branches clear `P.path`/`P.target`/`P.pickupItem`/
  `P.descendOnArrival` and leave it dangling, so a LATER path completing
  within 2.6 tiles of the shrine fired `openShop()` — the shop froze the run
  on an order the player never gave (probe: click shrine 7 tiles off →
  drag-cancel → click a floor tile 2 tiles away → arrive → `state: "shop"`).
  The monster-click variant was worst: it empties the path, so the stale flag
  survived indefinitely. Fix: one `P.shopWalk = false` line at each of the
  six path-replacing order sites (+ soak.js target-switch hygiene); the legit
  arrive-at-shrine consumer is untouched, and the in-reach pickup branch
  deliberately keeps it (a claim doesn't replace the path — same convention
  as `descendOnArrival`). Post-fix probe: flag cleared on cancel, arrival
  stays `playing`; legit in-reach/far opens + buy/salvage/close exact; gate
  3/3 PASS with 3 organic NG+ promotions. See DEVELOPMENT_LOG cycle 47.
- [low] **A click during inventory/shop stayed queued and fired as an order
  on resume** — found + fixed cycle 46 (B-050). `Input.leftClick` is consumed
  only by handleInput, which runs only in the "playing" state; the inventory
  and shop panels leave the canvas exposed around them, so a click landed
  there with nothing to consume it and fired the moment the state returned —
  an unexpected walk, or worst case a stair click behind a panel issuing a
  walk-and-descend order (probe: click during inv → queued 0.3 s+ → close →
  path 2 + walking within 0.15 s; touch taps queue the same way). Fix:
  frame() discards queued clicks every frame the state isn't playing;
  hit-stop's short click buffer is deliberately kept (a freeze, not a mode).
  Post-fix probe: discarded within 0.3 s, no order on close. See
  DEVELOPMENT_LOG cycle 46.
- [low] **A held drag steered the player blind behind the open automap** —
  found + fixed cycle 46 (B-051). handleInput swallows click orders while
  mapOpen (B-008), but updatePlayer's joystick branch consumed
  `Input.joystick` regardless — a held STATE the core input handlers keep
  updating on mousemove/touchmove (probe: drag held + Tab open → 1.94-tile
  drift in 0.7 s behind the 88% opaque map while monsters still swung;
  reachable on mouse and touch). Fix: the consumer branch is gated on
  `!GAME.mapOpen`; held-button semantics intact (close the map mid-drag,
  steering resumes — post-fix drift 0.0 open / 1.42 after closing). See
  DEVELOPMENT_LOG cycle 46.
- [low] **The hover comparison could call a +15% weapon "Stats identical"** —
  found + fixed cycle 46 (B-052). The B-042 comparison covered nine stat
  groups but omitted dmgP (+% Damage), which recalcStats applies as a
  multiplier on total damage — the flat-range rows hid it completely (probe:
  identical flat 5–9 weapons, one with dmgP 15 → "Stats identical"). Fix: a
  "Damage %" delta row between the flat Damage range and Fire damage;
  +15% reads green/up, −5% red/down, truly-identical gear still reads
  "Stats identical". See DEVELOPMENT_LOG cycle 46.
- [low] **Every boss floor carried ~34 freestanding door frames in the open
  warden arena** — found + fixed cycle 45 (B-048). B-017's mouth scan marks
  every non-room floor tile touching a room rect as a "genuine opening in the
  room's wall"; B-036's arena then carves the far room's whole wall ring away,
  but the frames (generated after the carve) kept standing at the old room
  boundary — freestanding posts + lintels ringing the lair, marking a wall
  that no longer exists. Probe: 3,598 of 7,208 frames across 120 boss floors;
  pixel A/B proved they render; vision review read them as "misplaced /
  cluttered decoration". Fix: the mouth scan skips arena-circle tiles (the
  same `dx²+dy² ≤ R²` test the carve uses); the arena radius covers the far
  room's full half-diagonal for every room size, so no genuine far-room
  passage is lost — corridor frames elsewhere survive (18–30 per boss floor).
  Inertness proven by full-output diff vs git HEAD: 400 floors, non-boss
  byte-identical, boss diffs frames-only. Verified: connectivity 120/120,
  sealed stair + rim torches green, gate 3/3 PASS, vision pre/post clean,
  0 JS errors. See DEVELOPMENT_LOG cycle 45.
- [low] **Boss summon waves never carried the corridor-fitting move radius**
  — hygiene gap found + closed cycle 45 (B-049). B-039 stamped `moveR` at
  `spawnMonsters` and `spawnBoss`; `bossSummonWave` was the third spawn site
  and pushed monsters directly. Zero live impact today (every summonable type
  has r ≤ 0.36 < 0.42), but a brute (.52) in a future summon table would
  silently re-break doorway fitting for mid-fight summons. One-line stamp,
  matching the other sites; live-verified on a forced Whisperer wave (4/4
  guards carry `moveR`). See DEVELOPMENT_LOG cycle 45.

- [med] **The King's hoard was destroyed by every promotion** — found and
  fixed cycle 44 (B-047). Since B-037 (cycle 34) turned the King's fall into
  a promotion, `bossLoot`'s floor drop at his death was wiped ~0.4 s later by
  the promotion fade's `loadDepth(1)`: the guaranteed unique was destroyed BY
  CONSTRUCTION (its 0.4 s noPickup outlasted the 0.385 s fade and needs a
  click), the 0.35 s hit-stop froze walk-over pickup entirely, and gold
  survived only if the player happened to stand on the stack. Every NG+
  promotion silently lost the game's biggest loot source (up to ~1,620 g +
  unique + 35% set piece at Hell tier) — a pillar-2 hit. Fix: the FULL hoard
  (gold, unique, potions, 2 scrolls, rune, set piece) is stashed at the
  King's fall (`GAME.pendingHoard`) and re-dropped at the rebirth entry at
  the conqueror's feet — consumables ride walk-over, gear waits for a click.
  The Whisperer's hoard is unchanged. Verified: full-hoard probe (every
  component lands + the unique claims at ilvl 14), set-piece branch forced
  (8 specs), Whisperer regression (stair surfaces, no promotion),
  death-during-fade + Rise Again hygiene (no leak), standing gate 3/3 PASS
  with the fix exercised organically twice in the 30-min sweep (2 King
  kills, 0 errors), 0 JS errors. See DEVELOPMENT_LOG cycle 44.
- [low] **The soak bot's recurring cleared-floor stall warn** — the same
  soft signal appeared in cycles 42 and 43 ("no kills/depth progress for
  90 s — depth 6, monsters 0, target none"): the bot's random-wander branch
  re-issued ±12-tile paths over the descend branch's stair order, so it
  random-walked cleared floors instead of descending (intermittent —
  layout/seed-dependent; the instrumented pre-fix run also showed prompt
  descents). Fixed cycle 43 (B-046, js/soak.js harness-only — game code
  byte-identical): the random-walk arm is skipped on cleared floors; the
  loot arm (the bot's only item-pickup coverage) and the descend semantics
  are unchanged. Verified: 3/3 forced cleared-floor probes descend in
  1.7–1.8 s, 0 errors, loot intact; post-fix 30-min sweep 0 stall warns,
  27 descents, 2 organic promotions. See DEVELOPMENT_LOG cycle 43.
- [low] **The soak harness had two recorded coverage gaps** (cycle 40
  note): the Crown Reforges loop (Clock ≥ 1, past Hell) was never reached,
  and daily-mode soaks fired only via direct probe. Closed cycle 42
  (B-045): a `promote=N` knob calls the real `promoteDifficulty()` after
  every run start (N=3 from Normal walks the full ladder into the crown
  branch; re-applied across deaths), a `daily=1` knob forces every run
  daily, and the report gained `maxCrowns`/`maxClears` counters. Verified:
  a promote=3 sweep ran the crown branch at Clock 3 (0 errors over 28.8k
  steps), a daily=1 sweep ran every run on the fixed seed (0 errors), and
  a 30-min defaults run closed the crown gap ORGANICALLY (the bot felled
  the King on Hell naturally — Clock 1 — and the run continued; 0 errors
  over 108k steps). See DEVELOPMENT_LOG cycle 42.
- [low] **The warden's arena carried no torches of its own** — torch
  placement was room-edge-bound and the arena ring (B-036) sits outside the
  room rect, so the lair was lit by the player's light + the warden's glow
  alone and read as a void (cycle 33 note). Fixed cycle 41 (B-044): a
  boss-depth-only rim-torch pass rings the arena with up to one torch per
  45° sector — each sector keeps its outermost VOID-adjacent arena tile, so
  doorways stay torch-free by construction — riding the existing
  explored-gated lighting passes for free (`rim: true` is the tuning flag).
  Verified: 874/874 node probes (count 4–8, geometry, one-per-sector,
  determinism, non-boss floors unchanged), live depth 5 (8 rim torches, 0
  violations, boss centred, stair sealed), depth 1 untouched, screenshot
  vision-clean, 0 errors. See DEVELOPMENT_LOG cycle 41.
- [med] **The Duskshot deadlocked against wall-shielded targets** — her
  target branch stopped at ARROW_RANGE (8 tiles) and fired with NO
  line-of-sight check, so a monster shielded by a wall inside bow range
  meant arrows plinked into the wall forever while she refused to close
  (found by the cycle-40 soak, reproduced deterministically: target 7.9
  tiles away, no LoS, a valid path available, 5 sim-minutes of standoff).
  Fixed cycle 40 (B-032 soak find): standing-and-firing now requires
  `hasLineOfSight`; without it the ranger closes the gap like any other
  target. Melee classes are byte-identical (`canSee` is constant-true for
  non-rangers — the chase/fire condition reduces to the old one). Verified:
  post-fix ranger soak ran 34 kills / 4 descents with no stall, died and
  rotated on; normal-page regression green; 0 errors.
- [med] **No visible mouse cursor on desktop** — the canvas set `cursor:none`
  (since v0.1) and nothing drew a pointer to replace it (`drawCursor` only
  paints hover aids: the faint tile diamond and the monster ellipse), so the
  play area had no cursor at all while click-to-move, click-to-pickup and
  shrine trading are pointer-driven; the `body.touch-device` override had
  restored it on touch only. Reported by the user, fixed cycle 32 (B-033):
  `#game` now uses `cursor:default` and the redundant touch override is gone.
  Judgment: system cursor over a custom glyph (one cursor system, D2-faithful);
  hover aids kept as the aiming layer. Verified: computed cursor `default` in
  menu + in-run, both hover branches live-exercised, 0 JS errors.
- [low] A warden woken by the pack-alert loop got no announcement — no
  AWAKENS banner, roar or shake; it just started chasing (the announcement
  lived in updateBossAI's idle branch; the pack alert at monsters.js:322 set
  state directly). Fixed cycle 31 (B-030): the announcement (roar + banner +
  shake) extracted into one shared channel, `announceWardenWake(m)`
  (js/bosses.js), called by BOTH wake paths — the boss's own idle branch
  (byte-identical behavior) and the pack-alert loop. Judgment: mirror the
  announcement (pillar 3 — the warden is the depth's biggest event; the
  B-010 silence convention governs the horde's growl chain, not a one-shot
  unique boss event); the hurt-aggro path (`damageMonster`) stays deliberately
  silent (the attacker already has attention on the warden). Verified: both
  wake paths stack-attributed in-browser with exactly one announcement each,
  no double-fire, hurt-aggro silent + marked, banner screenshot vision-clean,
  0 JS errors.
- [low] The HUD level label could go stale after a level-up kill — `killMonster`
  called `UI.updateTop()` BEFORE `gainXp` (js/monsters.js), so a kill that
  leveled the player showed the old "Lv N" until the next kill/gold/depth
  refresh (pre-existing since cycle 6; cosmetic, self-healing; the banner and
  unlock toasts always fired on time). Fixed cycle 29 (B-027): the `updateTop()`
  call moved AFTER `gainXp`, so the label is truthful the same frame. Verified:
  a real level-up kill flipped "Lv 1" → "Lv 2" instantly (cycle-29 probe).
- [low] No player-facing reference for what the game's hidden systems do —
  fixed cycle 29 (B-028): the Codex, a six-section reference screen (descent,
  rarity ladder, champions, runes, set pieces, tiers) rendered from the live
  game tables, reachable from the menu and the pause screen. See the
  champion-affixes entry above for the sliver that remains (per-champion
  preview) and backlog B-029 for the seen/unseen bestiary candidate.
- [low] Attunement was invisible to fresh players — starter weapons have
  0 sockets, so a first rune in the pouch taught nothing — fixed cycle 26
  (B-024): the first-rune guidance toast (the exact cheap lever this entry
  named) now fires on the first rune walk-over, teaching pouch → seat →
  weapon-attunement in one line, in the rune's own color. The underlying
  design (weapon-only attunement, runeword-lite) is unchanged — deliberate;
  only the invisibility wart is gone. Verified: the hint fires on the first
  rune pickup and dedupes once-per-run (cycle-26 probes).
- [low] Bosses didn't target minions (cycle-12 scope note) — fixed cycle 23
  (B-022): wardens take focus from skeleton strikes and chase/windup/hit the
  focused skeleton while the player is out of their melee reach
  (`atkRange + 0.6`); player-targeted swings keep the B-003 splash,
  minion-targeted swings don't. No sight-pull (only blades drag a warden off
  its stair); the grudge lapses on shatter, 6 s blind, or a 14-tile leash;
  nova / ember rain / crown charge stay player-gated and Crown Charge now
  dashes along the explicit player vector. Verified: strike-draw brawl,
  in-reach override, no-sight-pull, shatter release, distance leash, special
  gating, charge direction under focus, boss death under focus, B-016
  regular-monster regression — 0 JS errors.
- [low] The Wandering Shrine visited depth 1 only (cycle-15 scope call) —
  fixed cycle 21 (B-021): the shrine now wanders, visiting depth 1 AND
  depth 4 (same deterministic placement rules; the returning shrine
  re-announces itself). This was the prerequisite that made salvage usable
  at all — there is no stair up and gold resets each run, so a
  depth-1-only merchant stranded both run-earned gold and unwanted gear.
  Verified: 5-seed × 10-depth placement matrix (shrine on 1+4 only),
  depth-4 greeting + click-to-open + purchase regression green.
- [low] The shop panel's header overflowed its width by ~25 px — the leave
  button sat 4 px past the panel's border edge since cycle 15 (B-018),
  invisible while overflow was `visible`; the cycle-21 salvage bench's
  `overflow-y:auto` exposed it as a scrollbar. Fixed: compact gold readout
  ("N g") + shrinkable ellipsis title; measured scrollWidth == clientWidth.

- [low] Door frames rendered at double the camera offset (cycle 20, B-017,
  found + fixed in-cycle) — the first isoBox implementation added ox/oy
  internally while the scene is already drawn under `c.translate(ox, oy)`,
  so frames floated outside the dungeon at iso + 2×offset. Caught via
  debug-colored screenshots (structures visible in empty space at exactly
  the predicted double-offset positions) + canvas pixel forensics; fixed
  to raw world coords with a convention comment at the helper. Verified:
  frames render in place at all three tested biomes, pixel-level occlusion
  proof green, 0 JS errors.
- [low] Skill variants were Emberblade-only — the Bone Choir's four skills
  carried no variants data — fixed cycle 16 (B-019): eight choir variants
  (Skull Crack / Rending Flurry / Grave Bulwark / Keen Dead / Ossuary Plate /
  Ember Shroud / Shatter Blast / Grave Chain) on the class-agnostic attunement
  system; badges, toasts, tooltips and telemetry rode in untouched. Verified:
  16 gate checks, every effect measured live (damage bands, knockback, cd,
  minion hp/speed/crits, absorb, retaliation burn, ×1.5 blast, 3-corpse
  chain), Emberblade regressions green, 0 JS errors.
- [med] `hurtPlayer`'s knockback could poison the player with NaN — a damage
  source without finite coordinates made `P.x` NaN (676 render errors while
  the death screen sat up; found cycle 15 via a coordinate-less fake-attacker
  probe). Real monsters always carry coordinates, but the hurt path now has
  the cycle-6 NaN lesson as a guard: `isFinite(src.x/y)` before the knockback
  move. Verified: a coordinate-less killer leaves P finite, 0 errors.
- [low] Monsters ignored skeletons entirely — skeletons were risk-free safe
  DPS while kiting, and rattler arrows passed through them — fixed cycle 12
  (B-016): monsters focus the skeleton that strikes them (or that they spot
  within ~6.5 tiles), focused monsters chase/windup/hit skeletons, rattler
  arrows aim at and collide with them. Verified: strike-draw brawl,
  sight-pull wake, arrow hit, plus boss focus guard.
- [low] Monster A* was 4-directional — blind-chase paths looked boxy —
  fixed cycle 12 (B-016): 8-dir A* with √2 diagonals, no corner cutting,
  octile heuristic; verified a 4×4 diagonal corridor paths as 4 diagonal
  steps with zero corner cuts.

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
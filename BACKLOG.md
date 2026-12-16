# BACKLOG — EMBERFALL

Ranked by ROI (impact on "is this a compelling D2-like" ÷ effort).
Status: `todo` / `doing` / `done` / `blocked`. Re-ranked every cycle.

| # | ID | Task | Why (ROI rationale) | Status |
|---|----|------|---------------------|--------|
1 | B-130 | **The codex's Uniques section still said "Six fixed fates — one for every kind of greed" while its own section header rendered "0 / 9" — B-098 (cycle 71) added three elemental chase uniques (The Last Furnace, The Frozen Hour, Eye of the Tempest) and the prose never moved** (found by the cycle-96 companion practice on the codex/chronicle cluster — the B-054/B-121 stale-prose class in its most direct form: the stale line sat directly beneath the live counter contradicting it, violating the codex header's own promise that every number renders from the live tables) | The codex is the player-facing reference the whole loot loop reads (pillar 2); a reference that contradicts its own counter undercuts trust in every other number on the screen. The fix is the one-shared-rule pattern taken to its end: the count AND the slot multiplicity derive from UNIQUES ("9 fixed fates across 6 kinds of greed — some kinds wear up to 2 names"), so a future unique needs no codex edit at all | done (cycle 96 — HEAD-reproduced live (header "0 / 9" + paragraph "Six fixed fates"); WT flip: every number table-derived, all nine unique rows render, the stale comment retired; the cycle's full cluster audit re-verified every other codex claim against the live tables — rarity affix counts, champion affix counts, stoneskin/swift/burn constants, the imp's Normal-fire chip (elemFracFor max(f, 0.25) — TRUE), tier elem shares, 75% cap, 35% warden floor, per-Clock lean, zone bands, tints, socket-identify rule, promotion prose — all CLEAN, recorded so the cluster is not re-reviewed) |
2 | B-131 | **The ledger's "kings felled" / "wins" counters were DEAD feeders — `logRunEnd("victory")` has been unreachable since B-037 (the King's fall promotes), so the chronicle summary's "N kings felled" and the menu ledger line's "N wins" could never move again: a player who felled two kings via promotion and died saw "0 kings felled" / "0 wins", contradicting the per-row ×N-kings chip (B-060) that rides the SAME records** (found by the same cycle-96 audit — the B-059 dead-feeder class on the two player-facing read sites B-059 missed; B-059 fixed the HOF Swiftest King card's feeder, these lines were overlooked) | The menu + chronicle are the ledger's player-facing face (pillar 4: "death is informative"); a count that reads 0 while the player's own rows say ×2 kings is a lie the game tells about its own history. The fix is one rule — `ledgerKings(log)`: Σ `clears` (B-060) + one per LEGACY victory record (pre-B-037 era, still inside the 60-run window); the two terms never double-count a record; it rides telemetryReport's return as an additive `kings` field and both read sites consume it | done (cycle 96 — HEAD-reproduced with a synthetic mixed-era ledger (legacy victory + clears 2 + clears 1 + plain death → "1 win" / "1 king felled", the three promotion kings invisible); WT flip: "4 kings felled" on BOTH the menu line and the chronicle summary, 5/5 ledgerKings unit probes exact vs hand computation (empty 0 / legacy-victory 1 / clears-only 3 / mixed 4 / no-clears era 0), the chronicle's legacy "👑 The King falls" end-column branch PRESERVED (era-honesty), the console digest's `wins` text deliberately untouched (recorded judgment — the developer-facing balance instrument keeps its coherent concept; the balance pass reads raw fields); normal-page regression green incl. a real run → real death → real record ("1 run · 0 kings felled" — the honest depth-1 read); gate sequence 4/4 incl. the B-111 death sweep (14 forced deaths, every logRunEnd write rode the modified report clean)) |
3 | B-129 | **The ledger's tamper guard stopped at the object check — a record that PASSES it but lacks the run shape (`{}`, string depths, null kills) poisoned the read path exactly the way B-109's own written rule forbids: NaN through the whole balance report ("avg depth NaN", "NaNmNaNs", "undefined 1r/0w", "depth of death: NaN:undefined"), a garbage chronicle row — and the poison PERSISTED until the record rolled out of the 60-run window** (found by the cycle-95 companion practice on the telemetry/ledger cluster — the instrument the gated balance pass consumes; B-109 enforced the rule at the element level only) | The balance pass (B-116/B-099) reads the report's aggregates as its starting data — a poisoned report is a poisoned instrument; the fix completes B-109's rule at the field level (`runRecord()` in loadRunLog — the one funnel report/chronicle/backfill/logRunEnd all share), the required field set verified against the B-011 FIRST record shape via git so no record the game ever wrote is ever dropped; the killerBase-null victory shape preserved; drop-not-coerce = the B-109 convention, the next write self-heals the store | done (cycle 95 — `runRecord(r)` is the record-shape predicate: ts/class/outcome as written + depth/level/kills/gold/time as numbers + killerBase null-OR-string (null is the victory record's — describeCause's victory path); HEAD-reproduced live with exact signatures ([valid, {}] → "avg depth NaN"/"NaNmNaNs"/"undefined 1r/0w" + garbage chronicle row; field-type tamper → depthSum "0x" string concatenation + NaN gold/time), WT flipped: {} dropped (n=1, clean report + clean chronicle row), field-type poison dropped (n=0), mixed [valid, {depth:"x"}, null, "junk", 42, [], [1,2,3]] → n=1, self-heal proven (7 raw entries → one logRunEnd → 2 shaped), the subtle victory-with-null-killerBase case SURVIVES; 13-probe battery — report aggregation exact against hand computation on mixed-era ledgers (the B-117 era gate: attrition rides "3 recorded runs" of 5, avgDmgTaken 233 / avgMpFloorPct 72 / drunkHp avg 2.3 exact), HOF tie-breaks + the B-059 promotion feat, the rolling window, chronicle 12-row newest-first, backfill, the menu line — all byte-identical pre/post fix (A/B regression); node --check 18/18; normal-page regression green (real Descend + a forced death through the real funnel, vision-clean); gate sequence 4/4 PASS — A 28.8k 0 errors crowns 3/3 + 1 organic death, B 14.4k daily tier normal pv/g/sv 1/1/1, C 108k depth 10 1 organic promotion + 1 organic death resDrops 2/maxRes 14 sockets 4, death sweep per the B-111 rule (ledger path touched): 14 forced deaths, 0 errors, the promotion ladder walked across deaths; the HOF-store shape gap recorded as a KNOWN_ISSUES low, not chased — adversarial-only, chronicle-screen-only, no crash, lever recorded) |
2 | B-128 | **The resDrops gate counter wrapped pickupGroundItem ONLY — resist gear WON at the peddler (gambleOnce pushes straight into P.inv, ui.js — never the ground) never counted, so a gate C whose only resist gear came via gambles reported resDrops 0 while maxRes > 0** (cycle 93's gate-protocol nuance — the criterion miss that cost the first gate C an investigation; the recorded handoff: "Extending the counter to the gamble funnel is a harness edit for a future cycle that touches soak.js anyway") | Harness-only = zero balance risk; closes the cycle-93 handoff; ground pickup + gamble are the COMPLETE set of gear-into-pack doors (the shrine sells consumables only — SHOP_STOCK), so the resDrops criterion is now end-to-end honest — stricter in honesty, same > 0 requirement | done (cycle 94 — count-only `gambleOnce` wrap in js/soak.js: after a successful gamble (gold charged AND the pack grew) the pushed piece counts when it carries a resist affix; broke/pack-full refusals leave no trace; the original rides orig/restoreOverrides like the sibling wraps; deterministic probe battery 7/7 (resist +1 / plain +0 / broke +0 / pack-full +0 / frost +1 / shock +1 / restore clean — synchronous before/after deltas, the bot cannot interleave); gate sequence 3/3 PASS (A 28.8k 0 errors crowns 3/3 pv 1/g 0/sv 3; B 14.4k daily tier normal pv/g/sv 1/1/1 sockets 1/1; C 108k steps depth 10 2 organic promotions pv/g/sv 5/5/6 gambles 5 resDrops 4/maxRes 58 sockets 7/7); normal-page regression green (Soak undefined, real-button start, 0 errors, vision-clean) |
3 | B-126 | **The attuned-variant tooltip went silent about the price it charged — the badge title read the variant entry alone (`skillCostText(v)`, no skill fallback) while the cast gates charge through `skillMana(sk, v)` (variant-wins, skill-fallback): all twelve Bone Choir + Duskshot variants rendered NO cost text while charging the skill's base mana, and the attuned Bone Armor forms dropped the enforced "for 8 s" too (the B-019/B-025 descs never carried mana copy; B-121's explicit variant mana fields preserved the ember half's byte-identity and left the omission standing)** (found by the cycle-93 companion practice on the single-sourced balance surface — the B-091/B-119 lesson: a "closed" divergence-class claim needs a systematic consumer enumeration, not a spot-check) | The last charge/display asymmetry on the single-sourced balance surface — the v1.0 balance pass's first mana or duration retune would change the charged number behind silent display copy; the fix is the one-shared-rule pattern (the display rule IS the charge rule's twin: displayed cost === charged cost for every skill+variant pair, by construction); zero balance risk, base sites byte-identical | done (cycle 93 — `skillCostText(sk, v)` resolves through skillMana, `skillDurationText(sk, v)` mirrors skillCd's shape, the badge-variant site passes (sk, v); HEAD-reproduced on the DEPLOYED site (ember variants carried their cost text, all 12 bone/ranger variants silent), WT flipped all 33 titles across three classes; 144/144 node A/B probes (table + charge rules byte-identical, diff confined to two helpers + one ui.js line, 8 variants unchanged / 14 flipped exact, display===charge invariant 33/33 pairs, unit semantics 11/11); live real-cast cross-check (Pyre "22 mana" === charged 22; Grave Bulwark "12 mana" === 12 — the fallback path; Galestorm "10 mana" === 10); menu card byte-identical (11/11 re-derived); gate sequence 3/3 PASS (C rerun — the first C's resDrops 0 investigated: supply variance + the gamble-funnel counter nuance, recorded in the gate protocol, NOT a regression); variant effect-number audit alongside: all 22 desc claims + the base "five arrows" verified against the cast sites, 4 approximations recorded, the latent class logged as B-127)
4 | B-125 | **The melee cd literals were the last copies of the cd class — tryStrike's `isBone ? (flurry ? 0.24 : 0.38) : 0.42` and fireShot's `0.5` (js/world.js); flurry's 0.24 had no home in the class table at all** (cycle 91's B-124 follow-on, closed via its own recorded lever: "a variant-entry cd would be its home") | The v1.0 balance pillar's cooldown retune is now a one-place edit for ALL ELEVEN skills — the melee half joins B-124's eight non-melee sites, completing the single-sourced cd surface (with B-121's mana costs, B-122's XP base, B-123's armor duration); the flurry variant's cd rides the variant entry (the skillMana overrun shape, safe for melee by the B-055 attackCdMax convention — the sweep reads the cd the swing actually used); all four values matched before the edit (probe-proven), zero behavior change | done (cycle 92 — flurry's variant entry carries `cd: 0.24`; `skillCd(sk, v)` (classes.js, the skillMana sibling) is the one rule — a variant may carry its own cd, otherwise the skill's applies; both melee cast sites read it through `skillOf(GAME.classId, ...)` per the codebase convention (the class routing keeps each function on its own skill — tryStrike on ember/bone, fireShot on ranger); the dead `const flurry` declaration retired; fireShot's activeVariant hoisted above the cd read (the B-121 pure-read convention); judgment: the variant branch is safe HERE by the B-055 convention (attackCdMax = the sweep denominator) which is why the eight non-melee sites keep their direct sk.cd reads (cycle 91's recorded judgment) — a non-melee variant cd would need cast site AND sweep to move together, the recorded extension shape; adjacency audit: no other player-skill cd literals remain (potionCd 0.8 is a single-site global, the minion cd is not table-adjacent, no surface renders a cd number); 37/37 node A/B probes (HEAD's four literals === the table's four values, skillCd unit semantics 10/10, ui.js + summons.js + main.js byte-identical, the eight non-melee reads intact, diff confined to the two functions); live 25/25 across three classes (every swing/shot's cd === table, flurry's override 0.24 through the real wiring with the sweep denominator following, cd-less variants fall back to base, refusals clean, decay ticks, sweep DOM 36.38% = 0.1528/0.42 exact, 0 errors, vision-clean); gate sequence 3/3 PASS — A 28.8k steps 0 errors 0 warns crowns 3/3 pv/g/sv 1/1/3 elemHitsTaken 84 deaths 1, B 14.4k daily pv/g/sv 1/1/1 tier normal, C 108k steps depth 10 2 organic promotions pv/g/sv 5/5/6 sockets 8/8 resDrops 6 maxRes 75 storageRestored true) |
5 | B-124 | **The cooldown pair — the class table's `cd` field is the sweep's denominator (`skillCdOf`, js/ui.js) while the eight non-melee cast sites set cd literals (`P.boltCd = 0.55` etc.); cycle 90's recorded watch item, closed via its own recorded lever ("the cast sites read the table — eight one-line edits")** | The v1.0 balance pillar's cooldown retune is now a one-place edit for the eight non-melee skills instead of a silent sweep/cast desync (the B-055 class, with its historical proof — the variant sweep popped in at 63%); joins B-121's mana costs, B-122's XP base and B-123's armor duration as the fourth single-sourced balance lever; all eight pairs matched before the edit (re-proven by probe), zero behavior change | done (cycle 91 — the eight cast sites read `sk.cd` (the B-112 gate at every site guarantees `sk` non-null); the sweep keeps reading the same field — one value, one source; judgment: direct reads, not a skillCd(sk,v) helper — no variant carries a cd today and a helper without a variant-aware sweep would itself be a divergence path; the helper is the recorded extension point for the day one does; follow-ons recorded: the melee cast-site literals remain (the melee sweep reads the cast's own truth via attackCdMax — no desync read), a melee retune would need the table AND the cast site; 31/31 node A/B probes (HEAD literals === table cds 8/8, WT sites all read sk.cd, gates precede, classes.js + ui.js byte-identical); live 44/44 across three classes (every cast's cd === table, sweep denominator agrees, mana exact, refusals clean, decay ticks, 0 errors, vision-clean); node --check 18/18; gate sequence 3/3 PASS — A 28.8k steps 0 errors 0 warns crowns 3/3 pv/g/sv 2/2/2 elemHitsTaken 97, B 14.4k daily pv/g/sv 1/1/1 tier normal, C 108k steps depth 10 2 organic promotions pv/g/sv 5/5/6 sockets 6/6 elem 213/2/47 storageRestored true)
6 | B-123 | **The armor desc's "for 8 s" was the last hand-written copy of a table-adjacent number — ARMOR_DURATION (js/summons.js) vs the class-table desc; cycle 89's named-constant sweep's recorded watch item, closed via its own recorded lever ("a `duration` field on the skill table + a sibling of skillCostText")** | The v1.0 balance pillar's next pass that retunes bone armor's duration is now a one-place edit instead of a silent desc/cast desync (the B-121/B-122 divergence class); it joins B-121's mana costs and B-122's XP base as the third single-sourced balance lever; byte-identical output, zero behavior change | done (cycle 90 — `duration: 8` on the armor table entry + `skillDurationText(sk)` in classes.js, the skillCostText sibling; the three desc render sites (syncSkillBadge's two titles + renderClassControls) compose desc + duration + cost, byte-identical (44/44 title renders A/B); ARMOR_DURATION deleted — castBoneArmor reads sk.duration (the B-112 gate's table-trust convention); the variant site reads the helper (no-op today, future-proof); 20/20 node A/B probes (normalized-table deep-equality, display byte-identity, enforcement equivalence — castBoneArmor run for real both sides: armorT 8 / absorb 45+72 / mp −20, contract, hygiene); live: menu card + badge title byte-exact, real-button cast exact deltas (armorT 8.0 / mp 80→60), countdown rides dt, refusal paths clean, 0 errors; node --check 18/18; gate sequence 3/3 PASS — A 28.8k steps 0 errors crowns 3/3 pv1/sv2 elem 57, B 14.4k daily pv1/g1/sv1, C 108k steps depth 10 2 organic promotions pv/g/sv 5/5/6 sockets 6/6 maxRes 51) |
7 | B-121 | **Skill mana costs lived twice — as literals/constants inside the cast functions and as hand-written "· N mana" text inside the class table's descs — neither reading the other (the B-055/B-112 divergence class; KNOWN_ISSUES B-116's own lever names the pair: "the bolt cost — js/classes.js + its cast gate")** (found by the cycle-89 named-constant literal-drift sweep) | The project's next phase is the balance pass (B-116/B-099 — the v1.0 pillar "balance via death telemetry"), and its recorded levers include mana-cost edits; today such an edit silently desyncs the charged cost from the displayed one (the skill-bar tooltips + menu controls card read the desc text). The fix is the B-112 pattern: a `mana` field on the table, the eight cast gates charge through `skillMana` (variant override — Pyre 22), the three display sites render through `skillCostText`; byte-identical 33/33, pure divergence prevention, zero behavior change | done (cycle 89 — classes.js carries the mana fields (bolt 8/nova 16/summon 12/armor 20/explosion 14/shot 0/volley 10/windstep 6/impale 14; scatter 8/pierce 8/emberwrap 16/pyre 22); world.js's four literals + the `pyre ? 22 : 16` ternary + summons.js's three deleted constants all read skillMana; the activeVariant hoists are verified pure reads; castSummon gains the inert B-112 gate shape for its sk; the menu card + both skill-bar titles render via skillCostText (melee: no field, no suffix; the arrow: mana 0 = "no mana" identity); A/B 240/240 (33/33 desc byte-identity, nine HEAD costs === table mana, invariants, resolution contract); live: three-class titles byte-exact + exact charge deltas on all eight casts + refusals clean (the level-1 probe incidentally re-proved the B-112 gates); node --check 18/18; gate sequence 3/3 PASS — A 28.8k steps 0 errors crowns 3/3 pv1/sv3 elemHitsTaken 93, B 14.4k 0 errors tier normal, C 108k steps 0 errors depth 10 2 organic promotions pv5/g5/sv6 elem 173 resDrops 2 maxRes 47 gearPicks 13/identifies 11/sockets 7) |
8 | B-122 | **The XP curve's base threshold (40) was hardcoded three times — the P initializer, the gainXp curve, newRun's level-1 reset** (found by the same cycle-89 sweep) | Same class on the progression curve: the balance pass that reshapes progression edits the curve's base in one place instead of desyncing newRun's level-1 threshold from the curve — a desync silently mis-prices the FIRST level-up, the one every new run sees | done (cycle 89 — `XP_BASE = 40` in js/world.js; the curve, the P literal and newRun all read it; no stray literals left; A/B-proven against HEAD's three copies — values match, pure divergence prevention; live: a fresh run boots at xpNeed 40 via the newRun path) |
9 | B-120 | **The five static title= tooltips taught keys keyless devices do not have — the B-091 class's last un-swept surface** (found by the cycle-88 determinism + DOM-contract audits: cycle 87's B-091 sweep covered every game-rendered instruction string and claimed the class shut, but the native tooltip surface — iOS long-press, hybrid hover — was outside its scope: "Pause (Esc)", "Mute (M)", "Automap (Tab)", "Inventory (I)" on the four sysbox buttons and "open the inventory (I)" in the rune slot's title) | The cycle-87 exhaustiveness claim ("every persistent instruction the game gives names a control the receiving device actually has") was one surface optimistic — the project's phone-investment record (B-013, B-088..093, B-113, B-118, B-119) makes the iOS long-press tooltip a real surface; the fix follows the recorded B-091/B-118/B-119 convention exactly (one shared rule, the packOpenHint() shape, authored fine text byte-identical, coarse text names the control the device has) | done (cycle 88 — `POINTER_TITLES` + `applyPointerTitles()` in js/ui.js: the authored HTML titles stay the fine-pointer text byte-identical (5/5 verified by table-vs-HTML check), pointer:coarse rewrites to "Pause"/"Mute"/"Automap"/"Inventory" (the title IS the button — the parenthetical was only ever a key hint) and "(BAG)" for the rune slot per B-119's convention; a matchMedia change listener keeps the titles live on mid-session pointer flips (the packOpenHint contract); the menu controls-card + pause legend KEEP their kbd lines (the cycle-87 reference-screen judgment extends to the menu card — same shape, touch line present); "click" verbs stay (tap executes them through the synthetic-click path — unlike a named key; the scroll-slot title + shop/salvage "Click to" strings recorded as judgments); live-verified — fine byte-identical / coarse rewritten via the change listener / restore byte-exact, coarse-mode live run playing 0 errors + vision-clean screenshot; node --check 18/18; gate A 28.8k steps 0 errors 0 warns crowns 3/3 pv/g/sv 2/1/2 elemHitsTaken 41 storageRestored true) |
10 | B-119 | **The rune + unid hints taught "open your pack (I)" on phones — a keyboard-only parenthetical in the game's two most common persistent hints (the unid hint fires on the FIRST unid pickup)** (found by the cycle-87 B-091 sweep of every user-facing instruction string; cycle 86's B-118 closed the persistent-line wart but its "last phantom-instruction wart of the B-091 class" claim was one step optimistic — these two parentheticals survived) | The B-091 class (phantom instructions on touch — cycles 67/83/86 fixed the key badges, the belt/skill hints, the one-shot hold hint and the persistent drop line piece by piece); pillar 2 (the loot loop must read on every device); the fix follows the recorded B-091/B-118 convention (pointer:coarse, one shared rule serving both sites) and names the control the receiving device has | done (cycle 87 — `packOpenHint()` in js/world.js: "(I)" fine / "(BAG)" coarse (the sysbox button's own label), serving the rune hint (updateGround walk-over) + the unid hint (pickupGroundItem); fine-pointer text byte-identical to legacy (divergence-prevention pattern); live probes both real funnels both pointer modes + byte-exact restore; B-118 segment regression green; node --check 18/18; gate A 28.8k steps 0 errors 0 warns crowns 3/3 pv/sv 1/3 elemHitsTaken 95 storageRestored true — the 3 organic deaths rode logRunEnd's B-117 new-field path clean; the pause-screen key legend KEPT as a recorded judgment (a reference screen carrying the touch line, not an instruction); cycle-88 addendum: the sweep's scope missed the static title= tooltip surface — B-120 closes the class for real |
11 | B-117 | **The in-game ledger recorded NOTHING about the attrition economy — the v1.0 pillar's "balance via death telemetry" had no accumulation side** (cycle 85's dataset was built from constants + playtest records precisely because the ledger carried no attrition fields; the ledger is where real runs accumulate — the standing next-evidence source of cycles 73/85) | Every finished run now records the numbers the eventual balance pass (B-116's gate, B-099's scoping) starts from: potions drunk/found/bought (three paths — found ≠ bought keeps B-116's compensation question visible), dmgTaken across BOTH damage paths (burns bypass hurtPlayer — an uncounted DoT understates every attrition death), mpFloorPct (cycle 85's C1 "did mana go dry?" as one number). Measurement infrastructure, NOT tuning: no rate/cost/chance moves — the standing rule untouched | done (cycle 86 — eight run-scoped P fields + instrumentation at every funnel (drinkPotion / updateGround walk-over / buyShopItem / hurtPlayer thru + burn tick / mana-floor sample), newRun clean-slate reset, ledger record + gated report line (field-presence gate — pre-B-117 records never read as "0 damage taken", the B-109 convention extended). Verified: live 9-probe battery exact (clean slate 0/0/0/0/0/0/0/1; drink/found/bought increments exact, every refusal path uncounted, gold math exact, scroll buys clean; blow delta = expected thru 25/25 exact; burn delta = hp lost EXACT (4.8088… both sides); mpFloor tracks the low-water mark; death record carries all eight fields — dmgTaken 100029 = 25+5+99999 exact, mpFloorPct 7; Rise Again resets all; mixed ledger counts only recorded runs, legacy-only ledger suppresses the line, chronicle clean); node --check 18/18; gate A 28.8k steps 0 errors 0 warns crowns 3/3 pv/g/sv 1/1/2 elemHitsTaken 50 storageRestored true |
12 | B-118 | **The pack's persistent hint taught "Right-click: drop" on phones — a phantom instruction (the B-091 class) that predates B-113's touch drop** (found by the cycle-86 audit: B-113 added the one-shot hold hint but left the persistent inventory line mouse-only, so after the one-shot spent, the phone's only persistent drop instruction was one it could not execute) | The last phantom-instruction wart of the B-091 class; pillar 2 (the loot loop must read on every device); the fix follows the recorded B-091/B-113 convention (pointer:coarse, the from-first-frame signal) and teaches the gesture that works instead of hiding the segment | done (cycle 86 — the drop segment is pointer-aware: "Right-click: drop" on fine pointers, "Hold: drop" on pointer:coarse; every other hint segment untouched; verified live — CDP touch emulation flips pointer:coarse and the line flips with it, restoring the emulation restores the fine text exactly |
13 | B-115 | **The potion/mana economy was never measured — the recorded playtest attrition observations ("mana attrition is real for bolt-spam builds early", Emberblade ×4 attrition deaths, the Choir's 0-death skeleton wall) were prose, not data** — the v1.0 pillar names balance via death telemetry, and the repo's rule forbids tuning on bot data without measuring first | The newest real signal in the repo (the 2026-12-15 playtest trio) was balance signal; the cycle-72/76 measure-first discipline applied to the balance half of the project; zero game code, zero balance risk — the dataset is the input the eventual balance pass (and B-099's gate) starts from | done (cycle 85 — constants regex-extracted from the shipped source, methodology anchored on the recorded skeleton-wall observation (393×5=1965 exact): C1 CONFIRMED — bolt spam drains 14.55 mana/s, regen sustains 9.2%-21.6% of it at L2-L17, the L2 bolt budget runs −8.7 bolts/floor vs 22 monsters; C2 CONFIRMED — hp-potion drop supply scales ×3.7 depth 1→10 while the pressure index scales ×6.5, and depths 5-10 have NO potion vendor (the shrine wanders 1&4 only, the peddler 2&6 gambles gear) — the gold→potion compensation path dies exactly where the spiral peaks; the facts are recorded, every lever gated on human signal — zero game code; see DEVELOPMENT_LOG cycle 85)
14 | B-116 | **Deep-floor potion economy (candidate) — depths 5-10 have no potion vendor while the measured attrition spiral peaks there (pressure ×6.5 vs drop supply ×3.7, tier dmg ×1.45/×2.1 on top); deep-floor gold accumulates without a sink** (the cycle-85 measured dataset, B-115) | The first candidate with a MEASURED evidence base instead of an observation; the levers are recorded (a deep-floor vendor beat, a depth-scaled potion rate, a mana-regen bump, a bolt-cost change) but every one is balance tuning — the standing rule (bot data is not tuning evidence; the legit run proved the game clearable as-is) gates it on human-playtest signal: does depth 5-10 attrition feel unfair, do players look for a vendor that isn't there | todo (candidate — needs human-playtest signal; evidence base: cycle 85)
15 | B-099 | **Monster elemental resistances** (candidate) — champions/wardens gain a 25-50% resist to one element on Torment+, pushing players to diversify damage types instead of stacking one element; needs a balance pass first (the B-096 soak coverage landed cycle 72; B-100 gave the gate player-side element coverage) | B-098 shipped player-side only (the request's focus); monster resists are the natural build-diversity expansion. The elements cluster is review-clean since cycle 75 (B-103/B-104/B-105) — the footing is verified; the gate waits on a balance pass — cycle 85 (B-115) recorded the first measured dataset (the attrition ledger), so the pass can now be scoped from numbers instead of memory | todo (candidate — balance pass ahead) |
16 | B-031 | **Per-champion inspect** (candidate) — clicking/hovering a champion shows what ITS affixes do inline (the codex covers the general need, the label shows the affix names; this is the last sliver of "readable danger" per KNOWN_ISSUES) | The codex (B-028) + bestiary (B-029) closed the general gap; this is the narrow remainder — a canvas hover/target surface, moderate effort for a thin win. Rank only if playtests say players want it | todo (candidate — thin win, needs signal) |
17 | B-023b | Set-piece pity / missing-piece bias (optional) — uniform selection means dupes; D2-faithful, but a "piece you don't own yet" bias would soften hunt frustration | Only if playtests/ledger flag dupe frustration — the dupe-count rule and uniform pick are recorded judgment calls; single pick() in rollItem is the lever | todo (watch) |
18 | B-127 | **Variant effect numbers are hand-written copies of cast constants — every desc quotes enforced values ("+50% fire · burns ×2", "pierces 3 foes · +10% crit", "(20% · ×1.8)", "heals 30%", "seven arrows", "50% further", "+22%"...) with no table home; a balance pass retuning a cast constant silently makes the desc lie (the B-121 class, latent)** (found by the cycle-93 effect-number audit: all 22 claims + the base "fan of five arrows" verified MATCHING today — no live defect; 4 approximations recorded: Skull Crack +60% is phys-only, Flurry "60% faster" is 58.3%, Grave Bulwark "double" is ×2.1, the crit re-rolls are the base+(1−base)×N% convention) | The balance pass (B-116/B-099, human-signal gated) is the next phase that retunes these; its lever shape is recorded (the B-125 precedent: a variant entry may carry a field the cast site reads — ~22 fields + ~22 reads, a bigger authoring change); rank only when a balance pass starts, or if a playtest catches a desc lying | todo (watch — record, don't chase speculatively; the B-112 precedent)
19 | B-020 | Floor-cache re-evaluation on GPU-composited hardware | Cycle 17 built + pixel-verified an offscreen floor cache, but it measured SLOWER than direct drawing in the CPU-rasterized test browser (blit fixed cost > variable tile cost). On GPU hardware the blit is a free textured quad and the win is CPU command overhead (~5k canvas calls/frame → ~10) — re-test there (or on user hardware reports) before rebuilding; the lighting pass (~40% of frame time) is the better perf target meanwhile | blocked (needs GPU-verified hardware) |
20 | B-063 | Light-hole viewport culling re-evaluation on real hardware | Cycle 52 implemented + pixel-verified an exact cull of off-screen light holes in drawLighting (mask diff = 0 at DPR=1 and 2×; 8–9 of 16 holes culled in the worst case), but it measured timing-NEUTRAL in the CPU-rasterized test browser at both DPRs under position-controlled A/B (the variant delta never exceeded ±0.3–0.5 ms of position noise) — reverted per cycle 17's ship-on-data discipline. On hardware where gradient fills are dearer (low-end mobile, B-014's target) the saving could surface; the pixel-identity proof + the instrumentation notes (DEVELOPMENT_LOG cycle 52) are preserved so a re-evaluation starts verified-correct | blocked (needs real-hardware measurements) |
21 | B-114 | **The shrine/peddler's 46px click radius preceded the monster hit-test — fighting next to an NPC could open the panel instead of attacking** (the 2026-12-15 playtest session's one UX finding; KNOWN_ISSUES queued it for a review cycle with a recorded lever) | The newest real-user signal in the repo when the actionable queue was empty; the item's own gate ("recorded for a future review cycle") named this cycle; pillar 1 (combat orders must not be hijacked by convenience UI) + pillar 3 (a warden at your feet must be attackable); the fix IS the recorded lever — D2 entity priority (monster > NPC fixture > move) | done (cycle 84 — both steal variants HEAD-reproduced [in-range → shop opens; far → walks to the shrine and opens]; WT flipped 9/9 probes: F1 in-range flip, F2 far flip + attack EXECUTED (the targeted husk died), R1 clean NPC click still opens, R2 walk-to-NPC arrival chain intact, R3 triple-overlap resolves to the ITEM — B-007 preserved, R4a/R4b peddler act-at-once + flip, R5 move, R6 stairs; node --check 18/18; gate A 28.8k steps, 0 errors, 0 warns, maxCrowns 3, pv/sv 1/2, elemHitsTaken 81, storageRestored true) |
22 | B-111 | **The standing gate never swept the run-terminator lifecycle — death → ledger → Rise Again had never been exercised at scale** — the gate bot survived every 30-min gate (recorded since cycle 40: "the soak bot's survival is NOT balance evidence"); cycle 79's death-path verification was a one-off manual probe; organic deaths are stochastic (gate A sometimes sees them, gate C never did) | The most repeated lifecycle in a roguelike (every failed run); the cycle-72/76 dead-branch discipline applied to the terminator half of the bot; harness-only = zero balance risk; pairs with promote=N for the first promotion×death intersection sweep | done (cycle 81 — the die=1 knob: 30 sim-s of play, then a forced kill through the REAL hurtPlayer funnel; death sweep: 15 deaths / 0 errors / every run runTimeS 30 / real killer attributions / the promotion ladder walked ACROSS deaths (Torment→Hell→Crown) — the "kept across deaths" claim now mechanically proven; gates A/B/C re-run 4/4 green; the deaths counter proven organic-capable (gate A's 2 organic deaths counted); default path untouched) |
23 | B-110 | **Minions had no separation pass — skeletons overlapped each other and the monsters they walked past** — the last recorded mechanic lever: an active KNOWN_ISSUES item with a concrete recorded lever ("the lever is an updateMinions pass mirroring the B-004 loop", cycle 50), "deliberately left out of a thin cycle" | The only actionable item left when the backlog is signal/hardware-gated; pillar 1 (Feel) — a screen of overlapping skeletons reads as a bug, D2's summons have volume; the one-shared-rule mirror of the proven B-004 loop | done (cycle 80 — HEAD reproduces both warts, WT flips both: 19/19 node A/B probes; yield convention — monster positions byte-identical, live drift exactly 0; player pass-through, kiting legal; RNG untouched; gates 3/3 PASS) |
24 | B-108 | **Blocked storage bricked the boot; a mid-run storage failure would break the run lifecycle** — the codebase's own written rule ("a corrupt or blocked store falls back to empty and never breaks a run", bestiary.js's header) was violated at the TWO most fatal moments: the boot path (storeNum, the tier/classId IIFEs, tierUnlocked) and every lifecycle write (newRun, onPlayerDeath/onVictory, promoteDifficulty, the menu pickers) touched localStorage directly — in an environment where storage access throws (sandboxed embedding, enterprise DOM-storage policy), the GAME literal died at module-eval: a dead page, no menu, no diagnostics; HEAD-reproduced live (Uncaught SecurityError + GAME ReferenceError + canvas frozen at 300px) | The persistence cluster's first full review (the one cross-cutting surface never systematically reviewed; the only one whose failure mode is a BRICKED game); fix = the one-shared-rule pattern — storeGet/storeSet (core.js) at every site + the five bespoke guards converted (the B-074/B-077/B-079/B-104/B-107 diverging-duplicates lesson) | done (cycle 79 — WT boots AND plays a full run under blocked storage, session-only; death path end-to-end; M-key round-trip green; gate C 0 errors, 2 organic promotions) |
25 | B-109 | **One tampered ledger record bricked the menu** — `loadRunLog`'s Array.isArray check let non-object ELEMENTS through; a single `null` record made telemetryReport's first property read throw inside UI.init (updateBest runs there), aborting the boot before showScreen/rAF — HEAD-reproduced live (Uncaught TypeError "Cannot read properties of null (reading 'outcome')", dead page) | Same review; the B-029 tamper-guard precedent (tampered values must not poison the read path) extended from the scalar best* keys to the JSON stores; fix = non-object elements dropped in loadRunLog, the one funnel every consumer shares — the next write self-heals the store | done (cycle 79 — mixed [valid, null, "junk", 42, valid] ledger renders exactly n=2, report + chronicle exact, filter selective; valid records ride untouched) |
26 | B-107 | **The Codex never learned a gambled unique or set** — the "a revealed set/unique teaches the codex" rule lived only inside `identifyItem`, but `gambleOnce` reveals pre-identified (`unid=false`) and pushes straight to the pack, so it never saw a scroll and never saw the mark — the peddler's pieces never counted toward the bestiary | Companion practice on the peddler/gamble cluster (B-095, the newest unreviewed surface); the one-shared-rule fix (`bestiaryReveal`) serves both reveal sites; pillar-2/4 collection honesty | done (cycle 78 — gambled unique + set both mark live; identify regression green; gate C 0 errors with 5 gambles + 12 identifies organic) |
27 | B-106 | **The standing gate never measured the inventory/shop management funnels — and the bot's rune supply was measurably DEAD** — count-only wraps of the six manageInventory/manageShop sites (identify/socket/equip/drop/buy/salvage) + a gear-pick counter + per-step fuel samples; the measurement found runes NEVER reached the pouch (maxRunesHeld 0) so the rune-attunement loop had zero coverage — fixed with an errand branch (fetch rune/scroll fuel on cleared floors) + a 10 s cleared-floor loot window + window-gated loot (the stall-warn mechanism) | Active gate-coverage gap found by the cycle-72 dead-branch discipline applied to the loot-management half of the bot; harness-only = zero balance risk; the attunement loop (B-009/B-019/B-055) is pillar-2 and had NO soak coverage | done (cycle 76 — gate C: gearPicks 12 / identifies 10 / sockets 11 / equips 54, gate 3/3 PASS; **criteria CONFIRMED across seeds, cycle 77** — second independent sequence: 6/5/5, 100% socket success in BOTH, the criterion is now hard with confidence) |
28 | B-101 | **The depth transition closes any NPC panel that opened during its window** — the cycle-72 recorded race (openShop/openGamble only guard `state === "playing"`, the fade block runs in any state): a click inside the 0.385 s fade-out rode the shop/gamble panel onto the new floor | Active KNOWN_ISSUES item with a recorded lever; game-side, one site (loadDepth), both race variants reproduced pre-fix and flipped post-fix | done (cycle 74 — the quitToMenu pattern; gate C pv 6 / g 5 / sv 6) |
29 | B-102 | **Per-run storage isolation for the standing gate** — the cycle-73 recorded finding (sequential gates share the browser profile's localStorage; a promote gate leaves the harder tier selected for the next): the harness snapshots every `emberfall.*` key at start and restores it at finish | Active KNOWN_ISSUES item with a recorded harness lever; makes every future gate sequence self-contained — no more operator key-clears | done (cycle 74 — gate B booted tier normal where cycle 73's inherited hell) |
30 | B-100 | **Elemental coverage for the standing gate** — count-only wraps of the three B-098 funnels (hurtPlayer / damageMonster / pickupGroundItem) + a per-step P.stats resist sample: elemHitsTaken / elemDealt / resDrops / maxRes join the gate report; gate A requires elemHitsTaken > 0, gate C requires the res-path counters > 0 | The named next task (the cycle-71 + cycle-72 logs); B-098 was the newest big system change and the gate had zero coverage of it. Harness-only = zero balance risk | done (cycle 73 — gate 3/3 PASS; the bot wore a 75%-capped resist stack organically) |
31 | B-096 | **Soak coverage: peddler visit + gamble** — soak.js visits the shrine via shopWalk; extend it to walk to the peddler on depths 2/6, open the table, gamble once when affordable, and close — the autonomous gate then exercises B-095 at scale | New features outside the soak are untested by the gate; small, bounded addition. Held back this cycle: touching the gate harness mid-feature-cycle risks the loop's own pre-ship discipline | done (cycle 72 — the shrine branch was measured DEAD too; both rebuilt — see Done) |
32 | B-112 | **Skill level-gates are hardcoded in the cast functions, duplicating the class table** (cycle 81 audit: bolt 2 / nova 4 / volley 2 / windstep 3 / impale 4 / armor 2 / explosion 4 — ALL match classes.js today) — a future classes.js edit would silently diverge (the B-055 class: the overlay scaled against the wrong cd) | Hygiene only — no live defect (the values match; any divergence would self-reveal in a playtest or the codex); the fix is small (a skillUnlockOf(id) helper reading the table + the toast text); NOT shipped speculatively per cycle 17's ship-on-data discipline | done (cycle 82 — `skillOf(classId, skillId)` in classes.js is the one rule; all seven cast gates + their refusal toasts read the table; the table-generated toasts are byte-identical to the legacy strings (7/7 pre-fix A/B: values AND strings match — pure divergence prevention, zero behavior change); live 14/14 probes: every gate refuses below level with the exact toast and no mana/cd/projectile side effect, every cast proceeds at its gate, cross-class routing verified (bone armor on classId bone), skillOf null-safe; node --check 18/18; zero hardcoded level gates remain) |
33 | B-113 | **Touch had no inventory-management gesture — right-click was the game's only drop path, so phone players could not dispose of pack gear at all** (the recorded KNOWN_ISSUES gap: "a touch drop menu belongs to a later loot cycle"); inventory-full items simply stayed on the ground and the shrine (gold + a walk to depth 1/4) was the only disposal | The last touch-only gap in a mobile-invested game (B-013 touch controls; cycles 67-68 phone CSS); pack management is part of the loot loop (pillar 2); bounded, zero balance/RNG risk; selected when the backlog's actionable queue was EMPTY (cycle 82) | done (cycle 83 — a 500 ms hold (touch/pen only) drops through one shared `UI.gestureDrop` funnel with a 700 ms window that arbitrates the race between the follow-up synthetic click and Android's late contextmenu (the mid-gesture re-render shifts indices under the finger — the window makes acting on the wrong cell impossible); a moving finger cancels (panel scroll survives); the mouse keeps right-click exactly; one-shot pointer:coarse hint on first pack open teaches it; dropFromInv gains the uiClick confirmation on both paths; live 10/10 probes + gate A 28.8k steps 0 errors; hold duration / move tolerance are single constants pending real-device feel) |

Cycle 85 (B-115) measured the potion/mana economy against the recorded
playtest attrition data — the project's FIRST balance-telemetry dataset,
zero game code. Constants were regex-extracted from the shipped source
(each asserted) and the method anchored on an independent recorded
observation before any claim: the retuneMinion curve at the legit
speedrun's skeleton-wall conditions (lvl 17 / depth 10 / Hell) reproduces
393 hp × 5 = 1,965 EXACTLY. C1 CONFIRMED — the bolt-spam economy is
structurally potion-dependent (14.55 mana/s drain; regen sustains only
9.2% of it at L2 and 21.6% even at L17; the L2 bolt budget runs −8.7
bolts/floor vs 22 monsters, never reaching a real surplus before L8) —
"mp potions drop thin on depths 1-2" is arithmetically true. C2 CONFIRMED
as a structural fact — hp-potion drop supply scales ×3.7 depth 1→10 while
the pressure index scales ×6.5 (tier dmg ×1.45/×2.1 on top), and the
gold→potion compensation path dies exactly where the spiral peaks: the
shrine wanders depths 1&4 only (B-021's recorded beat) and the peddler
(2&6) gambles gear — DEPTHS 5-10 HAVE NO POTION VENDOR; deep-floor gold
accumulates without a sink (bestGold record + the depth-6 peddler are its
remaining purposes), and NG+ resets depth to 1 so the vendor returns
richer each promotion. Judgment: NO game code touched — every lever (a
deep-floor vendor beat, a depth-scaled potion rate, a mana-regen bump, a
bolt-cost change) is balance tuning on bot-driven data, which the standing
rule (cycle 40: "the soak bot's survival is NOT balance evidence") forbids
without human signal, and the legit run proved the game clearable as-is
(Choir, all difficulties, 0 deaths). The facts became B-116, the first
candidate with a MEASURED evidence base, gated on human-playtest signal;
B-099's balance-pass gate can now be scoped from numbers. Audit alongside:
newRun's reset surface re-verified against the playtest's "restart-state
leak" note (bossT does not exist in js/ — the leak was the playtester's
bot variable, not game state); the potion pickup + shop funnels re-read
clean; live-build smoke vision-clean, 0 errors; node --check 18/18.
Cycle 84 (B-114) answered the 2026-12-15 playtest session's (db82511) one
UX finding: the shrine/peddler's 46px click radius preceded the monster
hit-test, so fighting beside an NPC could open the panel instead of
attacking. The item's own KNOWN_ISSUES gate named this cycle ("recorded for
a future review cycle") and its lever ("hit-testing the monster first when
one is under the cursor") shipped as recorded — the monster hit-test now
runs FIRST in handleInput's click order and both NPC branches are gated on
`!bestM` (D2 entity priority: monster > NPC fixture > move). "An NPC click
is never a MOVE order" (B-053) survives intact — with no monster under the
cursor the NPC branch still owns the click; the ground-item rule
(B-007/B-079) keeps its slot — loot still outranks the attack; touch taps
ride the same leftClick funnel for free. Verified: both steal variants
HEAD-reproduced (in-range → shop opens; far → the player walks to the shrine
and opens it), WT flipped 9/9 probes (F1 in-range; F2 far + the attack
EXECUTED — the targeted husk died; R1 clean NPC click opens; R2 walk-to-NPC
arrival chain; R3 triple-overlap resolves to the ITEM; R4a/R4b peddler
act-at-once + flip; R5 move; R6 stairs), node --check 18/18, gate A 28.8k
steps 0 errors 0 warns maxCrowns 3 pv/sv 1/2 elemHitsTaken 81
storageRestored true. The backlog's actionable queue stays EMPTY; the next
playtest should confirm fighting beside an NPC reads right.
Cycle 83 (B-113) closed the last touch-only gap. With the actionable
queue empty, the audit turned to the active KNOWN_ISSUES items and found
the one real defect left for a real user segment: right-click was the
game's ONLY drop path, so a phone player could not dispose of pack gear
at all (the shrine was a walk + gold away). The fix is a 500 ms hold
(touch/pen only) through one shared `UI.gestureDrop` funnel — a 700 ms
window arbitrates the race between the follow-up synthetic click and
Android's late contextmenu (the mid-gesture re-render shifts indices
under the finger), a moving finger cancels (panel scroll survives), the
mouse keeps right-click exactly, a one-shot pointer:coarse hint on first
pack open teaches it, and dropFromInv gained the uiClick confirmation on
both paths. Verified: live 10/10 probes, node --check 18/18, gate A
28.8k steps 0 errors; hold duration / move tolerance are single
constants pending real-device feel. The KNOWN_ISSUES item moved to
Resolved.
The backlog is thin by design (cycle 42): everything left is either a
candidate awaiting playtest signal, a watch item, or blocked on hardware.
Cycle 82 closed B-112 — the LAST hardcoded copy of the class table. The
seven cast-function level-gates (bolt 2 / nova 4 / volley 2 / windstep 3 /
impale 4 / armor 2 / explosion 4, recorded by cycle 81's XP/leveling
audit) now read the table through one helper — `skillOf(classId, skillId)`
in classes.js — and the refusal toasts are generated from the same read,
byte-identical to the hardcoded strings (7/7 pre-fix A/B: the table matched
every hardcoded value AND string, so this shipped as pure divergence
prevention — the B-055 lesson, one fewer place a classes.js edit can
silently diverge). The skill bar, the level-up toast and the variant gates
already read the table; the cast sites were the last copies. Verified:
node --check 18/18, zero hardcoded gates remain (grep), live 14/14 probes
(every gate refuses below level with the exact toast and no side effect —
mana/cooldown/projectiles untouched; every cast proceeds at its gate;
cross-class routing exercised bone-on-bone; skillOf null-safe on unknown
class/skill), the run stayed playable throughout (0 errors, vision-clean
screenshot, skill-bar lock badges intact). **The backlog's actionable queue
is now EMPTY**: B-099 (monster resists) awaits a balance pass on real-run
ledger telemetry, B-031 (per-champion inspect) and B-023b (set pity) await
playtest signal, B-020/B-063 await GPU/real-hardware measurements.
Cycle 80 applied the LAST recorded mechanic lever — B-110, the minion
separation pass. The KNOWN_ISSUES item (recorded cycle 50: "the lever is an
updateMinions pass mirroring the B-004 loop", "deliberately left out of a
thin cycle") is resolved: updateMinions now ends with a B-004-mirroring
separation pass — the NaN-safe overlap test (the B-003 lesson), the gentle
(minD - sep) * 0.35 push, wall-safe moveWithCollision, a deterministic
wobble-phase exact-overlap nudge. Two inner loops: minion-vs-minion (the
push splits between the pair) and minion-vs-monster (the skeleton yields —
it moves alone at B-004's closure rate; the monster half never moves, so
every AI read of monster positions stays byte-identical). Judgment calls:
the player stays pass-through — the choir never pushes its summoner, kiting
stays legal (the item's recorded scope is "overlap monsters and each
other" — minion-vs-player separation was NOT added); the pass consumes no
RNG (seeded streams byte-untouched) and touches no attack cadence (every
separation distance sits well inside the 1.15 + m.r attack stop). Verified:
19/19 node vm probes with a true git A/B (HEAD reproduces both warts —
0.0000 exact overlap, 0.1000 inside-monster; WT flips both — 0.6900/0.7300
exactly with the monster byte-identical; non-overlap parity byte-identical;
RNG 9/9, damage 9/9; NaN-safe, wall-safe, deterministic, perf trivial),
live (a triple-overlap choir converged to 0.690; an immortal-husk yield
measured monster drift EXACTLY 0.0000 after tracing two probe artifacts —
a corpse measurement and knockback from three sister skeletons — recorded
as methodology, not defects), input/lifecycle regressions green, gate 3/3
PASS (C: 108k steps, 0 errors, depth 10, 2 organic NG+ promotions, pv/g/sv
5/5/6, sockets 6/6 100%). The recorded-mechanic-lever queue is now EMPTY —
every remaining active KNOWN_ISSUES item is cosmetic, deliberate, or
unplaytested-needing-human.
Cycle 81 closed the standing gate's last coverage hole — B-111, the
run-terminator lifecycle. The death → ledger → Rise Again path is the most
repeated lifecycle in a roguelike, and the gate had never swept it at scale:
the bot survived every 30-min gate (recorded since cycle 40 as "NOT balance
evidence"), cycle 79's death-path check was a one-off manual probe, and
organic deaths are stochastic. The die=1 knob kills the player through the
REAL hurtPlayer funnel after a 30-sim-s play window — the death overlay, the
ledger write, the best-record writes and Rise Again then run for real, once
per run, for the whole sweep — and pairs with promote=N so the promotion
ladder is walked ACROSS deaths (the "kept across deaths" claim, mechanically
proven for the first time: run 1 Torment → run 2 Hell → runs 3-14 Crown-
reforge). The deaths counter counts every death overlay, organic or forced
(gate A's 2 organic deaths counted — the counter is not knob-specific).
Death sweep: 28.8k steps, 0 errors, 15 deaths, storageRestored true; gates
A/B/C re-run green — 4/4 for the sequence. The same cycle audited the
XP/leveling cluster (structurally clean — all seven hardcoded cast level-
gates match the class table; recorded as B-112 watch, not shipped
speculatively). The harness is now the only thing cycle 81 touched — zero
game code.
Cycle 79 ran the companion practice on the persistence/storage cluster — the
one cross-cutting surface no cycle had ever reviewed systematically (B-102
and B-072 each touched a single point) — and found two real warts, both
boot-bricking. **B-108:** the codebase's own "corrupt or blocked store never
breaks a run" rule was violated at the boot path and every run-lifecycle
write — a throwing localStorage (sandboxed embed, enterprise policy) killed
the GAME literal at module-eval: dead page, no menu, no diagnostics (HEAD-
reproduced live on the deployed site: SecurityError + GAME ReferenceError +
300px canvas), and a quota throw mid-run would break newRun/death/promotion
the same way. Fix: one shared storage rule — `storeGet`/`storeSet` (core.js,
the first script) at every previously-unguarded site, the five existing
bespoke guards (audio mute, telemetry/chronicle/bestiary loads + writes)
converted to it (semantics identical; leaving five second implementations of
one rule is the diverging-duplicate trap this codebase keeps paying for).
**B-109:** `loadRunLog`'s array check let tampered ledger elements through —
one `null` record threw inside UI.init (updateBest → telemetryReport) and
bricked the boot (HEAD-reproduced: TypeError "reading 'outcome'"). Fix: the
B-029 tamper-guard extended to the ledger — non-object elements dropped in
the shared funnel, next write self-heals. Verified: both warts HEAD-reproduced
with exact signatures, both flipped WT (clean boot + a full playable run
under blocked storage; honest chronicle under a tampered ledger; the filter
SELECTIVE on a mixed [valid, null, "junk", 42, valid] array — n=2, report
exact), the death-path end-to-end (death screen, ledger + hall-of-fame
writes, Rise Again clean), real-CDP M-key round-trips, node --check 18/18,
and gate C (default 30-min, stock baseline): 108k steps, 0 errors, 18
descents, depth 10, 2 organic NG+ promotions, storageRestored true, every
criterion green (pv/g/sv 4/4/4, gambles 4, elem 211/395/resDrops 2/maxRes
69, gearPicks 5 / identifies 4 / sockets 1 / equips 22). The persistence
cluster is now review-clean on top of B-108/B-109 — every storage access
rides one rule, and a blocked or tampered store degrades to session-only
everywhere instead of bricking the boot.
Cycle 78 ran the companion practice on the peddler/gamble cluster — the Odds
Peddler (B-095, cycles 69–71), the newest shipped surface that had only ever
received cycle 75's spot-check — and found one real wart: B-107, a gambled
unique or set piece was never recorded in the Codex's seen/unseen bestiary.
The "a revealed set/unique teaches the codex" rule lived only inside
identifyItem, but gambleOnce reveals its item pre-identified (unid=false) and
pushes it straight into the pack — it never sees a scroll, so it never saw the
mark either; the collection counters under-counted exactly the pieces the
peddler hands over. Live HEAD repro (a set gambled on the 4th try left the
bestiary at 0 keys) + the identify-path control isolating the gap; the fix is
the one-shared-rule pattern — the two mark lines extracted into
bestiaryReveal(it), called by BOTH reveal sites (identifyItem unchanged,
gambleOnce now marks). Verified: a gambled UNIQUE (The Last Furnace) AND a
gambled SET (Ashen Court Blade) both mark post-fix; the identify-scroll path
re-verified (unique + set mark; double-identify is a safe no-op spending no
scroll). The rest of the cluster audited CLEAN — the pity state machine (60
natural gambles, 0 violations, pity never exceeds 9, both forced-rare triggers
fired), the gold charge (exact cost), the refusals (broke + pack-full, neither
charges), the finds cap (6), the click contract end-to-end (in-range opens; far
click walks + arrival opens), the close paths, the panel render (vision-clean).
node --check 18/18; gate C (default 30-min): 108k steps, 0 errors, depth 10,
2 organic NG+ promotions, 5 gambles + 12 identifies organic (both funnel
through bestiaryReveal). The gamble cluster is now review-clean on top of
B-107.
Cycle 77 ran the SECOND independent gate sequence and confirmed the B-106
criteria across seeds — the promotion cycle 76's log named as the
deliverable. The profile carried a non-stock baseline (tier + both
unlocks + bestiary/chronicle/ledger residue from prior sessions), so the
sequence-start key clear fired as written (11 keys removed — the step is
load-bearing in practice, not belt-and-braces). Gate A (promote=3, 8 min):
28.8k steps, 0 errors, crowns 3, elemHitsTaken 50, maxRunesHeld 1 — a
rune reached the pouch even in a death-dominated sweep (the pre-fix
measurement was 0). Gate B (daily=1, 4 min): 14.4k steps, 0 errors,
booted tier normal straight through gate A's forced promotions (B-102's
isolation re-verified), pv/g/sv 1/1/1, gearPicks 1 / identifies 1. Gate C
(defaults, 30 min): 108k steps, 0 errors, the only warns the recorded
non-stall NG+ info lines (torment @859 s, hell @1596 s — organic, the bot
felled the King twice), 21 descents, depth 10, 2 organic promotions,
pv/g/sv 5/5/5, maxRes 75, storageRestored true — and the B-106 chain fired
end-to-end again: gearPicks 6 / identifies 5 / sockets 5 (5 tries, 100%)
/ equips 21. Against cycle 76's 12/10/11/54: the absolute numbers vary
(exactly as predicted — the chain needs rune + socketable-gear overlap),
the CRITERION (all three > 0) holds on both sequences, and socket success
is 100% in both (11/11, 5/5). The sockets criterion is now HARD with
confidence — a future sequence that misses any of the three is a
regression, not noise. Normal-page regression green (Soak undefined, run
starts, I/Tab cycle, 0 errors, screenshot vision-clean). Zero code
touched — docs + evidence only. See DEVELOPMENT_LOG cycle 77.
Cycle 76 applied the cycle-72 dead-branch discipline to the OTHER half of
the bot — the inventory/shop management funnels the standing gate never
measured — and the measurement paid: runes NEVER reached the pouch across
a full sweep (maxRunesHeld 0; walk-over fuel pickup is incidental and the
bot paths to monsters/stairs/gear, never to fuel), so socketTries sat at 0
and the rune-attunement loop (B-009/B-019 variants, B-055) had zero soak
coverage; the gear economy was equally starved (the descend branch's 1.0 s
cadence won every race against the 1.2 s loot branch — 2 identifies, 1
equip, 0 drops in six minutes). Fix (harness-only, zero game code): count-
only wraps of all six manageInventory/manageShop funnels (tries + honest
successes) + a gear-pick counter + per-step fuel samples; an ERRAND branch
(deliberately fetch the nearest rune/scroll on cleared floors — the NPC-
branch contract: cleared-gated, hold-parked, one per floor per run,
arrival-released); a 10 s cleared-floor LOOT WINDOW (descend waits, loot
owns the floor); and the window-gated loot branch (a successful gear
pickup no longer overwrites the stair path indefinitely — the v=2 stall-
warn mechanism, a sibling of B-068's refused-pickup class). The cleared-
floor sequence is now bounded end to end: loot window -> errand -> NPC ->
descend. Gate C flipped the whole chain: gearPicks 12 / identifies 10 /
sockets 11 (100% success) / equips 54 / maxRunesHeld 15, 2 organic NG+
promotions, gate 3/3 PASS. Recorded nuance: B-102's isolation restores each
gate's START snapshot but cannot reset a NON-STOCK baseline (the test
profile had inherited tier=hell from a prior session — the defaults gate
boots hell); the one-time emberfall.* key clear remains the sequence-start
step whenever a stock-Normal gate is required (protocol note reinstated).
Cycle 75 ran the companion practice on the elements cluster — B-098
(cycle 71), the newest big system and the one the closed review queue
never covered — and the peddler spot-check alongside (clean): B-103 (the
whisper nova was the ONE monster damage path with no element — the frost
warden's signature attack ignored frost resist, read red/physical, and
attributed nova deaths to nobody; now `owner/elem/ef` ride the orbs from
the shared `wardenFrac()` rule, HEAD-reproduced and flipped live: 75%
resFrost takes exactly 7 of 10), B-104 (the melee and projectile
number-tint chains disagreed — frost/shock gear read PLAIN WHITE on
swings; one `hitTint()` rule now serves both, projectile site a proven
pure refactor), B-105 (the codex said nothing about the element system —
new "The Elements" section, data-driven from TIERS/MTYPES/BOSS_DEFS/aura
colors). Gate 3/3 PASS (C: 108k steps, 2 organic promotions, pv/g/sv
6/6/6, res-path counters all > 0). The elements cluster is now
review-clean — a future B-099 starts from verified footing.
Cycle 74 verified the two active KNOWN_ISSUES items that carry recorded
levers instead of manufacturing scope (the cycle-68 pattern, the backlog
being signal/hardware-gated): B-101 — the depth transition now closes any
NPC panel that opened during its 0.385 s window (the cycle-72 race: both
variants live-reproduced pre-fix — state shop/gamble riding onto the new
floor — flipped post-fix via the loadDepth close funnel; normal
open/close + I-key regressions green); B-102 — the soak harness snapshots
every `emberfall.*` key at start and restores it at finish (the cycle-73
finding: sequential gates contaminated each other through the shared
profile), verified two ways: a promote=2 soak's residue unwound to an
exact baseline match (`storageRestored: true`, run-added keys dropped,
non-emberfall keys untouched), and the flip IN the sequential gates —
gate B booted tier normal where cycle 73's gate B inherited hell. Gate
3/3 PASS on the fix build (A: crowns 3, pv 2 / g 1 / sv 3, elemHitsTaken
54; B: pv 1 / g 1 / sv 1, normal tier; C: 108k steps, depth 10, 2 organic
promotions, pv 6 / g 5 / sv 6, resDrops 13, maxRes 75 — the 75% resist
stack wore again, and B-101's close did not eat a single NPC visit: the
bot counts a visit on the step after openShop, long before the fade
completes). The gate protocol's operator key-clear note is retired — the
isolation is in the harness now.
Cycle 73 closed the elemental-coverage gap the cycle-71 and cycle-72
logs both named — B-100: count-only wraps of the three B-098 funnels
(hurtPlayer / damageMonster / pickupGroundItem) + a per-step P.stats
resist sample ride the gate report (elemHitsTaken / elemDealt / resDrops
/ maxRes); gate A requires elemHitsTaken > 0, gate C requires the
res-path counters (gate B reports them — imps are depth 5+; elemDealt is
gear-dependent by design). Gate 3/3 PASS — gate C (storage cleared
first, stock Normal): 108k steps, 0 errors, 2 organic promotions, 26
descents, depth 10, pv 6 / g 6 / sv 6, and the stacking mechanic proven
organically: 11 resist drops entered the pack and the bot WORE a
75%-capped resist stack (maxRes 75). Recorded finding: the tier
selection persists across page loads (`emberfall.tier` — by design, the
menu remembers it), so sequential gates share the browser profile's
storage; the protocol note is now in the gate protocol below. The
world.js steering-cancel comment's "B-099" label (the cycle-72
collision note) relabeled to B-095 — closed at the source.
Cycle 72 closed B-096 — and the measurement behind it is the lesson: the
shrine-visit branch the backlog text assumed was alive ("soak.js visits
the shrine via shopWalk") had NEVER completed — a wrapped-openShop probe
logged 0 calls across a 3-floor sweep (the descend branch's 1 s stair path
won every race; the target branch killed walks on uncleared floors). The
rebuilt branches are cleared-floor-gated, hold the descend/loot branches
while a walk is in flight (holdFor scales the hold with the path), capped
at ONE visit per NPC per floor per run (the first gate run after the hold
landed camped a shrine 17× + a stall warn — the cap kills the camping),
and reported through new counters (peddlerVisits/gambles/shrineVisits)
that join the standing PASS criteria. The peddler branch also needed a
missing loot-branch gate — caught by the counters on their first run.
Gate 3/3 PASS (gate C: 108k steps, depth 10, 1 organic promotion, pv 4 /
g 4 / sv 5, 0 errors). A CONCURRENT session committed Cycles 70/71 to this
repo mid-run (B-097 belt fix, B-098 elements); its 77de077 swept up this
cycle's first-round soak.js + the steering-cancel hygiene line (a B-053-
class hole: drag-steer cleared shopWalk but not peddlerWalk) — recorded in
DEVELOPMENT_LOG cycle 72, incl. the B-099 label collision with that
session's monster-resist candidate. The backlog remains signal/hardware-
gated otherwise; the real-device pass is the standing next-evidence source.
Cycle 68 verified a KNOWN_ISSUES watch item instead of manufacturing scope
— the "minimap right edge slightly clipped at 812×375" entry's own
"verify before tuning" gate — with a systematic corner-map geometry scan
(panel rects captured from the LIVE draw path) against the boss bar /
topbar / bottom bar across 10 viewports. The recorded clip did NOT
reproduce (right edge 798 of 812, a 14px margin; canvas CSS geometry is
DPR-independent) and closed as an artifact with evidence — but the scan
paid beside it: B-094, the boss bar (moved to top:100px at ≤490px by
B-088, cycle 67) rode on top of the corner map's fixed py=96 panel during
every boss encounter on portrait phones — the two-line worst case
(measured y100–150 at 320px) landed on the panel (y96–244), live-reproduced
as "broken/muddy" on the Whisperer floor at 375×667. Fix: one static rule
in drawMapCorner — `py = Render.W <= 490 ? 156 : 96` — keyed to the same
breakpoint the CSS uses (exact at 490/491 both sides); 7-viewport
draw-call probe with the boss bar live: zero overlaps (6px clearance at
the two-line worst case), desktop byte-identical, no HUD movement at the
wake/death moments; gate 3/3 PASS (2 organic NG+ promotions). The
568×320 "tightest real viewport" keeps a 2px gap to the mana orb — the
container-bounding-box overlap reading there was itself an artifact (the
box top belongs to the centered skill row, far from the panel's columns).
New watch item recorded: the transient DEPTH banner (~2s) crosses the
boss-bar band on phones while fading — pre-existing, not chased. The
backlog remains entirely signal/hardware-gated; the real-device pass is
the standing next-evidence source (B-094's portrait rule and the cycle-67
phone fixes are exactly what it should confirm).
Cycle 67 ran the CSS/viewport/DOM-layout layer review (index.html) — the
last unreviewed surface cycles 65/66 named — and it paid: six phone-width
defects found, measured, fixed (B-088 topbar overflow clipping the sysbox,
the ONLY touch path to map/inventory — small phones literally could not
open the inventory; B-089 inventory panel clipped 69px top+bottom on
landscape and overflowed 260px horizontally at narrow widths — now
max-height-scrolled + single-column stacked ≤700px; B-090 death-stats
2px overhang at 320; B-091 phantom key hints until the first canvas touch
— now pointer:coarse from frame one; B-092 the banner's nowrap + persistent
text inflating the document 137-306px past phone viewports — now wraps;
B-093 every overlay title clipped on phones, proven pre-existing on the
deployed HEAD — per-title phone-fit clamps, desktop byte-identical).
Touch-scrolling under `touch-action:none` VERIFIED working (raw
dispatchTouchEvent driver — the synthesizeScrollGesture touch path is
broken headless, recorded as a harness note). Gate 3/3 PASS (108k steps,
depth 10, 2 organic NG+ promotions, 0 errors). THE REVIEW QUEUE IS NOW
FULLY EXHAUSTED — every surface of the game (js clusters, audio, CSS/
viewport) has had its full review; the remaining backlog is ALL signal- or
hardware-gated. Cycle 66 ran the "own look" the cycle-57 audio audit's parked candidates
were waiting for — and closed BOTH: B-072 (the mute flag persisted to
`emberfall.mute` — read at module load, written by every toggle, button
painted at UI.init via syncMute, so the choice survives reloads on all
three mute paths) and B-073 (a suspended AudioContext got a recovery path —
one-shot `installRecovery()` from init() hooks visibilitychange + pointerdown
+ keydown, all calling the existing self-guarding resume(), so a mobile
interruption no longer silences a run until the next run start). Both
verified live on the real AudioContext (wrapped-constructor capture: every
hook flips suspended → running; the healthy-context control logs ZERO
resume calls) + full reload-persistence matrix, gate 3/3 PASS (108k steps,
depth 10, 1 organic NG+ promotion, 0 errors). Judgment calls recorded (the
real-device gates were over-cautious for these two — the mechanisms are
headless-verifiable; the document-target vs window-target hook subtlety;
M-in-menu inertness is design). The remaining backlog is ALL signal- or
hardware-gated (B-031 playtest, B-023b dupe frustration, B-020/B-063
hardware); the only unreviewed surface left is the CSS/viewport/DOM-layout
layer (index.html — thin ROI, needs real-device + viewport verification)
— cycle 67 addendum: reviewed, B-088..B-093 landed; the review queue is
exhausted.
Standing guidance governs: v1.0 polish items and user signal take priority
over manufactured scope. Cycle 65 ran the companion practice on the main.js state machine +
transitions cluster (cycle 64's named candidate) — newRun / loadDepth /
promoteDifficulty / quitToMenu / death / victory / inv / paused / shop, the
state layer's first full review — and found and fixed three warts: B-085
(the fade block runs in ANY state, so dying during the 0.385 s fade-out let
loadDepth fire on a DEAD player and the death screen — reading the live
GAME.depth a second later — printed the floor they were faded TO instead of
the one they died on, live-reproduced on the deployed site; onPlayerDeath now
cancels the transition and showDeath/showVictory read the ledger's frozen
snapshot), B-086 (the shop state swallowed the M key — the flag sat queued
and the mute fired LATE on shop close, the B-050 class; the shop branch now
handles M like the codex branch), and B-087 (newRun did not reset
P.attackCdMax — the B-055 overlay field now rides its sibling on the reset
line); plus the stale state-enumeration comment fixed. The cluster's other
surfaces audited clean (newRun's reset surface field-by-field, loadDepth,
descend/tryDescend/fade guards, state-gated transitions, toggleMap's
playing guard, ambient lifecycle, killMonster ordering, death-screen timing
— recorded in DEVELOPMENT_LOG cycle 65 so the cluster is not re-reviewed).
THE NAMED CLUSTER QUEUE IS NOW EXHAUSTED — every js module has had its full
companion review; the remaining unreviewed surface is the CSS/viewport/
DOM-layout layer (index.html), thin ROI (needs real-device + viewport
verification); the standing guidance governs: v1.0 polish items and user
signal take priority over manufactured scope. Gate 3/3 PASS with 2 organic
NG+ promotions (108k steps, depth 10, 0 errors). Cycle 64 ran the companion practice on the pathfinding + collision + LoS
cluster (cycle 63's named candidate) — the movement substrate's first full
review (findPath / followPath / followMonsterPath / minionSeek /
moveWithCollision / hasLineOfSight / nearestWalkable / playerSpeed; only
piecemeal reviews before: B-004's A*, B-032's LoS, B-035/B-039's collision,
B-074's speed rule) — and it doubled as B-076's first systematic look. The
substrate audited CLEAN (corner-cut prohibition, solid-target fallback
convention, corridor fit at every game radius, center-never-in-wall under
sustained pressure — which also proves dropLoot/bossLoot/hoard safe by
construction, LoS wall-blocking, budget fairness; recorded in
DEVELOPMENT_LOG cycle 64 so the cluster is not re-reviewed) — and the one
real wart was B-076's drop-scatter edge, now fixed as B-084: every
dropFromInv landing is validated WALKABLE and REACHABLE with the real
findPath (up to 7 angle re-rolls; the player's feet are the absolute last
resort — a live-probe-measured 62.5%-solid scatter ring made the all-8-fail
path real: 3/200 solid landings under the first reroll-only variant), so a
dropped item can never again land inside a wall or in an unreachable sealed
pocket (the permanent-uncollectable extreme). Deterministic repros built
this cycle per the recorded ship-on-data gate: node vm A/B 32/32 HEAD +
34/34 WT (git-show true A/B) + live 720-drop probe across six wall-adjacent
sites (0 solid, 0 unreachable) + forced feet-fallback flip; gate 3/3 PASS
(the first C-run's one-off combat-stall soft warn — a signature DISTINCT
from the recorded cleared-floor class — did not recur on the clean rerun:
23 descents, depth 10, 2 organic NG+ promotions). Next candidate: the
main.js state machine + transitions cluster (newRun / loadDepth /
promoteDifficulty / quitToMenu / death / victory / inv / paused / shop).
Cycle 63 ran the companion practice on the summons cluster (cycle 62's
named candidate) — the Bone Choir lifecycle's first full review (summon /
follow / attack / hurt / death, Bone Armor, Corpse Explosion + the B-019
variants; cycles 50/53 had audited the focus layer, retune and the reset
sites, but never the lifecycle + draw path as a whole) — and found and
fixed B-083: `drawSkeleton` lacked the dead guard B-082 gave `drawMonster`
(the minions dead-filter runs BEFORE updateProjectiles and freezes with any
hit-stop — a shattered skeleton kept rendering under its own death FX, 26
shadow-draws / 0.45 s in the live HEAD repro; the guard is the B-082
dispatcher mirror, alive renders byte-identical), plus the stale
`maxMinions` cap comment as hygiene (the uncapped curve is the cycle-53
recorded judgment); the cluster's other surfaces audited clean (corpse
lifecycle vs explosion consumption, cast-site constants vs class tables,
reset lifecycles + promotion ordering, seeded/cosmetic RNG hygiene,
focus-death guards, blast attribution, melee-LoS symmetry, pathBudget
fairness, skill gating, particle caps — recorded in DEVELOPMENT_LOG cycle
63 so the cluster is not re-reviewed). Next candidate: the pathfinding +
collision + LoS cluster (the movement substrate — piecemeal reviews only:
B-004's A*, B-032's LoS, B-035/B-039's collision, B-074's speed rule;
B-076's lever IS findPath's solid-target neighbour fallback, so the review
doubles as its first systematic look). Cycle 62 ran the companion practice on the bosses cluster (cycle 61's named
candidate) — the specials + fight choreography's first full review — and
found and fixed three warts: B-080 (bosses paid tier² xp — B-012b scaled the
tier at BOTH spawnBoss and the killMonster grant site; Normal's ×1.0 hid it,
Torment+ overpaid by exactly one tier multiplier; spawnBoss now stores the
base like every other spawn site), B-081 (the King's enraged rising embers
were emitted from the RENDER path — frame-rate dependent, the game's only
render-path simulation mutation, and it kept firing while paused froze the
particle budget against its cap; the dt-scaled AI-side system is now the
single owner at the old combined 60fps density), and B-082 (dead wardens
were still drawn during the 0.35 s death hit-stop — the monsters filter is
frozen there; drawMonster now skips the dead, the corpse prop speaks for
them); plus the duplicate GAME.warded=false in onBossDeath removed as
hygiene. The cluster's other surfaces audited clean (summon-wave/champion
conventions, shared attackCd, nova orb collisions, bossZones lifecycle,
enrage/summon ladders, focus upkeep, bossLoot/promote paths — recorded in
DEVELOPMENT_LOG cycle 62 so the cluster is not re-reviewed). All three
reproduced live on the DEPLOYED HEAD before the push and flipped in WT;
71/71 node probes with a HEAD A/B on the real spawnBoss/killMonster;
gate 3/3 PASS with 1 organic NG+ promotion exercising the new grant path.
Cycle 61 ran the companion practice on the render + effects cluster (cycle
60's named candidate) — found and fixed B-079 (the ground-item hover
promise and the click hit-test were TWO diverged rules: grace-period gear
— every NG+ hoard's unique/scrolls/runes at 0.4 s — promised "Click to
take" while the click walked, plus a 34–40 px dead band, a promise wording
keyed to 3.74 tiles against the 1.7-tile claim range, pair ambiguity, and
bob/shake activation divergence; one shared `groundItemUnderCursor` rule
now serves both consumers, the click path proven behavior-identical), plus
the dead (ox, oy) params removed as hygiene; the cluster's other surfaces
audited clean, gate 3/3 PASS (the first C-run stall warn investigated
pre-existing + unrelated per the repro-or-don't-touch standard — a B-076
oscillation lead recorded; clean rerun). Cycle 60 ran the companion
practice on the UI/DOM cluster (cycle 59's named
candidate) — found and fixed B-078 (a tooltip survived the innerHTML
re-render that detached its cell: equipping/identifying/dropping an item
from a hover left a stale ghost tooltip pinned to the cursor; the hide now
lives in updateInv, the single funnel all five mutation paths share), plus
a dead duplicate HUD line removed as hygiene; the cluster's other surfaces
audited clean, gate 3/3 PASS. Future cycles should pick a v1.0 polish item
(real-device feedback, audio sign-off, balance via death telemetry) or wait
for user signal rather than manufacture scope. The soak gate (B-045, done)
runs BEFORE risky changes land — see the protocol in the Done entry below. Cycle 43 ran the gate
against the live build (all sweeps PASS) and fixed the one recurring soft
signal it surfaced (B-046, harness-only); the gate is now the standing
regression practice for thin-backlog cycles. Cycle 44 added the companion
practice for thin cycles: a focused code review of the newest systems —
which found and fixed B-047 (the King's hoard was destroyed by every
promotion), with the gate re-run 3/3 PASS after the fix. Cycle 45 continued
the companion practice on the boss-depth generation cluster — found and
fixed B-048 (phantom door frames in every warden arena) + B-049 (summon-wave
moveR hygiene), gate 3/3 PASS again. Cycle 46 continued it on the
input+tooltip cluster — found and fixed B-050 (clicks queued during
inventory/shop fired on resume), B-051 (a held drag steered blind behind the
open automap) and B-052 (the hover comparison omitted +% Damage), gate 3/3
PASS again. Cycle 47 continued it on the shrine-economy cluster — found and
fixed B-053 (a stale walk-to-shrine flag no order cancels: the shop opened
uninvited after a drag/monster-cancel mid-walk), gate 3/3 PASS again. Cycle
48 continued it on the attunement cluster — found and fixed B-054 (the codex
still told players the run ENDS where the King falls, stale since B-037 turned
his fall into the promotion, and never mentioned the promotion at all) and
B-055 (the Rending Flurry cooldown overlay scaled against the class table's
0.38 instead of the variant's true 0.24, popping the sweep in at 63%), gate
3/3 PASS again. Cycle 49 continued it on the bestiary/codex mark-path cluster
— the audit came back CLEAN (every champion/warden mark path, the burn-kill
attribution, the codex keys/counters and the hint system verified against the
live tables) and fixed two honesty warts: B-056 (the promotion moment never
taught the tier it handed over — the toast now carries the TIERS multipliers)
and B-057 (a stale rune-rate entry in KNOWN_ISSUES), gate 3/3 PASS with 2
organic promotions. Cycle 50 continued it on the minion+boss-focus cluster —
the focus/de-aggro/leash layer audited clean and B-058 found and fixed (every
NG+ promotion silently healed the choir — the healthiest members topped off
to full; the rebirth retune now preserves wounds by fraction), gate 3/3 PASS
with 2 organic promotions. Cycle 51 continued it on the ledger+chronicle
cluster — B-059 found and fixed (the hall of fame had been DEAD since B-037:
the Swiftest King card's only feeder was a victory record, and the promotion
replaced the victory — the promotion now folds a feat record into the hall,
and the depth-10 moment surfaces even when the run dies shallow later),
B-060 (the ledger records NG+ clears + a chronicle ×N-kings chip) and B-061
(the balance report's average time no longer inflates minutes — "2m60s"/
"2m30s" became possible), gate 3/3 PASS with 2 organic promotions exercising
the feat path. Cycle 52 continued it on the render+performance cluster —
B-062 found and fixed (the frame-time governor burned its most valuable
steps on no-ops on dpr-1.5 devices — Windows 150% scaling — logging false
"stepped down" lines while the scale never moved; it now steps against the
EFFECTIVE scale, one step per real notch, honest logs) and B-063 (off-screen
light-hole culling) was implemented + pixel-verified but measured
timing-neutral under position-controlled A/B at DPR=1 and 2× — reverted per
cycle 17's data discipline, parked as a blocked candidate with the proof
preserved, gate 3/3 PASS with 2 organic promotions. Cycle 53 continued it on
the classes+skills+variants cluster (cycle 52's named candidate) — found and
fixed B-064 (the bolt family dropped its crit flag: the ×1.8 always landed
in the damage but crits never READ — no crit sfx, no fat blood burst, no gold
pop; every sibling cast set the flag right) and B-065 (Ember Shroud's
retaliation skipped the plate-shattering hit B-019 promised — the check ran
after the absorb block zeroed armorT), the cluster's table integrity /
cooldown + minion lifecycles / tap-cast helpers / attunement guards audited
clean, gate 3/3 PASS with 2 organic promotions (the first C-run stall-warn
recurrence investigated pre-existing + unrelated per the repro-or-don't-touch
standard; clean rerun). Cycle 54 continued it on the loot-drop cluster (cycle
53's named candidate) — found and fixed B-066 (the potion-belt refusal toast
spammed EVERY FRAME while the player stood on a full-belt potion — 90 toasts
/ 1.5 sim-seconds, DOM churn + a torrent that buried every other toast, worst
at the NG+ rebirth entry where the hoard re-drops potions at the player's
feet; now a 2 s per-potion rate cap, refusal semantics untouched, belt-cap
constant unified on SHOP_POTION_CAP), the cluster's tables / rolls / naming /
RNG hygiene / rates / pickup conventions / identify-socket-salvage guards /
hoard ordering audited clean, gate 3/3 PASS with 3 organic NG+ promotions
(Normal→Torment→Hell→Crown 1) and no stall-warn recurrence. Cycle 55
continued it on the monster-spawn + champion cluster (cycle 54's named
candidate) — found and fixed B-067 (the hover ellipse pointed at the WRONG
monster: `monsterAt`'s `d2 < bd + rr` added a linear radius to a squared
distance, letting a farther/bigger monster steal the hover from a closer one
— order-dependent; clicks were never affected, the indicator lied), the
cluster's spawn composition / champion roll / affix lifecycle / aura gating /
pack-alert / RNG hygiene audited clean — and the standing gate's sweep C
reproduced the cleared-floor stall warn for the THIRD time (cycles 51, 53,
55), firing KNOWN_ISSUES' recorded rule: the parked lever APPLIED as B-068
(the loot branch's pickup order gated on pack-not-full — zero coverage loss
by construction, full-pack pickup orders are always refused), gate C re-ran
clean (27 descents, depth 10, 2 organic promotions, no stall warn), gate
3/3 PASS. Cycle 56 continued it on the dungeon-generation cluster (cycle
55's named candidate) — the generator itself audited for the first time
(placement, connectivity, entry/stairs/arena semantics, frames, torches,
fog, collision, RNG hygiene — all clean except the frame scan) and found
and fixed B-069: 3,870 of 102,649 frames across 3,000 audited floors stood
freestanding in open floor (1,011 with no wall block anywhere in the
8-neighbourhood + 2,859 with only diagonal wall blocks — the posts touch
nothing); the frame scan now requires an orthogonal wall neighbour, the
cycle-20 row look is preserved (3/3 grounded rows kept), the arena skip
stays, seeds untouched (the scan consumes no RNG); live vision + pixel A/B
(the central band cleans, the kept frames render identically to HEAD —
0.059% = dust), gate 3/3 PASS with 3 organic NG+ promotions. Cycle 57
continued it on the audio cluster (cycle 56's named candidate) — the sfx
graph's first review (voice coverage, init coverage, mute semantics, timer
lifecycles, combat-bed throttle, zone mapping, boss routing, RNG hygiene) —
and found and fixed B-070a (every boss kill stacked the generic death
collapse under onBossDeath's signature bossDie — B-010's own recorded
judgment said bosses "already own bossDie"; the fallback doubled up WITH the
signature voice; the generic HURT voice stays), B-070b (the mute indicator
followed the button but not the M key — UI.syncMute now serves the button
handler and both M paths from the engine's muted getter) and B-071 (a
multi-level XP grant stacked one level-up arpeggio + banner PER level — the
Whisperer's 260 xp at level 1 crosses two thresholds; now one arpeggio +
one banner per grant showing the FINAL level, unlock toasts still per
level), gate 3/3 PASS with 2 organic NG+ promotions and no stall warn;
B-072 (mute persistence) + B-073 (mid-run context-resume) parked as
candidates with the levers written down. Cycle 58 continued it on the
player stats+defense cluster (cycle 57's named candidate) — recalcStats /
hurtPlayer / armor / lifesteal / the inventory mutation paths — and found
and fixed B-074 (the frost aura's 55% slow lived in only ONE of the two
player-movement consumers: the drag-steer branch — mouse B-041 AND touch
B-013 — moved at FULL speed inside the ring; the slow rule is now a single
`playerSpeed()` helper both read) and B-075 (the death screen froze
`invulnT`/`hitFlash` — every hit-death booted the NEXT run with up to 0.5 s
of spawn invulnerability, and descending mid-i-frame carried the frames onto
the new floor; both reset paths now clear them), the cluster's recalcStats
arithmetic / hurtPlayer ordering / potion + lifesteal conventions /
inventory mutation paths / walk-over pickup / timer lifecycles audited clean
(recorded so the cluster is not re-reviewed), gate 3/3 PASS with 2 organic
NG+ promotions and no stall warn; B-076 (drop-scatter solid-tile edge)
recorded as a watch item. Cycle 59 continued it on the map + fog-of-war
cluster (cycle 58's named candidate) — updateExplored's disk marking, the
per-depth fresh explored memory, every marker gate (sealed stair, idle
warden, shrine, entry), the mapOpen lifecycle and the B-008/B-051 input
interactions all audited clean (recorded so the cluster is not re-reviewed)
— and found and fixed B-077: drawMapTerrain's leading `!e[i] continue`
guard ran BEFORE the VOID branch's wallVisible check, making it dead code —
walls beside explored floor (unexplored themselves, revealed by an explored
orthogonal neighbour) never drew on the minimap or automap, while the main
3D view applied the same rule correctly (the B-074/B-049 divergence class);
each tile class now carries its own visibility test, the floor-memory rule
unchanged; live pixel A/B (deployed HEAD [0,0,0,0] → WT [36,29,46,255]),
gate 3/3 PASS with 2 organic NG+ promotions; ground loot staying ungated
by fog recorded as a deliberate judgment (Duskshot's 8-tile bow range
exceeds the 6.5-tile fog — a gate would vanish mid-fight drops).

## Done (this file's history)

- **B-130 + B-131 (cycle 96): the codex/chronicle cluster's companion practice — the stale "six fixed fates" prose meets its nine-uniques table, and the ledger's dead wins counter retires.** The audit swept every codex claim against the live tables (the cluster the cycle-49/75 audits touched, never re-swept after B-098/B-037-era changes) and found two warts of the project's own recorded classes. **B-130** (js/codex.js): B-098 (cycle 71) added three elemental chase uniques — the UNIQUES table holds nine — while the section's prose still read "Six fixed fates — one for every kind of greed", directly beneath the section header's own live "0 / 9" counter (the B-054/B-121 stale-prose class, violating the codex header's own promise that every number renders from the live tables). Fix: the count AND the slot multiplicity derive from the table ("9 fixed fates across 6 kinds of greed — some kinds wear up to 2 names"), so a future unique needs no codex edit. **B-131** (js/telemetry.js + js/chronicle.js + js/ui.js): the chronicle summary's "N kings felled" and the menu ledger line's "N wins" both counted `outcome === "victory"` records — a feeder B-037 made unreachable (promotions replaced the victory), so the counters could never move again: the B-059 dead-feeder class on the two player-facing read sites B-059 missed (B-059 fixed the HOF Swiftest King card; these were overlooked). A player who felled two kings via promotion and died saw "0 kings felled" / "0 wins", contradicting the per-row ×N-kings chip (B-060) riding the SAME records. Fix: `ledgerKings(log)` — one rule, Σ `clears` (B-060) + one per LEGACY victory record (pre-B-037 era; the terms never double-count) — riding telemetryReport's return as an additive `kings` field, consumed by BOTH read sites; the console digest's `wins` text stays (recorded judgment — the developer-facing balance instrument keeps its coherent concept). Verified: HEAD-reproduced with a synthetic mixed-era ledger (menu "1 win" + chronicle "1 king felled" — the three promotion kings invisible; codex "Six fixed fates" under "0 / 9"); WT flip exact — "4 kings felled" on both sites, 5/5 ledgerKings unit probes vs hand computation (empty 0 / legacy-victory 1 / clears-only 3 / mixed 4 / no-clears era 0), all nine unique rows render, the chronicle's legacy "👑 The King falls" end-column branch PRESERVED (era-honesty); normal-page regression green (empty states honest; a REAL run → real death → Rise Again → the real record reads "1 run · 0 kings felled" — the honest depth-1 read; codex pause-path + B-028 back contract); node --check 18/18; gate sequence 4/4 PASS (A 28.8k 0 errors crowns 3/3 pv/g/sv 1/1/3; B 14.4k daily tier normal pv/g/sv 1/1/1; C 108k depth 10 1 organic promotion pv/g/sv 5/5/6 resDrops 4/maxRes 30 sockets 8; death sweep 14 forced deaths 0 errors — every logRunEnd write rode the modified report clean); the cycle-95 cache-disabled methodology note proved load-bearing AGAIN (the first reload served the old telemetry.js — caught by the `typeof ledgerKings` symbol check before any behavior read). The cluster audit is recorded complete (every remaining claim verified — see DEVELOPMENT_LOG cycle 96) so it is not re-reviewed. See DEVELOPMENT_LOG cycle 96.

- **B-129 (cycle 95): the ledger's tamper guard completes at the field level — a corrupt record shape can no longer poison the balance report.** B-109 (cycle 79) dropped non-object ELEMENTS from the ledger, sealing the boot-brick path; the cycle-95 companion practice on the telemetry cluster found the rule's last hiding place — a record that PASSES the object check but lacks the run shape (`{}`, string depths, null kills) sailed through and poisoned the READ path exactly the way B-109's written rule forbids: NaN through the whole report ("avg depth NaN", "NaNmNaNs", "undefined 1r/0w", "depth of death: NaN:undefined"), a garbage chronicle row ("undefined NaN" date, undefined cells), and the poison PERSISTED until the record rolled out of the 60-run window. HEAD-reproduced live with the exact signatures before any fix. Fix: `runRecord(r)` — the record-shape predicate — rides loadRunLog's filter, the one funnel report/chronicle/backfill/logRunEnd all share. The required field set is the MINIMUM that guarantees no poison (the six fields the arithmetic consumes + ts + killerBase) and is safe by construction: verified against the B-011 FIRST record shape via git — every record the game ever wrote carries all of them — with the subtle case handled: killerBase is null ONLY for victory records (describeCause's victory path), so the check permits null-or-string (probe-proven: a victory record with null killerBase survives). Drop-not-coerce = the B-109 convention: the next write self-heals the store (7 raw entries → one logRunEnd → 2 shaped, proven). Verified: 13-probe battery (aggregation exact against hand computation on mixed-era ledgers — the B-117 era gate holds: attrition rides the 3 recorded runs of a 5-record ledger; HOF tie-breaks + promotion feat; rolling window; chronicle; backfill; menu line), the flip ({} dropped / field-type poison dropped / mixed → n=1 / self-heal / victory survives), and an A/B regression — every legitimate-path output byte-identical pre/post fix (the diff is confined to the filter); node --check 18/18; normal-page regression green; gate sequence 4/4 PASS (the death sweep per the B-111 rule — ledger path touched: 14 forced deaths through the real funnel, 0 errors, every logRunEnd write rode the new filter). The HOF store gets no shape guard this cycle — recorded as a KNOWN_ISSUES low (adversarial-only, chronicle-screen-only, no crash, lever recorded), not chased. See DEVELOPMENT_LOG cycle 95.

- **B-128 (cycle 94): the resDrops gate counter learns the peddler — the
  cycle-93 handoff closed; the res-path counter now covers EVERY door gear
  can enter the pack through.** The counter wrapped pickupGroundItem only,
  while gambleOnce pushes its prize straight into P.inv (ui.js) — resist
  gear WON at the Odds Peddler never counted, and a gate C whose only
  resist stack was gamble-sourced reported resDrops 0 with maxRes > 0
  (cycle 93's first gate C hit exactly that: 4 gambles, maxRes 16, resDrops
  0 — an investigation cycle bought by a blind counter). Fix: a count-only
  wrap of gambleOnce joins the B-100 wraps in js/soak.js — after a real
  gamble (gold charged AND the pack grew) the pushed piece counts when it
  carries a resist affix; refusals leave no trace; the original rides
  orig/restoreOverrides like every sibling. The funnel set is complete by
  construction: the shrine sells consumables only (SHOP_STOCK), everything
  else rides the ground -> pickup path — ground pickup + gamble is the
  whole set, so resDrops is end-to-end honest for every gear-into-pack
  door. No criterion changed (resDrops > 0 stays gate C's requirement —
  stricter in honesty, not looser). Verified: node --check 18/18;
  deterministic probe battery 7/7 (resist +1, plain +0, broke +0, pack-full
  +0, frost +1, shock +1, restore clean — synchronous before/after deltas,
  the bot cannot interleave); methodology note recorded (a FINISHED soak
  page looks healthy to report() but has restored its overrides — probes
  must check active first; the first battery ran against one by accident
  and reproduced the pre-fix behavior); gate sequence 3/3 PASS on the stock
  baseline (A 28.8k steps 0 errors crowns 3/3 3 organic deaths pv 1/g 0/sv
  3; B 14.4k daily tier normal pv/g/sv 1/1/1 sockets 1/1 — its one gamble
  won a no-resist piece and resDrops 0 is the CORRECT read; C 108k steps
  depth 10 2 organic promotions pv/g/sv 5/5/6 gambles 5 resDrops 4/maxRes
  58 sockets 7/7 storageRestored true); normal-page regression green
  (Soak undefined, real-button start, 0 errors, vision-clean). See
  DEVELOPMENT_LOG cycle 94.

- **B-126 (cycle 93): the attuned-variant tooltip learns the price — the display rule resolves EXACTLY
  like the charge rule.** The badge-variant title read the variant entry alone (no skill fallback) while
  every cast gate charges through skillMana(sk, v) (variant-wins, skill-fallback): all twelve Bone Choir +
  Duskshot variants rendered NO cost text while charging the skill's base mana (Grave Bulwark behind a
  silent 12-mana tooltip), and the attuned Bone Armor forms dropped the enforced "for 8 s" too. The ember
  half was preserved by B-121's explicit variant mana fields — the asymmetry was the B-121 class in its
  last hiding place, live on the deployed build (HEAD-reproduced). Fix: skillCostText(sk, v) goes through
  skillMana, skillDurationText(sk, v) mirrors skillCd's shape, the badge-variant site passes (sk, v) —
  displayed cost === charged cost for every skill+variant pair by construction; base sites byte-identical
  (single-arg calls fall through to the skill's field). Verified: 144/144 node A/B probes (charge surface
  untouched, diff confined to two helpers + one ui.js line, 8 variants unchanged / 14 flipped exact,
  display===charge invariant 33/33 pairs); live — HEAD repro on the deployed site + WT flip across 33
  titles + real-cast cross-checks (Pyre 22=*** Grave Bulwark 12=*** Galestorm 10=10) + menu card
  re-derived; gate 3/3 PASS (C rerun after the first C's resDrops-0 supply variance was investigated —
  the gamble-funnel counter nuance recorded in the protocol). The companion practice's second half
  verified all 22 variant effect-number claims against the cast sites (no live lie; 4 approximations
  recorded; the latent class logged as B-127, watch). See DEVELOPMENT_LOG cycle 93.


- **B-123 (cycle 90): the bone armor's duration becomes single-source — the
  last hand-written table-adjacent number retires.** The cycle-89 audit's
  recorded watch item, closed via its own recorded lever ("a `duration` field
  on the skill table + a sibling of skillCostText"). The class table carries
  `duration: 8` on the Bone Armor entry; `skillDurationText(sk)` (js/classes.js,
  the skillCostText sibling) renders it at all three desc sites; ARMOR_DURATION
  (js/summons.js) is deleted and castBoneArmor reads `sk.duration` — the same
  table-trust the B-112 gate gives `sk.unlock` and the B-121 cost gate gives
  `sk.mana`. The generated phrase is byte-identical to the legacy inline text
  (44/44 title renders A/B-proven; normalized-table deep-equality; the cast
  equivalence proven by running castBoneArmor for real on both HEAD and WT —
  armorT 8 / absorb 45 + 72 with the ossuary variant / mp −20 identical). The
  balance pass's armor-duration lever is now a one-place edit, joining B-121's
  mana costs and B-122's XP base. Found-and-recorded alongside (not chased,
  bounded scope): B-124 — the cd surface is the same divergence class (the
  table's cd is the sweep denominator for the eight non-melee skills while the
  cast sites set literals; all eight pairs match today; B-055 is the historical
  proof the class bites). Verified: node --check 18/18; 20/20 A/B probes; live
  byte-exact menu card + badge title, real-button cast exact deltas, refusal
  paths clean, 0 errors; gate sequence 3/3 PASS (C: 108k steps, depth 10, 2
  organic promotions, sockets 6/6). See DEVELOPMENT_LOG cycle 90.
- **B-119 (cycle 87): the pack-open hint follows the pointer — the last "(I)"
  phantom instructions retire, closing the B-091 class for real.** The
  cycle-87 sweep of EVERY user-facing instruction string found the two
  survivors of the class: the rune hint (first rune pickup) and the unid hint
  (FIRST unid pickup — the game's most common hint) both taught "open your
  pack (I)" — a keyboard-only parenthetical on devices with no keyboard.
  Cycle 86's B-118 fixed the persistent drop line but its "last
  phantom-instruction wart of the B-091 class" claim was one step optimistic.
  Fix: one shared rule — `packOpenHint()` (js/world.js) — "(I)" on fine
  pointers, "(BAG)" on pointer:coarse (the sysbox button's own label), serving
  both sites; the fine-pointer text is byte-identical to the legacy strings
  (the B-055/B-112 divergence-prevention pattern). Judgment recorded: the
  pause screen's key legend KEEPS its kbd lines — it is a reference screen
  that also carries the touch line, not an instruction; the B-091/B-118/B-119
  rule is about instructions a device cannot execute. Verified: live — both
  real funnels (rune walk-over via updateGround, unid via pickupGroundItem)
  read "(I)" under fine pointer, "(BAG)" under CDP touch emulation
  (pointer:coarse), and byte-exact on restore; the B-118 drop segment
  regressed green; node --check 18/18; gate A 28.8k steps 0 errors 0 warns
  (crowns 3/3, pv/sv 1/3, elemHitsTaken 95, storageRestored true — the 3
  organic deaths rode logRunEnd's B-117 new-field path clean). Harness note:
  `Emulation.setEmulatedMedia`'s pointer feature is a no-op for matchMedia in
  this browser build — `Emulation.setTouchEmulationEnabled` is the working
  pointer:coarse lever. See DEVELOPMENT_LOG cycle 87 (incl. the B-117
  attrition-funnel audit: exhaustive — two damage sites, three potion paths,
  nothing uncounted).
- **B-117 + B-118 (cycle 86): the ledger learns attrition — the v1.0 balance
  pillar's instrument gains its accumulation side, and the pack's drop hint
  follows the pointer.** B-117: eight run-scoped fields on P (potsDrunkHp/Mp,
  potsFoundHp/Mp, potsBoughtHp/Mp, dmgTaken, mpFloorPct) instrumented at every
  funnel — drinkPotion (the only drain site), updateGround's walk-over pickup
  (found), buyShopItem (bought — the shrine's gold→potion conversion counted
  SEPARATELY from the drop supply, because cycle 85's C2 measured exactly that
  compensation path dying at the vendor gap), hurtPlayer's thru branch AND
  updatePlayer's burn tick (the two sites of "life actually lost" — burns
  bypass hurtPlayer), and the mana-floor sample on the regen line. newRun
  resets every field (the clean-slate contract); logRunEnd records them;
  telemetryReport's attrition line is gated on field-presence (a pre-B-117
  ledger must not read as "0 damage taken" — the B-109 convention extended) and
  its averages ride the recorded runs only. B-118: the inventory hint's drop
  segment reads "Right-click: drop" on fine pointers and "Hold: drop" on
  pointer:coarse (the B-091 phantom-instruction class; B-113's one-shot hint
  spends after one run — the persistent line keeps teaching the gesture that
  works). Verified: 9-probe live battery exact (increments, refusals, gold
  math, blow/burn deltas, mana floor, death record, Rise Again reset, mixed +
  legacy-only ledger gating, chronicle clean), node --check 18/18, gate A
  28.8k steps 0 errors 0 warns. See DEVELOPMENT_LOG cycle 86.
- **B-111 (cycle 81): the standing gate walks into death — the run-terminator
  lifecycle swept at scale (harness-only, zero game code).** The most
  repeated lifecycle in a roguelike had never been gate-covered: the bot
  survived every 30-min gate (recorded since cycle 40 — survival is NOT
  balance evidence), cycle 79's death-path verification was a one-off manual
  probe, and organic deaths are stochastic (gate A sometimes, gate C never).
  Fix: the `die=1` knob — after DIE_AFTER_S (30 sim-s) of play, the harness
  kills the player through the REAL `hurtPlayer` funnel (invuln cleared, the
  nearest living monster attributed as the killer; none alive walks the
  src-null path), once per run (`diedThisRun` latch) — the death overlay,
  the ledger write (`logRunEnd`), the best-record writes (`storeSet`), the
  B-085 fade-cancel and Rise Again then run for real, every run, for the
  whole sweep. `deaths` joins the report, counted at the `showDeath`
  overlay — every death the sweep goes through, organic or forced (proven:
  gate A's 2 organic deaths counted). Pairs with `promote=N`: the forced
  promotion re-applies after every Rise Again, so `die=1&promote=1` walks
  the full promotion ladder ACROSS deaths — the intersection no gate had
  ever covered. Verified: death sweep (8 sim-min) 28.8k steps / 0 errors /
  15 deaths / every run runTimeS exactly 30 / real killer attributions
  (Husk, Cinder Imp) / class rotation 5/5/4 / tier ladder Torment→Hell→
  Crown-reforge (maxCrowns 1, maxClears 1) / storageRestored true / zero
  stall warns; gates A (0 errors, maxCrowns 3, deaths 2 organic), B (0
  errors, boots tier normal — B-102 isolation intact) and C (108k steps, 0
  errors, depth 10, 2 organic promotions, pv/g/sv 5/4/6, sockets 9/9) all
  green — 4/4 for the sequence; normal page healthy before AND after (Soak
  undefined, 0 errors, screenshot vision-clean); `node --check` 18/18. The
  gate protocol gains the death sweep: run it alongside the sequence when a
  cycle touches death/ledger/run-lifecycle paths. See DEVELOPMENT_LOG
  cycle 81.
- **B-108 + B-109 (cycle 79): the persistence/storage cluster's first full
  review — a blocked store and a tampered ledger could each brick the boot.**
  Every localStorage read/write site in js/ + index.html was enumerated and
  the failure modes tested live. B-108: the codebase's own written rule
  ("a corrupt or blocked store falls back to empty and never breaks a run" —
  bestiary.js's header, honored by the ledger/hof/bestiary/audio stores) was
  violated at the boot path (`storeNum`, the tier/classId IIFEs,
  `tierUnlocked`) and every run-lifecycle write (`newRun`'s class+runs,
  `onPlayerDeath`/`onVictory`'s best*+kings, `promoteDifficulty`'s
  tier/kings/bestDepth, `selectClass`/`selectTier`): in an environment where
  storage access throws, the GAME literal died at module-eval — a dead page
  with no menu and no diagnostics (HEAD-reproduced on the deployed site:
  Uncaught SecurityError, GAME ReferenceError, canvas frozen at its 300px
  default), and a mid-run setItem throw (quota) would break newRun/death/
  promotion the same way. Fix: `storeGet`/`storeSet` (core.js — the first
  script, available to every module) as the ONE rule; every unguarded site
  converted, and the five existing bespoke guards (audio's mute read/write,
  the telemetry/chronicle/bestiary loads + writes) folded into it too —
  semantically identical, but one rule in one place is the codebase's
  recurring lesson (B-074/B-077/B-079/B-104/B-107). soak.js's snapshot loop
  stays the sole direct user (harness-only, ?soak-gated, key-enumeration
  access pattern — recorded judgment). B-109: `loadRunLog`'s Array.isArray
  check let tampered/corrupt ledger ELEMENTS through — one `null` record
  made telemetryReport throw inside UI.init (updateBest runs there),
  aborting the boot before showScreen/rAF (HEAD-reproduced: Uncaught
  TypeError "Cannot read properties of null (reading 'outcome')"). Fix: the
  B-029 tamper-guard rule extended to the ledger — non-object elements
  dropped in the one funnel every consumer shares (report/chronicle/
  backfill/logRunEnd); the next write self-heals the store. Verified: both
  warts HEAD-reproduced with exact signatures before any fix; WT flips —
  blocked storage boots clean (normal/ember/0-0-0-0) AND a full run plays
  under it (state playing, depth 1, loop advancing; writes degrade to
  session-only); `[null]` ledger boots + the chronicle renders honestly;
  mixed [valid, null, "junk", 42, valid] → n=2 with the report exact (avg
  depth 8.5, daily chip, top-killer histogram) — the filter is selective,
  valid records ride untouched; death-path end-to-end (death screen,
  bestDepth/runs writes, ledger "the dark" attribution, hall of fame folded,
  Rise Again clean); real-CDP M-key round-trips (engine + persisted + button
  class flip together — the B-070/B-072 path through storeSet); node --check
  18/18; gate C (default 30-min, stock baseline): 108k steps, 0 errors, 18
  descents, depth 10, 2 organic NG+ promotions (torment @895 s, hell
  @1,793 s), storageRestored true, audio ok, every criterion green (pv/g/sv
  4/4/4, gambles 4, elemHitsTaken 211 / elemDealt 395 / resDrops 2 / maxRes
  69, gearPicks 5 / identifies 4 / sockets 1 (100%) / equips 22, buys 9 /
  salvages 2). No balance change, no gameplay-logic delta, no RNG consumed.
  See DEVELOPMENT_LOG cycle 79.

- **B-106 (cycle 76): the standing gate measures the inventory/shop
  management funnels — and the bot's rune supply was DEAD.** The cycle-72
  dead-branch discipline ("the branch the backlog text assumed was alive
  never completed — measure it") applied to the loot-management half of the
  bot: the six manageInventory/manageShop funnels (identifyItem /
  socketRuneOnItem / equipFromInv / dropFromInv / buyShopItem /
  salvageShopItem) had run since cycle 40 with ZERO gate counters. The
  measurement (6-min promote=3 sweep): maxRunesHeld 0 across the whole
  sweep — runes drop at 4%/kill but walk-over fuel pickup is INCIDENTAL
  (0.45-tile dist² radius; the bot paths to monsters, stairs and gear,
  never to fuel) — so socketTries 0 and the rune-attunement loop (B-009
  variants, B-019 choir variants, B-055's cd overlay) had no soak coverage
  at all; the gear economy was starved beside it (the descend branch's
  1.0 s cadence beat the 1.2 s loot branch every race: 2 identifies, 1
  equip, 0 drops in six minutes). Fix (js/soak.js ONLY — zero game code):
  (1) count-only wraps of all six funnels — tries + honest successes
  (identify: the scroll actually spent; socket: the true return;
  equip/drop: the item actually left the pack; buy/salvage: the true
  returns) + gearPicks + per-step fuel samples (maxRunesHeld /
  maxScrollsHeld separate a supply gap from a demand gap); (2) an ERRAND
  branch — on cleared floors the bot deliberately walks to the nearest
  rune/scroll within 12 tiles (the NPC-branch contract: cleared-gated,
  hold-parked via holdFor, one per floor per run via npcSeen, arrival-
  released when the fuel leaves the ground); (3) a 10 s cleared-floor LOOT
  WINDOW — descend waits, loot owns the floor; (4) the window-gated loot
  branch — after the window closes no gear order can overwrite the stair
  path (the v=2 stall-warn mechanism: a SUCCESSFUL gear pickup — unlike
  B-068's refused ones — still overwrote the stair path every 1.2 s, so a
  gear-rich cleared floor deferred the descent indefinitely; the watchdog
  caught it once). The cleared-floor sequence is now bounded end to end:
  loot window -> errand -> NPC -> descend. Sequencing lessons recorded
  (v=3): an errand fired inside the window ate it whole (the hold parks
  the loot branch) — errands now fire AFTER the window. Gate C flipped the
  chain: gearPicks 12 / identifies 10 / sockets 11 (100%) / equips 54 /
  buys 14 / maxRunesHeld 15 / maxScrollsHeld 35, 2 organic NG+ promotions,
  pv 5 / g 5 / sv 6, gate 3/3 PASS. Recorded: drops/declutter still never
  fires in the gate (54 equips keep the pack under the 23-item threshold —
  healthy play, and B-084 has its own 720-drop battery); the B-102
  baseline nuance (isolation restores the start snapshot but cannot reset
  a non-stock baseline — the sequence-start key clear is reinstated as the
  stock-Normal step). See DEVELOPMENT_LOG cycle 76.

- **B-103 + B-104 + B-105 (cycle 75): the elements cluster's companion
  review — the newest system the closed review queue never covered.**
  B-098 (cycle 71) was the biggest cross-cutting change since the codex
  existed; the companion practice traced every damage path and every UI
  consumer end-to-end and found three warts. **B-103 (js/bosses.js):**
  the whisper nova — the frost warden's signature attack, the game's
  highest-damage AoE — was the ONE monster damage path carrying no
  element (`elem`/`ef`/`owner` all missing: HEAD-reproduced, 14/14 orbs):
  frost resist (the designed counter) did nothing against it, the number
  read red/physical on a frost boss, and a nova death attributed to nobody
  (B-011's ledger contract broken for the boss). Fix: the orbs carry
  `owner/elem/ef` from a new `wardenFrac()` (floor 0.35 + tier/Clock lean)
  — the ONE warden-element rule, now read by BOTH the melee grasp and the
  nova (the melee site's inline expression replaced). The rider still
  splits, never adds; live flip: orb hit at 75% resFrost takes exactly 7
  of 10 (the hand-computed split), cyan number, `lastHurtBy === boss`.
  **B-104 (js/world.js):** the melee and projectile number-tint chains
  disagreed — melee tinted fire ONLY (frost/shock gear read PLAIN WHITE on
  swings, the most-used attack path) while projectiles tinted frost-first.
  Fix: one `hitTint()` rule (crit king > frost > shock > fire > identity
  color) read by both sites; the projectile site is a proven pure refactor
  (bolt/arrow reads HEAD-identical without gear), the melee site gains the
  missing tints + Sear's unconditional ignite now reads orange (one fire
  flag feeds burn and tint). 6/6 melee cases + 6/6 unit cases + 5/5
  projectile cases exact. **B-105 (js/codex.js, prose-only):** the codex —
  the reference that "never drifts from the game" — said NOTHING about the
  element system (B-054's lesson): new "The Elements" section (tier
  fractions from TIERS, bearers from MTYPES + BOSS_DEFS, colors from the
  aura table — data-driven wherever a table exists), covering the split
  mechanic, the 75% cap, the warden floor, the number-tint lesson and the
  Cinder Imp chip; the fire/storm aura texts gained their resist lines.
  The peddler cluster got a spot-check alongside — clean, no re-review
  warranted. Judgments recorded: arrow + fire gear reads silver (watch
  item — needs a new projectile flag for a cosmetic edge); the burn DoT's
  resist softening at application is correct; defRed-on-elem-part is
  intended (cycle 71's verified numbers bake it in); the unique bonus
  affix's unfiltered pick is safe by arithmetic. Standing gate 3/3 PASS
  (A: crowns 3, elemHitsTaken 113; B: pv/g/sv 1/1/1, normal tier boot;
  C: 108k steps, depth 10, 2 organic promotions, pv/g/sv 6/6/6,
  elemHitsTaken 187 / resDrops 12 / maxRes 52 — the rise in
  elemHitsTaken is partly the nova orbs now counting, expected). See
  DEVELOPMENT_LOG cycle 75.
- **B-101 (cycle 74): the depth transition closes any NPC panel that
  opened during its window.** The cycle-72 recorded race, via the
  recorded "loadDepth closes any NPC panel" lever: `openShop`/`openGamble`
  only guard `state === "playing"` and the fade block runs in any state
  (the B-085 window), so a click inside the 0.385 s fade-out — or a
  soak-bot NPC order in the same window — let `loadDepth(depth+1)` fire
  with the panel open: it rode onto the new floor and read against the new
  depth's context (the gamble cost line is depth-priced — a stale-price
  surface too). Live pre-fix repro on the pre-fix build: both race variants
  persisted (`state: "shop"` / `"gamble"` at the new depth, panels
  visible). Fix: the top of `loadDepth` closes whichever NPC state is open
  through its own close funnel (state-guarded — the other call is a no-op;
  the uiClick sits under the stairs sfx, judgment recorded). Post-fix flip
  on both variants (`state: "playing"`, panels hidden); normal open/close
  + I-key regressions green; gate C's pv 6 / g 5 / sv 6 prove the bot's
  visits are unaffected (the count rides the step after openShop, long
  before the fade completes). See DEVELOPMENT_LOG cycle 74.
- **B-102 (cycle 74): per-run storage isolation for the standing gate.**
  The cycle-73 recorded finding, via the recorded harness lever: the game's
  persistent surface (every `emberfall.*` key — tier, unlocks, records,
  class, mute, bestiary, chronicle, ledger) survives page loads by design,
  so sequential gates in one browser profile contaminated each other (a
  promote gate left the harder tier selected for the next). The harness
  now snapshots every `emberfall.*` key at `Soak.start` (before the first
  newRun) and restores it at finish (run-added keys dropped, changed/
  removed keys put back; non-emberfall keys never touched; failures
  non-fatal, reported as `storageRestored`). Verified: a promote=2 soak
  wrote tier/unlocks live mid-run and the post-run surface matched the
  baseline EXACTLY; the sequential gate sequence then showed the flip in
  the gates themselves (gate B: tier normal, post-gate storage clean after
  each of A/B/C). Recorded nuance: `UI.init` re-writes `emberfall.class`
  at every page load (the menu-card sync, pre-snapshot), so class is part
  of the pre-run surface and restores to its boot value — correct
  isolation semantics, not a leak. See DEVELOPMENT_LOG cycle 74.
- **B-100 (cycle 73): elemental coverage for the standing gate.** The
  cycle-71 + cycle-72 logs' named next task ("soak should verify a
  resist drop + a torment-tier elemental hit ... folds naturally into
  the next gate touch"). js/soak.js (harness-only, `?soak`-gated): four
  new report counters — `elemHitsTaken` (wrap of hurtPlayer, the single
  player-damage funnel: calls with elem && elemFrac > 0), `elemDealt`
  (wrap of damageMonster: opts carrying fire/frost/shock), `resDrops`
  (wrap of pickupGroundItem: resist-affix items that actually LEFT the
  ground — the INV_MAX refusal leaves it there, so the count is honest
  end-to-end), and `maxRes` (a per-step P.stats.resFire/resFrost/
  resShock sample — the drop→pickup→identify→equip→recalcStats chain's
  end product). The wraps are count-only (every call passes through
  untouched; restoreOverrides restores all three; the normal page has
  no wraps — verified). PASS criteria: gate A requires elemHitsTaken >
  0; gate C requires elemHitsTaken + resDrops + maxRes all > 0; gate B
  reports the elem counters (a Normal-tier 4-min daily may legitimately
  see zero — imps are depth 5+); elemDealt is report-only everywhere
  (gear-dependent by design). Verified: node --check clean; normal-page
  smoke (Soak undefined, run starts, 0 errors, no wrap leak); quick
  soak 10.8k steps 0 errors with the counters firing; gate 3/3 PASS —
  A: 28.8k steps 0 errors crowns 3 pv1/sv2 elemHitsTaken 114; B: 14.4k
  steps 0 errors pv1/sv1; C (localStorage cleared first — stock Normal,
  early tier verified): 108k steps 0 errors, 26 descents, depth 10, 2
  organic NG+ promotions (the recorded non-stall info lines), pv 6 / g
  6 / sv 6, elemHitsTaken 184 / elemDealt 1218 / resDrops 11 / maxRes
  75 — the bot wore a 75%-capped resist stack: the user-requested
  stacking mechanic proven end-to-end, organically. Plus the cycle-72
  label-collision cleanup: the world.js steering-cancel comment's "B-099"
  relabeled to B-095. Recorded finding: the tier selection persists
  across page loads (`emberfall.tier` — by design) — sequential gates
  share the profile's storage (gate B inherited hell tier from gate A);
  a "defaults" run that must start stock Normal needs the keys cleared
  first (cycle 73's C did). See DEVELOPMENT_LOG cycle 73.

- **B-096 (cycle 72): the soak gate walks the NPCs — peddler + shrine
  visits complete end-to-end.** The backlog premise ("soak.js visits the
  shrine via shopWalk") measured FALSE: a wrapped-openShop probe logged 0
  calls across a 3-floor sweep — the branch fired but the descend branch's
  1 s stair path won every race, and the target branch killed walks on
  uncleared floors within 0.4 s; "shrine visits (buy + salvage)" had been
  an aspirational harness comment for the gate's whole existence. Fix
  (js/soak.js, harness-only): both NPC branches rebuilt — cleared-floor
  gated (no target-branch cancellation), `B.npcHold` parks the descend +
  loot branches while a walk is in flight (the measured overwriters),
  `holdFor(path)` scales the hold with the path (a fixed 15 s expired
  mid-walk on long/frost-slowed walks), `B.npcSeen` caps each NPC at ONE
  visit per floor per run (the first post-hold gate run camped a shrine
  17× + a 90 s stall warn — the 20 s re-fire pulled the bot back from the
  stair; promotions clear the cap so rebirth floors visit afresh), and a
  gamble branch mirrors the shop branch (count, gamble once when
  affordable, close). The missing loot-branch hold gate — the walk died on
  the first nearby item — was caught by the NEW counters on their first
  run. Report gains peddlerVisits/gambles/shrineVisits, which join the
  standing PASS criteria. Verified: placement probe 300/300 reachable
  peddler floors on depths 2/6; gate 3/3 PASS (promote=3&8min: 28.8k
  steps 0 errors crowns 3 pv1/g1/sv3; daily=1&4min: 14.4k 0 errors pv1/sv1;
  defaults 30min: 108k steps, 19 descents, depth 10, 1 organic NG+
  promotion, pv 4 / g 4 / sv 5, 0 errors); push-payload sanity soak (with
  the concurrent B-098 build) 0 errors; the companion steering-cancel
  hygiene line (drag-steer clears peddlerWalk — B-053's convention
  completed) shipped inside the concurrent session's 77de077 and verified
  live. See DEVELOPMENT_LOG cycle 72 (incl. the concurrent-session +
  B-099-label-collision note).

- **B-098 (cycle 71): elemental damage & resistances — USER REQUEST.**
  "introduce elemental damages and elemental resistances. stacking items with
  resistances should be a key mechanic of beating the harder dificulties."
  The triad FIRE/FROST/SHOCK joins physical (fire half-existed — fireMin/fireMax
  affixes, Emberheart, the Ashen Court set, the Ember Rune; frost/shock
  generalize it, resistances are new). Design backbone: the tier's elemental
  rider **SPLITS a monster's existing damage, never adds** — Normal stays
  byte-identical and resistance only ever REDUCES. Fractions: Normal 0 (Cinder
  Imps chip 25% fire to teach the mechanic early), Torment 45%, Hell 75%,
  +5%/Clock (cap 90%); wardens floor at 35% (the first boss teaches resistance),
  storm auras are 100% shock, ember rain fire ≥ 50%. Resist cap 75% (D2's
  ceiling). Stacking surfaces: 5 new affixes (resists 8-20% from depth 2;
  frost/shock damage 2-6 from depth 3), 3 elemental uniques (The Last Furnace,
  The Frozen Hour, Eye of the Tempest), 5 new runes (hearth/glacier/storm
  +12% resist; rime/spark damage), always-visible resist rows in the
  Attributes column, comparison-tooltip rows, and colored elemental damage
  numbers (orange/cyan/yellow) + hit sparks. Verified: 400-roll generation
  (~9% per new affix), cap math (80→75), hurtPlayer split (100 fire @75% frac
  → 44 at 75% resist / 100 at 0 / legacy path unchanged), rider fractions per
  tier, spawn elements, rune socketing, boss elements, UI surfaces, 0 errors.
  See DEVELOPMENT_LOG cycle 71.

- **B-097 (cycle 70): the belt-full refusal speaks once — USER REPORT.**
  "picking up an item with a full potion belt shows the message multiple
  times." B-066 had throttled the walk-over refusal to one toast per 2 s
  per potion — but that still re-spoke every 2 s while standing, and a
  pile of potions at the feet (the King's hoard re-drops them at the
  rebirth entry — the very case B-066's comment names) each spoke their
  own. Fix: a per-potion permanent `fullTold` mark (one message per
  potion, ever) + a global 3 s throttle (`GAME.beltFullToastT`, aged in
  updateGround) — standing = 1 toast, a pile = 1 toast, zero repeats
  while standing; `fullTold` gates only the MESSAGE, never the pickup
  (freeing a slot still lets the next walk-over take it). Verified:
  1 toast standing 1.5 s; +4 piled → still 1; pickup-after-free works
  (toasts held at 1); 4 told potions stood on 3.5 s → silence (old code:
  up to 8); fresh potion after quiet → exactly 1; 0 errors. See
  DEVELOPMENT_LOG cycle 70.

- **B-095 (cycle 69): The Odds Peddler — a gambling NPC — USER REQUEST.**
  "include a npc you can find that allows you to gamble items." A second
  wanderer (depths 2 & 6; the shrine keeps 1 & 4 — found, not fished for):
  hooded amethyst figure with coin-glint eyes, three spinning coins, own
  light, map marker + legend. Click contract mirrors the shrine (46px
  hit-test; act-at-once within 2.6 tiles, walk-to otherwise, cancelled by
  every competing order). The table: one GAMBLE button ((25 + depth*15) ×
  tier.gold), a pity meter (the 10th dry coin = guaranteed rare), and a
  recent-finds list (last six, rarity-colored). Identified reveal; NG+
  lootDepth scaling rides free. Frozen "gamble" state mirrors "shop" — and
  the handleGlobalKeys gate missed it (found mid-cycle: a leaked Esc walked
  into the next playing frame and pauseGame ate it — one-line gate fix,
  re-verified). Verified: placement, announcement, both open paths, gamble
  math, pity, guards, finds cap, all three close paths, shrine regression,
  0 errors. See DEVELOPMENT_LOG cycle 69.

- **B-094 (cycle 68): the boss bar stops riding the corner minimap on
  portrait phones.** B-088 (cycle 67) moved the boss bar to top:100px at
  ≤490px to clear the wrapped topbar rows, but the corner map's canvas
  panel kept its fixed py=96 — the bar's two-line worst case (measured
  y100–150 at 320px) landed on the panel (y96–244) during every boss
  encounter on phones; live pre-fix repro on the Whisperer floor at
  375×667 read "broken/muddy" (the two pillar-3 readability elements
  stacked). Found by the systematic minimap-geometry scan that also closed
  the recorded 812×375 right-edge artifact (non-reproducing: right edge
  798 of 812, DPR-independent geometry — see KNOWN_ISSUES Resolved). Fix:
  one static rule in `drawMapCorner` — `py = Render.W <= 490 ? 156 : 96` —
  keyed to the same breakpoint the CSS uses (exact at 490/491 both sides);
  156 clears the measured worst case by 6px; desktop py=96 byte-identical;
  no per-frame DOM reads, no HUD movement at the wake/death moments.
  Verified: draw-call capture probe across 7 viewports with the boss bar
  live (zero overlaps), corner map keeps drawing every frame in
  playing+inv at [213,156] (B-018 untouched), Tab/I/Esc/click-to-move
  regressions green, pre/post screenshots vision-flipped, 0 JS errors,
  gate 3/3 PASS (2 organic NG+ promotions, 108k steps, 0 errors). New
  watch item recorded beside it: the transient DEPTH banner (~2s) crosses
  the boss-bar band on phones while fading — pre-existing, not chased.
  See DEVELOPMENT_LOG cycle 68.
- **B-073 (cycle 66): mid-run AudioContext-resume recovery.** A suspended
  context had no recovery path — `resume()` ran only at init (the run-start
  clicks), so a mobile interruption (screen lock, phone call, app switch)
  left the run silent until the next run start. Fix: one-shot
  `installRecovery()` from `AudioEngine.init()` hooks `visibilitychange`
  (when not hidden) + `pointerdown` + `keydown` (passive, on `document` —
  real events bubble there), all calling the EXISTING self-guarding
  `resume()` (no-op unless `ctx.state === "suspended"`). Verified live on
  the real context (wrapped-constructor capture via
  `Page.addScriptToEvaluateOnNewDocument`): each hook flips suspended →
  running; the healthy-context control logs ZERO resume calls (no
  busy-resume). The OS-level interruption itself remains unsimulatable
  headless — the hook is the only place it can be addressed; a real-device
  report still closes the loop. See DEVELOPMENT_LOG cycle 66.
- **B-072 (cycle 66): mute-state persistence.** The mute flag was
  in-memory; every page load reset to "unmuted" against the player's choice
  (D2 stores audio settings). Fix: `emberfall.mute` read at module load +
  written by every `toggleMute` (both guarded — a storage failure degrades
  to session-only, never breaks the toggle); `ensure()` builds the master
  gain from the flag (a persisted mute is silent from the first note);
  `UI.init` calls `UI.syncMute()` so the button paints the persisted state
  on load (B-070's every-path rule extended to the load path). Verified
  live on all paths: menu button, in-run M (both directions), reload
  persistence both directions. Judgment call: cycle 57's "wait for a
  real-device report" gate was over-cautious — this is the same class of
  localStorage persistence the game already does for tier/class/best-scores.
  See DEVELOPMENT_LOG cycle 66.
- **B-084 (cycle 64): dropped gear stops landing inside the walls — the
  B-076 lever, applied after its repro gate was satisfied.** The
  inventory drop (`dropFromInv`) placed the item at a 1.3-tile random
  scatter with NO validation — the game's only arbitrary-point drop site
  (the others scatter ≤0.9 from an entity's position, and the cycle-64
  center-never-in-wall probe proves those are safe by construction). Two
  reproduced defects: the item lands INSIDE a wall tile (the sprite renders
  in the geometry while the B-079 hover still promises "Click to take"),
  and the extreme — a sealed pocket within 1.3 tiles — lands walkable but
  UNREACHABLE, making the walk-to-pickup click a permanent no-op. KNOWN_
  ISSUES had recorded "a deterministic repro first (ship-on-data)"; the
  repro was built this cycle (node vm A/B on the real extracted functions:
  scripted-angle solid landing + unreachable pocket landing) and the lever
  shipped in its minimal recorded form. Fix: every candidate landing is
  validated WALKABLE and REACHABLE — isSolid + the REAL findPath (no new
  geometry code; own-tile landings are trivially reachable), up to 7 angle
  re-rolls, and the PLAYER'S FEET as the absolute last resort when all 8
  attempts fail — a real path, not theoretical: the live probe measured a
  62.5%-solid scatter ring where 0.625⁸ ≈ 2.3% of drops fail all attempts
  (the first reroll-only variant caught exactly that residue: 3/200 solid
  landings — which drove the feet upgrade). mrand is the unseeded cosmetic
  stream and findPath consumes no RNG — the seeded drop stream is untouched;
  a walkable original landing is byte-identical (probe parity case). The
  movement substrate itself audited clean (findPath validity/fallback/caps,
  collision slide + corridor fit at every radius + center-never-in-wall,
  LoS, nearestWalkable, path consumption symmetry, budget fairness — all
  recorded in DEVELOPMENT_LOG cycle 64 so the cluster is not re-reviewed).
  Verified: 32/32 HEAD + 34/34 WT node probes with a true git A/B, live
  720-drop probe across six wall-adjacent sites (0 solid / 0 unreachable /
  0 errors), forced feet-fallback flip, walk-to-pickup end-to-end through
  the real click order, click-to-move regression, screenshot vision-clean,
  gate 3/3 PASS (the first C-run's one-off combat-stall warn — distinct
  from the recorded cleared-floor class — did not recur on the clean rerun:
  23 descents, depth 10, 2 organic NG+ promotions). The cycle-61
  oscillation lead's root cause (solid-tile items feeding the bot's loot/
  descend branch fight) is closed at the source. See DEVELOPMENT_LOG cycle
  64.

- **B-083 (cycle 63): the shattered skeleton stops haunting its own grave —
  found by the first full review of the summons cluster.** `drawSkeleton`
  lacked the dead guard B-082 gave `drawMonster`: the `minions` array only
  sheds the dead inside `updateMinions`, which runs BEFORE
  `updateProjectiles` in the frame (a rattler arrow kills a skeleton after
  the frame's filter already ran) and is FROZEN by any hit-stop the same
  frame sets (player crit/kill 0.02–0.06 s; a warden's death 0.35 s —
  routine while the choir brawls beside the boss, the B-082 setup verbatim).
  A shattered skeleton kept rendering — `hitFlash` frozen at the killing
  blow's white — under its own bone-burst + "shattered" text for those
  frames, then popped out when the filter ran (live HEAD repro on the
  deployed site: 26 shadow-ellipse draws in 0.45 s of hit-stop; alive
  control 12 / 0.25 s). Fix: `if (s.dead) return;` at the top of
  `drawSkeleton` — the B-082 dispatcher mirror (one rule, one place, every
  future caller). Hygiene: `maxMinions`' comment claimed a cap of three
  ("3 @ Lv8+"); the uncapped curve (+1 per 4 levels) is the cycle-53
  recorded judgment — comment rewritten, formula byte-identical. The
  cluster's other surfaces audited clean (corpse lifecycle/expiry vs
  explosion consumption, cast-site constants vs class tables, reset
  lifecycles + promotion ordering, seeded/cosmetic RNG hygiene, focus-death
  guards, blast attribution, melee-LoS symmetry, pathBudget fairness, skill
  gating, particle caps — all recorded in DEVELOPMENT_LOG cycle 63 so the
  cluster is not re-reviewed). Judgment calls recorded: Bone Armor carries
  across floors (a real-time duration buff, not a floor state — newRun
  still clears it); minion deaths leave no corpse prop (the choir's dead are
  not Corpse Explosion's fuel). Verified: 12/12 node probes with a HEAD A/B
  on the REAL extracted drawSkeleton (dead 52→0 canvas ops; alive/hurt/
  hitFlash byte-identical across builds), live HEAD repro on the DEPLOYED
  site + live WT flip (0 dead draws, filter sheds cleanly after the
  hit-stop), regressions green (click-to-move/Tab/I, choir-cap toast),
  screenshot vision-clean, gate 3/3 PASS with 2 organic NG+ promotions and
  no stall warn. See DEVELOPMENT_LOG cycle 63.

- **B-080 + B-081 + B-082 (cycle 62): the boss cluster's honest ledger —
  found by the specials + fight choreography's first full cluster review.**
  B-080: bosses paid tier² xp — `spawnBoss` baked `tier.xp` into `m.xp`
  while `killMonster` applied the tier AGAIN at grant (both additions
  landed in B-012b, the same cycle, two sites, one rule). Normal's ×1.0 hid
  it: Torment paid ×2.25 instead of ×1.5 (Whisperer 585 not 390, King 1395
  not 930), Hell ×4.84 instead of ×2.2 (King 3001 not 1364), Crowns
  compounding (King at Hell+1: 5071 not 1773). Every other spawn site
  (regulars/champions/summon waves) stores the BASE and the tier is applied
  exactly once at grant — spawnBoss was the outlier. Fix: `xp: def.xp`;
  Normal byte-identical. B-081: the King's enraged rising embers were
  emitted from `drawBoss` — a 50%-per-frame push into the simulation
  `particles` array: frame-rate dependent (2.4× at 144Hz), the game's ONLY
  render-path simulation mutation, and it kept firing while paused /
  hit-stop / the death screen froze `updateParticles`, accumulating frozen
  embers against the shared 650 cap (live HEAD repro: +76 particles in a
  2.5 s pause; on resume they animate at once and the cap suppresses
  blood/skill FX) — duplicating the dt-scaled AI-side ember system (8/s)
  that had run alongside it since B-011. Fix: the render-path emitter is
  gone; `updateBossAI`'s dt-scaled system is the SINGLE owner at 8→38/s,
  carrying the old combined 60fps density (~30/s render + ~8/s AI) — the
  effect looks as it did, from one honest place. B-082: dead wardens were
  still drawn during the 0.35 s death hit-stop — `drawMonster` had no dead
  check and the monsters array only sheds the dead inside `updateMonsters`,
  which the hit-stop freezes — so the dead warden rendered ~21 frames
  (hitFlash frozen white, label and all) under his own death FX, then
  popped out of existence (live HEAD repro: 148 draw calls on a dead King;
  WT: 0). Fix: `if (m.dead) return;` at the top of `drawMonster` — the
  corpse prop (drawCorpses, CORPSE_COL.boss) is the recorded death
  representation. Hygiene: the duplicate `GAME.warded = false` in
  `onBossDeath` came off. The cluster's other surfaces audited clean
  (summon-wave/champion xp conventions, shared attackCd decrement, nova orb
  wall/collision rules, bossZones lifecycle + attribution, enrage/summon
  ladders, focus upkeep, windup re-resolution, bossLoot/promote paths — all
  recorded in DEVELOPMENT_LOG cycle 62 so the cluster is not re-reviewed).
  Judgment calls recorded: the 38/s combined-density rate; the dead guard
  in the dispatcher; the King's rain staying range-gate-free (the telegraph
  IS the dodge). Verified: 71/71 node probes with a HEAD A/B on the REAL
  spawnBoss/killMonster (tier² reproduced at every tier + every WT flip +
  Normal byte-parity + husk/champion grant-side controls build-identical),
  live WT (base 260 → grant 390; density 35.1/simSec ≈ 38 target; pause
  delta EXACTLY 0; dead = 0 draw calls; footprint pixel A/B +508k/+631px;
  money shot vision-clean), LIVE HEAD repro on the DEPLOYED site (390/585;
  148 dead-draw calls; +76 paused particles) — all three flip in WT,
  gate 3/3 PASS with 1 organic NG+ promotion exercising the new grant path.
  See DEVELOPMENT_LOG cycle 62.

- **B-079 (cycle 61): the ground-item promise keeps — found by the first
  review of the render + effects cluster (the cursor seam).** The take-me
  ring and the "Click to take" hint were computed by `drawGroundItems`
  with its OWN hover test — 34 px around the BOBBING sprite under the
  shake-bearing camera offsets, no `noPickup` gate — while `handleInput`
  hit-tested the click with a DIFFERENT rule — 40 px around the nominal
  center, shake-free, skipping grace-period items. Two consumers of one
  rule ("what does a click on this ground gear do"), diverged six ways (the
  B-074/B-077 class). The big one was the grace lie: dropFromInv's 0.9 s
  re-drop guard and every NG+ hoard's gear/scrolls/runes (0.4 s, re-dropped
  at the conqueror's feet on every promotion — B-047) showed "Click to
  take" while clicking walked (live HEAD repro on the deployed site: the
  label captured on a grace item, HEAD's own click rule returning bestG
  null for the same point); plus a 34–40 px dead band (click worked, no
  indicator), a promise wording keyed to the 3.74-tile `near` flag against
  the real 1.7-tile instant-claim range, pairs both ringing while only the
  nearer was taken, and activation tracking the ±2 px bob + shake offsets
  (boundary flicker + up to ~13 px of click disagreement). Fix: one shared
  `groundItemUnderCursor(px, py)` in world.js — the nearest TAKEABLE item
  (kind "item", grace elapsed) within GROUND_CLICK_R 40 px, on the
  shake-free camera convention `Input.world` aims by — read by BOTH the
  click order (a pure refactor: 300/300 random-state parity with HEAD's
  inline loop) and the hover; the promise line now tracks
  `inReach = dist2 <= PICKUP_RANGE²`. Hygiene: `drawGroundItems`'s (ox, oy)
  params came off (the old hover test was their only consumer). The
  cluster's other surfaces audited clean (depth-sort contract, aura-ring
  iso mapping, boss-zone telegraph math, lifecycle caps 24/70/700, the
  B-062 governor contract, the lighting-mask transform, the occlusion
  ghost, gold-pile determinism, isoBox/frame geometry — all recorded in
  DEVELOPMENT_LOG cycle 61 so the cluster is not re-reviewed). Judgment
  calls: the shared rule is shake-free (click stability beats indicator
  tracking — a shake-tracking hover would disagree with the click again);
  the name label keeps the proximity rule (information, not a promise);
  the promise describes the ORDER, not the outcome (the pack-full refusal
  toast stays the outcome's voice). Verified: 22/22 node probes with a
  HEAD A/B (all six divergences reproduced verbatim + every WT flip), live
  WT hover/click probes (grace → name only; wording bands exact; the dead
  band now rings; instant pickup; the walk-claim loop), live HEAD repro on
  the DEPLOYED site, screenshots vision-clean, gate 3/3 PASS — the first
  C-run stall warn investigated pre-existing + unrelated (soak.js touches
  none of the changed code; the B-076 oscillation lead recorded in
  KNOWN_ISSUES), clean rerun 108k steps / depth 10 / 2 organic promotions /
  no stall warn. See DEVELOPMENT_LOG cycle 61.

- **B-078 (cycle 60): the tooltip stops haunting the cursor — found by the
  UI/DOM cluster's first review.** `attachTooltip` binds mouseleave→hide to
  individual inventory/equipment cells, but every mutation path (equip/
  unequip/identify/socket/drop) ends with `UI.updateInv()`, which rebuilds
  the grids from innerHTML — the cell the pointer rests on is DETACHED
  without firing mouseleave, so its tooltip stays up showing the item that
  just left the grid and the document mousemove handler keeps it pinned to
  the cursor (live HEAD repro: hover → click to equip → tooltip visible,
  stale content, repositioned to the new cursor point). Fix: one
  `hideTooltip()` at the top of `updateInv()` — the single funnel all five
  mutation paths already share (the B-074 one-rule-one-place lesson); the
  next mouseenter re-shows the truth. Hygiene: a dead duplicate HUD line in
  `showScreen` removed. The cluster's other surfaces audited clean (DOM id
  integrity 63/63, cooldown-overlay contract for all 10 skill ids, selRune/
  salvageArm lifecycles, toast-cap timer no-op, boss-bar state gating, belt
  click semantics, title-attribute injection scan, ring fill order — all
  recorded in DEVELOPMENT_LOG cycle 60 so the cluster is not re-reviewed).
  Judgment: hide rather than re-show under the cursor (D2 drops the tooltip
  on click; re-show needs cursor hit-testing for zero player value).
  Verified: HEAD ghost repro + WT flips on all six paths (equip/unequip/
  identify/drop hide, re-hover re-shows, plain-hover control keeps the
  tooltip), normal-page regressions green (run start/click-to-move/I/Tab,
  0 errors), screenshot vision-clean (stats + socket strip + comparison +
  flavor all render, no tofu), gate 3/3 PASS (A crowns 3/clears 3; B daily
  knob live; C 108k steps, 22 descents, depth 10, 1 organic NG+ promotion,
  no stall warn). Harness lessons recorded (cached ui.js on in-place reload
  — cycle-57 rule now standing; synthetic keys consumed next frame; stale
  cell references no-op after re-render). See DEVELOPMENT_LOG cycle 60.

- **B-077 (cycle 59): the map's walls come back — found by the first cluster
  review of the map + fog-of-war systems.** `drawMapTerrain` opened with a
  blanket `if (!e[i]) continue;` before the VOID branch — so a wall tile
  reachable only through `wallVisible` (itself unexplored, an explored
  orthogonal neighbour) was skipped before the branch written to reveal it
  could run; the wallVisible call in the map was unreachable by construction.
  The main 3D view (`drawDepthSorted`) gates walls AND door frames on
  wallVisible with no leading guard — the two consumers of one "seen" rule
  had diverged (the B-074/B-049 class). Symptom: the maps' explored edges
  lost their wall line — rooms read as floating checkerboards instead of
  walled spaces (live HEAD repro on the deployed site, pixel probe of the
  real function: wall beside explored floor drew [0,0,0,0]; WT draws
  [36,29,46,255] = #241d2e exactly). Fix: each tile class carries its own
  visibility test — VOID through wallVisible (the main-view rule), floors/
  stairs through their own explored state (the memory rule, unchanged). No
  RNG consumed; map-render-only. The cluster's other surfaces audited clean:
  the 6.5-tile fog disk (exact, idempotent, boundary-clamped), fresh
  explored per depth, sealed-stair generation (B-036), every marker gate
  (sealed stair off-map, idle/dead wardens unmarked, awake warden marked,
  shrine/entry explored-gated), the mapOpen lifecycle (death/victory/newRun/
  inv/shop clear it; pause deliberately preserves; quitToMenu covered by
  newRun's reset — no leak path) and the B-008/B-051 input interactions
  (click-swallow + drag-gate re-verified live). Judgment recorded: ground
  loot stays ungated by fog (pillar 2 — Duskshot's ARROW_RANGE 8 > the 6.5
  fog radius; a gated drop would vanish mid-fight; hover/click hit-tests
  stay consistent with what draws) and the automap subtitle is flavor text
  over proximity memory (no-LoS marking is the forgiving design). Verified:
  68/68 node vm probes HEAD (wart reproduced + every null result) / 68/68 WT
  (exact flip), live pixel A/B on the deployed site vs local build, live
  input/lifecycle regressions (0 errors), automap screenshot vision-verified
  ("framed by darker purple wall-like borders ... coherent space outlined by
  walls"), gate 3/3 PASS (A crowns 3/clears 3; B daily knob live; C 108k
  steps, 23 descents, depth 10, 2 organic NG+ promotions, no stall warn).
  See DEVELOPMENT_LOG cycle 59.

- **B-074 + B-075 (cycle 58): drag-steer obeys the frost ring, and the death
  screen stops leaking i-frames — the player stats+defense cluster's first
  review.** B-074: B-002's frost champion ring (radius 2.3, 55% slow) was
  applied only in `followPath` (click-to-move/target chase/shrine-stair
  walks); the joystick branch — the consumer for BOTH mouse drag-steer
  (B-041, the primary desktop control) and touch drag (B-013) — used the raw
  `P.stats.spd`, so drag-steering players moved at FULL speed inside the
  ring and the pillar-3 aura read as inert for them (live HEAD repro: real
  CDP drag with slowT 4.57 → 4.10 = full spd; WT → 2.365 = 0.55× exactly).
  Fix: one `playerSpeed()` helper both consumers read — the inline
  duplication is exactly what diverged (structural fix, recorded). B-075:
  `hurtPlayer` sets `invulnT = 0.5` (+ `hitFlash = 0.3`) on every landed
  blow INCLUDING the killing one; death stops `updatePlayer`, so both
  timers FREEZE at their death-frame values, and neither `newRun` nor
  `loadDepth` reset them — every hit-death booted the next run with up to
  0.5 s of spawn invulnerability + a lingering red flash (live HEAD repro:
  synchronous read after Rise Again → 0.5/0.3), and descending mid-i-frame
  carried the frames onto the new floor (0.099 s alive on depth 2). Fix:
  both timers reset in newRun AND loadDepth's clean-slate block. The
  cluster's recalcStats arithmetic (additive vs multiplicative stats, the
  round-after-dmgP, set-tier stacking), hurtPlayer ordering (i-frame →
  defense → absorb, B-065 shroud capture, B-011 NaN guard), drinkPotion
  (no waste at full), lifesteal conventions (per-hit melee, basic-only
  arrows, Soulbrand mutually exclusive — no double-dip), inventory mutation
  paths (ring fill order, INV_MAX guards, identify/socket merges),
  walk-over pickup conventions and timer lifecycles audited clean or
  recorded as judgment (DEVELOPMENT_LOG cycle 58); B-076 (dropFromInv's
  scatter can land on a solid tile; recoverable in most geometries, no
  permanent loss) recorded as a watch item needing a repro. Verified: node
  vm probes 30/30 HEAD (both warts reproduced in the REAL functions + every
  audit null result) / 33/33 WT (all three flips exact, no-slow drag
  unchanged), live HEAD reproduction on the DEPLOYED site + live WT flip
  (local, cache-disabled), regressions green (click-to-move/Tab/I/potion),
  screenshot vision-clean, gate 3/3 PASS (A crowns 3/clears 3; B daily knob
  live; C 108k steps, 24 descents, depth 10, 2 organic NG+ promotions, no
  stall warn). See DEVELOPMENT_LOG cycle 58.

- **B-070 + B-071 (cycle 57): the audio cluster's honest voices — the
  warden's death beat is its own, the mute indicator follows every path, and
  the level-up rings once per grant.** B-070a: `killMonster` played the
  generic `monsterDie` for bosses (type "boss" has no VOICE_DIE entry → the
  generic collapse fired) and then routed to `onBossDeath`, whose signature
  `bossDie` (B-005) played on the same frame — every warden kill stacked a
  0.35 s generic collapse under the first third of the 1 s boss collapse.
  B-010's recorded judgment ("bosses already own bossRoar/bossDie — giving
  them a type voice would double up") had the right instinct; the fallback
  path doubled up WITH the signature one. Fix: `if (!m.boss)` guard — the
  generic HURT voice stays (the warden's only per-hit reaction). B-070b: the
  mute indicator followed the button but not the M key — `handleGlobalKeys`
  toggles the engine flag from two places (codex-open + normal), only the
  button's click handler flipped the strikethrough class; `UI.syncMute()`
  (reads the engine's `muted` getter — one source of truth) now serves the
  button handler and both M paths. B-071: `gainXp` played the level-up
  arpeggio + banner INSIDE the per-level loop — a grant crossing two
  thresholds (reachable: the Whisperer's 260 xp at level 1; the King's
  620×tier at level 4) stacked two 4-note arpeggios on one frame and
  restarted the banner mid-display; now one arpeggio + one banner per grant
  (final level), unlock toasts still per level. Found by the audio cluster's
  first review (cycle 56's named candidate); the cluster's voice coverage
  (all 38 SFX fed), init coverage (all three run-start paths), mute
  semantics, timer lifecycles, combat-bed throttle, zone mapping, boss
  routing, RNG hygiene and envelope timing audited clean or recorded as
  judgment (DEVELOPMENT_LOG cycle 57). Verified: 34/34 node probes with
  HEAD A/B (both warts reproduced in the REAL functions — killMonster 21/21,
  gainXp 13/13; per-type/regular/champion voices and all non-audio results
  byte-identical across builds), live (whisperer kill: monsterDie 0 /
  bossDie 1 / wardShatter 1 / stairs revealed; husk kill: monsterDie 1 with
  type; +160 xp at level 1 → 1 arpeggio + "LEVEL 3" banner with single-level
  and silent-grant controls; all three mute paths flip engine + indicator
  together), harness lesson recorded (Chromium served the CACHED world.js on
  the first in-place reload — cache-disable + buster before any future
  in-place A/B), gate 3/3 PASS (A crowns 3/clears 3; B daily knob live; C
  108k steps, 25 descents, depth 10, 2 organic NG+ promotions, no stall
  warn, audio ok on all three). See DEVELOPMENT_LOG cycle 57.

- **B-069 (cycle 56): the door frames stop standing in open floor — found
  by the first cluster review of the dungeon generator.** B-017's mouth
  scan framed every corridor tile touching a room 4-way, but a mouth only
  reads as a doorway when a wall block shares the tile's edge (the posts
  stand ON the mouth tile's edge; only an ORTHOGONAL VOID neighbour puts a
  wall block beside them). Two defect classes over 3,000 audited floors:
  1,011 frames with NO VOID anywhere in the 8-neighbourhood (corridor
  crossings / wide junctions eating every flank — a doorway through a wall
  that was never there; ~10% of floors) and 2,859 with only DIAGONAL voids
  (2.8% — the wall a full tile away; vision: "a clear gap of one or more
  floor tiles"). Fix: the frame scan requires ≥1 in-bounds orthogonal VOID
  neighbour; both classes skipped; the B-048 arena-circle skip stays (the
  arena variant of the same rule). Pure render data, no RNG consumed —
  seeds, torch phases and every downstream roll untouched. The cycle-20
  corridor-along-wall rows (vision-verified clean) are preserved by
  construction (a wall block behind every frame = 1 orthogonal VOID; probe:
  3/3 grounded rows kept). Verified: node A/B (HEAD 102,649 frames / 3,870
  no-ortho → WT 98,779 / 0; removed set exactly the no-ortho class, order
  preserved, everything else byte-identical via Buffer compare — and a
  harness lesson recorded: the cycle-20 probe's JSON.stringify comparison
  of the Uint8Array tiles was vacuous), in-page 500 floors / 0 floats,
  live vision + pixel A/B on the staged float-row geometry (central band
  cleans; the kept frames render identically to HEAD — 0.059% crop diff =
  ambient dust; the vision model's "no lintel" reading of the kept frames
  was pixel-resolved as the pre-existing frameGeom join imprecision, not a
  regression), regressions green, gate 3/3 PASS with 3 organic NG+
  promotions (Normal→Torment→Hell→Crown 1) and no stall warn. The audit's
  null results (placement min 7 rooms, 0 BFS failures, arena never swallows
  the entry, R∈{7,8} not the recorded 7..11, shrine candidates never empty,
  collision sound — the audit's first collision probe failure was a probe
  artifact, recorded) are in DEVELOPMENT_LOG cycle 56 so the cluster is not
  re-reviewed.

- **B-067 + B-068 (cycle 55): the hover ellipse tells the truth, and the
  parked stall lever finally fires.** B-067: `monsterAt` (the hover-target
  pick behind drawCursor's red ellipse) compared `d2 < bd + rr` — a linear
  radius added to a SQUARED distance — and the broken term let a farther
  (often bigger) monster replace the closer one: two husks 0.2/0.6 tiles
  from the cursor gave the FAR husk the ellipse when it came second in the
  array (reverse the order and the near one won — the answer depended on
  spawn order); a near husk always lost to a far champion brute. Clicks
  were never affected (click-to-attack runs its own screen-space nearest
  test in main.js) — the INDICATOR lied about what was under the cursor.
  Fix: nearest squared distance wins within the generous radius
  (`max(tol, r + 0.25)`); lone-monster hover reach unchanged. Found by the
  monster-spawn + champion cluster review (cycle 54's named candidate);
  the cluster's spawn composition, champion roll/affix lifecycle, aura
  gating (fire/frost rings sit inside the bump-wake radius — no "visible
  ring, silent aura" lie), pack-alert, de-aggro and RNG hygiene audited
  clean (recorded so the cluster is not re-reviewed). B-068: the standing
  gate's sweep C reproduced the cleared-floor stall warn for the THIRD
  time (cycles 51, 53, 55 — depth 2, monsters 0, ~27 sim-min no-descend,
  0 errors), firing KNOWN_ISSUES' recorded rule ("if a third shows up, the
  repro effort is finally worth more than the parked lever"). The lever:
  the soak bot's loot-branch pickup order is now gated on
  `P.inv.length < INV_MAX` — zero coverage loss BY CONSTRUCTION (pickupGroundItem
  ALWAYS refuses at INV_MAX: item stays, pickupItem clears, toast — a
  full-pack order was never collectable; its only effect was overwriting
  the descend branch's stair path every 1.2 s, the documented
  self-sustaining conflict). Declutter reopens the branch when there is
  room. Verified: 8/8 node probes with a HEAD A/B (bug reproduced three
  ways, nearest-wins exact, reach preserved), live real-mousemove probe
  (contest geometry → NEAR wins, vision-confirmed ellipse), forced
  conflict state ×2 (pack pinned full + planted item → clean descent, 0
  violations) + coverage probe (loot fires with room), gate 3/3 PASS —
  A crowns 3/clears 3, B daily, C re-run on a fresh origin: 108k steps,
  0 errors, 27 descents, depth 10, 2 organic NG+ promotions, NO stall warn.
  See DEVELOPMENT_LOG cycle 55.

- **B-066 (cycle 54): the potion-belt refusal stops screaming — found by
  focused review of the loot-drop cluster.** The walk-over pickup correctly
  refuses a potion at the belt cap (item stays on the ground), but the
  refusal toast had no throttle and the check is per-frame CONTACT: standing
  within 0.67 tiles of a potion with a full belt fired "Potion belt full"
  every frame (~60/sec — 90 toasts / 1.5 sim-seconds in probe; DOM churn +
  a torrent that buried every other toast, hints included). Reachable in
  ordinary play (the cap of 8 is hit often; potions drop 14%/50% per kill);
  worst stage the NG+ rebirth entry, where the B-047 hoard re-drops potions
  at exactly the player's feet. It was the loop's ONLY per-frame toast source
  (scrolls/runes/gold splice on pickup; gear refusal fires once per click).
  Fix: a per-potion refusal cooldown (g.fullT, 2 s — a rate cap, not a mute:
  leave-and-return re-toasts at once); the refusal mechanic, pickup flow and
  every rate are untouched. Belt-cap hygiene: updateGround's magic 8 became
  SHOP_POTION_CAP (one source of truth for shop + walk-over) and the
  constant's stale comment (pointing at dropLoot, which has no cap check) is
  corrected. Verified: 12/12 node probes with a HEAD A/B (real updateGround
  in a vm — HEAD reproduces the spam, WT caps at exactly 3 / 5 s, refusal +
  control + per-type semantics identical across builds), live (2 toasts /
  2.8 s real frames where HEAD showed ~168, fullT counting down, drinking
  re-opens the belt and the ground potion rides walk-over), Tab/I/
  click-to-move regressions green, screenshot vision-clean, gate 3/3 PASS
  with 3 organic NG+ promotions (Normal→Torment→Hell→Crown 1 — the full
  ladder + first Reforge in one continuous run) and no stall-warn
  recurrence. See DEVELOPMENT_LOG cycle 54.

- **B-064 + B-065 (cycle 53): the classes+skills+variants cluster's honest
  surfaces — the bolt family's crits read as crits, and Ember Shroud burns
  the hand that breaks its plate.** B-064: castBolt dropped the crit flag on
  all three of its forms (base Cinder Bolt, Scattershot, Threadneedle's +10%
  re-roll) — playerDamageRoll's ×1.8 was always baked into the projectile's
  damage, but with no `crit` field the downstream read was a plain hit
  (plain-hit sfx, 8-particle blood, 13px orange text instead of the crit sfx,
  14 particles and the gold 16px+ pop). Every sibling cast set the flag
  correctly (fireShot/volley/impale/Keenshot) — castBolt was the outlier from
  B-009. B-065: hurtPlayer's retaliation check ran after the absorb block,
  which zeroes armorT when the plate empties — so the hit that shattered the
  plate never burned its attacker, contradicting B-019's "even one the armor
  absorbs completely". Fix: capture shroudLive before the absorb block.
  Both found by the focused review of the classes+skills+variants cluster
  (cycle 52's named candidate); the cluster's table integrity, cooldown +
  minion lifecycles, tap-cast helpers and attunement guards audited clean
  (recorded so the cluster is not re-reviewed). Verified: 30/30 node probes
  with a HEAD A/B (both warts reproduced, fixes exact, damage/hp/guard
  parity — B-064 is a pure read fix, seeds untouched), live probes (Threadneedle
  31/300 re-rolls all flagged, shroud shatter-hit burns at exact math),
  Tab/I/click-to-move regressions green, screenshot vision-clean, gate 3/3
  PASS with 2 organic NG+ promotions (the first C-run stall-warn recurrence
  investigated — pre-existing, unrelated, clean rerun). See DEVELOPMENT_LOG
  cycle 53.

- **B-062 (cycle 52): the governor's steps are now honest — found by focused
  review of the B-014/B-020 render+performance cluster.** The frame-time
  governor's step test (`DPR > 1`) burned its most valuable steps on no-ops:
  on a device with devicePixelRatio 1.5 (Windows 150% scaling — common), the
  effective scale is min(1.5, maxDPR), so the first two "step-downs" (2→1.75→
  1.5) changed nothing on screen, yet each consumed the 6 s cooldown and
  logged a false "stepped down to 1.75×/1.5×" line — the machine stayed slow
  for 12+ s while the adaptation "worked". The naive fix (step only if the
  new maxDPR < DPR) deadlocks the governor on exactly those devices (the
  ceiling can never start falling) — caught by tracing the arithmetic before
  the probes ran. Fix: `resize()` records `baseDpr` (the native ratio after
  the low-end clamp, live-updated on zoom); qualityTick steps against the
  EFFECTIVE scale — target = max(1, min(baseDpr, maxDPR) − 0.25), applied
  when slow, with the log reporting the DPR the frame now uses. One step, one
  cooldown, an honest log on every device class; the dpr=2 ladder is
  behavior-identical; floor devices still never step. Verified: 20/20 node
  probes with a HEAD A/B (the no-op wart reproduced: 4 steps / 2 false logs /
  DPR never leaving 1.5 — WT: traj [1.25, 1], honest logs, ladder parity,
  floor + cooldown + partial-window + zoom guardrails), live simulated-1.5×-
  device exercise through the real resize()+qualityTick() (device state
  restored, 0 errors), click-to-move/Tab/I regressions green, screenshot
  vision-clean, gate 3/3 PASS with 2 organic NG+ promotions. The same cycle
  measured and REVERTED B-063 (off-screen light-hole culling: pixel-identity
  exact at DPR=1 and 2×, timing-neutral under position-controlled A/B — see
  the backlog row + DEVELOPMENT_LOG cycle 52 for the full measurement record
  and the four instrumentation pitfalls it exposed). See DEVELOPMENT_LOG
  cycle 52.

- **B-059 + B-060 + B-061 (cycle 51): the ledger+chronicle cluster — the
  hall of fame comes back from the dead.** The focused review of the
  B-011/B-012 stores found **B-059**: the hall of fame had been DEAD since
  B-037 — the "Swiftest King" card is fed only by `outcome: "victory"`
  records, and the only producer of one (`logRunEnd("victory")` via
  `GAME.onVictory`) became unreachable when the King's fall turned into the
  promotion; and the promotion left NO trace in the chronicle at all — a
  promoted run that died on a shallow NG+ floor reported that shallow depth
  on the "Deepest descent" card while the menu's own best-depth record showed
  the true high-water mark (two surfaces, one fact, in disagreement). Fix:
  `promoteDifficulty` folds a FEAT record (tier as it FELL — captured before
  the advance — the King's floor, level/kills/gold, the run's clock, the
  variant loadout, clears) into the hall via `updateHallOfFame`, whose
  swiftKing branch now accepts `outcome: "promotion"` alongside the legacy
  `"victory"`; the feat never touches the rolling ledger (the run continues —
  the ledger stays one-record-per-finished-run), and deepest/mostKills/mostGold
  fold from it (max semantics — the depth-10 moment now surfaces even when
  the run dies shallow later). **B-060:** the ledger records
  `clears: GAME.clears || 0` and the chronicle's seed cell renders a
  `· ×N king(s)` chip (tier-chip class; hidden for pre-B-037 records).
  **B-061:** the report rounded min and sec independently — a 119.6 s average
  read "2m60s" and a 90 s average read "2m30s" (the A/B probe caught the
  second, worse, case: `Math.round(1.5)` = 2 inflates the minute in roughly
  half of all cases); it now rounds once, then splits. The cause-of-death
  wiring, tie-breaks, backfill gate and menu digest audited CLEAN (recorded
  so the cluster is not re-reviewed). Verified: 42/42 node probes (vm +
  stubs, A/B vs git HEAD — HEAD reproduction of the dead feeder, the real
  promoteDifficulty integration, every guardrail), live chronicle/DOM probes
  (chips exact, Swiftest King card 10:16, Deepest card Depth 10, vision-
  clean), gate 3/3 PASS with 2 organic NG+ promotions exercising the feat
  path (the first gate-C run's stall warn was investigated — pre-existing,
  this cycle's code had zero executions in that sweep, mechanism + lever
  recorded in KNOWN_ISSUES, clean rerun). See DEVELOPMENT_LOG cycle 51.

- **B-058 (cycle 50): the promotion no longer heals the choir — found by
  focused review of the B-016/B-022/B-038 minion+boss-focus cluster.**
  retuneMinion's "gain the bonus, keep the damage" rule only held when the
  max RISES; the one case where it falls is the NG+ promotion (the depth
  factor resets ×1.8→×1.08 and sqrt(tier) doesn't cover the gap), where the
  old clamp kept hp absolute against the shrunken ceiling: every skeleton
  gained relative life and the healthiest topped off to FULL (2,000-sample
  probe: 2000/2000 healed, worst +17.8 points; 96.5% → 100%) at the exact
  moment the choir should inherit its crueler context. Fix: the growth path
  is byte-identical; the shrink path rescales the wounds BY FRACTION — nobody
  heals, nobody dies on the stair. The cluster's focus/de-aggro/leash layer,
  swing-splash rules and promotion ordering all audited clean (recorded so
  the cluster is not re-reviewed). Verified: node A/B probe (both branches
  exact, growth identical, 2000-sample sweep flipped), live
  promoteDifficulty → loadDepth probe (healthy 96.0%→96.2%, wounded
  39.7%→39.4%), live brawl probe (B-016 strike-draw focus), gate 3/3 PASS
  with 2 organic NG+ promotions. See DEVELOPMENT_LOG cycle 50.

- **B-056 + B-057 (cycle 49): the bestiary/codex cluster audit — clean, plus
  two honesty warts found and fixed.** The focused review of the B-029 mark
  paths came back COMPLETE: all three champion wake paths (seer/pack-alert/
  hurt-aggro), both warden wake paths, the burn-kill attribution (burn is only
  ever set inside `damageMonster`, which marks on the striking hit — a burn
  death can never skip a mark), the rune/identify mark keys vs the codex's
  progress keys, and the hint system's nine call sites were all verified
  against the live tables. Two warts did turn up: **B-056** — the promotion
  moment (B-037's core loop) never taught the tier it handed over: the B-026
  tier lesson fires only at run start, and the promotion toast said "stronger
  foes, richer loot" — naming the change without saying what it IS, at the
  exact moment the multipliers start biting (pillar 3). Fix: the promotion
  toast carries the TIERS `desc` verbatim (table-derived; "Torment awaits —
  floor 1 — monster life ×1.9 · damage ×1.45 · xp ×1.5 · gold ×1.35").
  **B-057** — the KNOWN_ISSUES rune-rate entry still read "2.5% normal",
  stale since B-040 raised it to 4% (re-verified against `dropLoot`); fixed
  in place. Judgment: toast text over a fourth stacked hint message at the
  promotion moment; the audit's null result recorded so the cluster is not
  re-reviewed. Verified: both promotion branches exact (tier-advance + Crown),
  codex renders the same desc from the same table, click-to-move/Tab/I green,
  screenshot vision-clean, gate 3/3 PASS (28.8k promote=3 steps crowns 3/
  clears 3; 14.4k daily; 108k defaults with 2 organic NG+ promotions, 0
  errors). See DEVELOPMENT_LOG cycle 49.

- **B-054 + B-055 (cycle 48): the attunement cluster's honest surfaces —
  found by focused review of the B-009/B-014/B-019 stack.** B-054: the codex
  — the reference screen whose premise is "never drift from the game" — still
  rendered "the run ends where he falls" on The Ashen King's row, stale since
  B-037 turned his fall into the PROMOTION, and nowhere mentioned the
  promotion, the Crown Reforges, or that the run ends only in death (pillar 4:
  a pre-King-fight player got the one wrong mental model of the core loop).
  Fix: the King row now reads "his fall PROMOTES the run — floor 1 again,
  crueler and richer"; The Tiers section spells the promotion out. B-055:
  `skillCdOf` scaled the basic-attack buttons against the class table's `sk.cd`
  (rend 0.38), but the B-019 Rending Flurry variant swings on 0.24 — every
  flurry swing started the cooldown sweep at 63% instead of 100%. Fix:
  `P.attackCdMax` records the cd a swing ACTUALLY used at both attack cast
  sites; the overlay reads `P.attackCdMax || sk.cd` (one source of truth; any
  future attack-speed variant inherits the honesty). Verified: codex prose
  live (promotion line in, stale line gone, back-button path exact), Flurry
  cdPair flipped [0.24, 0.38]→[0.24, 0.24] with the ✦ badge + tooltip riding
  the button, ember/ranger attack parity unchanged (0.42/0.5), click-to-move/
  Tab/I regressions green, gate 3/3 PASS with 2 organic NG+ promotions. See
  DEVELOPMENT_LOG cycle 48.

- **B-053 (cycle 47): the stale shrine-walk — found by focused review of the
  B-018/B-021 shrine-economy cluster.** The four arrival-order flags
  (`P.target`/`P.pickupItem`/`P.descendOnArrival`/`P.shopWalk`) all get
  cancelled by newer orders — except `P.shopWalk`, which B-018 introduced
  after the B-007/B-034 cancel convention was set and no order site was ever
  taught to clear. The joystick branch, the monster-click, stair-click,
  plain-move and far-ground-item branches clear the other three flags and
  leave it dangling; the path-arrival consumer then fires `openShop()`
  whenever a LATER path completes within 2.6 tiles of the shrine (probe:
  click shrine 7 tiles off → drag-cancel → click a floor tile 2 tiles away →
  arrive → `state: "shop"`, an order the player never gave; the monster-click
  variant strands the flag indefinitely since it empties the path). Fix: one
  `P.shopWalk = false` line at each of the six path-replacing order sites
  (+ the soak bot's target-switch, harness hygiene); the legit
  arrive-at-shrine consumer is untouched. Verified: pre-fix repro flipped
  post-fix, in-reach/far shrine opens + buy/salvage/close all exact,
  click-to-move/Tab/I/stair-descend regressions green, gate 3/3 PASS with 3
  organic NG+ promotions. See DEVELOPMENT_LOG cycle 47.

- **B-050 + B-051 + B-052 (cycle 46): the input cluster's state leaks —
  found by focused review of the B-041/B-042 input+tooltip stack.** B-050:
  `Input.leftClick` is consumed only by handleInput in the "playing" state,
  so a click on the exposed canvas around the inventory/shop panels stayed
  queued and fired as a fresh order the moment the state returned (probe:
  click during inv → queued 0.3 s+ → close → walk order live; worst case a
  stair click behind a panel walks-and-descends; touch taps queue the same
  way). Fix: frame() discards queued clicks every frame the state isn't
  playing (hit-stop's short buffer deliberately kept). B-051: updatePlayer's
  joystick branch consumed `Input.joystick` while the automap was open — a
  held drag steered the player blind behind the 88% opaque map (probe:
  1.94-tile drift in 0.7 s, monsters still swinging); click orders were
  already swallowed by B-008, the held STATE was not. Fix: gate the consumer
  branch on `!GAME.mapOpen`. B-052: the B-042 hover comparison omitted dmgP
  (+% Damage), so a +15% weapon with equal flat damage read "Stats
  identical" (probe). Fix: a "Damage %" delta row between the flat Damage
  range and Fire damage. All three reproduced pre-fix and flipped post-fix;
  node --check clean; normal-page regressions green (click-to-move/Tab/I +
  screenshot vision-clean); gate 3/3 PASS with 2 organic King kills
  exercising the promotion path under the new input fixes. See
  DEVELOPMENT_LOG cycle 46.

- **B-048 + B-049 (cycle 45): the arena's phantom door frames + the
  summon-radius hygiene stamp — found by focused review of the boss-depth
  generation cluster.** B-017's door-frame mouth scan marks every non-room
  floor tile touching a room rect; B-036's arena then carves the far room's
  whole wall ring away — but ~34 frames per boss floor kept standing at the
  old room boundary, freestanding in the open lair and marking a wall that no
  longer exists (probe: 3,598 of 7,208 frames across 120 boss floors; pixel
  A/B proved they render; vision confirmed "misplaced clutter"). Fix: the
  mouth scan skips arena-circle tiles (the same test the carve uses); the
  geometry proof shows every far-room-adjacent mouth is arena-interior for
  every room size, so nothing genuine is lost (18–30 corridor frames per boss
  floor survive). Inertness proven by full-output diff vs git HEAD: 400
  floors — non-boss byte-identical, boss diffs frames-only. B-049:
  `bossSummonWave` was the third spawn site never stamped with B-039's
  corridor-fitting `moveR` (zero live impact today — all summonable types
  fit; a future brute summon would have silently re-broken doorways). One-
  line stamp, live-verified on a forced wave. Verified: generation probes
  (connectivity 120/120, sealed stair, rim torches), 400-floor inertness
  diff, gate 3/3 PASS with 2 organic King kills exercising both fixes,
  normal-page regression green, vision pre/post clean, 0 JS errors. See
  DEVELOPMENT_LOG cycle 45.

- **B-047 (cycle 44): the King's hoard rides the promotion — found by
  focused review of the NG+ path.** Since B-037 turned the King's fall into
  a promotion, the hoard `bossLoot` dropped at his death was wiped ~0.4 s
  later by the promotion fade's `loadDepth(1)` — the guaranteed unique was
  destroyed BY CONSTRUCTION (0.4 s noPickup outlasted the 0.385 s fade), the
  0.35 s hit-stop froze walk-over pickup, and gold survived only if the
  player happened to stand on the stack. Every NG+ promotion silently lost
  the game's biggest loot source (up to ~1,620 g + unique + 35% set piece at
  Hell tier) — a pillar-2 hit. Fix: the FULL hoard is stashed at the King's
  fall (`GAME.pendingHoard`: gold, unique, potions, 2 scrolls, rune, set
  piece — all rolls at the kill moment) and re-dropped at the rebirth entry
  at the conqueror's feet; consumables ride walk-over, gear waits for a
  click. Whisperer hoard byte-identical. Verified: full-hoard probe (every
  component lands; unique claims at ilvl 14), set-piece branch forced (8
  specs), Whisperer regression, death-during-fade hygiene, gate 3/3 PASS
  with the fix exercised organically twice (2 King kills in the 30-min
  sweep, 0 errors). See DEVELOPMENT_LOG cycle 44.

- **B-046 (cycle 43): the cleared-floor stall fix — found by the standing
  gate.** The recurring soft stall warn (cycles 42+43, "monsters 0, target
  none, depth 6") traced to the soak bot's random-wander branch fighting
  the descend branch's stair order on cleared floors (±12-tile paths
  re-issued every 1.2 s with descendOnArrival = false vs the stair path's
  1.0 s re-issue). Fix (js/soak.js, harness-only — game code byte-identical):
  hoist `floorCleared` per step; skip the random-walk arm on cleared floors
  (the loot arm stays — it is the bot's only item-pickup coverage, since
  nearestLiving() has no cap and P.target is always set while any monster
  lives); the descend branch reads the same flag (semantics unchanged).
  Verified: 3/3 forced cleared-floor probes descend in 1.7–1.8 s with 0
  errors and loot intact; post-fix 30-min defaults sweep clean (0 errors,
  0 stall warns, 27 descents, 2 organic promotions, inventory → the 24-cap).
  The same cycle ran the full gate protocol against the LIVE build (all
  three sweeps PASS — see DEVELOPMENT_LOG cycle 43).

- **B-045 (cycle 42): the soak gate knobs — both recorded coverage gaps
  closed.** js/soak.js (harness-only, `?soak`-gated): a `promote=N` knob
  (option + URL param) calls the real `promoteDifficulty()` after every
  run start — from Normal, N=3 walks the full B-037 ladder into the Crown
  Reforges branch (Clock ≥ 1) and re-applies across deaths, so the
  compounded multipliers are exercised all soak; a `daily=1` knob forces
  the fixed-seed path through the bot's rotation; the report gained
  `maxCrowns`/`maxClears` coverage counters so the gate verdict is
  mechanical. Verified: promote=3 sweep ran at Clock 3 (0 errors, 0 warns
  over 28.8k steps), daily=1 forced every run daily (0 errors), and the
  30-min defaults gate run closed the Crown gap ORGANICALLY (the bot
  felled the King on Hell naturally — "NG+ promotion — crowns 1" — and
  the run continued, 0 errors over 108k steps). Normal-page regression
  green (Soak undefined, Descend/I/Tab clean, screenshot vision-clean).
  **Standing gate protocol (this is the "before risky changes land"
  half of B-045):** `?soak=1&promote=3&minutes=8` + `?soak=1&daily=1&
  minutes=4` + `?soak=1&minutes=30`; PASS = errorCount 0, maxCrowns ≥ 1,
  no stuck warns beyond soft signals; cycle 72 added peddlerVisits/
  shrineVisits > 0 (gamble counts are gold-gated — reported, not
  required); cycle 73 (B-100) added the elemental counters: gate A
  requires elemHitsTaken > 0, gate C requires elemHitsTaken > 0 AND
  resDrops > 0 AND maxRes > 0 (gate B reports them — a Normal-tier
  4-min daily may legitimately see zero: imps are depth 5+; elemDealt
  is report-only everywhere — it is gear-dependent by design). Cycle 74
  (B-102) retired the operator note: the harness now snapshots every
  `emberfall.*` key at start and restores it at finish, so sequential
  gates are self-contained — no per-gate storage clear is needed (cycle
  73's "clear the keys before a defaults run" step is now belt-and-braces
  only; verified: gate B booted tier normal directly after gate A's
  forced promotions). Cycle 76 (B-106) added the inventory/shop management
  counters: gate C additionally requires gearPicks > 0 AND identifies > 0
  AND sockets > 0 (the loot-management chain must fire end-to-end on a
  stock 30-min run — measured 12/10/11 with margin); gates A/B report them
  (gearPicks/identifies are environment-dependent — a promote=3 sweep is
  death-dominated and a 4-min daily is short). Cycle 76 ALSO reinstated
  one belt-and-braces step with a sharper rule: B-102's isolation restores
  each gate's START snapshot, so the sequence is only stock-Normal if the
  FIRST gate starts stock — a profile whose baseline already carries
  `emberfall.tier=hell` (a prior session's promotion wrote it; promote-
  Difficulty() persists the reached tier by design) boots every "defaults"
  gate at hell. Before a gate sequence that must be stock-Normal: clear
  the `emberfall.*` keys once (the cycle-76 sequence did — the defaults
  gate then booted normal and recorded 2 organic promotions). Cycle 77
  ran the second independent sequence and CONFIRMED the B-106 criteria
  across seeds (gate C: gearPicks 6 / identifies 5 / sockets 5 — 100%
  socket success in BOTH sequences; the absolute numbers vary
  stochastically, the > 0 criterion holds): the sockets criterion is now
  HARD with confidence — a future sequence that misses any of the three
  is a regression, not noise. The sequence-start key clear is likewise
  confirmed load-bearing in practice (the cycle-77 profile carried tier +
  both unlocks + bestiary/chronicle/ledger residue). Cycle 81 (B-111) added
  the death sweep: `?soak=1&die=1&promote=1&minutes=8` — PASS = errorCount
  0, deaths > 0, runsFinished > 0, maxCrowns ≥ 1 (the promotion ladder
  walked ACROSS deaths), storageRestored true. It walks the full
  run-terminator lifecycle (hurtPlayer → onPlayerDeath → ledger/best writes
  → showDeath → Rise Again) once per run; run it alongside the sequence
  when a cycle touches death/ledger/run-lifecycle paths. The deaths counter
  counts every death overlay, organic or forced (gate A's 2 organic deaths
  counted — the counter is not knob-specific). The
  Cycle 93 (B-126) recorded a resDrops counter nuance while
  verifying the fix build: the counter wrapped pickupGroundItem ONLY (its
  documented "drop -> pickup end-to-end" scope), and gambleOnce pushes
  straight into P.inv (ui.js) — resist gear won at the peddler never counts.
  A gate C whose only resist gear came via gambles reports resDrops 0 while
  maxRes > 0 (the cycle-93 sequence's first C hit exactly this — 4 gambles,
  maxRes 16, resDrops 0). CLOSED cycle 94 (B-128): the harness now wraps
  gambleOnce too — after a successful gamble (gold charged AND the pack
  grew) the pushed piece counts toward resDrops when it carries a resist
  affix; broke/pack-full refusals leave no trace. Ground pickup + gamble are
  the COMPLETE set of gear-into-pack funnels (the shrine sells consumables
  only — SHOP_STOCK), so resDrops is end-to-end honest again — the "read the
  pair together" nuance is retired with the funnel closed. Verified:
  deterministic probe battery (resist +1 / plain +0 / both refusals +0 /
  frost +1 / shock +1 / restore clean); gate sequence 3/3 PASS with the
  funnel exercised organically (gate C: 5 gambles, resDrops 4 / maxRes 58).
  The scheduling half (a weekly cron) is an operator
  action — recorded in DEVELOPMENT_LOG cycle 42; the user can green-light
  it any time. See DEVELOPMENT_LOG cycles 42/72/73/74/76/77/93.

- **B-044 (cycle 41): arena rim torches.** The warden lair (B-036) sits
  outside the far room's rect, so the room-edge torch pass never reached
  it — the arena was lit by the player's light + the warden's glow alone.
  New boss-depth-only pass rings the arena rim with up to one torch per
  45° sector (each sector keeps its outermost VOID-adjacent arena tile;
  doorways stay torch-free by construction). Pure render data — the
  existing explored-gated lighting passes ride it for free; `rim: true`
  is the tuning flag. Verified: 874/874 node probes (count 4–8, geometry,
  one-per-sector, determinism, non-boss floors byte-identical), live depth
  5 (8 rim torches, 0 violations, boss centred, stair sealed), depth 1
  unchanged, screenshot vision-clean (the lair reads as a lit place),
  0 errors. See DEVELOPMENT_LOG cycle 41.

- **B-043 (cycle 41): sockets on ground drops.** The ground hover label —
  the actual "is this worth a bag slot?" decision point — never showed
  sockets (B-040 put them only in the inventory tooltip). The label stack
  gained a socket line: unid teases the count D2-style ("◊ N socket(s)"),
  identified reuses `socketSummary` verbatim ("◊ N open sockets" / "◊ ◆▲
  socketed" — dropped gear keeps seated runes). Rarity-agnostic (commons
  socket too). Verified: all four states exact through a lootLabel capture
  wrapper with order checks + a socketless control, pickup-click regression
  green, screenshot vision check (◊ renders, no tofu), 0 errors. See
  DEVELOPMENT_LOG cycle 41.

- **B-032 (cycle 40): the automated robustness soak — harness + two real
  finds.** js/soak.js (loads only under `?soak`): hijacks rAF, drives
  frame() on a synthetic clock (~640 steps/s — 30 sim-min in ~2.7 min
  wall), sim-time setTimeout scheduler (deterministic death overlay /
  toasts), throttled render coverage, and a bot that plays all three
  classes (hunt + tap-cast skills + potions + loot + shrine buy/salvage +
  inventory manage + descend + Rise Again with class rotation and
  dailies). Error sweep at every layer (per-step try/catch with context,
  window listeners, console.error) + a 90-s stuck watchdog. First soak
  runs: 30 sim-min Ember = 108k steps, 610 kills, depth 10 ×2, **2 NG+
  promotions (both wardens felled — the B-037 ladder exercised
  end-to-end for the first time)**, 0 errors; Hell-tier soaks exercised
  death → overlay → Rise Again → rotation. **Find #1 (game bug): the
  Duskshot wall deadlock** — the ranger stopped at ARROW_RANGE and fired
  with NO LoS check, so a wall-shielded target inside bow range deadlocked
  her forever (reproduced deterministically, fixed: standing-and-firing
  now requires hasLineOfSight; melee byte-identical). **Find #2 (harness
  bug, fixed in-cycle): the synthetic clock never advanced** — every frame
  ran dt=0 and the world was frozen from step 2 while the bot "played"
  (caught by wrapping updatePlayer and dumping branch state). Also:
  negative-dt clamp in frame() (clock-jump insurance), normal-page
  regression green (harness undefined without ?soak; menu/move/summon/
  inventory/automap/daily-seed probes; 0 errors). See DEVELOPMENT_LOG
  cycle 40.

- **B-042 (cycle 39): hover comparison — USER REPORT.** "hovering an item in
  the inventory should compare it to the currently equiped item." Inventory
  tooltips now carry a "vs <worn item>" section between the socket strip and
  the flavor line: per-stat-group deltas (Damage & Fire as combined min/max
  ranges, plus Defense, Life, Mana, Critical, Movement, Life steal), green
  (+) / red (−) D2-style, with a grey "Stats identical" line when nothing
  differs. Guardrails: the worn item never compares (it IS the baseline —
  identity check vs P.equip); an empty slot shows nothing (equipping is a
  pure gain); unidentified gear never compares (no stat leaks — the unid
  branch returns first); rings compare against the worn ring (ringA first,
  else ringB). Verified: exact delta math, all four guardrails, real CDP
  hover renders the section at the cursor, 0 errors. See DEVELOPMENT_LOG
  cycle 39.

- **B-041 (cycle 38): click-and-drag steering — USER REPORT.** "click and drag
  controls should work." The mouse had no drag handling at all — a press fired
  the click order and nothing more (touch drag-steering existed since B-013,
  but the mouse was second-class). Fix: mouse drag-steer mirrors the touch
  joystick — the click order still fires on mousedown (instant response),
  crossing the 12px drag threshold activates the same steering (cancels the
  walk), mouseup/blur ends it; right button stays skill-only. Verified with
  real CDP events: right-drag → joy [1,0], path cleared, player moved screen-
  right (+3.14/−3.0 tiles), release resets; 5px wiggle doesn't steer; plain
  click still paths; right press+drag cast the bolt (mp 50→30) with no
  steering; touch smoke intact; 0 errors. See DEVELOPMENT_LOG cycle 38.

- **B-040 (cycle 37): sockets you can actually find — USER REPORT.** "I played
  a few runs and never found an item with sockets." Diagnosis: the rolls were
  working fine (28% + 2%/depth, seeded RNG, preserved through identify) — but
  sockets were nearly INVISIBLE: the hover tooltip (itemStatLines) had no
  socket line at all, the pickup toast said nothing about them, and the only
  surface showing them was the tiny inventory sub-line. Fix: tooltip line
  ("◊ N open sockets" / "◊ ◆▲ socketed" when full), ◊N marker on the pickup
  toast, rate bump (floor 0.28→0.34, double 0.3→0.35), and rune fuel
  2.5%→4%/kill so the loop stays alive. Verified: 44.1% of non-unique drops
  socketed at depth 3 (14.2% double), both tooltip states + the socketless
  case, toast "Picked up: … ◊2", identify preserves sockets, rune rate ~4%,
  0 errors. See DEVELOPMENT_LOG cycle 37.

- **B-039 (cycle 36): doorways fit the wardens — USER REPORT.** "the floor 5
  boss can't get through doorways to attack you." Root cause: moveWithCollision
  checks a 4-corner AABB of radius r — boss r 0.6/0.68 exceeds the 1-tile
  corridor half-width (0.5), so wardens were physically blocked at every
  threshold even though A* found the path. Same bug, silently: Gravebound
  Brutes (0.52) and champion brutes (0.65) also couldn't fit doorways. Fix:
  separate MOVE radius — every monster/boss spawns with moveR = min(r, 0.42)
  (fits 1-tile doorways with margin); all 13 movement call sites use
  `moveR || r`; visual/combat r unchanged (rendering, B-035 push-out, attack
  reach). Verified: doorway physics unit (r 0.6 blocked / 0.42 passes the same
  gap), 38-tile boss traverse with no stalls, 15-tile reach + melee engagement,
  husk radius unchanged (0.36), King floor ✓, 0 errors. See DEVELOPMENT_LOG
  cycle 36.

- **B-038 (cycle 35): the choir fights — USER REPORT.** "the summoned skeletons
  are useless, they dont really attack monsters or follow close enough. they
  should be a little stronger." Diagnosis + fixes: (1) target acquisition
  latched onto the NEAREST monster even through walls — skeletons ground into
  geometry instead of fighting; acquisition is now LoS-first (visible prey
  beats pathable prey), 10-tile acquire / 13-tile keep. (2) Speed 2.7 vs the
  player's 4.3 meant the choir fell behind — now 3.5 (bulwark 3.0), hover
  radius tightened 3.2 → 2.4. (3) Strength: base bump (hp 16+5/lvl → 22+6/lvl,
  dmg 2-5 → 3-6, swings 0.9s → 0.7s) PLUS the depth/tier scaling the choir
  never had (cycle 34's NG+ scaled everything else): `retuneMinion()`
  recomputes hp/dmg/speed from current depth + tier (soft sqrt on the tier
  multipliers) at summon AND on every depth change — the choir descends and
  hardens with the run. Verified: Lv1 skeleton 30hp / 3-6 dmg / speed 3.5;
  husk killed in ~2.5s (trajectory 17→12→9→3→dead, skeleton tanked 4 back);
  follow closes 7 tiles in <3s; depth-5 retune 39hp / ×1.3 dmg (damage kept,
  bonus gained); torment retune 54hp / ×1.57; 0 errors. See DEVELOPMENT_LOG
  cycle 35.

- **B-037 (cycle 34): the King promotes — runs are no longer finite — USER REQUEST.**
  "instead of ending the run after the final boss is defeated let the player
  progress to the next difficulty and start back on floor one. Difficulty ramps
  up with noticeably stronger monsters and the loot gets better." Slaying The
  Ashen King now PROMOTES the run: Normal → Torment → Hell (the menu picker
  follows the earned promotion), and the same character descends again from
  floor 1. Tier multipliers make monsters noticeably stronger (verified: depth-1
  husk 17→32 HP, ×1.88≈1.9 on Torment) and lootDepth pays NG+ loot (+3/+6 item
  levels per tier; verified min ilvl 4 vs 1–3 on floor 1). Past Hell: THE CROWN
  REFORGES — each Clock compounds every Hell multiplier +30% (linear on purpose;
  verified ×1.3 at Clock 1) and +2 loot depth. Records (Kings counter, best
  depth) moved into the promotion path; the victory overlay is intentionally
  unreachable (kept for a future true-ending). newRun resets the NG+ counters.
  Verified: full ladder (3 Kings), crown math, whisperer non-promotion
  regression, carry-over (level/gold — the King's xp even levels you mid-
  promotion), 0 errors. See DEVELOPMENT_LOG cycle 34.

- **B-036 (cycle 33): boss arenas + the stair as the reward — USER REPORT.**
  "the boss fights should be in more open areas and the stairs should not show
  up until after a boss is defeated." Boss depths now carve the far room into a
  wide open circular arena (R = clamp(7..11), ~99% open floor; boundary-clipped
  rim tiles read as wall) with the warden holding the centre. The stair is
  SEALED — a plain floor tile, off the map, no hint, no draw — until the warden
  falls, when it surfaces (tile flips to STAIRS_DOWN, marked explored, banner +
  toast) as the reward for the kill. The King's depth ends in victory, so it
  never needs the reveal. Verified: arena gen (openFrac 0.99, boss centred,
  sealed tile FLOOR), reveal-on-kill, click-to-descend after reveal, depth-10
  victory path, 0 errors. See DEVELOPMENT_LOG cycle 33.

- **B-035 (cycle 33): monsters respect the player's space — USER REPORT.**
  "it's possible for the monster to get ontop of the player and then attacks
  miss." Separation was monster-vs-monster only, so monsters stood inside the
  player sprite — and the 0.5 s i-frame window then silently absorbed the
  swarm's swings, which read as whiffs. Fix: hard wall-safe push-out keeps
  every monster at contact distance (m.r + P.r); the player still passes
  THROUGH monsters (kiting stays legal); exact overlaps nudge deterministically
  (wobble phase — seeded RNG untouched). Absorbed hits now READ as hits: pale
  spark + clank on i-frame/bone-block absorbs. Verified: exact-overlap push-out
  (0.935 ≥ minD 0.7, not in wall), attack from contact lands (55→48), absorb
  holds (48→43 then flat), 0 errors.

- **B-034 (cycle 33): the stair answers a click, not a footprint — USER REPORT.**
  "walking over a stairway should not activate it you should need to click it."
  The step-on auto-descend (frame-loop check, B-005 era) is gone; clicking the
  stair is now an order — walk over and descend on arrival (P.descendOnArrival,
  cancelled by any newer order: move/attack/pickup/shop/joystick), or act at
  once if already standing on it. Ward + victory guards moved verbatim into
  tryDescend(). Hint now reads "▼ CLICK TO DESCEND ▼". Verified: standing
  1.5 s = no descend; click-while-standing descends; click-from-2-tiles walks
  then descends; 0 errors.

- **B-033 (cycle 32): the mouse cursor, made visible — USER REPORT.** The
  canvas carried `cursor:none` since v0.1 and nothing replaced it — `drawCursor`
  only paints hover aids (the faint tile diamond + the red monster ellipse),
  so on desktop the play area had NO visible cursor at all; the touch-device
  override had been papering over it on touch only. Fixed by restoring the
  system cursor (`cursor:default` on `#game`) and deleting the now-redundant
  touch override. Judgment: restore the OS cursor rather than draw a custom
  pointer glyph (a second cursor system over canvas + DOM UI for the same
  outcome); the hover aids stay as the aiming layer on top. Verified: computed
  cursor `default` in menu AND in-run, both `drawCursor` branches exercised by
  real mousemove events, touch-device toggle safe, screenshot vision-clean,
  0 JS errors. See DEVELOPMENT_LOG cycle 32.

- **B-030 (cycle 31): the pack-woken warden announces itself.** The warden's
  wake announcement (roar + "NAME AWAKENS" banner + shake) extracted into one
  shared channel, `announceWardenWake(m)` in bosses.js, called by BOTH wake
  paths — the boss's own idle branch (byte-identical behavior) and the
  pack-alert loop in monsters.js (the cycle-30 discovery: the warden spawns
  last in the monster array and can wake there, before its own AI runs).
  Judgment: mirror the announcement — pillar 3 readable danger (the warden is
  the depth's biggest event; the boss bar alone gives a mid-fight player no
  signal); the B-010 silence convention governs the horde's growl chain, not
  a one-shot unique boss event. The hurt-aggro path (`damageMonster`) stays
  deliberately silent (the attacker already has attention on the warden; D2
  does not banner on first strike). Verified: 12/12 node probes, both wake
  paths stack-attributed in-browser (monsters.js:322 / bosses.js:151) with
  exactly one announcement each, no double-fire, hurt-aggro silent + marked,
  banner-window screenshot vision-clean, click-to-move/Tab/I/Esc regressions
  green, 0 JS errors. See DEVELOPMENT_LOG cycle 31.

- **B-029 (cycle 30): the Codex's seen/unseen layer — the bestiary.** A
  persistent encounter store (js/bestiary.js, six collections keyed to the
  live tables: runes/set pieces/uniques/champion kinds/affixes/wardens)
  marked across every encounter path — rune pickup, identify (sets +
  uniques), all three champion wakes (sight/pack-alert/hurt-aggro) and both
  warden wakes (the boss's own AI AND the pack-alert loop — the latter
  found by stack capture this cycle: the warden spawns last in the monster
  array and can wake before its own AI runs). The codex gained section
  counters, ✓/· not-yet row tags, two new sections (The Wardens, The
  Uniques) and per-piece set rows; bonus glyphs moved ✓→◆ so ✓ only ever
  means "encountered". Judgment: no ??? hiding — unseen entries stay
  readable (the codex's mid-run value is pre-fight reference). Audit
  piggyback: `storeNum` guard — a tampered best* value used to read NaN and
  stick forever. Verified: 16/16 node logic probes, 34/34 static probes,
  every hook live, 6/6 wake-path seeds marked, corrupt-store self-heal,
  tampered-best fallback, codex vision-reviewed (no tofu, counters exact),
  menu + pause paths, full key/move regressions, 0 JS errors. See
  DEVELOPMENT_LOG cycle 30.

- **B-028 (cycle 29): the Codex — a data-driven reference screen.** Six
  sections (The Descent, Rarity Ladder, Champions, Runes, Set Pieces, The
  Tiers) rendered from the LIVE game tables (RARITY_COLOR, CHAMP_AFFIXES,
  RUNES, SETS, TIERS, zoneName) so it can never drift from the game; effect
  prose stays qualitative where it would quote inline constants (source
  named in code comments). Reachable from the menu AND the pause screen (run
  stays frozen; back button returns to whichever opened it; Esc closes, I/Tab
  swallowed while open). Fills the KNOWN_ISSUES "no player-facing bestiary
  preview" gap. Verified: static probe (refs/DOM ids/load order/B-027 order),
  all six sections + glyphs vision-reviewed (no tofu), menu + pause paths,
  key-guard transitions exact, Tab/I/click-to-move/bolt/nova-gate/Chronicle
  regressions, menu fit at 1440×741 + 812×375, 0 JS errors. See
  DEVELOPMENT_LOG cycle 29.

- **B-027 (cycle 29): HUD level-label freshness.** `killMonster` now refreshes
  the HUD AFTER `gainXp`, so a level-up kill shows the new "Lv N" the same
  frame instead of waiting for the next kill/gold/depth refresh (the banner
  and unlock toasts were never affected). One-line reorder. Verified live:
  a real level-up kill flipped "Lv 1" → "Lv 2" instantly. See DEVELOPMENT_LOG
  cycle 29.

- **B-025 (cycle 28): the third original class — Duskshot, precision/ranged.**
  The roster's first ranged archetype: a frail, high-crit huntress whose
  basic attack IS a projectile (ARROW_RANGE 8 — she holds bow length and
  auto-fires the targeted monster, closing in on farther ones), with Gale
  Volley (five-arrow fan), Windstep (2.4-tile invuln dash) and Impaling
  Arrow (heavy knockback shot) — and eight rune-attuned variants (Keenshot /
  Rending Shot / Galestorm / Siege Volley / Longstep / Breaking Step /
  Skewer / Soulbrand) on the class-agnostic attunement system. Every effect
  rides existing mechanics (pierce, crit re-roll, knockback, drain, fan
  geometry, the invuln window) — no new status systems. Bow + arrow
  rendering, Notched Shortbow starter, four new sfx, third menu card.
  Verified: 60/60 node integrity probes, every variant's math exact through
  deterministic roll stubs, Keenshot's re-roll live (25% vs 8.3% crit over
  120 shots), pierce/knockback/drain/lifesteal all measured live, dash
  geometry exact + wall-safe, badges/toasts/telemetry free, vision-reviewed
  (bow, arrows, glyphs — no tofu), Emberblade/Bone Choir/Tab/I/shrine/
  click-to-move regressions green, 0 JS errors. Completes the v0.5 roster
  goal per the backlog's recorded reading (see ROADMAP). See
  DEVELOPMENT_LOG cycle 28.

- **B-026 (cycle 27): combat & depth teaching hints.** The cycle-26
  `hint()` mechanism extended to the non-loot half of the game — four
  once-per-run toasts at the moment each system first matters: first
  champion wakes (seer OR pack-woken) → read the label + aura ring; arrival
  at a warden floor (depth 5/10) → the stair stays sealed until it falls;
  run start on Torment/Hell → what the tier multiplies (text derived from
  the `TIERS` table, so it can't drift; Normal fires nothing); first Tab
  open → what the automap is for. Judgment: the tier hint fires at run
  start, not the menu row (a menu toast would be wiped by newRun's
  hintSeen reset and sits under the menu overlay). Verified: all four
  triggers through the real game path (real descend click, real Tab
  keydown, real AI wake, loadDepth(5), newRun on both tiers), dedupe
  confirmed (second champion silent, close-map silent, depth-10 silent),
  hintSeen resets per run, screenshot vision-clean, click-to-move/Tab/I
  regressions green, 0 JS errors. See DEVELOPMENT_LOG cycle 27.

- **B-024 (cycle 26): onboarding — contextual first-run hints.** A tiny
  `hint(id, text, color)` system in world.js (reset in newRun next to
  variantSeen/setSeen; ids dedupe) fires one ordinary toast at the moment
  each post-cycle-9 system first becomes relevant: first unid gear → how
  to identify it; zero-scroll refusal → where scrolls come from; first
  rune → pouch → seat → weapon-attunement path (the KNOWN_ISSUES lever,
  pulled proactively); first set piece → what jade means; salvage, twice
  over one id (at the shrine with 3+ items, and a depth ≤ 4 fallback when
  the pack first hits 6); first gold merge → the hoard rule. Toast CSS
  now wraps (max-width min(92vw,620px)) so the longer hints never
  overflow narrow viewports; short toasts unchanged. Verified: all six
  triggers + dedupe + newRun reset fired live in one run, 640px fit
  measured, desktop screenshot vision-clean, click-to-move/Tab
  regressions green, 0 JS errors. See DEVELOPMENT_LOG cycle 26.

- **B-007b (cycle 25): /gold stacks — v0.3 milestone complete.** Gold now
  drops as merging stacks that read by weight: a purse landing within 0.9
  tiles of an existing pile merges into it (first-comer keeps the pile),
  so a pack's gold is one hoard, not visual litter. Four tiers (<20/<80/
  <250/≥250) scale a deterministic coin MOUND — count 4/9/15/24, radius,
  spread and height 3/7/12/18 px — with a crowning coin on heaps and a
  pulsing golden halo on fortunes (both boss hoards land there: Whisperer
  285g, King 650g). Pickup sprays amount-scaled coin particles (3→12 cap)
  and labels use thousands separators. The first flat-scatter design was
  screenshot-flagged as unreadable and rebuilt as mounds in-cycle.
  Verified: 36/36 node probes (tier boundaries, merge geometry incl. the
  0.81 boundary, dropLoot integration, pickup math), live merge to a
  610g fortune pile, staged tier progression vision-reviewed, 1,234g
  pickup → HUD "1,234 gold", 6-kill natural drops, click-to-move/Tab/I/
  shrine regressions, 0 JS errors. See DEVELOPMENT_LOG cycle 25.

- **B-023 (cycle 24): set pieces — the last v0.3 loot item.** A fifth rarity
  (jade `#8fd694`): three original sets, ten fixed-stat pieces — The Ashen
  Court (4 pcs, fire offense: +8–14 Fire / +15% dmg / +18% dmg +8% crit),
  The Silent Choir (3 pcs, tank: +20 life +12 mana / +35 life +10 def +15%
  lifesteal), The Wanderer's Fate (3 pcs, speed/crit: +10% spd / +10% crit
  +10% dmg). Bonuses stack D2-style in recalcStats (`P.setCounts`), tiers
  speak up both ways via diff toasts, sets drop unidentified (base-type
  display — the identify loop reveals them), champions favor them (13.6%),
  boss hoards carry one 35% of the time, salvage pays 70-base, they socket
  like farmable gear. D2 set tooltip: ✓ worn pieces + active/locked tiers.
  Verified: 18/18 node probes (caught + fixed a real slot bug in-cycle),
  exact stat math through the real equip path for all three sets, drop
  sampling across 4 seeds, DOM salvage flow, ground/tooltip/inventory
  screenshot review, 0 JS errors. See DEVELOPMENT_LOG cycle 24.

- **B-022 (cycle 23): boss-vs-minion targeting — the warden answers the
  choir.** Wardens now take focus from skeleton strikes (the B-016
  `!m.boss` guard is gone) and chase/windup/hit the focused skeleton — but
  only while the player is out of their melee reach (`atkRange + 0.6`): a
  warden that can reach you is busy killing you, and its player-targeted
  swing keeps the B-003 skeleton splash (minion-targeted swings don't, the
  regular-monster rule). No sight-pull — only blades drag a warden off its
  stair. The grudge is finite: shatter clears it at once; a 14-tile leash +
  6 s blind clock lapse it back to the player (aging only while the warden
  is actually answering the choir). Signature specials (nova / ember rain /
  crown charge) stay player-gated; Crown Charge's direction is now the
  explicit player vector. Verified: strike-draw brawl (instrumented damage
  cadence exact), player-in-reach override, no-sight-pull, shatter release,
  distance leash, nova/rain gating, charge-toward-player under focus, boss
  death under focus, B-016 regular-monster regression, live Q-summon /
  click-to-move / Tab / I pass, screenshot-clean, 0 JS errors. See
  DEVELOPMENT_LOG cycle 23.

- **B-013 (cycle 22): touch controls + movement fixes — USER PRIORITY.**
  Tap = click (move/attack/pickup through the existing pipeline), drag =
  virtual joystick (iso-corrected direct steering), class-aware skill
  buttons cast on tap (auto-aim bolt/summon helpers), belt potions drink
  on tap, new top-bar sys row (pause/mute/MAP/BAG), responsive HUD tiers
  down to 640 px. Movement fixes from the same feedback: x-ray ghost
  silhouette + ember eyes whenever a wall block occludes the player, and
  wall/void clicks path to the nearest reachable floor (Chebyshev ring
  search). Verified: tap/drag/button playtests, occlusion call-counter +
  pixel forensics, 812×375 layout fit, 0 JS errors. See DEVELOPMENT_LOG
  cycle 22.

- **B-021 (cycle 21): salvage at the Wandering Shrine — the loot loop
  closes** — the shrine panel gains a SALVAGE bench: every pack item listed
  with its breakdown value (rarity-scaled: common 4 / magic 14 / rare 40 /
  unique 130 × ilvl growth; unid pays as common; rune-bound gear refused
  with the reason shown), two-click arm→confirm as the misfire guard, arm
  state reset on leave. The shrine itself now WANDERS: depth 1 (the
  threshold) + depth 4 (before the first warden) — a prerequisite, since
  there is no stair up and gold resets each run, a depth-1-only merchant
  would make salvage provably unusable. Bonus fixes: the shop header's
  pre-existing ~25 px overflow (leave button 4 px past the panel edge since
  cycle 15) and panel/skill-bar overlap on short viewports (top-anchored +
  max-height). Verified: 17/17 node economy probes, 5-seed × 10-depth
  placement matrix (shrine on 1+4 only, deterministic), full DOM-click
  salvage flow, depth-4 greeting + purchase regression, worst-case 24-item
  geometry, 0 JS errors. See DEVELOPMENT_LOG cycle 21.

- **B-017 (cycle 20): corridor-mouth door frames** — every room-corridor
  opening now carries a stone door frame: mouth detection in the generator
  (corridor tile touching a room tile 4-way = a genuine wall opening; one
  deterministic frame per mouth), posts + capital + lintel rendered as
  depth-sorted iso boxes with the lintel split into two separately-sorted
  halves (cycle-6 bone-shard trick) so passing players are occluded
  correctly, fog-gated and viewport-culled like walls, per-band trim
  palettes (bone-dust / pale ash / ember glow / gold — the B-006 pairing
  the item asked for). Pure decoration: no collision, no gameplay hooks.
  In-cycle bug found + fixed: double camera offset (isoBox added ox/oy on
  top of the scene's canvas translate — debug-magenta screenshots + canvas
  pixel forensics caught it). Verified: generator output byte-identical to
  HEAD apart from the new frames data; 1757 frames across 50 dungeons all
  on genuine mouths; pixel-level occlusion proof; Catacombs/Keep/Court
  vision-reviewed clean; walk-through + click-to-move + automap +
  inventory regressions green; 0 JS errors. See DEVELOPMENT_LOG cycle 20.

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
- **B-014 (cycle 17): performance pass — shipped on the data, not the
  theory** — (1) low-end DPR clamp: devices reporting ≤4 cores or ≤4 GB
  memory render at 1× pixels; (2) adaptive frame-time governor: sustained
  >26 ms frames step maxDPR down 0.25 (floor 1×, 6 s cooldown, never up),
  `Render.qualityTick` logged per step; (3) half-resolution lighting mask
  (soft overlay, upscaled on composite; parity max 2/255, ~4× less mask
  fill); (4) floor renderer refactor — `floorTileStatic`/`floorTileSeam`
  shared painters + `dun.exploredVersion` fog-change tracking, verified
  pixel-identical to the pre-cycle renderer (0-diff three-way frame diff).
  The planned offscreen floor cache was built + pixel-verified (0-diff at
  depths 1/7, stairs, full map) but measured SLOWER than direct drawing in
  the CPU-rasterized test browser and was reverted — parked as B-020 for
  GPU-hardware re-evaluation. Light-sprite experiment also measured slower
  and reverted. See DEVELOPMENT_LOG cycle 17.
- **B-012a (cycle 18): The Chronicle — daily seed + hall of fame + run
  history** — new js/chronicle.js: the daily seed is a pure function of
  the UTC date (FNV-1a over "emberfall.daily." + the day key), so every
  browser descends the same dungeon on the same day; the menu advertises
  today's seed and a **Daily Descent** button starts the fixed-seed run
  (Rise Again retries in the same mode). A **hall of fame** (deepest /
  most slain / most gold / swiftest King) persists in its own
  localStorage store — outliving the rolling 60-run ledger — with a
  one-time backfill migration for pre-B-012 ledger runs. The **Chronicle
  screen** shows the four cards + a window summary + a newest-12 runs
  table with `· daily` chips and the ledger's cause-of-death lines.
  Ledger records now carry a `mode` field; the balance report counts
  dailies; HUD/death seed readouts mark daily runs. Difficulty tiers
  split out as B-012b. See DEVELOPMENT_LOG cycle 18.
- **B-012b (cycle 19): difficulty tiers — Normal / Torment / Hell** — the
  last piece of B-012. Three tiers on a `TIERS` table (js/monsters.js):
  Normal is the tuned baseline (byte-identical balance), Torment (life
  ×1.9 · damage ×1.45 · xp ×1.5 · gold ×1.35) and Hell (×3.1 / ×2.1 /
  ×2.2 / ×1.8) multiply `scaleForDepth` so every hp-scaling caller
  inherits them, scale boss hp/dmg/xp + nova/ember-rain/crown burns +
  monster/summon damage + gold drops, and pay richer xp/gold. Unlocks are
  victory-gated through the real boss-death path (Whisperer → Torment,
  King → Hell, persisted flags + unlock toasts). Menu tier picker
  (locked tiers dimmed with their hint), tier marker on the HUD/death/
  victory seed lines, `tier` field on ledger records, `· tier` chip in
  the chronicle table; stale persisted tiers re-validate against the
  unlock flags on load. Bonus fix found by this cycle's screenshot
  review: overlays now scroll on short viewports (`safe center` +
  overflow) instead of clipping, and the pinned menu credit hides below
  900 px height where it could only collide. See DEVELOPMENT_LOG cycle 19.

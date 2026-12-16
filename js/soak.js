// ---------- B-032: automated robustness soak ----------
// Loaded ONLY when the URL carries ?soak (see the conditional loader in
// index.html) — normal play never touches this file.
//
// Purpose: long headless play sessions — all three classes, depth jumps,
// champion/boss encounters, inventory/shrine flows — with an error sweep at
// every step. Rare-path exceptions are what the per-cycle stack-capture
// probes keep finding one at a time; a systematic soak surfaces them in
// bulk and seeds the ledger with early outcome data.
//
// How it works:
//  - requestAnimationFrame is hijacked (the live loop dies after its pending
//    frame) and frame() is driven manually with synthetic timestamps: no
//    vsync, no wall-clock budget — minutes of sim in seconds of wall time.
//  - renderGame is throttled to every Nth frame (draw-path coverage without
//    dominating wall time); UI.updateFrame/updateBossbar are stubbed (they
//    are pure per-step DOM writes).
//  - setTimeout is rerouted through a SIM-TIME scheduler, so the death
//    overlay (+1 s), toasts and banners behave exactly as for a real player
//    — deterministically. clearTimeout is rerouted with it (ids >= 100000
//    are sim ids; the only real timer in flight is the soak's own chunk
//    scheduler, which keeps the saved originals).
//  - A bot plays: hunts the nearest living monster on the depth (chase +
//    auto-attack ride the real target AI), class-aware tap-cast skills
//    (mobileCastSkill — the touch-button path), potions under pressure,
//    click-pickup loot orders, NPC detours (B-096: shrine buy+salvage and
//    peddler gamble — time-boxed cleared-floor visits; the descend/loot
//    branches hold off while a visit walk is in flight), inventory
//    management (identify / socket / equip / drop), descend orders on
//    cleared floors (the real click-to-descend path via descendOnArrival),
//    and Rise Again on death with class rotation + occasional dailies.
//  - B-100: the elemental counters ride along — count-only wraps of the
//    three B-098 funnels (hurtPlayer / damageMonster / pickupGroundItem)
//    plus a per-step P.stats resist sample: elemental monster blows taken,
//    player elemental hits dealt, resist gear that entered the pack (B-128:
//    ground pickup AND the peddler's gamble funnel — the complete set of
//    gear-into-pack doors, the shop sells consumables only), and the
//    highest resist actually worn — the stacking mechanic's end-to-end
//    proof. The wraps never change what they call through to.
//  - B-106: the inventory/shop management funnels get the same treatment —
//    count-only wraps of the six manageInventory/manageShop sites
//    (identifyItem / socketRuneOnItem / equipFromInv / dropFromInv /
//    buyShopItem / salvageShopItem) with tries + honest successes, plus
//    per-step fuel samples (max runes held / max scrolls held). The bot
//    ran these paths since cycle 40 and the gate NEVER measured them —
//    the cycle-72 dead-branch discipline applied to the loot-management
//    half of the bot (the NPC half got measured in cycle 72; this is the
//    other half). Successes are end-to-end honest: identify counts only
//    when the scroll actually spent, socket only on the true return,
//    equip/drop only when the item actually LEFT the pack.
//  - B-102: per-run storage isolation — every emberfall.* key is snapshot
//    at start and restored at finish, so sequential gates in one browser
//    profile cannot contaminate each other (cycle 73's recorded finding).
//  - Errors are captured at every layer: per-step try/catch with full
//    context (state/depth/class/hp), window error + unhandledrejection
//    listeners, and a console.error wrapper. Soft "stuck" signals (no
//    kills/depth progress for 90 s) are recorded as warns, not errors.
//
// API (console or CDP):
//   Soak.start({ minutes: 30, classes: "ember,bone,ranger", promote: 0, daily: false, die: false })
//   Soak.report()   // JSON-able summary
//   Soak.stop()     // halt + restore every override
// With ?soak=1&minutes=30 in the URL the soak auto-starts on load.
//
// B-045 knobs (the cycle-40 coverage gaps):
//   promote=N  — after EVERY run start (including each Rise Again), call
//                promoteDifficulty() N times. From Normal, N=3 walks the
//                full B-037 ladder into the Crown Reforges branch (Clock 1)
//                and keeps it across deaths, so the compounded tier
//                multipliers are exercised all soak instead of once-maybe.
//                N is clamped to [0, 12].
//   daily=1    — force daily mode on EVERY run (the every-7th-run daily
//                becomes every run), exercising the fixed-seed path through
//                the bot's rotation instead of only via direct probe.
//   die=1      — B-111: the run-terminator sweep. After DIE_AFTER_S sim
//                seconds of play, the harness kills the player through the
//                REAL hurtPlayer funnel (invuln cleared, the nearest living
//                monster attributed as the killer) — the death overlay, the
//                ledger write, the best-record writes and Rise Again then run
//                for real, once per run, for the whole sweep. The gate bot
//                survived every 30-min gate (recorded since cycle 40: "the
//                soak bot's survival is NOT balance evidence"), so the most
//                repeated lifecycle in a roguelike had never been swept at
//                scale. Pairs with promote=N: applyForcedPromotions re-applies
//                after every Rise Again, so die=1&promote=1 walks the full
//                promotion ladder ACROSS deaths — an intersection no gate had
//                ever covered. deaths joins the report (the showDeath overlay
//                counts every death the sweep went through, organic or forced).

window.Soak = (function () {
  const DT = 1 / 60;               // sim step (s)
  const SIM_ID0 = 100000;          // sim-timer id floor (never collides with real ids in a soak)
  const DIE_AFTER_S = 30;          // B-111: the forced-death sweep's per-run survival window (sim s)

  const S = {
    active: false,
    steps: 0,
    simMs: 0,
    startedWall: 0,
    errorCount: 0,
    errors: [],        // capped at 60
    warns: [],         // capped at 40
    runs: [],          // finished-run records, capped at 60
    runCount: 0,
    maxDepth: 0,
    descents: 0,
    promotions: 0,
    deaths: 0,             // B-111: death overlays the sweep went through (organic or forced — every one)
    maxCrowns: 0,         // B-045: highest GAME.crowns seen (Crown Reforges coverage)
    maxClears: 0,         // B-045: highest GAME.clears seen (NG+ ladder coverage)
    peddlerVisits: 0,     // B-096: peddler tables opened (gamble-state entries)
    gambles: 0,           // B-096: gambles that actually charged gold
    shrineVisits: 0,      // B-096: shrine shops opened (shop-state entries)
    elemHitsTaken: 0,     // B-100: elemental monster blows that reached the player (elem && elemFrac > 0)
    elemDealt: 0,         // B-100: player elemental damage events (fire/frost/shock flags on damageMonster)
    resDrops: 0,          // B-100: resist-affix gear that entered the pack (ground pickup end-to-end; B-128: + the peddler's gamble funnel)
    maxRes: 0,            // B-100: highest single-element resist observed on P.stats
    invIdentTries: 0,     // B-106: identifyItem calls (the bot's manageInventory site)
    identifies: 0,        // B-106: identifies that actually spent a scroll
    gearPicks: 0,         // B-106: ANY gear that left the ground into the pack (demand-side supply)
    socketTries: 0,       // B-106: socketRuneOnItem calls
    sockets: 0,           // B-106: runes actually seated (true return)
    equipTries: 0,        // B-106: equipFromInv calls
    equips: 0,            // B-106: items that actually left the pack for a slot
    dropTries: 0,         // B-106: dropFromInv calls (declutter + the B-084 scatter)
    drops: 0,             // B-106: items that actually left the pack
    buyTries: 0,          // B-106: buyShopItem calls (manageShop at the shrine)
    buys: 0,              // B-106: purchases that actually charged gold
    salvageTries: 0,      // B-106: salvageShopItem calls
    salvages: 0,          // B-106: salvage payouts that actually landed
    maxRunesHeld: 0,      // B-106: highest total rune-pouch count observed (fuel supply)
    maxScrollsHeld: 0,    // B-106: highest scroll count observed (fuel supply)
    audioInit: "not-attempted",
    storageRestored: "n/a", // B-102: true = the run's emberfall.* residue was unwound at finish
  };

  let opts = null;
  let orig = {};          // saved originals
  let simNow = 0;
  let timers = [];        // sim-time scheduler queue: {id, due, fn}
  let timerId = SIM_ID0;
  let chunkHandle = null;
  let deathShown = false;
  let victoryShown = false;
  let classQueue = [];
  let renderCount = 0;
  let B = null;           // per-run bot state
  let storageSnapshot = null; // B-102: emberfall.* key->value at start (null = not snapshotted)

  // ---------- error capture ----------
  function record(layer, e, extra) {
    S.errorCount++;
    if (S.errors.length < 60) {
      S.errors.push({
        layer: layer,
        msg: String((e && e.message) || e),
        stack: String((e && e.stack) || "").split("\n").slice(0, 5).join(" | "),
        simS: Math.round(S.simMs / 1000),
        state: GAME.state, depth: GAME.depth, class: GAME.classId,
        hp: Math.round(P.hp), alive: P.alive,
        extra: extra === undefined ? undefined : String(extra),
      });
    }
  }
  function warn(msg) {
    S.warns.push({ simS: Math.round(S.simMs / 1000), state: GAME.state, depth: GAME.depth, msg: String(msg) });
    if (S.warns.length > 40) S.warns.shift();
  }

  // ---------- sim-time scheduler ----------
  function simSetTimeout(fn, delay) {
    const id = ++timerId;
    timers.push({ id: id, due: simNow + (Number(delay) || 0), fn: fn });
    return id;
  }
  function simClearTimeout(id) {
    if (typeof id === "number" && id >= SIM_ID0) {
      const i = timers.findIndex((t) => t.id === id);
      if (i >= 0) timers.splice(i, 1);
    }
  }
  function drainTimers() {
    if (!timers.length) return;
    const due = timers.filter((t) => t.due <= simNow);
    if (!due.length) return;
    timers = timers.filter((t) => t.due > simNow);
    for (const t of due) {
      try { t.fn(); } catch (e) { record("timer", e); }
    }
  }

  // ---------- bot ----------
  function resetBot() {
    B = {
      targetT: 0, skillT: 0, wanderT: 0, descendT: 0, invT: 8, mapT: 12, shopT: 6,
      peddlerT: 6, errandT: 4, npcHold: 0, gambleDwell: 0, gambleSeen: false, shopSeen: false, // B-096 / B-106 (errand: later than the NPC timers — a contested floor keeps NPC priority)
      npcSeen: {}, // B-096: depth -> visited flags — one visit per NPC per floor per run (cleared on a promotion's depth reset)
      clearedSince: null, // B-106: sim time the floor cleared (null = not cleared); the loot window's anchor
      errandTarget: null, // B-106: the fuel ground item the errand walk is bound for (arrival-release signal)
      invDwell: 0, shopDwell: 0, deadT: 0, diedThisRun: false, // B-111: the forced-death trigger fires once per run
      lastDepth: GAME.depth, lastKills: P.kills, progressT: 0, progressLock: false,
    };
  }

  function skillIdsOf(classId) {
    const cls = CLASSES[classId];
    if (cls && cls.skills) return cls.skills.map((s) => s.id).filter(Boolean);
    return [];
  }

  function nearestLiving() {
    let best = null, bd = 1e18;
    for (const m of monsters) {
      if (m.dead) continue;
      const d = dist2(m.x, m.y, P.x, P.y);
      if (d < bd) { bd = d; best = m; }
    }
    return best;
  }

  // B-096: the NPC-walk hold scales with the path length — a long walk
  // (a frost aura halves walking speed: ~2.4 tiles/s) must finish INSIDE
  // the hold, or the descend branch's 1 s re-issue overwrites it mid-stride
  // and the once-per-floor cap has already spent the visit (measured: a
  // promote=3 sweep that crossed depth 2 without ever reaching the peddler).
  // The 30 s cap covers the longest realistic map diagonal; arrival at the
  // table releases the hold early.
  function holdFor(path) {
    return Math.min(30, Math.max(15, path.length * 0.7));
  }

  function botStep() {
    const st = GAME.state;
    // B-096: visit-edge flags — reset the moment the state leaves, so the
    // next opening counts as a fresh visit (the counters live on S).
    if (st !== "gamble") B.gambleSeen = false;
    if (st !== "shop") B.shopSeen = false;
    // B-111: the forced-death trigger (die=1) — the run-terminator lifecycle
    // (hurtPlayer -> onPlayerDeath -> ledger/best writes -> showDeath -> Rise
    // Again) swept at scale instead of left to stochastic organic deaths. The
    // kill rides the REAL funnel: invuln cleared (an i-frame must not swallow
    // the sweep), the nearest living monster attributed (the ledger learns a
    // real killer; none alive walks the src-null path), and the diedThisRun
    // latch keeps exactly one death per run even if a frame re-enters.
    if (opts.die && st === "playing" && P.alive && !B.diedThisRun && GAME.runTime >= DIE_AFTER_S) {
      B.diedThisRun = true;
      try {
        const killer = nearestLiving();
        P.invulnT = 0;
        hurtPlayer(9999, killer || null);
      } catch (e) { record("die", e); }
    }

    if (st === "playing" && P.alive) {
      // --- potions under pressure ---
      if (P.potionCd <= 0) {
        if (P.hp < P.stats.maxHp * 0.45 && P.potions.hp > 0) drinkPotion("hp");
        else if (P.mp < P.stats.maxMp * 0.3 && P.potions.mp > 0) drinkPotion("mp");
      }

      // Floor cleared (no living monsters)? Hoisted once per step — the
      // descend branch and the wander gate below both read it. (Cycle 43:
      // the recurring cleared-floor stall warn — cycles 42+43, "monsters 0,
      // target none" — traced to the random-wander branch re-issuing paths
      // (descendOnArrival = false) over the descend branch's stair path
      // every 1.2 s, so the bot random-walked cleared floors instead of
      // descending. On cleared floors the bot's job is loot + descend;
      // wandering there only fights the stair order.)
      const floorCleared = !monsters.some((m) => !m.dead);
      // B-106: the LOOT WINDOW — a cleared floor gets 10 sim-seconds of loot
      // before the descend branch re-issues stair orders. Measured (cycle 76,
      // 6-min promote=3 sweep): the descend branch's 1.0 s cadence won every
      // race against the loot branch's 1.2 s, so the bot's cleared-floor
      // window was a few seconds — the pack stayed near-empty (2 identifies,
      // 1 equip, 0 drops in six minutes), which starved the demand side of
      // the rune loop (no socketed gear in the pack to seat held runes into:
      // maxRunesHeld 1 with socketTries 0) and left the gear-heavy paths
      // (socket/equip/drop/salvage variety) unexercised. The window is
      // TIME-BOXED — descend resumes unconditionally after it, so it cannot
      // stall a floor (the B-046/B-068 lesson: every parked branch here is
      // bounded). clearedSince resets when the floor re-fills (a summon wave
      // re-opens the fight; the window re-arms when it clears again).
      if (floorCleared) { if (B.clearedSince === null) B.clearedSince = simNow; }
      else B.clearedSince = null;
      const lootWindowOpen = B.clearedSince !== null && (simNow - B.clearedSince) < 10000;

      // --- hunting: keep a live target; the real target AI chases + swings ---
      B.targetT -= DT;
      if (B.targetT <= 0) {
        B.targetT = 0.4;
        let tm = P.target;
        if (!tm || tm.dead || dist2(tm.x, tm.y, P.x, P.y) > 900) tm = nearestLiving(); // 30 tiles
        if (tm !== P.target) {
          P.target = tm;
          if (tm) { P.path = []; P.pickupItem = null; P.descendOnArrival = false; P.shopWalk = false; P.peddlerWalk = false; } // B-096: ...and the peddler walk (B-053's soak hygiene, extended)
        }
      }

      // --- skills: the class-aware tap-cast path (same buttons touch uses) ---
      B.skillT -= DT;
      if (B.skillT <= 0) {
        B.skillT = 0.7;
        for (const id of skillIdsOf(GAME.classId)) {
          try { mobileCastSkill(id); } catch (e) { record("skill:" + id, e); }
        }
      }

      // --- B-096: the NPC hold decays here. While it stands, the descend +
      // loot branches hold off so their 1 s / 1.2 s cadences cannot overwrite
      // an in-flight NPC walk (the shrine branch below owns the hold). ---
      if (B.npcHold > 0) B.npcHold = Math.max(0, B.npcHold - DT);

      // --- descend on a cleared floor (the real click-to-descend order) ---
      B.descendT -= DT;
      if (B.descendT <= 0 && GAME.dun && GAME.dun.stairs) {
        B.descendT = 1.0;
        if (floorCleared && B.npcHold <= 0 && !lootWindowOpen) { // B-096: an NPC detour in flight owns the path; B-106: the cleared-floor loot window owns it first
          const sh = GAME.dun.stairs;
          if (tileTypeAt(GAME.dun, Math.floor(P.x), Math.floor(P.y)) === T.STAIRS_DOWN) {
            tryDescend();
          } else if (tileTypeAt(GAME.dun, sh.x, sh.y) === T.STAIRS_DOWN) {
            const path = findPath(GAME.dun, Math.floor(P.x), Math.floor(P.y), sh.x, sh.y);
            if (path.length) { P.target = null; P.pickupItem = null; P.path = path; P.descendOnArrival = true; }
          }
        }
      }

      // --- loot + wander (only when no target is locked) ---
      // B-106: on a CLEARED floor the loot branch owns the window and the
      // window owns it — once the window closes, descend takes the floor and
      // no more gear orders can overwrite the stair path. The ungated version
      // was the cycle-76 v=2 stall-warn mechanism (a successful gear pickup —
      // unlike B-068's refused ones — still overwrote the stair path every
      // 1.2 s, so a gear-rich cleared floor could defer the descent
      // indefinitely; the watchdog's 90 s kill/depth clock caught it once).
      // Live floors keep the old behavior (loot between fights).
      B.wanderT -= DT;
      if (B.wanderT <= 0 && !P.target && (lootWindowOpen || !floorCleared)) {
        B.wanderT = 1.2;
        let bestG = null, bd = 64; // 8 tiles
        for (const g of groundItems) {
          if (g.kind !== "item" || g.noPickup > 0) continue;
          const d = dist2(g.x, g.y, P.x, P.y);
          if (d < bd) { bd = d; bestG = g; }
        }
        // B-068: the pack-full pickup gate. A pickup order issued at INV_MAX
        // is GUARANTEED refused (pickupGroundItem leaves the item on the
        // ground and clears P.pickupItem — world.js), so it can only do one
        // thing: overwrite the descend branch's stair path (this branch runs
        // AFTER it in the same step, with descendOnArrival = false) and
        // re-issue every 1.2 s — the self-sustaining cleared-floor stall
        // (warns in cycles 51, 53 and 55; the third occurrence fired the
        // KNOWN_ISSUES rule "if a third shows up, the repro effort is finally
        // worth more than the parked lever"). The gate loses zero coverage:
        // full-pack pickup orders are ALWAYS refused, so none was ever
        // collectable. Declutter (invT, every 25 s) reopens the branch as
        // soon as there is room.
        if (bestG && !P.pickupItem && P.inv.length < INV_MAX && B.npcHold <= 0) { // B-096: a pickup order would overwrite the NPC walk
          const path = findPath(GAME.dun, Math.floor(P.x), Math.floor(P.y), Math.floor(bestG.x), Math.floor(bestG.y));
          if (path.length) { P.path = path; P.pickupItem = bestG; P.descendOnArrival = false; }
        } else if (!floorCleared) {
          // Random wander — SKIPPED on cleared floors (cycle 43 fix): a
          // cleared floor's job is loot + descend, and these ±12-tile paths
          // (re-issued every 1.2 s with descendOnArrival = false) fought the
          // descend branch's stair path — the mechanism behind the recurring
          // cleared-floor stall warns (cycles 42+43: "monsters 0, target
          // none"). Loot above is deliberate and self-terminating, so it
          // stays; only the unbounded wander is gated.
          const rx = Math.floor(P.x + (Math.random() * 24 - 12));
          const ry = Math.floor(P.y + (Math.random() * 24 - 12));
          const dest = nearestWalkable(GAME.dun, rx, ry, 6);
          if (dest) {
            const path = findPath(GAME.dun, Math.floor(P.x), Math.floor(P.y), dest.x, dest.y);
            if (path.length) { P.path = path; P.descendOnArrival = false; }
          }
        }
      }

      // --- shrine visit: walk it up (the real shopWalk path opens the wares) ---
      // B-096: the visit is a TIME-BOXED detour on a CLEARED floor. The
      // measurement that motivated it: on the pre-B-096 harness this branch
      // fired but NEVER completed — the descend branch's 1 s stair path won
      // every race against the walk (and on uncleared floors the target
      // branch killed it within 0.4 s), and a 3-floor sweep logged 0
      // openShop calls. The fix: cleared-floor only (no target branch to
      // cancel the walk) + B.npcHold parks the descend/loot branches while
      // the walk is in flight (holdFor scales it with the path, capped 30 s,
      // released on arrival — it cannot stall the descent).
      const shr = GAME.dun && GAME.dun.shrine;
      B.shopT -= DT;
      const sKey = "s" + GAME.depth;
      // B-096 addendum: ONE visit per NPC per floor per run. The 20 s re-fire
      // camped cleared floors — the bot walked to the stair, the timer re-fired
      // and pulled it back, and the shrine re-opened on top of it (a measured
      // promote=3 sweep: 17 shrine visits on ONE floor, one 90 s stall warn).
      // The cap keeps the first visit; a promotion's depth reset clears the
      // map in trackProgress, so NG+ rebirth floors visit afresh.
      if (shr && floorCleared && B.npcHold <= 0 && B.shopT <= 0 && !B.npcSeen[sKey]) {
        B.shopT = 20;
        B.npcSeen[sKey] = true;
        if (dist2(shr.x, shr.y, P.x, P.y) <= 2.6 * 2.6) {
          openShop(); // standing on top of it — the click contract's near branch
        } else {
          const path = findPath(GAME.dun, Math.floor(P.x), Math.floor(P.y), Math.floor(shr.x), Math.floor(shr.y));
          if (path.length) { P.target = null; P.pickupItem = null; P.descendOnArrival = false; P.peddlerWalk = false; P.path = path; P.shopWalk = true; B.npcHold = holdFor(path); }
        }
      }

      // --- B-096: the peddler's beat (depths 2 & 6) — same contract, same hold, same cap ---
      const ped = GAME.dun && GAME.dun.peddler;
      B.peddlerT -= DT;
      const pKey = "p" + GAME.depth;
      if (ped && floorCleared && B.npcHold <= 0 && B.peddlerT <= 0 && !B.npcSeen[pKey]) {
        B.peddlerT = 20;
        B.npcSeen[pKey] = true;
        if (dist2(ped.x, ped.y, P.x, P.y) <= 2.6 * 2.6) {
          openGamble(); // the act-at-once branch of the click contract
        } else {
          const path = findPath(GAME.dun, Math.floor(P.x), Math.floor(P.y), Math.floor(ped.x), Math.floor(ped.y));
          if (path.length) { P.target = null; P.pickupItem = null; P.descendOnArrival = false; P.shopWalk = false; P.path = path; P.peddlerWalk = true; B.npcHold = holdFor(path); }
        }
      }

      // --- B-106: the errand — deliberately fetch rune/scroll FUEL, the
      // supply the manageInventory branch consumes. Measured DEAD (cycle 76,
      // 6-min promote=3 sweep): runes drop at 4%/kill but the bot NEVER
      // walked over one (maxRunesHeld 0 across the whole sweep) — walk-over
      // pickup is incidental (0.45-tile radius; the bot paths to monsters,
      // stairs and gear, never to fuel), so socketTries sat at 0 and the
      // rune-attunement loop (B-009/B-019 variants, B-055's cd overlay) had
      // zero soak coverage. The contract mirrors the NPC branches exactly:
      // cleared-floor-gated (the target branch kills walks on live floors —
      // cycle 72), B.npcHold parks descend/loot while the walk is in flight,
      // holdFor scales with the path, ONE errand per floor per run (the
      // B-096 camping cap). Scroll supply rides the same walk (the nearest
      // fuel of either kind); arrival is walk-over by construction — the
      // path ends on the fuel's own tile and updateGround's 0.45-tile radius
      // claims it. An unreachable/failed errand simply spends the cap.
      // B-106 sequencing: the errand fires AFTER the loot window closes
      // (!lootWindowOpen) — its hold parks the loot branch for up to 30 s,
      // and an errand fired inside the window would eat it whole (the v=3
      // measurement: window + errand on the same floor left gearPicks 0).
      // The cleared-floor sequence is now: loot window -> errand -> descend,
      // every step bounded.
      B.errandT -= DT;
      // B-106: errand arrival — the NPC branches release the hold on their
      // state entry; an errand has none, so the ground/arrival state IS the
      // signal: the fuel left the ground (walk-over claimed it) or the path
      // ran out (arrived; a near-miss just fails the errand) -> release.
      // The hold decays unconditionally every step regardless (<= 30 s cap),
      // so a release is an optimization, never a correctness dependency.
      if (B.errandTarget) {
        if (groundItems.indexOf(B.errandTarget) < 0 || !P.path.length) { B.errandTarget = null; B.npcHold = 0; }
      }
      if (B.errandT <= 0 && floorCleared && !P.target && B.npcHold <= 0 && !P.pickupItem && !lootWindowOpen) {
        B.errandT = 20;
        const eKey = "e" + GAME.depth;
        if (!B.npcSeen[eKey]) {
          B.npcSeen[eKey] = true;
          let bestE = null, beD = 144; // 12 tiles
          for (const g of groundItems) {
            if (g.kind !== "rune" && g.kind !== "scroll") continue;
            const d = dist2(g.x, g.y, P.x, P.y);
            if (d < beD) { beD = d; bestE = g; }
          }
          if (bestE) {
            const path = findPath(GAME.dun, Math.floor(P.x), Math.floor(P.y), Math.floor(bestE.x), Math.floor(bestE.y));
            if (path.length) { P.target = null; P.descendOnArrival = false; P.shopWalk = false; P.peddlerWalk = false; P.path = path; B.npcHold = holdFor(path); B.errandTarget = bestE; }
          }
        }
      }

      // --- inventory management ---
      B.invT -= DT;
      if (B.invT <= 0) { B.invT = 25; toggleInventory(true); }

      // --- automap blink (open + close in one breath: both paths, no stuck state) ---
      B.mapT -= DT;
      if (B.mapT <= 0) { B.mapT = 18; try { toggleMap(); toggleMap(); } catch (e) { record("map", e); } }
    }
    else if (st === "inv") {
      B.invDwell -= DT;
      if (B.invDwell <= 0) { B.invDwell = 0.4; manageInventory(); toggleInventory(false); }
    }
    else if (st === "shop") {
      // B-096: count the visit once; the walk's job is done — release the hold
      if (!B.shopSeen) { B.shopSeen = true; S.shrineVisits++; B.npcHold = 0; }
      B.shopDwell -= DT;
      if (B.shopDwell <= 0) { B.shopDwell = 0.6; manageShop(); closeShop(); }
    }
    // B-096: the peddler's table — the shop branch's shape: count the visit
    // once, gamble once when affordable and there is room, then close.
    else if (st === "gamble") {
      if (!B.gambleSeen) { B.gambleSeen = true; S.peddlerVisits++; B.npcHold = 0; }
      B.gambleDwell -= DT;
      if (B.gambleDwell <= 0) {
        B.gambleDwell = 0.6;
        if (P.gold >= gambleCost() && P.inv.length < INV_MAX) { // gambleOnce re-checks both; the pre-check keeps its toasts quiet
          const g0 = P.gold;
          try { gambleOnce(); } catch (e) { record("gamble", e); }
          if (P.gold < g0) S.gambles++; // the coin charged: a real gamble landed
        }
        try { closeGamble(); } catch (e) { record("gamble.close", e); }
      }
    }
    else if (st === "paused") {
      resumeGame();
    }
    else if (st === "dead") {
      if (deathShown) {
        B.deadT += DT;
        if (B.deadT > 0.8) restartRun(); // the player saw the overlay and clicked Rise Again
      }
    }
    else if (st === "menu" || st === "victory") {
      // should not happen mid-soak (quit is a pause-menu action the bot never
      // takes; victory is unreachable since B-037) — keep the soak alive.
      victoryShown = false; deathShown = false;
      restartRun();
    }
  }

  function manageInventory() {
    // identify the first unid piece while scrolls last
    if (P.scrolls > 0) {
      const i = P.inv.findIndex((it) => it && it.unid);
      if (i >= 0) identifyItem(i);
    }
    // seat any held rune on identified gear with an open socket
    const runeIds = Object.keys(P.runes).filter((r) => P.runes[r] > 0);
    if (runeIds.length) {
      for (let i = 0; i < P.inv.length; i++) {
        const it = P.inv[i];
        if (!it || it.unid || !it.sockets || it.runes.length >= it.sockets) continue;
        if (socketRuneOnItem(i, runeIds[0])) break;
      }
    }
    // equip the first identified piece once the pack has something to swap
    const j = P.inv.findIndex((it) => it && !it.unid);
    if (j >= 0 && P.inv.length > 2) equipFromInv(j);
    // declutter: drop common junk (or the last piece) when the pack is heavy
    if (P.inv.length >= INV_MAX - 1) {
      const k = P.inv.findIndex((it) => it && !it.unid && it.rarity === "common");
      dropFromInv(k >= 0 ? k : P.inv.length - 1);
    }
  }

  function manageShop() {
    // buy what we can afford, keeping a float for potions later
    for (const row of SHOP_STOCK) {
      if (P.gold >= row.price + 30) { try { buyShopItem(row.id); } catch (e) { record("shop.buy", e); } }
    }
    // salvage identified common junk (rune-bound gear is refused by the game)
    for (let i = P.inv.length - 1; i >= 0; i--) {
      const it = P.inv[i];
      if (!it || it.unid || it.rarity !== "common") continue;
      try { salvageShopItem(it.id); } catch (e) { record("shop.salvage", e); }
    }
  }

  // B-045: the forced-promotion probe (the KNOWN_ISSUES-suggested knob).
  // promoteDifficulty() is the real King-fall handler (js/bosses.js) — it
  // advances the tier or, past Hell, REFORGES THE CROWN (GAME.crowns, the
  // compounded-multiplier branch the cycle-40 soak never reached). Calling
  // it right after every run start keeps the promoted state across deaths
  // (newRun resets clears/crowns but NOT the tier), so the whole soak runs
  // under the compounded multipliers instead of one lucky climb.
  function applyForcedPromotions() {
    if (!opts || !opts.promote) return;
    for (let i = 0; i < opts.promote; i++) {
      try { promoteDifficulty(); } catch (e) { record("promote", e); }
    }
  }

  function restartRun() {
    const rec = GAME.lastRunRec;
    S.runs.push({
      class: GAME.classId, mode: GAME.mode, tier: GAME.tier,
      depth: GAME.depth, level: P.level, kills: P.kills, gold: P.gold,
      runTimeS: Math.round(GAME.runTime),
      outcome: rec ? rec.outcome : "death",
      how: rec ? (rec.killer || rec.how || "?") : "?",
      seed: GAME.seed,
    });
    if (S.runs.length > 60) S.runs.shift();
    S.runCount++;
    deathShown = false; victoryShown = false;
    // class rotation; every 7th run is a daily (the fixed-seed path) —
    // B-045: daily=1 forces dailies on EVERY run
    const next = classQueue.length ? classQueue.shift() : ["ember", "bone", "ranger"][S.runCount % 3];
    const mode = opts.daily ? "daily" : (S.runCount % 7 === 0 ? "daily" : "random");
    try { AudioEngine.init(); } catch (e) { record("audio.init", e); }
    try { newRun(next, mode); } catch (e) { record("newRun", e); }
    applyForcedPromotions(); // B-045: the promoted/crown state survives deaths
    resetBot();
  }

  function trackProgress() {
    if (!GAME.dun || !B) return;
    if (GAME.depth > B.lastDepth) { S.descents++; B.lastDepth = GAME.depth; B.progressT = 0; B.progressLock = false; }
    else if (GAME.depth < B.lastDepth) {
      // a reset downward mid-run = an NG+ promotion (the King's Court reforges)
      if (GAME.state === "playing" && P.alive && GAME.clears + GAME.crowns > 0) {
        S.promotions++;
        warn("NG+ promotion — tier " + GAME.tier + ", crowns " + GAME.crowns + ", clears " + GAME.clears);
      }
      B.npcSeen = {}; // B-096: the rebirth floor's NPCs are visited afresh
      B.lastDepth = GAME.depth;
    }
    if (P.kills > B.lastKills) { B.lastKills = P.kills; B.progressT = 0; B.progressLock = false; }
    else B.progressT += DT;
    if (GAME.depth > S.maxDepth) S.maxDepth = GAME.depth;
    // B-045 coverage counters: the Crown Reforges branch and the NG+ ladder
    if ((GAME.crowns || 0) > S.maxCrowns) S.maxCrowns = GAME.crowns || 0;
    if ((GAME.clears || 0) > S.maxClears) S.maxClears = GAME.clears || 0;
    // B-100: the resist stack the player actually wears — the stacking
    // mechanic's end-to-end signal (drop -> pickup -> equip -> recalcStats).
    // Sampled every step: an equip's recalc lands between two tracks.
    if (P.stats.resFire > S.maxRes) S.maxRes = P.stats.resFire;
    if (P.stats.resFrost > S.maxRes) S.maxRes = P.stats.resFrost;
    if (P.stats.resShock > S.maxRes) S.maxRes = P.stats.resShock;
    // B-106: fuel supply samples — did runes/scrolls ever REACH the pouch at
    // all? The tries counters answer "did the bot try"; these answer "was
    // there anything to try with" (a socketTries 0 with maxRunesHeld 0 is a
    // supply gap; with maxRunesHeld > 0 it is a demand/socket gap).
    {
      let rt = 0;
      for (const k in P.runes) rt += P.runes[k];
      if (rt > S.maxRunesHeld) S.maxRunesHeld = rt;
      if (P.scrolls > S.maxScrollsHeld) S.maxScrollsHeld = P.scrolls;
    }
    // stuck watchdog: one warn per episode
    if (!B.progressLock && B.progressT > 90 && GAME.state === "playing" && P.alive) {
      B.progressLock = true;
      warn("no kills/depth progress for 90 s — depth " + GAME.depth + " hp " + Math.round(P.hp) +
        " target " + (P.target ? "live" : "none") + " path " + P.path.length + " monsters " + monsters.length);
    }
  }

  // ---------- the step ----------
  function stepOnce() {
    simNow += DT * 1000;   // THE synthetic clock — frame() derives dt from this
    S.simMs += DT * 1000;  // report counter (starts at 0; simNow starts at wall time)
    S.steps++;
    drainTimers();
    try { botStep(); } catch (e) { record("bot", e); }
    try { frame(simNow); } catch (e) { record("frame", e); }
    try { trackProgress(); } catch (e) { record("track", e); }
  }

  function chunk() {
    chunkHandle = null;
    if (!S.active) return;
    const t0 = performance.now();
    const limit = opts.minutes * 60000;
    for (let i = 0; i < opts.chunkSteps; i++) {
      stepOnce();
      if (!S.active || S.simMs >= limit) break;
    }
    S.lastChunkMs = Math.round(performance.now() - t0);
    if (S.active && S.simMs < limit) {
      chunkHandle = orig.setTimeout.call(window, chunk, 0);
    } else {
      finish("budget-exhausted");
    }
  }

  // ---------- B-102: per-run storage isolation ----------
  // The standing gates share one browser profile, and the game's persistent
  // surface (every emberfall.* key — tier selection, unlocks, records,
  // class, mute, bestiary, chronicle, ledger) survives page loads by design
  // (B-012b's convenience). Cycle 73 recorded the consequence: a promote
  // gate leaves the harder tier selected and the NEXT gate in the same
  // profile boots at it. The harness now snapshots every emberfall.* key at
  // start and restores it at finish: each gate run is self-contained,
  // sequential gates cannot contaminate each other, and a "defaults" gate
  // starts exactly stock without an operator clear. In-run writes (forced
  // promotions, unlocks, records) still happen live during the run — the
  // restore only unwinds the run's residue afterwards. Non-emberfall keys
  // are never touched. Failures are non-fatal (storage-blocked sessions
  // soak fine; the flag reports it).
  function snapshotStorage() {
    storageSnapshot = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.indexOf("emberfall.") === 0) storageSnapshot[k] = localStorage.getItem(k);
      }
    } catch (e) { storageSnapshot = null; /* session-only */ }
  }
  function restoreStorage() {
    if (!storageSnapshot) return false;
    let ok = true;
    try {
      // drop keys the run added that were not in the snapshot ...
      const toRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.indexOf("emberfall.") === 0 &&
          !Object.prototype.hasOwnProperty.call(storageSnapshot, k)) toRemove.push(k);
      }
      for (const k of toRemove) localStorage.removeItem(k);
      // ... and put the snapshot back (changed and removed keys alike)
      for (const k of Object.keys(storageSnapshot)) localStorage.setItem(k, storageSnapshot[k]);
    } catch (e) { ok = false; }
    storageSnapshot = null;
    return ok;
  }

  // ---------- overrides ----------
  function installOverrides() {
    orig = {
      rAF: window.requestAnimationFrame,
      setTimeout: window.setTimeout,
      clearTimeout: window.clearTimeout,
      renderGame: window.renderGame,
      uiUpdateFrame: UI.updateFrame,
      uiUpdateBossbar: UI.updateBossbar,
      uiShowDeath: UI.showDeath,
      uiShowVictory: UI.showVictory,
      hurtPlayer: window.hurtPlayer,
      damageMonster: window.damageMonster,
      pickupGroundItem: window.pickupGroundItem,
      gambleOnce: window.gambleOnce,               // B-128
      identifyItem: window.identifyItem,       // B-106
      socketRuneOnItem: window.socketRuneOnItem, // B-106
      equipFromInv: window.equipFromInv,       // B-106
      dropFromInv: window.dropFromInv,         // B-106
      buyShopItem: window.buyShopItem,         // B-106
      salvageShopItem: window.salvageShopItem, // B-106
      consoleError: console.error,
      onError: null, onRejection: null,
    };
    // the live loop dies after its pending frame; the soak drives frame() itself
    window.requestAnimationFrame = function () { return 0; };
    window.setTimeout = simSetTimeout;
    window.clearTimeout = simClearTimeout;
    // draw-path coverage every Nth frame, not every frame
    window.renderGame = function (dun, dt) {
      if (++renderCount % opts.renderEvery === 0) {
        try { orig.renderGame(dun, dt); } catch (e) { record("render", e); }
      }
    };
    UI.updateFrame = function () {};
    UI.updateBossbar = function () {};
    UI.showDeath = function () {
      deathShown = true;
      S.deaths++; // B-111: every death overlay the sweep went through counts (organic or forced)
      try { orig.uiShowDeath.apply(UI, arguments); } catch (e) { record("showDeath", e); }
    };
    UI.showVictory = function () {
      victoryShown = true;
      try { orig.uiShowVictory.apply(UI, arguments); } catch (e) { record("showVictory", e); }
    };
    // B-100: the elemental coverage wraps — count-only, the calls pass
    // through untouched (the game's own guards apply; the wrappers prove
    // the B-098 paths RUN, they never change what they do). hurtPlayer is
    // the single player-damage funnel (melee, boss swings, ember rain,
    // storm zaps, projectiles); damageMonster the player-dealt funnel
    // (element flags ride opts); pickupGroundItem the drop -> pack funnel —
    // a res piece counts only when it actually LEFT the ground (the
    // INV_MAX refusal leaves it there), so the count is honest end-to-end.
    window.hurtPlayer = function (dmg, src, elem, elemFrac) {
      if (elem && elemFrac > 0) S.elemHitsTaken++;
      return orig.hurtPlayer.apply(null, arguments);
    };
    window.damageMonster = function (m, dmg, opts) {
      if (opts && (opts.fire || opts.frost || opts.shock)) S.elemDealt++;
      return orig.damageMonster.apply(null, arguments);
    };
    window.pickupGroundItem = function (g) {
      const r = orig.pickupGroundItem.apply(null, arguments);
      if (g && g.kind === "item" && groundItems.indexOf(g) < 0) {
        S.gearPicks++; // B-106: ANY gear that left the ground into the pack (demand-side supply)
        if (g.item && g.item.stats &&
          (g.item.stats.resFire || g.item.stats.resFrost || g.item.stats.resShock)) S.resDrops++;
      }
      return r;
    };
    // B-128 (cycle 94): the resDrops funnel had one more door — gambleOnce
    // pushes its prize straight into P.inv (ui.js), never touching the
    // ground, so resist gear WON at the peddler never counted (cycle 93's
    // gate-protocol nuance: a gamble-sourced resist stack reads resDrops 0
    // while maxRes > 0 — the criterion miss that cost cycle 93's first gate
    // C an investigation). Count-only, the same honesty rule as the pickup
    // wrap above: the piece counts only when it actually LEFT the peddler's
    // table into the pack — a broke or pack-full refusal charges no gold and
    // pushes nothing, so neither path leaves a trace. The shop sells
    // consumables only (SHOP_STOCK), so ground pickup + gamble are the
    // COMPLETE set of gear-into-pack funnels; the two wraps together make
    // resDrops end-to-end honest for every door gear can enter.
    window.gambleOnce = function () {
      const g0 = P.gold, n0 = P.inv.length;
      const r = orig.gambleOnce.apply(null, arguments);
      if (P.gold < g0 && P.inv.length > n0) {
        const it = P.inv[P.inv.length - 1]; // the prize gambleOnce just pushed
        if (it && it.stats &&
          (it.stats.resFire || it.stats.resFrost || it.stats.resShock)) S.resDrops++;
      }
      return r;
    };
    // B-106: the inventory/shop management wraps — count-only, the calls
    // pass through untouched. Tries prove the bot's manageInventory/
    // manageShop sites RUN; successes prove the GAME accepted the operation
    // (the honest end-to-end signal — a refused identify/socket/buy leaves
    // no trace otherwise). identify: the scroll actually spent; socket: the
    // true return; equip/drop: the item actually left the pack; buy/salvage:
    // the true returns (both gold-charging).
    window.identifyItem = function (i) {
      S.invIdentTries++;
      const s0 = P.scrolls;
      const r = orig.identifyItem.apply(null, arguments);
      if (P.scrolls < s0) S.identifies++;
      return r;
    };
    window.socketRuneOnItem = function (i, runeId) {
      S.socketTries++;
      const r = orig.socketRuneOnItem.apply(null, arguments);
      if (r === true) S.sockets++;
      return r;
    };
    window.equipFromInv = function (i) {
      S.equipTries++;
      const it = P.inv[i];
      const r = orig.equipFromInv.apply(null, arguments);
      if (it && P.inv.indexOf(it) < 0) S.equips++;
      return r;
    };
    window.dropFromInv = function (i) {
      S.dropTries++;
      const it = P.inv[i];
      const r = orig.dropFromInv.apply(null, arguments);
      if (it && P.inv.indexOf(it) < 0) S.drops++;
      return r;
    };
    window.buyShopItem = function (id) {
      S.buyTries++;
      const r = orig.buyShopItem.apply(null, arguments);
      if (r === true) S.buys++;
      return r;
    };
    window.salvageShopItem = function (id) {
      S.salvageTries++;
      const r = orig.salvageShopItem.apply(null, arguments);
      if (r === true) S.salvages++;
      return r;
    };
    console.error = function () {
      record("console.error", Array.prototype.join.call(arguments, " "));
      orig.consoleError.apply(console, arguments);
    };
    orig.onError = function (ev) { record("window.error", ev.error || ev.message, (ev.filename || "?") + ":" + ev.lineno); };
    orig.onRejection = function (ev) { record("unhandledrejection", ev.reason); };
    window.addEventListener("error", orig.onError);
    window.addEventListener("unhandledrejection", orig.onRejection);
  }

  function restoreOverrides() {
    if (!orig.rAF) return; // never installed
    window.requestAnimationFrame = orig.rAF;
    window.setTimeout = orig.setTimeout;
    window.clearTimeout = orig.clearTimeout;
    window.renderGame = orig.renderGame;
    UI.updateFrame = orig.uiUpdateFrame;
    UI.updateBossbar = orig.uiUpdateBossbar;
    UI.showDeath = orig.uiShowDeath;
    UI.showVictory = orig.uiShowVictory;
    window.hurtPlayer = orig.hurtPlayer;
    window.damageMonster = orig.damageMonster;
    window.pickupGroundItem = orig.pickupGroundItem;
    window.gambleOnce = orig.gambleOnce;                   // B-128
    window.identifyItem = orig.identifyItem;               // B-106
    window.socketRuneOnItem = orig.socketRuneOnItem;       // B-106
    window.equipFromInv = orig.equipFromInv;               // B-106
    window.dropFromInv = orig.dropFromInv;                 // B-106
    window.buyShopItem = orig.buyShopItem;                 // B-106
    window.salvageShopItem = orig.salvageShopItem;         // B-106
    console.error = orig.consoleError;
    if (orig.onError) window.removeEventListener("error", orig.onError);
    if (orig.onRejection) window.removeEventListener("unhandledrejection", orig.onRejection);
    if (chunkHandle !== null) orig.clearTimeout.call(window, chunkHandle);
    chunkHandle = null;
    timers = [];
    orig = {};
  }

  function finish(reason) {
    if (!S.active) return;
    S.active = false;
    S.finishReason = reason;
    restoreOverrides();
    // B-102: unwind the run's persistent residue BEFORE the handoff, so the
    // next gate in this profile (or a manual reload) boots stock — the run's
    // own report is already computed from in-memory state, unaffected.
    S.storageRestored = restoreStorage();
    // clean clock handoff: main.js's `last` is a top-level `let` (a global
    // lexical binding, reachable as a bare identifier) still pointing ~N
    // minutes into the synthetic future — reset it to real time so the first
    // real frame doesn't compute a giant negative dt (the frame() clamp is
    // the backstop; this keeps the handoff clean).
    try { last = performance.now(); } catch (e) { /* clamp covers it */ }
    // restart the live loop from the current state so the page stays inspectable
    try { window.requestAnimationFrame(frame); } catch (e) { /* loop restart is cosmetic */ }
  }

  // ---------- public API ----------
  function start(o) {
    if (S.active) return "already-active";
    opts = {
      minutes: (o && o.minutes) || 30,
      chunkSteps: (o && o.chunkSteps) || 900,   // 900 steps = 15 sim s per chunk
      renderEvery: (o && o.renderEvery) || 24,  // draw path every 24th frame
      classes: (o && o.classes) || "ember,bone,ranger",
      promote: Math.min(12, Math.max(0, (o && o.promote) | 0)), // B-045: forced promotions per run
      daily: !!(o && o.daily),                                // B-045: force daily mode
      die: !!(o && o.die),                                    // B-111: forced-death sweep
    };
    const list = String(opts.classes).split(",").map((s) => s.trim()).filter((c) => CLASSES[c]);
    if (!list.length) list.push("ember");
    classQueue = list.slice(1).concat(list.slice(1)); // rotate after the first
    S.active = true;
    S.startedWall = performance.now();
    S.simMs = 0; S.steps = 0;
    S.errorCount = 0; S.errors = []; S.warns = []; S.runs = []; S.runCount = 0;
    S.maxDepth = 0; S.descents = 0; S.promotions = 0;
    S.maxCrowns = 0; S.maxClears = 0; // B-045
    S.deaths = 0; // B-111
    S.peddlerVisits = 0; S.gambles = 0; S.shrineVisits = 0; // B-096
    S.elemHitsTaken = 0; S.elemDealt = 0; S.resDrops = 0; S.maxRes = 0; // B-100
    S.invIdentTries = 0; S.identifies = 0; S.socketTries = 0; S.sockets = 0; // B-106
    S.gearPicks = 0;
    S.equipTries = 0; S.equips = 0; S.dropTries = 0; S.drops = 0; // B-106
    S.buyTries = 0; S.buys = 0; S.salvageTries = 0; S.salvages = 0; // B-106
    S.maxRunesHeld = 0; S.maxScrollsHeld = 0; // B-106
    S.storageRestored = "n/a"; // B-102: set at finish
    deathShown = false; victoryShown = false; renderCount = 0;
    installOverrides();
    // audio graph build is itself worth soaking (guarded everywhere if it fails)
    try { AudioEngine.init(); S.audioInit = "ok"; } catch (e) { S.audioInit = "FAILED: " + e.message; record("audio.init", e); }
    // B-102: snapshot the persistent surface BEFORE the first newRun — every
    // run write (runs counter, class selection, promotions, unlocks, records)
    // happens live from here; finish() restores the snapshot.
    snapshotStorage();
    // first run: first class in the list; random mode unless dailies are forced
    try { newRun(list[0], opts.daily ? "daily" : "random"); } catch (e) { record("newRun", e); }
    applyForcedPromotions(); // B-045: walk the B-037 ladder into the Crown branch
    resetBot();
    simNow = performance.now() + 50; // first synthetic dt lands inside the frame clamp
    chunk();
    return "started";
  }

  function stop() {
    if (!S.active) return "not-active";
    finish("stopped");
    return "stopped";
  }

  function report() {
    return {
      active: S.active,
      finishReason: S.finishReason || null,
      steps: S.steps,
      simMinutes: +(S.simMs / 60000).toFixed(2),
      wallSeconds: +((performance.now() - S.startedWall) / 1000).toFixed(1),
      lastChunkMs: S.lastChunkMs || 0,
      runsFinished: S.runs.length,
      runs: S.runs,
      maxDepth: S.maxDepth,
      descents: S.descents,
      promotions: S.promotions,
      deaths: S.deaths,         // B-111: >0 = the run-terminator lifecycle ran (die=1 forces one per run)
      maxCrowns: S.maxCrowns,   // B-045: ≥1 = the Crown Reforges loop ran
      maxClears: S.maxClears,   // B-045: ≥2 = the full Normal→Torment→Hell ladder ran
      peddlerVisits: S.peddlerVisits, // B-096: >0 = the gate exercised the peddler's table
      gambles: S.gambles,             // B-096: >0 = gambles charged gold
      shrineVisits: S.shrineVisits,   // B-096: >0 = the shrine branch completes end-to-end
      elemHitsTaken: S.elemHitsTaken, // B-100: >0 = elemental monster blows reached the player (the B-098 rider path ran)
      elemDealt: S.elemDealt,         // B-100: >0 = player elemental damage events (gear-dependent by design)
      resDrops: S.resDrops,           // B-100: >0 = resist-affix gear entered the pack (ground pickup OR a peddler gamble — B-128 closed the funnel gap)
      maxRes: S.maxRes,               // B-100: the highest single-element resist the player wore
      // B-106: the inventory/shop management funnels — tries prove the bot's
      // sites run, successes prove the game accepted them; the max*Held
      // samples separate a supply gap (no fuel ever reached the pouch) from
      // a demand gap (fuel held, never consumed).
      invIdentTries: S.invIdentTries, identifies: S.identifies,
      gearPicks: S.gearPicks,
      socketTries: S.socketTries, sockets: S.sockets,
      equipTries: S.equipTries, equips: S.equips,
      dropTries: S.dropTries, drops: S.drops,
      buyTries: S.buyTries, buys: S.buys,
      salvageTries: S.salvageTries, salvages: S.salvages,
      maxRunesHeld: S.maxRunesHeld, maxScrollsHeld: S.maxScrollsHeld,
      promote: opts ? opts.promote : 0,
      daily: !!(opts && opts.daily),
      errorCount: S.errorCount,
      errors: S.errors,
      warns: S.warns,
      audio: S.audioInit,
      storageRestored: S.storageRestored, // B-102: true = the run's emberfall.* residue was unwound at finish
      now: {
        state: GAME.state, depth: GAME.depth, class: GAME.classId, tier: GAME.tier,
        hp: Math.round(P.hp), alive: P.alive, level: P.level, kills: P.kills, gold: P.gold,
      },
    };
  }

  return { start: start, stop: stop, report: report };
})();

// ---------- auto-start ----------
// ?soak=1&minutes=30&classes=ember,bone&promote=3&daily=1&die=1  (hash form works too: #soak&minutes=30)
(function () {
  const q = (location.search + "&" + location.hash).replace(/^[?&#]+/, "");
  if (!/(^|[&#?])soak($|[=&#?])/.test(q)) return;
  const params = new URLSearchParams(q.replace(/[&#?]soak/g, "").replace(/^[=&#]+/, ""));
  const minutes = parseInt(params.get("minutes"), 10) || 30;
  const classes = params.get("classes") || undefined;
  const promote = parseInt(params.get("promote"), 10) || 0; // B-045
  const daily = params.get("daily") === "1" || params.get("daily") === "true"; // B-045
  const die = params.get("die") === "1" || params.get("die") === "true"; // B-111
  // let the boot settle (menu render, audio ctx creation) before hijacking
  setTimeout(function () { window.Soak.start({ minutes: minutes, classes: classes, promote: promote, daily: daily, die: die }); }, 300);
})();
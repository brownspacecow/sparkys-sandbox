"use strict";
/* ============================================================
   EMBERFALL — DOM UI: HUD, inventory, overlays, toasts
   ============================================================ */

function zoneName(d) {
  return d <= 3 ? "The Catacombs" : d <= 6 ? "Ashen Halls" : d <= 9 ? "Ember Keep" : "The King's Court";
}

// B-120: the B-091 phantom-instruction class, closed on its last surface —
// the static title= attributes. Cycle 87's sweep covered every game-rendered
// instruction string and claimed the class shut; it missed the native tooltip
// surface (iOS long-press and hybrid hover surface a title on keyless
// devices), and five titles taught keys those devices do not have: the four
// sysbox parentheticals and the rune slot's "(I)". One shared rule, the
// packOpenHint() shape: the authored HTML text stays the fine-pointer text
// byte-identical (divergence prevention), pointer:coarse rewrites to the
// control the device has — the button's own name for the sysbox four (the
// title IS the button, so the parenthetical was only ever a key hint), and
// "(BAG)" for the rune slot per B-119's recorded convention. The menu
// controls-card and the pause legend keep their kbd lines (reference screens
// carrying the touch line — the cycle-87 judgment); "click" verbs stay (tap
// executes them through the synthetic-click path — unlike a named key).
const POINTER_TITLES = {
  "btn-sys-pause": ["Pause (Esc)", "Pause"],
  "btn-sys-mute": ["Mute (M)", "Mute"],
  "btn-sys-map": ["Automap (Tab)", "Automap"],
  "btn-sys-bag": ["Inventory (I)", "Inventory"],
  "slot-rune": ["Runes — open the inventory (I) to socket them into gear",
    "Runes — open the inventory (BAG) to socket them into gear"],
};
function applyPointerTitles() {
  if (!window.matchMedia) return; // no matchMedia: the authored fine text stands
  const coarse = matchMedia("(pointer:coarse)").matches;
  for (const id in POINTER_TITLES) {
    const el = document.getElementById(id);
    if (el) el.title = coarse ? POINTER_TITLES[id][1] : POINTER_TITLES[id][0];
  }
}

const UI = {
  el: {},
  invOpen: false,
  toastCount: 0,
  selRune: null, // B-007b: rune id held "in hand", awaiting a socket target
  salvageArm: null, // B-021: the armed salvage row (item id), awaiting confirm

  init() {
    const $ = (id) => document.getElementById(id);
    this.el = {
      hud: $("hud"), menu: $("menu"), pause: $("pause"), dead: $("dead"),
      invPanel: $("inv-panel"), tooltip: $("tooltip"),
      depthLabel: $("depth-label"), zoneLabel: $("zone-label"),
      levelLabel: $("level-label"), xpFill: $("xp-fill"),
      goldLabel: $("gold-label"), killsLabel: $("kills-label"), seedLabel: $("seed-label"),
      lifeFill: $("life-fill"), lifeNum: $("life-num"),
      manaFill: $("mana-fill"), manaNum: $("mana-num"),
      skills: $("skills"), controlsCard: $("controls-card"),
      hpCount: $("hp-count"), mpCount: $("mp-count"),
      scrollCount: $("scroll-count"), // B-007
      runeCount: $("rune-count"), runePouch: $("rune-pouch"), // B-007b
      equipGrid: $("equip-grid"), invGrid: $("inv-grid"), statList: $("stat-list"),
      banner: $("banner"), toasts: $("toasts"), dmgFlash: $("dmg-flash"), fade: $("fade"),
      menuBest: $("menu-best"),
      dDepth: $("d-depth"), dLevel: $("d-level"), dKills: $("d-kills"),
      dGold: $("d-gold"), dTime: $("d-time"), dSeed: $("d-seed"), dRecord: $("d-record"),
      deadTitle: $("dead-title"), btnAgain: $("btn-again"),
      dCause: $("d-cause"), menuLedger: $("menu-ledger"), // B-011
      chronicle: $("chronicle"), menuDaily: $("menu-daily"), // B-012
      codex: $("codex"), // B-028: the codex reference screen
      tierRow: $("tier-row"), // B-012b: difficulty tier picker
      shopPanel: $("shop-panel"), shopGold: $("shop-gold"), shopRows: $("shop-rows"), // B-018
      salvageList: $("salvage-list"), // B-021: the salvage bench
      gamblePanel: $("gamble-panel"), gambleGold: $("gamble-gold"), // B-095: the Odds Peddler
      gambleRows: $("gamble-rows"), gambleFinds: $("gamble-finds"),
      bossbar: $("bossbar"), bossName: $("boss-name"), bossFill: $("boss-hp-fill"), // B-005
    };
    // buttons
    $("btn-descend").addEventListener("click", () => { AudioEngine.init(); newRun(); });
    $("btn-daily").addEventListener("click", () => { AudioEngine.init(); newRun(null, "daily"); }); // B-012: the day's fixed seed
    $("btn-chronicle").addEventListener("click", () => { renderChronicle(); UI.showScreen("chronicle"); AudioEngine.sfx.uiClick(); }); // B-012
    $("btn-chronicle-back").addEventListener("click", () => { UI.showScreen("menu"); UI.updateBest(); AudioEngine.sfx.uiClick(); }); // B-012
    // B-028: the Codex — menu reference + mid-run reference from the pause screen
    $("btn-codex").addEventListener("click", () => openCodex("menu"));
    $("btn-codex-pause").addEventListener("click", () => openCodex("pause"));
    $("btn-codex-back").addEventListener("click", () => closeCodex());
    // B-013 system buttons — touch-first, handy on desktop too
    $("btn-sys-pause").addEventListener("click", () => {
      if (GAME.state === "playing") pauseGame();
      else if (GAME.state === "paused") resumeGame();
    });
    $("btn-sys-mute").addEventListener("click", () => {
      AudioEngine.toggleMute();
      UI.syncMute();
    });
    $("btn-sys-map").addEventListener("click", () => toggleMap());
    $("btn-sys-bag").addEventListener("click", () => toggleInventory());
    // B-013 skill buttons cast on tap (delegated — the bar is class-driven)
    $("skills").addEventListener("click", (e) => {
      const btn = e.target.closest(".skill");
      if (btn && btn.id.indexOf("sk-") === 0) mobileCastSkill(btn.id.slice(3));
    });
    // B-013 belt potions drink on tap
    $("slot-hp").addEventListener("click", () => drinkPotion("hp"));
    $("slot-mp").addEventListener("click", () => drinkPotion("mp"));
    $("btn-again").addEventListener("click", () => { AudioEngine.init(); newRun(null, GAME.mode); }); // B-012: rise again in the same mode (a daily retry re-descends the day's dungeon)
    $("btn-resume").addEventListener("click", () => resumeGame());
    $("btn-quit-menu").addEventListener("click", () => quitToMenu());
    $("inv-close").addEventListener("click", () => toggleInventory(false));
    // B-018: the shrine's wares — a row click buys, the close button leaves
    $("shop-close").addEventListener("click", () => closeShop());
    this.el.shopRows.addEventListener("click", (e) => {
      const row = e.target.closest("[data-buy]");
      if (row && !row.disabled) buyShopItem(row.dataset.buy);
    });
    // B-095: the Odds Peddler — one button, one coin, one maybe
    $("gamble-close").addEventListener("click", () => closeGamble());
    this.el.gambleRows.addEventListener("click", (e) => {
      const row = e.target.closest("[data-gamble]");
      if (row && !row.disabled) gambleOnce();
    });
    // B-021: the salvage bench — one click arms a row (the misfire guard),
    // a second click on the armed row confirms the breakdown for gold
    this.el.salvageList.addEventListener("click", (e) => {
      const row = e.target.closest("[data-salvage]");
      if (!row || row.disabled) return;
      const id = +row.dataset.salvage;
      if (this.salvageArm === id) { salvageShopItem(id); return; }
      this.salvageArm = id;
      const it = P.inv.find((x) => x && x.id === id);
      AudioEngine.sfx.uiClick();
      if (it) this.toast("Click again to salvage " + dispName(it) + " for " + salvageValue(it) + " gold", "#e8c34d");
      this.updateShop();
    });
    // B-003: class picker
    for (const card of document.querySelectorAll(".class-card")) {
      card.addEventListener("click", () => selectClass(card.dataset.class));
    }
    selectClass(GAME.classId, true); // sync cards + controls to the stored choice
    // B-012b: difficulty tier picker (victory-gated unlocks)
    this.el.tierRow.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-tier]");
      if (!btn || btn.disabled) return;
      selectTier(btn.dataset.tier);
    });
    this.renderTierPicker();
    // inventory delegation — B-007: clicking an unidentified item reads a
    // scroll over it; B-007b: with a rune in hand, clicking identified gear
    // sockets it instead of equipping; plain clicks still equip
    this.el.invGrid.addEventListener("click", (e) => {
      // B-113: the synthetic click that follows a long-press DROP is swallowed
      // — the grid re-rendered mid-gesture and the cell under the finger may
      // now be a different item (indices shift), so acting on it would hit
      // the wrong gear.
      if (Date.now() - this.gestureDropAt < 700) return;
      const cell = e.target.closest("[data-idx]");
      if (!cell) return;
      const idx = +cell.dataset.idx;
      const it = P.inv[idx];
      if (!it) return;
      if (it.unid) identifyItem(idx);
      else if (this.selRune) socketRuneOnItem(idx, this.selRune);
      else equipFromInv(idx);
    });
    // B-007b: rune pouch — click a chip to hold the rune, click again to put it away
    this.el.runePouch.addEventListener("click", (e) => {
      const chip = e.target.closest("[data-rune]");
      if (!chip) return;
      const id = chip.dataset.rune;
      if ((P.runes[id] || 0) <= 0) return;
      this.selRune = this.selRune === id ? null : id;
      if (this.selRune) UI.toast(RUNES[id].n + " in hand — click gear with an open socket", RUNES[id].color);
      AudioEngine.sfx.uiClick();
      this.updateInv();
    });
    this.el.invGrid.addEventListener("contextmenu", (e) => {
      const cell = e.target.closest("[data-idx]");
      if (!cell) return;
      e.preventDefault();
      // B-113: a touch hold routes through the shared drop window — Android's
      // long-press contextmenu and the hold timer race, and whoever fires
      // first owns the drop; a mouse right-click is not touch-originated and
      // drops directly, exactly as before.
      if (Date.now() - this.lastTouchDownAt < 1500) this.gestureDrop(+cell.dataset.idx);
      else dropFromInv(+cell.dataset.idx);
    });
    // B-113: touch parity for the drop — right-click has no touch equivalent,
    // so phones had no way to dispose of pack gear at all (the recorded
    // KNOWN_ISSUES gap; the shrine is a walk and gold away). A 500 ms hold on
    // a cell (touch/pen only — the mouse keeps the right-click convention)
    // drops it through the shared window above: the follow-up synthetic click
    // and Android's late contextmenu are both swallowed, so the mid-gesture
    // re-render (indices shift under the finger) can never act on the wrong
    // cell. A moving finger cancels the hold — that is the panel scrolling
    // (B-089's overflow path), not a drop order.
    this.gestureDropAt = 0;
    this.lastTouchDownAt = 0;
    let hold = null; // {id, idx, x, y, timer}
    const holdCancel = (e) => {
      if (hold && (!e || e.pointerId === hold.id)) { clearTimeout(hold.timer); hold = null; }
    };
    this.gestureDrop = (idx) => {
      if (Date.now() - this.gestureDropAt < 700) return; // one drop per gesture window
      this.gestureDropAt = Date.now();
      dropFromInv(idx);
    };
    this.el.invGrid.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse") return;
      this.lastTouchDownAt = Date.now();
      const cell = e.target.closest("[data-idx]");
      if (!cell || hold) return;
      hold = { id: e.pointerId, idx: +cell.dataset.idx, x: e.clientX, y: e.clientY };
      hold.timer = setTimeout(() => {
        const g = hold;
        hold = null;
        if (g) this.gestureDrop(g.idx);
      }, 500);
    });
    this.el.invGrid.addEventListener("pointermove", (e) => {
      if (!hold || e.pointerId !== hold.id) return;
      if (Math.abs(e.clientX - hold.x) + Math.abs(e.clientY - hold.y) > 12) holdCancel(e);
    });
    this.el.invGrid.addEventListener("pointerup", holdCancel);
    this.el.invGrid.addEventListener("pointercancel", holdCancel);
    this.el.equipGrid.addEventListener("click", (e) => {
      const slot = e.target.closest("[data-slot]");
      if (slot) unequipSlot(slot.dataset.slot);
    });
    // tooltips
    document.addEventListener("mousemove", (e) => {
      const t = this.el.tooltip;
      if (!t.classList.contains("hidden")) {
        const x = clamp(e.clientX + 16, 8, window.innerWidth - t.offsetWidth - 8);
        const y = clamp(e.clientY + 12, 8, window.innerHeight - t.offsetHeight - 8);
        t.style.left = x + "px";
        t.style.top = y + "px";
      }
    });
    this.updateBest();
    this.syncMute(); // B-072: the persisted flag paints the button on load (the engine reads storage at module load; the indicator must follow)
    applyPointerTitles(); // B-120: the tooltip titles follow the pointer (the authored fine text is the default; coarse rewrites)
    // the pointer can flip mid-session (a keyboard dock, a desktop-mode toggle) —
    // the change listener keeps the titles live, the same contract packOpenHint()
    // has by reading matchMedia at every hint site
    if (window.matchMedia && matchMedia("(pointer:coarse)").addEventListener) {
      matchMedia("(pointer:coarse)").addEventListener("change", applyPointerTitles);
    }
  },

  updateBest() {
    const b = GAME.best;
    this.renderTierPicker(); // B-012b: refresh the picker (unlocks may have landed mid-run)
    this.el.menuBest.innerHTML =
      "Deepest descent: <b>" + (b.depth || "—") + "</b> &nbsp;·&nbsp; Most gold: <b>" + (b.gold || "—") +
      "</b> &nbsp;·&nbsp; Runs: <b>" + (b.runs || 0) + "</b>" +
      (b.kings ? " &nbsp;·&nbsp; Kings felled: <b>" + b.kings + "</b>" : ""); // B-005
    // B-011: the ledger digest — the balance report's player-facing face.
    // B-131: the kings count rides ledgerKings (via the report's kings
    // field) — the old "N wins" read the outcome-victory counter, dead since
    // B-037 (promotions replaced the victory); a player who felled kings and
    // died saw "0 wins" — the menu and the chronicle now tell the same truth.
    if (this.el.menuLedger) {
      const r = telemetryReport();
      this.el.menuLedger.textContent = r.n >= 1
        ? "ledger — " + r.n + " run" + (r.n === 1 ? "" : "s") + " · " + r.kings + " king" + (r.kings === 1 ? "" : "s") + " felled" +
          " · avg depth " + r.avgDepth + (r.topKiller ? " · slain most by " + r.topKiller[0] : "")
        : "";
    }
    // B-012: today's daily seed, advertised on the menu
    if (this.el.menuDaily) {
      this.el.menuDaily.innerHTML = "today's descent · seed <b>" + todayDailySeed().toString(36) +
        "</b> — the same dungeon for every run started today";
    }
  },

  // ---------- B-005: boss hp bar ----------
  // boss: the living boss monster, or null to hide the bar
  updateBossbar(boss) {
    const el = this.el;
    // B-008: the automap takes over the screen — the bar yields while it's open
    if (!boss || GAME.mapOpen) { el.bossbar.classList.add("hidden"); return; }
    el.bossbar.classList.remove("hidden");
    el.bossName.textContent = boss.boss.name;
    el.bossFill.style.width = (clamp(boss.hp / boss.maxHp, 0, 1) * 100).toFixed(1) + "%";
  },

  // ---------- B-003: class picker + dynamic skill bar ----------
  buildSkillbar() {
    const cls = classOf(GAME.classId);
    const box = this.el.skills;
    box.innerHTML = "";
    for (const sk of cls.skills) {
      const d = document.createElement("div");
      d.className = "skill" + (P.level < sk.unlock ? " locked" : "");
      d.id = "sk-" + sk.id;
      d.innerHTML =
        '<span class="glyph">' + sk.glyph + '</span>' +
        '<span class="key">' + sk.key + '</span>' +
        '<div class="cd"></div>' +
        '<span class="lock">Lv ' + sk.unlock + '</span>';
      box.appendChild(d);
    }
  },

  // 0,1 cooldown state for a skill button
  skillCdOf(sk) {
    switch (sk.id) {
      case "strike": case "rend": case "shot": return [P.attackCd, P.attackCdMax || sk.cd]; // B-055: scale against the cd the last swing ACTUALLY used — a Rending Flurry swing (0.24) read 63% against the button's base 0.38 and the sweep popped in wrong every time
      case "bolt": return [P.boltCd, sk.cd];
      case "summon": return [P.summonCd, sk.cd];
      case "nova": return [P.novaCd, sk.cd];
      case "armor": return [P.armorCd, sk.cd];
      case "explosion": return [P.explCd, sk.cd];
      case "volley": return [P.volleyCd, sk.cd]; // B-025
      case "windstep": return [P.stepCd, sk.cd];
      case "impale": return [P.impaleCd, sk.cd];
      default: return [0, 1];
    }
  },

  // ---------- per-frame ----------
  // B-070: the mute indicator must follow EVERY mute path, not just the
  // button. The M key (main.js handleGlobalKeys — both the codex and the
  // normal path) toggles the same engine flag; before, only the button's own
  // click handler flipped the strikethrough class, so muting with M left the
  // button reading "unmuted". One source of truth: read the engine's muted
  // getter and sync the class. Called by the button handler and both M paths.
  syncMute() {
    const b = document.getElementById("btn-sys-mute");
    if (b) b.classList.toggle("muted", AudioEngine.muted);
  },

  updateFrame() {
    const e = this.el;
    const hpFrac = clamp(P.hp / P.stats.maxHp, 0, 1);
    const mpFrac = clamp(P.mp / P.stats.maxMp, 0, 1);
    e.lifeFill.style.height = (hpFrac * 100).toFixed(1) + "%";
    e.manaFill.style.height = (mpFrac * 100).toFixed(1) + "%";
    e.lifeNum.textContent = Math.ceil(P.hp);
    e.manaNum.textContent = Math.ceil(P.mp);
    e.xpFill.style.width = (clamp(P.xp / P.xpNeed, 0, 1) * 100).toFixed(1) + "%";
    // skill cooldowns + locks (B-003: class-driven skill bar)
    for (const sk of classOf(GAME.classId).skills) {
      const btn = document.getElementById("sk-" + sk.id);
      if (!btn) continue;
      const [cd, max] = this.skillCdOf(sk);
      this.setCooldown(btn, cd, max);
      btn.classList.toggle("locked", P.level < sk.unlock);
      this.syncSkillBadge(btn, sk); // B-009: rune-attuned variant badge
    }
  },

  // B-009: the active rune-attuned variant rides on the skill button as a
  // rune-colored glyph badge; the native tooltip carries name, effect and
  // how to attune it. Only touched when the attunement actually changes.
  syncSkillBadge(btn, sk) {
    const v = activeVariant(sk.id);
    const key = v ? v.id : "";
    if (btn._varKey === key) return;
    btn._varKey = key;
    let badge = btn.querySelector(".var");
    if (v) {
      if (!badge) {
        badge = document.createElement("span");
        badge.className = "var";
        btn.appendChild(badge);
      }
      badge.textContent = RUNES[v.rune].glyph;
      badge.style.color = RUNES[v.rune].color;
      btn.title = v.name + " — " + v.desc + skillDurationText(sk, v) + skillCostText(sk, v) + // B-121/B-123/B-126: the cost + duration text read the table — variant-aware, the SAME resolution the cast charges
        "\nAttuned by the " + RUNES[v.rune].n + " socketed in your weapon";
    } else {
      if (badge) badge.remove();
      btn.title = sk.name + " — " + sk.desc + skillDurationText(sk) + skillCostText(sk) + // B-121/B-123: the cost + duration text read the table
        (sk.variants ? "\nRune-attuned variants: socket the rune in your weapon" : "");
    }
  },

  setCooldown(btn, cd, max) {
    const pct = cd > 0 ? clamp((cd / max) * 100, 0, 100) : 0;
    const cdEl = btn.querySelector(".cd");
    cdEl.style.background = pct > 0
      ? "conic-gradient(rgba(0,0,0,0.72) " + pct + "%, transparent " + pct + "%)"
      : "none";
  },

  updateTop() {
    const e = this.el;
    e.depthLabel.textContent = "Depth " + GAME.depth;
    e.zoneLabel.textContent = zoneName(GAME.depth);
    e.levelLabel.textContent = "Lv " + P.level;
    e.goldLabel.textContent = P.gold.toLocaleString() + " gold";
    e.killsLabel.textContent = P.kills + " kills";
    e.seedLabel.textContent = "seed " + GAME.seed.toString(36) +
      (GAME.mode === "daily" ? " · daily" : "") +
      (GAME.tier !== "normal" ? " · " + GAME.tier : ""); // B-012/B-012b
  },

  // B-012b: the difficulty tier picker — Normal is always open; Torment and
  // Hell stay locked (dimmed, disabled) until their warden falls.
  renderTierPicker() {
    const e = this.el;
    if (!e.tierRow) return;
    let html = "";
    for (const id of TIER_IDS) {
      const t = TIERS[id];
      const unlocked = tierUnlocked(id);
      const sel = GAME.tier === id;
      const title = unlocked
        ? t.n + " — " + t.desc
        : "Locked — " + t.hint;
      html += '<button class="tier-btn' + (sel ? " selected" : "") + (unlocked ? "" : " locked") +
        '" data-tier="' + id + '"' + (unlocked ? "" : " disabled") +
        ' title="' + title + '">' + t.n + "</button>";
    }
    e.tierRow.innerHTML = html;
  },

  updateBelt() {
    this.el.hpCount.textContent = P.potions.hp;
    this.el.mpCount.textContent = P.potions.mp;
    if (this.el.scrollCount) this.el.scrollCount.textContent = P.scrolls; // B-007
    if (this.el.runeCount) { // B-007b: total runes held (the typed pouch lives in the inventory)
      let n = 0;
      for (const id in P.runes) n += P.runes[id];
      this.el.runeCount.textContent = n;
    }
  },

  // ---------- inventory ----------
  updateInv() {
    if (!this.invOpen) return;
    // B-078: the grid is about to be rebuilt from innerHTML — any cell the
    // pointer is resting on is DETACHED without firing mouseleave, so its
    // tooltip would linger showing stale gear and follow the cursor around
    // (the document mousemove handler keeps repositioning it). Every mutation
    // path (equip/unequip/identify/socket/drop) re-renders through here, so
    // one hide at the top clears the lot; the next mouseenter re-shows it.
    this.hideTooltip();
    const e = this.el;
    // equipment
    let eqHtml = "";
    for (const slot of EQUIP_SLOTS) {
      const it = P.equip[slot];
      const col = it ? RARITY_COLOR[it.rarity] : "#3a3348";
      eqHtml += '<div class="equip-slot' + (it ? " filled" : "") + '" data-slot="' + slot + '" style="border-color:' + col + '">' +
        '<span class="eq-label">' + SLOT_LABEL[slot] + "</span>" +
        '<span class="eq-name"' + (it ? ' style="color:' + col + '"' : "") + ">" + (it ? it.name : "—") + "</span></div>";
    }
    e.equipGrid.innerHTML = eqHtml;
    // attach hover tooltips to equipment
    for (const node of e.equipGrid.querySelectorAll("[data-slot]")) {
      const it = P.equip[node.dataset.slot];
      if (it) attachTooltip(node, it);
    }
    // inventory grid — B-007: unidentified gear shows its base type only;
    // B-007b: socketed gear shows its socket summary in the sub-line
    let invHtml = "";
    for (let i = 0; i < INV_MAX; i++) {
      const it = P.inv[i];
      if (it) {
        const col = RARITY_COLOR[it.rarity];
        let sub;
        if (it.unid) {
          sub = "Unidentified · click to read a scroll" +
            (it.sockets ? " · ◊" + it.sockets + " socket" + (it.sockets > 1 ? "s" : "") : "");
        } else {
          sub = slotLabelOf(it) + " · iLvl " + it.ilvl + (it.sockets ? " · " + socketSummary(it) : "");
        }
        invHtml += '<div class="inv-cell filled' + (it.unid ? " unid" : "") + '" data-idx="' + i + '" style="border-color:' + col + '">' +
          '<span class="inv-name" style="color:' + col + '">' + dispName(it) + "</span>" +
          '<span class="inv-sub">' + sub + "</span></div>";
      } else {
        invHtml += '<div class="inv-cell"></div>';
      }
    }
    e.invGrid.innerHTML = invHtml;
    for (const node of e.invGrid.querySelectorAll("[data-idx]")) {
      attachTooltip(node, P.inv[+node.dataset.idx]);
    }
    // B-007b: rune pouch — held runes as clickable chips; the selected chip is
    // the rune "in hand" (click gear with an open socket to seat it)
    let ph = "";
    const owned = RUNE_IDS.filter((id) => (P.runes[id] || 0) > 0);
    if (!owned.length) {
      ph = '<div class="rune-empty">No runes yet — the dead drop them.</div>';
    } else {
      for (const id of owned) {
        const r = RUNES[id];
        ph += '<button class="rune-chip' + (this.selRune === id ? " sel" : "") + '" data-rune="' + id +
          '" style="border-color:' + r.color + '" title="' + r.n + " — " + r.desc + '">' +
          '<span class="rc-glyph" style="color:' + r.color + '">' + r.glyph + "</span>×" + P.runes[id] + "</button>";
      }
    }
    e.runePouch.innerHTML = ph;
    // stats
    const s = P.stats;
    e.statList.innerHTML =
      "<div><span>Level</span><b>" + P.level + "</b></div>" +
      "<div><span>Experience</span><b>" + P.xp + " / " + P.xpNeed + "</b></div>" +
      "<div><span>Damage</span><b>" + s.dmgMin + "–" + s.dmgMax + "</b></div>" +
      (s.fireMax > 0 ? "<div><span>Fire damage</span><b>" + s.fireMin + "–" + s.fireMax + "</b></div>" : "") +
      (s.frostMax > 0 ? "<div><span>Frost damage</span><b>" + s.frostMin + "–" + s.frostMax + "</b></div>" : "") + // B-098
      (s.shockMax > 0 ? "<div><span>Shock damage</span><b>" + s.shockMin + "–" + s.shockMax + "</b></div>" : "") + // B-098
      "<div><span>Defense</span><b>" + s.def + "</b></div>" +
      "<div><span>Life</span><b>" + Math.ceil(P.hp) + " / " + s.maxHp + "</b></div>" +
      "<div><span>Mana</span><b>" + Math.floor(P.mp) + " / " + s.maxMp + "</b></div>" +
      "<div><span>Critical</span><b>" + s.crit + "%</b></div>" +
      "<div><span>Movement</span><b>" + s.spd.toFixed(1) + "</b></div>" +
      (s.lifesteal > 0 ? "<div><span>Life steal</span><b>" + s.lifesteal + "%</b></div>" : "") +
      // B-098: resistances always shown — the hard-tier counter must be visible
      // from the first inventory open, even at 0% (the empty slots are the invite)
      "<div><span>Fire resist</span><b" + (s.resFire > 0 ? ' style="color:#ff9a4d"' : "") + ">" + s.resFire + "%</b></div>" +
      "<div><span>Frost resist</span><b" + (s.resFrost > 0 ? ' style="color:#9fd8ff"' : "") + ">" + s.resFrost + "%</b></div>" +
      "<div><span>Shock resist</span><b" + (s.resShock > 0 ? ' style="color:#ffe14d"' : "") + ">" + s.resShock + "%</b></div>" +
      // B-118: the drop segment follows the pointer that CAN drop — "Right-click"
      // is a phantom instruction on a phone (the B-091 class), and B-113's hold
      // gesture is the touch answer: the one-shot hint teaches it on the first
      // pack open, and this persistent line keeps teaching it after that.
      // pointer:coarse is the same from-first-frame signal B-113/B-091 use;
      // updateInv is event-driven, so the per-open read is no hotter than the
      // panel's own renders.
      "<div class='inv-hint'>Click item: identify (scroll) / equip · With a rune in hand: click gear to socket · " +
      ((window.matchMedia && matchMedia("(pointer:coarse)").matches) ? "Hold: drop" : "Right-click: drop") +
      " · Scrolls: " + P.scrolls + "</div>";
  },

  showTooltip(it, x, y) {
    const t = this.el.tooltip;
    const col = RARITY_COLOR[it.rarity];
    let html = '<div class="tt-name" style="color:' + col + '">' + dispName(it) + "</div>";
    if (it.unid) {
      // B-007: unidentified — base type only, no properties revealed
      html += '<div class="tt-rarity">Unidentified · ' + slotLabelOf(it) + " · iLvl " + it.ilvl + "</div>";
      // B-007b: D2 shows socket counts on unidentified gear — a fair tease
      if (it.sockets) {
        html += '<div class="tt-sockets"><span class="tt-socket empty">' + it.sockets +
          " empty socket" + (it.sockets > 1 ? "s" : "") + "</span></div>";
      }
      html += '<div class="tt-unid">Click to read an Identify Scroll over it<br>(' + P.scrolls + " in reserve)</div>";
      t.innerHTML = html;
      t.classList.remove("hidden");
      t.style.left = clamp(x + 16, 8, window.innerWidth - 280) + "px";
      t.style.top = clamp(y + 12, 8, window.innerHeight - 200) + "px";
      return;
    }
    if (it.rarity !== "common")
      html += '<div class="tt-rarity">' + RARITY_LABEL[it.rarity] + " · " + slotLabelOf(it) + " · iLvl " + it.ilvl + "</div>";
    else html += '<div class="tt-rarity">' + slotLabelOf(it) + " · iLvl " + it.ilvl + "</div>";
    html += "<ul>";
    for (const line of itemStatLines(it)) html += "<li>" + line + "</li>";
    html += "</ul>";
    // B-023: set block — the set's name, its piece list (worn pieces checked)
    // and the bonus tiers, active ones bright. D2's collect-the-set read.
    if (it.set && SETS[it.set]) {
      const set = SETS[it.set];
      const worn = {};
      for (const slot of EQUIP_SLOTS) {
        const w = P.equip[slot];
        if (w && w.set === it.set && !w.unid) worn[w.name] = true;
      }
      const count = (P.setCounts && P.setCounts[it.set]) || 0;
      html += '<div class="tt-set">';
      html += '<div class="tt-set-name" style="color:' + RARITY_COLOR.set + '">' + set.n + "</div>";
      for (const pc of set.pieces) {
        html += '<div class="tt-set-piece' + (worn[pc.n] ? " worn" : "") + '">' +
          (worn[pc.n] ? "✓ " : "· ") + pc.n + "</div>";
      }
      for (const bn of set.bonuses) {
        html += '<div class="tt-set-bonus' + (count >= bn.at ? " active" : "") + '">(' + bn.at + ") " + bn.desc + "</div>";
      }
      html += "</div>";
    }
    // B-007b: socket strip — seated runes read as chips, open sockets as dashed slots
    if (it.sockets) {
      html += '<div class="tt-sockets">';
      for (let i = 0; i < it.sockets; i++) {
        const rid = it.runes[i];
        if (rid) {
          const r = RUNES[rid];
          html += '<span class="tt-socket" style="border-color:' + r.color + '"><span style="color:' + r.color + '">' +
            r.glyph + "</span> " + r.n + "</span>";
        } else {
          html += '<span class="tt-socket empty">Empty socket</span>';
        }
      }
      html += "</div>";
    }
    // B-042 (user report): hover comparison — an inventory item is measured
    // against the gear currently wearing that slot (D2's green/red read).
    // The worn item itself doesn't compare (it IS the baseline); an empty
    // slot shows nothing (equipping into it is a pure gain); unidentified
    // gear never compares (the unid branch returned above — no stat leaks).
    if (!EQUIP_SLOTS.some((sl) => P.equip[sl] === it)) {
      const cmpKey = it.slot === "ring" ? (P.equip.ringA ? "ringA" : "ringB") : it.slot;
      const cur = P.equip[cmpKey];
      if (cur && !cur.unid) {
        const rows = [];
        const range = (label, mn, mx) => {
          const a = Math.round(it.stats[mn] || 0), b = Math.round(cur.stats[mn] || 0);
          const c = Math.round(it.stats[mx] || 0), e = Math.round(cur.stats[mx] || 0);
          if (a === b && c === e) return;
          const da = a - b, dc = c - e, s = (v) => (v > 0 ? "+" : "") + v;
          rows.push({ label, v: da === dc ? s(da) : s(da) + " / " + s(dc), up: da + dc > 0 });
        };
        const add = (label, key, suf) => {
          const dv = Math.round(((it.stats[key] || 0) - (cur.stats[key] || 0)) * 10) / 10;
          if (dv !== 0) rows.push({ label, v: (dv > 0 ? "+" : "") + dv + (suf || ""), up: dv > 0 });
        };
        range("Damage", "dmgMin", "dmgMax");
        // B-052: +% damage is its own stat group (recalcStats multiplies the
        // total by it) — omitting it let a +15% weapon read "Stats identical"
        // against a plain one with equal flat damage.
        add("Damage %", "dmgP", "%");
        range("Fire damage", "fireMin", "fireMax");
        range("Frost damage", "frostMin", "frostMax"); // B-098
        range("Shock damage", "shockMin", "shockMax"); // B-098
        add("Defense", "def");
        add("Life", "hp");
        add("Mana", "mp");
        add("Critical", "crit", "%");
        add("Movement", "spd", "%");
        add("Life steal", "lifesteal", "%");
        add("Fire resist", "resFire", "%"); // B-098: the hard-tier counter, read at the cursor
        add("Frost resist", "resFrost", "%"); // B-098
        add("Shock resist", "resShock", "%"); // B-098
        html += '<div class="tt-compare"><div class="tt-cmp-head">vs ' + dispName(cur) + "</div>";
        if (rows.length) {
          for (const r of rows) {
            html += '<div class="tt-cmp-row"><span>' + r.label + '</span><b class="' +
              (r.up ? "up" : "down") + '">' + r.v + "</b></div>";
          }
        } else {
          html += '<div class="tt-cmp-row"><span>Stats identical</span><b class="even">—</b></div>';
        }
        html += "</div>";
      }
    }
    if (it.flavor) html += '<div class="tt-flavor">"' + it.flavor + '"</div>';
    t.innerHTML = html;
    t.classList.remove("hidden");
    t.style.left = clamp(x + 16, 8, window.innerWidth - 280) + "px";
    t.style.top = clamp(y + 12, 8, window.innerHeight - 200) + "px";
  },

  hideTooltip() { this.el.tooltip.classList.add("hidden"); },

  // ---------- banner / toast / flash ----------
  banner(text, ms) {
    if (GAME.mapOpen) return; // B-008: the automap title states the depth; the banner would overlap the panel
    const b = this.el.banner;
    b.textContent = text;
    b.style.opacity = 1;
    clearTimeout(this._bannerTO);
    this._bannerTO = setTimeout(() => { b.style.opacity = 0; }, ms || 1500);
  },

  toast(text, color) {
    const box = this.el.toasts;
    if (box.children.length > 4) box.removeChild(box.firstChild);
    const d = document.createElement("div");
    d.className = "toast";
    d.textContent = text;
    if (color) d.style.color = color;
    box.appendChild(d);
    setTimeout(() => {
      d.style.opacity = 0;
      setTimeout(() => d.remove(), 400);
    }, 1800);
  },

  flashDamage() {
    const f = this.el.dmgFlash;
    f.style.transition = "none";
    f.style.opacity = 0.55;
    requestAnimationFrame(() => {
      f.style.transition = "opacity 0.45s";
      f.style.opacity = 0;
    });
  },

  showScreen(name) {
    this.el.menu.classList.toggle("hidden", name !== "menu");
    this.el.pause.classList.toggle("hidden", name !== "pause");
    this.el.dead.classList.toggle("hidden", name !== "dead");
    this.el.chronicle.classList.toggle("hidden", name !== "chronicle"); // B-012
    this.el.codex.classList.toggle("hidden", name !== "codex"); // B-028
    // B-018: the shop keeps the HUD visible, like the inventory does
    // B-095: ...and so does the peddler's table
    this.el.hud.style.display = name === "none" || name === "inv" || name === "shop" || name === "gamble" ? "block" : "none";
    this.invOpen = name === "inv";
    this.el.invPanel.classList.toggle("hidden", !this.invOpen);
    this.el.shopPanel.classList.toggle("hidden", name !== "shop"); // B-018
    this.el.gamblePanel.classList.toggle("hidden", name !== "gamble"); // B-095
    if (this.invOpen) this.updateInv();
    if (name === "shop") this.updateShop(); // B-018
    if (name === "gamble") this.updateGamble(); // B-095
  },

  // ---------- B-095: the Odds Peddler's table ----------
  // One button, one price, one maybe. The pity meter speaks when the streak
  // runs dry; recent finds keep the last six rolls on the panel.
  updateGamble() {
    if (!this.el.gambleRows) return;
    const e = this.el;
    e.gambleGold.textContent = P.gold.toLocaleString() + " g";
    const cost = gambleCost();
    const full = P.inv.length >= INV_MAX;
    const ok = P.gold >= cost && !full;
    let html = '<button class="shop-row' + (ok ? "" : " cant") + '" data-gamble="1"' + (ok ? "" : " disabled") +
      ' title="' + (full ? "Pack full" : P.gold >= cost ? "One coin, one maybe" : "Not enough gold") + '">' +
      '<span class="shop-glyph" style="color:#d9a2ff">&#127922;</span>' +
      '<span class="shop-name">GAMBLE<em>one item from these depths — identified, rarity rolled fresh</em></span>' +
      '<span class="shop-price">' + cost + " g</span></button>";
    if (GAME.gamblePity > 0) {
      html += '<div class="gamble-pity">' + (GAME.gamblePity >= 9
        ? "The dice are warm — the next coin is <b>guaranteed rare</b>."
        : "Odds grow keener: " + GAME.gamblePity + "/10 — a rare is coming.") + "</div>";
    }
    e.gambleRows.innerHTML = html;
    let fh = "";
    if (GAME.gambleFinds.length) {
      fh = '<div class="shop-divider"><span>RECENT FINDS</span><em>the peddler remembers</em></div>';
      for (const f of GAME.gambleFinds) {
        fh += '<div class="gamble-find"><span style="color:' + RARITY_COLOR[f.rarity] + '">' + f.name +
          "</span><em>" + slotLabelOf(f) + " · iLvl " + f.ilvl + "</em></div>";
      }
    }
    e.gambleFinds.innerHTML = fh;
  },

  // ---------- B-018: the Wandering Shrine's wares ----------
  // Rows render stock, prices and affordability; a click buys (items.js).
  // B-021: the same panel carries the salvage bench — pack gear broken down
  // for gold; a row click arms it, a second click confirms (items.js).
  updateShop() {
    if (!this.el.shopRows) return;
    this.el.shopGold.textContent = P.gold.toLocaleString() + " g";
    let html = "";
    for (const row of SHOP_STOCK) {
      const full = row.id !== "scroll" && P.potions[row.id] >= SHOP_POTION_CAP;
      const ok = P.gold >= row.price && !full;
      html += '<button class="shop-row' + (ok ? "" : " cant") + '" data-buy="' + row.id + '"' + (ok ? "" : " disabled") +
        ' title="' + (full ? "Potion belt is full" : P.gold >= row.price ? "Click to buy" : "Not enough gold") + '">' +
        '<span class="shop-glyph" style="color:' + row.color + '">' + row.glyph + "</span>" +
        '<span class="shop-name">' + row.name + "<em>" + row.desc + "</em></span>" +
        '<span class="shop-price">' + row.price + " g</span></button>";
    }
    this.el.shopRows.innerHTML = html;
    // B-021: the salvage bench — every identified pack item, its breakdown
    // value, and the refusals explained (runes seated). Unidentified gear
    // pays as common — the shrine hedges its bet (items.js).
    let sh = "";
    const pack = P.inv.filter(Boolean);
    if (!pack.length) {
      sh = '<div class="salvage-empty">Your pack is empty — the dead carry more.</div>';
    } else {
      for (const it of pack) {
        const v = salvageValue(it);
        const block = salvageBlock(it);
        const armed = this.salvageArm === it.id;
        const col = RARITY_COLOR[it.rarity];
        let sub = it.unid ? "Unidentified · pays as common"
          : slotLabelOf(it) + " · iLvl " + it.ilvl;
        if (it.runes && it.runes.length) sub += " · runes seated";
        sh += '<button class="salvage-row' + (block ? " cant" : armed ? " armed" : "") + '"' +
          (block
            ? ' disabled title="' + block + '"'
            : ' data-salvage="' + it.id + '" title="' + (armed ? "Click again to confirm" : "Click to arm, click again to salvage") + '">') +
          '<span class="salvage-name" style="color:' + col + '">' + dispName(it) + "</span>" +
          '<span class="salvage-sub">' + sub + "</span>" +
          '<span class="salvage-price">' + (block ? "—" : v + " g") + "</span></button>";
      }
    }
    this.el.salvageList.innerHTML = sh;
  },

  showDeath(record, rec) {
    const e = this.el;
    // reset the shared overlay to its death dressing (a prior victory may have changed it)
    e.deadTitle.textContent = "YOU DIED";
    e.deadTitle.classList.remove("victory");
    e.btnAgain.textContent = "Rise Again";
    e.dRecord.textContent = "★ New record ★";
    e.dCause.textContent = rec ? causeLine(rec) : ""; // B-011: death is informative
    // B-085: the depth is the LEDGER's frozen snapshot (rec.depth — captured at
    // the death frame), not the live GAME.depth: the overlay shows 1 s after
    // death and the record is the one source that cannot drift (the B-079
    // lesson — one truth, two consumers). B-085 freezes GAME.depth at death
    // anyway; the record read makes the honesty structural.
    e.dDepth.textContent = rec && rec.depth != null ? rec.depth : GAME.depth;
    e.dLevel.textContent = P.level;
    e.dKills.textContent = P.kills;
    e.dGold.textContent = P.gold.toLocaleString();
    const m = Math.floor(GAME.runTime / 60), s = Math.floor(GAME.runTime % 60);
    e.dTime.textContent = m + ":" + String(s).padStart(2, "0");
    e.dSeed.textContent = GAME.seed.toString(36) +
      (GAME.mode === "daily" ? " · daily" : "") +
      (GAME.tier !== "normal" ? " · " + GAME.tier : ""); // B-012/B-012b
    e.dRecord.style.display = record ? "block" : "none";
    this.showScreen("dead");
    this.updateBest();
  },

  // B-005: the Ashen King is dead — the run ends in victory on the same overlay
  showVictory(record, rec) {
    const e = this.el;
    e.deadTitle.textContent = "THE KING FALLS";
    e.deadTitle.classList.add("victory");
    e.btnAgain.textContent = "Descend Again";
    e.dRecord.textContent = "★ The cycle is broken ★";
    e.dCause.textContent = rec ? causeLine(rec) : ""; // B-011
    // B-085: same record read as showDeath — the overlay is shown 1.4 s after
    // the fall and rec.depth is the frozen snapshot. (The path is unreachable
    // since B-037 — kept for a future true ending; the lesson applies when it
    // is revived.)
    e.dDepth.textContent = rec && rec.depth != null ? rec.depth : GAME.depth;
    e.dLevel.textContent = P.level;
    e.dKills.textContent = P.kills;
    e.dGold.textContent = P.gold.toLocaleString();
    const m = Math.floor(GAME.runTime / 60), s = Math.floor(GAME.runTime % 60);
    e.dTime.textContent = m + ":" + String(s).padStart(2, "0");
    e.dSeed.textContent = GAME.seed.toString(36) +
      (GAME.mode === "daily" ? " · daily" : "") +
      (GAME.tier !== "normal" ? " · " + GAME.tier : ""); // B-012/B-012b
    e.dRecord.style.display = "block";
    this.showScreen("dead");
    this.updateBest();
  },
};

function attachTooltip(node, item) {
  if (!item) return;
  node.addEventListener("mouseenter", (e) => UI.showTooltip(item, e.clientX, e.clientY));
  node.addEventListener("mouseleave", () => UI.hideTooltip());
}

function toggleInventory(open) {
  if (open === undefined) open = !UI.invOpen;
  if (open && GAME.state === "playing") {
    GAME.mapOpen = false; // B-008: the inventory panel owns the screen now
    GAME.state = "inv";
    UI.showScreen("inv");
    AudioEngine.sfx.uiClick();
    // B-113: teach the hold-to-drop on the first pack open of a run — the
    // gesture is invisible, and a phone has no right-click. pointer:coarse is
    // the from-first-frame touch signal (the B-091 convention — the
    // body.touch-device class only lands on the first canvas touch).
    if (window.matchMedia && matchMedia("(pointer:coarse)").matches)
      hint("hold-drop", "Hold gear to drop it — a dropped piece waits on the ground, ready to tap back up", "#d8d2b8");
  } else if (!open && GAME.state === "inv") {
    GAME.state = "playing";
    UI.selRune = null; // B-007b: closing the panel puts any held rune away
    UI.showScreen("none");
    UI.hideTooltip();
    AudioEngine.sfx.uiClick();
  }
}

// ---------- B-018: the Wandering Shrine ----------
// The shop is a frozen state like the inventory: the world pauses, the wares
// open. I / esc / P / Tab all close it (handleGlobalKeys).
function openShop() {
  if (GAME.state !== "playing") return;
  GAME.mapOpen = false;
  GAME.state = "shop";
  UI.salvageArm = null; // B-021: a fresh visit arms nothing
  UI.showScreen("shop");
  AudioEngine.sfx.uiClick();
}
function closeShop() {
  if (GAME.state !== "shop") return;
  GAME.state = "playing";
  UI.salvageArm = null; // B-021
  UI.showScreen("none");
  UI.hideTooltip();
  AudioEngine.sfx.uiClick();
}

// ---------- B-095: The Odds Peddler ----------
// A second wanderer (depths 2 & 6): gold in, a random item from these
// depths out. Same frozen-state contract as the shop. The pity of ten
// coins guarantees a rare — the odds are cruel, not arbitrary. Finds
// arrive identified (recorded judgment: the payoff is instant; the
// identify loop keeps its own mystery for drops).
function gambleCost() {
  return Math.round((25 + GAME.depth * 15) * tierOf(GAME.tier).gold);
}
function openGamble() {
  if (GAME.state !== "playing") return;
  GAME.mapOpen = false;
  GAME.state = "gamble";
  UI.showScreen("gamble");
  AudioEngine.sfx.uiClick();
}
function closeGamble() {
  if (GAME.state !== "gamble") return;
  GAME.state = "playing";
  UI.showScreen("none");
  UI.hideTooltip();
  AudioEngine.sfx.uiClick();
}
function gambleOnce() {
  if (GAME.state !== "gamble") return;
  const cost = gambleCost();
  if (P.gold < cost) { UI.toast("The peddler shakes his head — not enough gold"); return; }
  if (P.inv.length >= INV_MAX) { UI.toast("Pack full — the peddler cannot hand over more"); return; }
  P.gold -= cost;
  AudioEngine.sfx.gold();
  const pityCoin = GAME.gamblePity >= 9; // the tenth dry coin lands rare
  const it = rollItem(lootDepth(GAME.depth), pityCoin ? "rare" : null);
  it.unid = false; // identified reveal
  bestiaryReveal(it); // B-107: the pre-identified reveal teaches the codex, exactly as a scroll's would
  P.inv.push(it);
  if (pityCoin) GAME.gamblePity = 0;
  else if (it.rarity === "rare" || it.rarity === "unique" || it.rarity === "set") GAME.gamblePity = 0;
  else GAME.gamblePity++;
  GAME.gambleFinds.unshift(it);
  if (GAME.gambleFinds.length > 6) GAME.gambleFinds.pop();
  AudioEngine.sfx.pickup(it.rarity);
  UI.toast("The peddler's find: " + it.name, RARITY_COLOR[it.rarity]);
  UI.updateGamble();
  UI.updateTop();
  UI.updateInv();
}

// B-011: player-facing cause-of-death line from a ledger record
function causeLine(rec) {
  if (rec.outcome === "victory") return "The cycle is broken — the King lies dead.";
  if (!rec.killer) return rec.how === "burn" ? "Burned down in the dark" : "Lost to the dark";
  return rec.how === "burn" ? "Burned down by " + rec.killer : "Slain by " + rec.killer;
}

// ---------- B-003: class selection (menu) ----------
function selectClass(id, silent) {
  if (!CLASSES[id]) id = "ember";
  GAME.classId = id;
  storeSet("emberfall.class", id);
  for (const card of document.querySelectorAll(".class-card")) {
    card.classList.toggle("selected", card.dataset.class === id);
  }
  renderClassControls();
  if (!silent) AudioEngine.sfx.uiClick();
}

// ---------- B-012b: difficulty tier selection (menu) ----------
// The tier rides every run started from the menu — random and daily alike
// (recorded judgment: the daily seed fixes the DUNGEON, the tier is the
// player's chosen challenge). Locked tiers are disabled in the picker, so
// this guard is belt-and-braces.
function selectTier(id) {
  if (!TIERS[id] || !tierUnlocked(id)) return;
  GAME.tier = id;
  storeSet("emberfall.tier", id);
  UI.renderTierPicker();
  AudioEngine.sfx.uiClick();
}

function renderClassControls() {
  const cls = classOf(GAME.classId);
  let html = "";
  for (const sk of cls.skills) {
    const keys = sk.key.split(" / ").map((k) => "<kbd>" + k.trim() + "</kbd>").join(" ");
    html += "<span>" + keys + "</span><b>" + sk.name + " — " + sk.desc + skillDurationText(sk) + skillCostText(sk) + "</b>"; // B-121/B-123: the cost + duration text read the table
  }
  html += "<span><kbd>1</kbd> <kbd>2</kbd></span><b>health / mana potion</b>";
  html += "<span><kbd>◆</kbd></span><b>socket runes in your weapon to attune skill variants</b>";
  html += "<span><kbd>I</kbd></span><b>inventory, equipment &amp; rune pouch</b>";
  html += "<span><kbd>Tab</kbd></span><b>automap (corner minimap always on)</b>";
  html += "<span><kbd>esc</kbd> <kbd>M</kbd></span><b>pause / mute</b>";
  html += "<span><kbd>touch</kbd></span><b>tap to move / attack / pick up &middot; drag to steer &middot; buttons cast &amp; drink</b>";
  UI.el.controlsCard.innerHTML = html;
}
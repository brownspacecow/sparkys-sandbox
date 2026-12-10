# BACKLOG — EMBERFALL

Ranked by ROI (impact on "is this a compelling D2-like" ÷ effort).
Status: `todo` / `doing` / `done` / `blocked`. Re-ranked every cycle.

| # | ID | Task | Why (ROI rationale) | Status |
|---|----|------|---------------------|--------|
| 1 | B-003 | Second class: **Bone Choir** (summoner — skeletal minions, bone armor, corpse explosion) | Class variety is core D2 soul; summoners read great on screen; completes v0.2 | todo |
| 2 | B-005 | Boss at depth 5 ("The Whisperer Below") + depth-10 win condition (The Ashen King) | Runs need arcs and payoff; bosses = clip-worthy moments | todo |
| 3 | B-006 | Biomes per depth band: Catacombs / Ashen Halls / Ember Keep / King's Court — palettes, tile decor, ambient audio shifts | Depth progression needs visible identity; natural home for door frames (B-017) | todo |
| 4 | B-007 | Loot v2: item identification scrolls, sockets + simple runes, salvage for gold, ground-item click pickup | Deepens the loot loop (Pillar #2) | todo |
| 5 | B-008 | Minimap corner + full automap (Tab) | Navigation QoL in big depths | todo |
| 6 | B-010 | Audio suite v2: combat intensity layer, monster voice variety, area ambient loops | Atmosphere is half of D2's dread | todo |
| 7 | B-009 | Skill variants: each skill gets 2–3 rune-modified forms unlocked by level | Build variety within a class | todo |
| 8 | B-011 | Balance telemetry: log death depth/cause/killer to localStorage; auto-balance report | Data-driven tuning instead of vibes; champion aura deaths now a new cause class to track | todo |
| 9 | B-012 | Meta: daily seed, run history, hall of fame, difficulty tiers (Normal/Torment/Hell-ish) | Replayability endgame | todo |
| 10 | B-014 | Performance pass: offscreen-cached floor layer, culling, low-end DPR clamp | 60fps on weak machines; aura particles/rings add draw calls (caps help) | todo |
| 11 | B-016 | AI polish: 8-dir path smoothing, flanking approaches, de-aggro timers | Optional refinement on top of B-004 | todo |
| 12 | B-017 | Door frames / corridor-mouth architecture (posts + lintels) | Deferred from B-015 (iso artifact risk); pairs with B-006 biomes | todo |
| 13 | B-013 | Touch controls + mobile layout | Reach; D2-likes on phones are underserved | todo |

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
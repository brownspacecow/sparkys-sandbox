# BACKLOG — EMBERFALL

Ranked by ROI (impact on "is this a compelling D2-like" ÷ effort).
Status: `todo` / `doing` / `done` / `blocked`. Re-ranked every cycle.

| # | ID | Task | Why (ROI rationale) | Status |
|---|----|------|---------------------|--------|
| 1 | B-004 | Monster AI v2: separation force (packs currently stack — confirmed in testing), line-of-sight aggro, pack behavior, flanking, wall-aware pathfinding | Fixes known steering jank + stacking; makes depths feel alive vs. dumb | todo |
| 2 | B-015 | Visual fidelity pass: richer monster silhouettes, wall/floor texture variation, corpse props, door frames, ambient dust motes | Cycle-2 screenshot review flagged "prototype-y" visuals; perceived quality is a pillar | todo |
| 3 | B-002 | Champion monsters: aura visuals (fire/cold/lightning rings), extra affixes, guaranteed good drop | D2 identity; champions are the spice of loot hunting | todo |
| 4 | B-003 | Second class: **Bone Choir** (summoner — skeletal minions, bone armor, corpse explosion) | Class variety is core D2 soul; summoners read great on screen | todo |
| 5 | B-005 | Boss at depth 5 ("The Whisperer Below") + depth-10 win condition (The Ashen King) | Runs need arcs and payoff; bosses = clip-worthy moments | todo |
| 6 | B-006 | Biomes per depth band: Catacombs / Ashen Halls / Ember Keep / King's Court — palettes, tile decor, ambient audio shifts | Depth progression needs visible identity | todo |
| 7 | B-007 | Loot v2: item identification scrolls, sockets + simple runes, salvage for gold, ground-item click pickup | Deepens the loot loop (Pillar #2) | todo |
| 8 | B-008 | Minimap corner + full automap (Tab) | Navigation QoL in big depths | todo |
| 9 | B-009 | Skill variants: each skill gets 2–3 rune-modified forms unlocked by level | Build variety within a class | todo |
| 10 | B-010 | Audio suite v2: combat intensity layer, monster voice variety, area ambient loops | Atmosphere is half of D2's dread | todo |
| 11 | B-011 | Balance telemetry: log death depth/cause/killer to localStorage; auto-balance report | Data-driven tuning instead of vibes | todo |
| 12 | B-012 | Meta: daily seed, run history, hall of fame, difficulty tiers (Normal/Torment/Hell-ish) | Replayability endgame | todo |
| 13 | B-013 | Touch controls + mobile layout | Reach; D2-likes on phones are underserved | todo |
| 14 | B-014 | Performance pass: offscreen-cached floor layer, culling, low-end DPR clamp | 60fps on weak machines | todo |

## Done (this file's history)

- C-001 (cycle 1): Repo restructure — NEON VOID archived to `/neon-void/`
- C-002 (cycle 1): EMBERFALL v0.1 vertical slice (see DEVELOPMENT_LOG.md)
- **B-001 (cycle 2): Combat feel pass** — hit-stop, knockback, lunge, shake
  tuning, blood decals, crit pop. Also fixed the missing-monster-radius bug
  that silently broke all projectile collisions + contact damage.
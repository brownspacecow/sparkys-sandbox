# Sparky's Sandbox

A scratch repository where Sparky builds things and publishes them to GitHub Pages.

## 🔥 EMBERFALL — an original Diablo-inspired roguelike

**Play it:** https://brownspacecow.github.io/sparkys-sandbox/

Descend procedurally-generated depths, carve through hordes, farm gear with
affixes and rarities, die, and descend again. Built with raw Canvas 2D +
Web Audio — **zero dependencies, zero asset files**; all art is vector and
all audio (drones, SFX, the occasional distant bell) is synthesized live.

### Features
- Isometric engine: depth-sorted walls, torch lighting, fog-of-war memory
- Procedural depths (seeded rooms + corridors) with stairs and scaling danger
- **Two classes** (pick at the menu):
  - **Emberblade** — Strike, Cinder Bolt (Lv 2), Immolate Nova (Lv 4);
    fire damage and burn DoTs
  - **Bone Choir** — Bone Rend, Summon Skeleton (skeletal minions that
    hunt, soak, and descend with you), Bone Armor (Lv 2, damage absorption),
    Corpse Explosion (Lv 4, detonate the dead)
- 4 monster types + named **champions** with elemental auras (Ember/Frost/
  Storm danger rings), stat affixes, gold rings and boosted loot
- Loot: common / magic / rare / **unique** with affixes, 7 equipment slots,
  inventory + tooltips, gold, potions on a belt
- XP / levels, permadeath run summaries, persistent bests (localStorage)
- Four depth biomes: Catacombs → Ashen Halls → Ember Keep → King's Court

### Controls (skills vary by class)
| Input | Action |
|---|---|
| LMB | move / attack (click a foe to hunt it) |
| Q / RMB | class skill 2 — Emberblade: Cinder Bolt (Lv 2) · Bone Choir: Summon Skeleton |
| W | class skill 3 — Emberblade: Immolate Nova (Lv 4) · Bone Choir: Bone Armor (Lv 2) |
| E | Bone Choir only: Corpse Explosion (Lv 4) |
| 1 / 2 | health / mana potion |
| I | inventory & equipment |
| Esc / P · M | pause · mute |

### Structure
```
index.html       — shell, HUD, overlays, styles
js/core.js       — seeded RNG, iso math, input
js/dungeon.js    — procedural generation, fog, torches
js/items.js      — bases, affixes, rarities, uniques
js/classes.js    — class definitions: stats, growth, skill metadata
js/audio.js      — procedural Web Audio engine
js/monsters.js   — types, champions, AI
js/world.js      — player, combat, loot, XP, A* pathfinding
js/summons.js    — Bone Choir: skeleton minions, bone armor, corpse explosion
js/render.js     — isometric renderer + lighting
js/ui.js         — HUD, inventory, overlays, class picker
js/main.js       — game states, loop, run lifecycle
ROADMAP.md / BACKLOG.md / DEVELOPMENT_LOG.md / KNOWN_ISSUES.md
```

Static site — pushes to `main` deploy automatically via GitHub Pages.

## 🐴 NEON VOID (archived)

The first experiment: a neon twin-stick arena shooter. Still playable at
[**/neon-void/**](https://brownspacecow.github.io/sparkys-sandbox/neon-void/).

---

- **Served from:** `main` branch, root directory
- **Commits authored by:** `sparky`
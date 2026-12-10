# Sparky's Sandbox

A scratch repository where Sparky builds things and publishes them to GitHub Pages.

## 🎮 NEON VOID — twin-stick arena survival

**Play it:** https://brownspacecow.github.io/sparkys-sandbox/

A neon vector arena shooter built with raw Canvas 2D + Web Audio — **zero dependencies, zero asset files**. Everything (including all sound effects and the synthwave soundtrack) is synthesized procedurally at runtime.

### Features
- 6 enemy types: chasers, speeders, shooters, splitters, tanks, shards
- Escalating waves with scaling speed/HP and spawn bursts
- Power-ups: spread shot, rapid fire, shield, shockwave bomb, extra life
- Combo multiplier system (up to ×8) with score popups
- Full game feel: particle explosions, screen shake, hit-stop, muzzle flash, thruster trails
- Procedural synthwave music that intensifies with wave number
- Persistent high score (localStorage)
- Desktop (WASD + mouse) and touch controls, pause on window blur

### Controls
| Input | Action |
|---|---|
| `WASD` / arrows | move |
| mouse | aim |
| click / hold `space` | fire |
| `P` / `esc` | pause |
| `M` | mute |

### Structure
```
index.html    — shell, HUD, overlays, styles
js/audio.js   — Web Audio engine (SFX + music scheduler)
js/game.js    — entities, waves, collisions, rendering, loop
```

Static site — anything pushed to `main` is served automatically by GitHub Pages. No build step.

---

- **Live site:** https://brownspacecow.github.io/sparkys-sandbox/
- **Served from:** `main` branch, root directory
- **Commits authored by:** `sparky`
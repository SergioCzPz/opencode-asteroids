# AGENTS.md

## Stack & running

- Vanilla HTML5 Canvas + ES6 JS, zero dependencies, no bundler, no build/test/lint config. Do not add tooling unless asked.
- Entry point is `index.html`, which loads `game.js` as a classic (non-module) script. `game.js` runs immediately on load and expects `<canvas id="canvas" width="800" height="600">` to exist.
- Run manually by opening `index.html` in a browser or `npx serve .`. There is no automated test suite; verify gameplay changes in a browser (or with a headless browser smoke check).

## Code layout

- Everything lives in `game.js`: input handling, `Bullet`/`Asteroid`/`ShootingStar`/`Pickup`/`Ship`/`Particle` classes, the `POWERUP_DEFS` and `SKIN_DEFS` registries, game state (`ship`, `bullets`, `asteroids`, `pickups`, `particles`, `activePowerups`, `starTimer`, `pickupTimer`, `score`, `lives`, `level`, `state`, `selectedSkinId`, `menuIndex`), `update(dt)`, `draw()`, and the `requestAnimationFrame` loop.
- No exports or modules; classes/functions are top-level globals in one script. Keep changes in this file structure rather than splitting into modules.
- `state` is one of `'menu' | 'playing' | 'dead' | 'gameover'`. Game flow: `showMenu()` at load -> skin selection (`←`/`→`, `Espacio` confirms and calls `initGame()`) -> `update(dt)` -> `nextLevel()` when no normal asteroids remain (shooting stars don't count); `killShip()` sets `'dead'` with a 2s `deadTimer` or `'gameover'` at 0 lives; `Espacio` on gameover returns to the menu via `showMenu()`.
- `dt` is clamped to `0.05`s in `loop()`. Gameplay is toroidal via `wrap(v, max)` and the fixed `W = 800`, `H = 600` (must match the canvas attributes in `index.html`).

## Conventions & gotchas

- UI text, comments, and README are in Spanish; game HUD/overlays use Spanish strings (`NIVEL`, `PUNTAJE`, `VELOCIDAD`, `SKIN`, `ESPACIO PARA VOLVER AL MENÚ`, `ESPACIO PARA JUGAR`). Keep new user-facing text consistent.
- Input uses `e.code` (`ArrowLeft`, `ArrowRight`, `ArrowUp`, `Space`) with `keys` for held state and `justPressed`/`pressed(code)` for one-shot actions.
- Asteroid sizes are 1 (small), 2 (medium), 3 (large), indexed in `RADII`, `SPEEDS`, and `POINTS`; each instance carries `points` and `kind` (`'normal'` or `'estrella'`). `split()` spawns two of `size - 1`; `ShootingStar.split()` returns `[]`.
- Power-ups are data-driven: add an entry to `POWERUP_DEFS` with `duration`, `label`, `trigger`, and `modifiers` (plus optional `onActivate`/`onExpire`). Dispatchers are `onAsteroidDestroyed(a)` (destroyed-asteroid triggers) and `onPickupCollected(p)` (pickups); new trigger events must be emitted from the relevant game-flow point. Active effects live in `activePowerups` (Map id -> seconds), refresh instead of stacking, are cleared by `killShip()`, and HUD timer lines are drawn generically from that map. Not every effect uses `modifiers`: `tripleShot` is checked in `Ship.tryShoot()` via `activePowerups.has('tripleShot')` and emits 3 parallel bullets, while `escudo` toggles `ship.shield` in `onActivate`/`onExpire` with no modifiers. Note that `clearPowerups()` does **not** call `onExpire`, so `ship.shield` (and `shieldFlash`/`shieldRot`) is reset by `Ship.reset()`; a shielded ship absorbs asteroid hits (asteroid destroyed, no points, `shieldFlash` blink) instead of calling `killShip()`.
- `ShootingStar` lives inside the `asteroids` array (so bullet/ship collisions reuse the same code) with `kind === 'estrella'`, 150 points, a 7s lifetime, and periodic spawns via `updateStarSpawn()` (first at 8s, then every 12–20s, max one alive). Level completion ignores it and `nextLevel()` clears pending stars.
- `Pickup` lives in its own `pickups` array, **not** in `asteroids`, so bullets and asteroid collisions ignore it; the ship collects on overlap and `onPickupCollected(p)` activates the matching power-up. `updatePickupSpawn()` spawns at most one every 12–20s (first at ~8s) at a random spot at least 130px from the ship; items last 10s. `nextLevel()` clears pending pickups; `killShip()` only clears active effects, not ground items.
- Skins are data-driven in `SKIN_DEFS` (`label` + `draw(ctx, ship)`; the canvas is already translated/rotated to the ship, and `drawThrustFlame(ctx, ship, color)` draws the optional thruster flame). All skins are available from the start; `selectedSkinId` is chosen in the `'menu'` state and persisted in `localStorage` (`asteroids.skin`). `Ship.reset()` copies `selectedSkinId` into `ship.skinId` and `Ship.draw()` delegates to that skin (skipped while blinking during respawn invincibility, though the shield ring remains visible); `drawSkinPreview()` reuses the same draw functions for the menu cards. Do not make skins affect gameplay stats.
- README and `game.js` are in sync for power-ups, skins, and the shooting star; keep both updated when adding new power-ups, skins, or triggers.

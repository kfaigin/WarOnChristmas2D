# War on Christmas

Side-view 2D platformer parody built with Phaser 3 + TypeScript + Vite. First playable: **The Suburbs**.

## Run

```bash
npm install
npm run dev      # http://localhost:5173  (add ?debug for physics bodies + window.game)
npm run build    # typecheck + production build to dist/
```

## Controls

| Action | Keyboard / mouse | Gamepad |
| --- | --- | --- |
| Move | A/D or arrows | Left stick / d-pad |
| Jump | W / Up / Space | A |
| Punch (in air = stomp) | J / left click | X or B |
| Fire power (aim with mouse) | K / right click | RT or RB (aim right stick) |
| Switch power | Q | Y |
| Pause | Esc / P | Start |
| Mute | M | |

## Clearing a neighborhood

Smash 80% of the decorations (by value), find every collectible (the Chanukah menorah plus four minor pickups), and defeat Beacon. Smashing decorations fills the Atheist Power meter; a full meter turns you into a giant monkey for 8 seconds (2x size, 1.2x speed, 3x damage). Powers and minor pickups persist in `localStorage`.

## Deploy

`.github/workflows/deploy.yml` builds and publishes `dist/` to GitHub Pages on every push to `main`. Enable it once under **Settings → Pages → Source: GitHub Actions**.

## Layout

- `src/config.ts`: tuning values (health, damage, speeds, quota)
- `src/art/`: procedurally drawn pixel-art textures and animations
- `src/levels/suburbs.ts`: level layout data
- `src/objects/`: player, enemies (elf, reindeer, Beacon), decorations
- `src/scenes/`: boot, title, game, HUD, pause, continue
- `src/systems/`: controls, save state, sound effects

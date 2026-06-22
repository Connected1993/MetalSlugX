# Metal Slug X Online

Online side-scroller built with Phaser, Vite, an authoritative Node.js WebSocket server, and a shared deterministic simulation.

## Architecture

```text
src/
  client/
    input/       # Keyboard to InputCommand adapter
    network/     # WebSocket client and snapshot interpolation
    rendering/   # Phaser views, animations, level and camera
    ui/          # Lobby, HUD and match status DOM
  config/        # Runtime, network, rendering and input settings
  data/          # Actor, weapon, projectile, visual and level definitions
  scenes/        # Boot, lobby and online game composition
  server/        # GameServer, RoomManager and authoritative GameRoom
  shared/
    domain/      # Contracts, identifiers, registries and entity factory
    protocol/    # Versioned network messages and validation
    simulation/  # Phaser-independent GameWorld and gameplay systems
```

The server is the only authority for movement, AI, weapons, projectiles, damage, death, and level progression. The browser sends input and renders interpolated snapshots.

## Start

Install dependencies:

```powershell
npm install
```

Run the WebSocket server:

```powershell
npm run server
```

Run Vite in another terminal:

```powershell
npm run dev
```

Open the displayed Vite URL in two browsers. Create a room in the first browser and join its code from the second.

For a remote server, set the client URL before starting Vite:

```powershell
$env:VITE_WS_URL='wss://example.com/game'
npm run dev
```

The server port uses `PORT`; its default is defined in `src/config/runtimeConfig.js`.

## Controls

| Key | Action |
| --- | --- |
| `A` / `D` | Move |
| `W` | Jump |
| `S` | Crouch |
| `Shift` | Run |
| `Space` | Shoot |
| `R` | Reload |

Every browser controls only its server-assigned player.

## Adding Content

Gameplay definitions live in `src/data/gameDefinitions.js`. Add actor statistics, AI profiles, weapons, or projectile types there using unique IDs.

Client textures, frame maps, animations, and state mappings live in `src/data/visualManifest.js`. Changing a sprite does not require changing simulation code.

Levels live in `src/data/levels/`. A level defines bounds, background, ground line, spawn definitions, rules, triggers, and `nextLevelId`. Register new level modules in `src/shared/domain/createGameRegistry.js`.

All references are validated by `DefinitionRegistry` before a match starts. Missing weapons, projectiles, AI profiles, visuals, or levels fail with a specific configuration error.

## Quality Checks

```powershell
npm run lint
npm run check:docs
npm run test
npm run test:integration
npm run test:e2e
npm run build
```

Run everything:

```powershell
npm run check
```

`check:docs` requires Russian JSDoc descriptions of 1–20 words for every class, constructor, method, and named function.

Gameplay and network code reject unexplained numeric literals through ESLint. Tunable numbers belong in runtime configuration or data definitions.

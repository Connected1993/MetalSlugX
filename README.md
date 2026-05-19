# MetalSlugXnew

Prototype of a Metal Slug X style side-scroller built with Phaser 3, JavaScript modules, and Vite.

## Current Stack

- Phaser 3 for rendering, input, arcade physics, scenes, sprites, and animations.
- Vite for development server and production build.
- Plain JavaScript ES modules.
- Data-driven level fragments in `src/data/*.json`.

Webpack is no longer part of the active build pipeline. The project uses Vite scripts from `package.json`.

## Project Structure

```text
src/
  assets/
    AnimationRegistry.js # Central Phaser animation registration
  ai/
    SoldierAI.js        # Soldier state machine and behavior decisions
  config/
    animations.js       # Player/enemy animation definitions
    assets.js           # Asset manifests
    combatConfig.js     # Teams, projectile pool, and weapon parameters
    constants.js        # Compatibility re-export for old imports
    debugConfig.js      # Dev-only debug flags
    enemyConfig.js      # Enemy gameplay config
    gameConfig.js       # Phaser game configuration
    inputConfig.js      # Player input command defaults and key bindings
    levelConfig.js      # Camera/background/level constants
    playerConfig.js     # Player gameplay config and muzzle offsets
    simulationConfig.js # Fixed simulation tick settings
  core/
    NetworkProtocol.js  # Serializable input/snapshot message shapes
    SimulationClock.js  # Fixed timestep accumulator
    WorldSnapshot.js    # Serializable world state snapshot builder
  controllers/
    KeyboardPlayerController.js # Keyboard input to player command adapter
  data/
    *.json             # Sprite maps
    levels/
      mission1.json    # Level background, bounds, spawns, ground line, triggers
  entities/
    Bullet.js
    Enemy.js           # Enemy actor/visual/combat methods
    Player.js
  scenes/
    BootScene.js       # Asset loading and global animation setup
    MainScene.js       # Runtime scene composition
  systems/
    CameraManager.js
    CombatSystem.js     # Projectile hit rules and damage application
    DebugSystem.js
    GroundLine.js
    LevelSystem.js     # Level loading/building from data
    MapBuilder.js
    ProjectileSystem.js # Shared projectile pool and spawn API
  index.js             # Game entry point

debug/
  enemy-debug-server.js
  enemy-log.jsonl

plans/
  architecture-refactor-plan.md
```

## Commands

Install dependencies:

```powershell
npm install
```

Run development server:

```powershell
npm run dev
```

Build production bundle:

```powershell
npm run build
```

Preview production build:

```powershell
npm run preview
```

## Controls

| Player | Key | Action |
| --- | --- | --- |
| Player 1 | `A` / `D` | Move left/right |
| Player 1 | `W` | Jump |
| Player 1 | `S` | Crouch |
| Player 1 | `Shift` | Run |
| Player 1 | `Space` | Shoot |
| Player 2 | `J` / `L` | Move left/right |
| Player 2 | `I` | Jump |
| Player 2 | `K` | Crouch |
| Player 2 | `U` | Run |
| Player 2 | `O` | Shoot |
| Camera | Arrow left/right | Manual camera scroll |

Player input is routed through `KeyboardPlayerController`, which produces a serializable command object for `Player.update(...)`. Each command includes `frame`, `playerId`, movement, jump, crouch, run, shoot, reload, and aim fields. `MainScene` creates a `players` collection from level spawn data, attaches separate local controllers to player 1 and player 2, and passes both players into combat, enemy AI, debug, and camera systems.

Enemy decisions are routed through `SoldierAI`. The enemy actor stores state and owns the sprite/combat hooks, while AI chooses `patrol`, `patrol_wait`, `alert`, or `attack`. In `attack`, the enemy keeps the attack animation instead of switching back to idle between shots.

Projectiles are routed through `ProjectileSystem`, and damage is handled by `CombatSystem`. Bullets carry `ownerId` and `team`, so player/enemy hits use the same rules and same projectile pool.

Level setup is routed through `LevelSystem`. `MainScene` no longer reads mission-specific ground/spawn data directly; it builds the active level from `src/data/levels/mission1.json`.

Local co-op is enabled for two players. Enemies target the nearest visible alive player, the camera follows the active player group, and players are clamped to the visible co-op window so they cannot split too far apart.

Simulation advances through `SimulationClock` at a fixed 60Hz tick. `MainScene.getInputCommands()` exposes the latest serializable input batch, and `MainScene.getWorldSnapshot()` exposes a snapshot with entity `id`, `type`, `team`, `x`, `y`, `hp`, `state`, and `facing`. `NetworkProtocol.js` defines input-batch and world-snapshot message shapes for a later authoritative server.

## Dev Debug

Debug overlays are disabled by default and must be enabled explicitly through Vite env flags.

PowerShell example:

```powershell
$env:VITE_DEBUG_ENEMY='true'
$env:VITE_DEBUG_GROUND='true'
$env:VITE_DEBUG_PLAYER_FRAME='true'
$env:VITE_DEBUG_PLAYER_MUZZLE='true'
npm run dev
```

Enemy debug hotkeys in dev mode:

- `F2` toggles enemy debug overlay and logging.
- `F3` prints an enemy snapshot table to the browser console.

Optional enemy debug log server:

```powershell
node debug/enemy-debug-server.js
```

The endpoint can be changed with `VITE_ENEMY_DEBUG_ENDPOINT`. Default: `http://127.0.0.1:8787/enemy-log`.

## Architecture Direction

The current architecture is being refactored in stages. The active plan is stored in:

```text
plans/architecture-refactor-plan.md
```

Short version: keep Phaser as rendering/input/physics shell, move game rules into explicit systems, split actors from controllers, centralize animations, then add local two-player support before online multiplayer.

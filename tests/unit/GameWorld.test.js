import { describe, expect, it } from 'vitest';
import { GAME, PLAYER_IDLE, SIMULATION } from '../../src/config/runtimeConfig.js';
import { ACTOR_STATES, WORLD_STATES } from '../../src/shared/domain/constants.js';
import { createGameRegistry } from '../../src/shared/domain/createGameRegistry.js';
import { GameWorld } from '../../src/shared/simulation/GameWorld.js';
import { createNeutralInput } from '../../src/shared/protocol/NetworkProtocol.js';

function createWorld(seed = GAME.DEFAULT_RANDOM_SEED) {
    return new GameWorld({
        registry: createGameRegistry(),
        levelId: GAME.INITIAL_LEVEL_ID,
        seed,
    });
}

describe('GameWorld', () => {
    it('assigns a selected character and keeps the profile in snapshots and level reloads', () => {
        const world = createWorld();
        expect(world.actors.get('player-1').visualProfileId).toBe('commando');
        expect(world.actors.get('player-2').visualProfileId).toBe('commando');

        world.setPlayerCharacter('player-2', 'player2');
        expect(world.actors.get('player-2').visualProfileId).toBe('commando-tarma');

        const snapshot = world.createSnapshot(0);
        expect(snapshot.entities.find(entity => entity.id === 'player-2')?.visualProfileId)
            .toBe('commando-tarma');

        world.loadLevel(GAME.INITIAL_LEVEL_ID);
        expect(world.actors.get('player-2').visualProfileId).toBe('commando-tarma');
    });

    it('moves only the controlled player', () => {
        const world = createWorld();
        const firstX = world.actors.get('player-1').x;
        const secondX = world.actors.get('player-2').x;
        world.step(SIMULATION.FIXED_DELTA_MS, new Map([
            ['player-1', { ...createNeutralInput(1), moveX: 1 }],
        ]));
        expect(world.actors.get('player-1').x).toBeGreaterThan(firstX);
        expect(world.actors.get('player-2').x).toBe(secondX);
    });

    it('creates a projectile from data-driven weapon definitions', () => {
        const world = createWorld();
        world.step(SIMULATION.FIXED_DELTA_MS, new Map([
            ['player-1', { ...createNeutralInput(1), shootPressed: true }],
        ]));
        const playerProjectiles = [...world.projectiles.values()]
            .filter(projectile => projectile.ownerId === 'player-1');
        expect(playerProjectiles).toHaveLength(1);
        expect(playerProjectiles[0].archetypeId).toBe('bullet');
    });

    it('removes player projectiles before they hit enemies outside the active area', () => {
        const world = createWorld();
        world.actors.delete('enemy-0');
        const offscreenEnemy = world.actors.get('enemy-1');
        const initialHp = offscreenEnemy.hp;

        world.step(SIMULATION.FIXED_DELTA_MS, new Map([
            ['player-1', { ...createNeutralInput(1), shootPressed: true }],
        ]));
        for (let frame = 0; frame < SIMULATION.TICK_RATE; frame += 1) {
            world.step(SIMULATION.FIXED_DELTA_MS);
        }

        expect(offscreenEnemy.hp).toBe(initialHp);
        expect([...world.projectiles.values()].filter(projectile => projectile.ownerId === 'player-1'))
            .toHaveLength(0);
    });

    it('publishes and clears the configured hit flash state', () => {
        const world = createWorld();
        const enemy = world.actors.get('enemy-0');
        const projectile = {
            ownerId: 'player-1',
            damage: 1,
            dead: false,
        };

        world.combatSystem.applyHit(world, projectile, enemy);
        const hitSnapshot = world.createSnapshot(0);
        expect(hitSnapshot.entities.find(entity => entity.id === enemy.id)?.hit).toBe(true);

        world.lifecycleSystem.updateTimers(world, enemy.stats.hitFlashMs);
        const clearedSnapshot = world.createSnapshot(0);
        expect(clearedSnapshot.entities.find(entity => entity.id === enemy.id)?.hit).toBe(false);
    });

    it('selects shooting states for standing, walking and running', () => {
        const standing = createWorld();
        standing.step(SIMULATION.FIXED_DELTA_MS, new Map([
            ['player-1', { ...createNeutralInput(1), shootPressed: true }],
        ]));
        expect(standing.actors.get('player-1').state).toBe(ACTOR_STATES.SHOOT);

        const walking = createWorld();
        walking.step(SIMULATION.FIXED_DELTA_MS, new Map([
            ['player-1', { ...createNeutralInput(1), moveX: 1, shootPressed: true }],
        ]));
        expect(walking.actors.get('player-1').state).toBe(ACTOR_STATES.WALK_SHOOT);

        const running = createWorld();
        running.step(SIMULATION.FIXED_DELTA_MS, new Map([
            ['player-1', { ...createNeutralInput(1), moveX: 1, run: true, shootPressed: true }],
        ]));
        expect(running.actors.get('player-1').state).toBe(ACTOR_STATES.RUN_SHOOT);
    });

    it('keeps the shooting state between server ticks', () => {
        const world = createWorld();
        world.step(SIMULATION.FIXED_DELTA_MS, new Map([
            ['player-1', { ...createNeutralInput(1), shootPressed: true }],
        ]));
        world.step(SIMULATION.FIXED_DELTA_MS, new Map([
            ['player-1', createNeutralInput(2)],
        ]));
        expect(world.actors.get('player-1').state).toBe(ACTOR_STATES.SHOOT);
    });

    it('plays the drinking animation after continuous inactivity', () => {
        const world = createWorld();
        const player = world.actors.get('player-1');

        world.movementSystem.update(world, PLAYER_IDLE.DRINK_DELAY_MS - 1);
        expect(player.state).toBe(ACTOR_STATES.IDLE);

        world.movementSystem.update(world, 1);
        expect(player.state).toBe(ACTOR_STATES.IDLE_DRINK);

        world.movementSystem.update(world, PLAYER_IDLE.DRINK_DURATION_MS);
        expect(player.state).toBe(ACTOR_STATES.IDLE);
    });

    it('cancels the drinking animation when the player moves', () => {
        const world = createWorld();
        const player = world.actors.get('player-1');
        world.movementSystem.update(world, PLAYER_IDLE.DRINK_DELAY_MS);
        expect(player.state).toBe(ACTOR_STATES.IDLE_DRINK);

        player.intent.moveX = 1;
        world.movementSystem.update(world, SIMULATION.FIXED_DELTA_MS);

        expect(player.state).toBe(ACTOR_STATES.WALK);
        expect(player.idleElapsedMs).toBe(0);
    });

    it('finishes the match and stops enemies after any player dies', () => {
        const world = createWorld();
        const player = world.actors.get('player-1');
        const enemy = world.actors.get('enemy-0');
        player.hp = 0;

        world.step(SIMULATION.FIXED_DELTA_MS);
        const stoppedAtX = enemy.x;
        world.step(SIMULATION.FIXED_DELTA_MS);

        expect(world.status).toBe(WORLD_STATES.FINISHED);
        expect(enemy.x).toBe(stoppedAtX);
        expect(world.events).toContainEqual({
            type: 'game_finished',
            reason: 'players_defeated',
        });
    });

    it('descends the bazooka soldier, lands, and switches to ground movement', () => {
        const world = createWorld();
        const bazooka = world.actors.get('enemy-bazooka-0');
        world.getActors().forEach(actor => {
            if (actor.kind === 'enemy' && actor.id !== bazooka.id) world.actors.delete(actor.id);
            if (actor.kind === 'player') actor.x = 1700;
        });

        const initialY = bazooka.y;
        const groundY = world.groundLine.getGroundY(bazooka.x);
        world.step(SIMULATION.FIXED_DELTA_MS);

        expect(bazooka.state).toBe(ACTOR_STATES.PARACHUTE);
        expect(bazooka.y).toBeGreaterThan(initialY);
        expect(bazooka.y).toBeLessThan(groundY);
        expect(bazooka.grounded).toBe(false);

        const descentFrames = Math.ceil(
            (groundY - bazooka.y) / bazooka.descent.speed / (SIMULATION.FIXED_DELTA_MS / 1000),
        );
        const landingFrames = Math.ceil(
            bazooka.descent.landingDurationMs / SIMULATION.FIXED_DELTA_MS,
        );
        for (let frame = 0; frame < descentFrames + landingFrames + 2; frame += 1) {
            world.step(SIMULATION.FIXED_DELTA_MS);
        }

        expect(bazooka.descent.completed).toBe(true);
        expect(bazooka.descent.attached).toBe(false);
        expect(bazooka.grounded).toBe(true);
        expect(bazooka.y).toBe(world.groundLine.getGroundY(bazooka.x));

        world.getActors('player').forEach(player => { player.x = bazooka.x + 470; });
        const beforeRun = bazooka.x;
        world.step(SIMULATION.FIXED_DELTA_MS);

        expect(bazooka.state).toBe(ACTOR_STATES.ALERT);
        expect(bazooka.intent.run).toBe(true);
        expect(bazooka.x).toBeGreaterThan(beforeRun);
    });

    it('lets the bazooka soldier fire while the parachute is attached', () => {
        const world = createWorld();
        const bazooka = world.actors.get('enemy-bazooka-0');
        world.getActors().forEach(actor => {
            if (actor.kind === 'enemy' && actor.id !== bazooka.id) world.actors.delete(actor.id);
        });

        world.step(SIMULATION.FIXED_DELTA_MS);

        expect(bazooka.descent.attached).toBe(true);
        expect(bazooka.state).toBe(ACTOR_STATES.PARACHUTE_ATTACK);
        expect([...world.projectiles.values()]).toContainEqual(expect.objectContaining({
            ownerId: bazooka.id,
            damage: 2,
        }));
    });

    it('reproduces deterministic snapshots for equal seed and input', () => {
        const first = createWorld();
        const second = createWorld();
        const commands = new Map([
            ['player-1', { ...createNeutralInput(1), moveX: 1, shootPressed: true }],
            ['player-2', { ...createNeutralInput(1), moveX: 1 }],
        ]);

        for (let frame = 0; frame < SIMULATION.TICK_RATE; frame += 1) {
            first.step(SIMULATION.FIXED_DELTA_MS, commands);
            second.step(SIMULATION.FIXED_DELTA_MS, commands);
        }
        expect(first.createSnapshot(0)).toEqual(second.createSnapshot(0));
    });
});

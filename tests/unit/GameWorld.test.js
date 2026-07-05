import { describe, expect, it } from 'vitest';
import { GAME, SIMULATION } from '../../src/config/runtimeConfig.js';
import { ACTOR_STATES } from '../../src/shared/domain/constants.js';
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
        expect(world.projectiles.size).toBe(1);
        expect([...world.projectiles.values()][0].archetypeId).toBe('bullet');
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

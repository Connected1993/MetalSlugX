export const MISSION_1 = Object.freeze({
    id: 'mission1',
    nextLevelId: null,
    background: Object.freeze({
        atlasKey: 'level1-bg',
        frameOrder: Object.freeze([
            'desert_dunes_far',
            'village_main',
            'village_entrance',
        ]),
        clouds: Object.freeze({
            textureKey: 'clouds',
            y: 0,
            scrollFactor: 0.35,
            depth: -5,
            speed: 8,
            direction: 1,
        }),
    }),
    // декорации уровня, которые не участвуют в коллизиях и не влияют на игровой процесс
    decorations: Object.freeze([
        Object.freeze({
            frame: 'rubble_large',
            x: 1450,
            y: 230,
            depth: 5,
        }),
    ]),
    bounds: Object.freeze({ x: 0, y: 0, width: 2651, height: 264 }),
    cameraBounds: Object.freeze({ x: 0, y: 0, width: 2651, height: 264 }),
    rules: Object.freeze({
        maxPlayerDistance: 320,
        projectileActiveAreaWidth: 470,
        completionDelayMs: 1000,
    }),
    playerSpawns: Object.freeze([
        Object.freeze({ id: 'player-1', actorId: 'commando', x: 50, y: 248, facing: 1 }),
        Object.freeze({ id: 'player-2', actorId: 'commando', x: 80, y: 248, facing: 1 }),
    ]),
    enemySpawns: Object.freeze([
        Object.freeze({ id: 'enemy-0', actorId: 'soldier', x: 320, facing: 1, patrolMinX: 260, patrolMaxX: 420 }),
        Object.freeze({ id: 'enemy-1', actorId: 'soldier', x: 880, facing: -1, patrolMinX: 760, patrolMaxX: 980 }),
        Object.freeze({ id: 'enemy-2', actorId: 'soldier', x: 1380, facing: -1, patrolMinX: 1290, patrolMaxX: 1490, stats: Object.freeze({ maxHp: 3 }) }),
        Object.freeze({ id: 'enemy-3', actorId: 'soldier', x: 1580, facing: 1, patrolMinX: 1500, patrolMaxX: 1700, stats: Object.freeze({ maxHp: 3 }) }),
        Object.freeze({ id: 'enemy-4', actorId: 'soldier', x: 1680, facing: -1, patrolMinX: 1600, patrolMaxX: 1800, stats: Object.freeze({ maxHp: 4 }) }),
        Object.freeze({ id: 'enemy-5', actorId: 'soldier-fast', x: 1710, facing: 1, patrolMinX: 1900, patrolMaxX: 2100, stats: Object.freeze({ maxHp: 2 }) }),
        Object.freeze({ id: 'enemy-6', actorId: 'soldier-fast', x: 1640, facing: 1, patrolMinX: 1200, patrolMaxX: 2400, stats: Object.freeze({ maxHp: 1 }) }),
        Object.freeze({ id: 'enemy-7', actorId: 'soldier-fast', x: 1760, facing: -1, patrolMinX: 500, patrolMaxX: 2700, stats: Object.freeze({ maxHp: 3 }) }),
        Object.freeze({ id: 'enemy-8', actorId: 'soldier-fast', x: 1780, facing: 1, patrolMinX: 800, patrolMaxX: 3000, stats: Object.freeze({ maxHp: 9 }) }),
    ]),
    groundLine: Object.freeze([
        Object.freeze({ x: 0, y: 248 }),
        Object.freeze({ x: 200, y: 248 }),
        Object.freeze({ x: 350, y: 240 }),
        Object.freeze({ x: 500, y: 235 }),
        Object.freeze({ x: 650, y: 225 }),
        Object.freeze({ x: 900, y: 225 }),
        Object.freeze({ x: 1100, y: 248 }),
        Object.freeze({ x: 1177, y: 230 }),
        Object.freeze({ x: 1300, y: 230 }),
        Object.freeze({ x: 1500, y: 230 }),
        Object.freeze({ x: 1700, y: 230 }),
    ]),
    triggers: Object.freeze([]),
});

export const LEVEL_DEFINITIONS = Object.freeze([MISSION_1]);

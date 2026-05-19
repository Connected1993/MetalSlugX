import { ASSETS, ENEMY_ASSETS } from './assets.js';

export const PLAYER_ANIMATIONS = {
    PLAYER_IDLE: {
        KEY: 'idle',
        TEXTURE_KEY: ASSETS.PLAYER_IDLE.KEY,
        START_FRAME: 0,
        END_FRAME: 0,
        FRAME_RATE: 0,
        REPEAT: 0,
    },
    PLAYER_WALK: {
        KEY: 'walk',
        TEXTURE_KEY: ASSETS.PLAYER_WALK.KEY,
        START_FRAME: 0,
        END_FRAME: 3,
        FRAME_RATE: 6,
        REPEAT: -1,
    },
    PLAYER_IDLE_SHOOT: {
        KEY: 'idle-shoot',
        TEXTURE_KEY: ASSETS.PLAYER_IDLE_SHOOT.KEY,
        START_FRAME: 0,
        END_FRAME: 3,
        FRAME_RATE: 12,
        REPEAT: -1,
    },
    PLAYER_DOWN_SHOOT: {
        KEY: 'down-shoot',
        TEXTURE_KEY: ASSETS.PLAYER_DOWN_SHOOT.KEY,
        START_FRAME: 0,
        END_FRAME: 2,
        FRAME_RATE: 6,
        REPEAT: -1,
    },
    PLAYER_WALK_SHOOT: {
        KEY: 'walk-shoot',
        TEXTURE_KEY: ASSETS.PLAYER_WALK_SHOOT.KEY,
        START_FRAME: 0,
        END_FRAME: 2,
        FRAME_RATE: 6,
        REPEAT: -1,
    },
    PLAYER_RELOAD_SHOOT: {
        KEY: 'reload-shoot',
        TEXTURE_KEY: ASSETS.PLAYER_RELOAD_SHOOT.KEY,
        START_FRAME: 0,
        END_FRAME: 18,
        FRAME_RATE: 10,
        REPEAT: 0,
    },
    PLAYER_DOWN: {
        KEY: 'down',
        TEXTURE_KEY: ASSETS.PLAYER_DOWN.KEY,
        START_FRAME: 0,
        END_FRAME: 2,
        FRAME_RATE: 3,
        REPEAT: 0,
    },
    PLAYER_RUN: {
        KEY: 'run',
        TEXTURE_KEY: ASSETS.PLAYER_RUN.KEY,
        START_FRAME: 0,
        END_FRAME: 10,
        FRAME_RATE: 10,
        REPEAT: -1,
    },
    PLAYER_RUN_SHOOT: {
        KEY: 'run-shoot',
        TEXTURE_KEY: ASSETS.PLAYER_RUN_SHOOT.KEY,
        START_FRAME: 0,
        END_FRAME: 3,
        FRAME_RATE: 9,
        REPEAT: -1,
    },
    PLAYER_JUMP: {
        KEY: 'jump',
        TEXTURE_KEY: ASSETS.PLAYER_JUMP.KEY,
        START_FRAME: 0,
        END_FRAME: 4,
        FRAME_RATE: 10,
        REPEAT: 0,
    },
};

export const ENEMY_ANIMATIONS = {
    SOLDIER_IDLE: {
        KEY: 'soldier-idle',
        TEXTURE_KEY: ENEMY_ASSETS.SOLDIER_IDLE.KEY,
        START_FRAME: 0,
        END_FRAME: 0,
        FRAME_RATE: 1,
        REPEAT: 0,
    },
    SOLDIER_PATROL: {
        KEY: 'soldier-patrol',
        TEXTURE_KEY: ENEMY_ASSETS.SOLDIER.KEY,
        START_FRAME: 0,
        END_FRAME: 11,
        FRAME_RATE: 10,
        REPEAT: -1,
    },
    SOLDIER_ATTACK: {
        KEY: 'soldier-attack',
        TEXTURE_KEY: ENEMY_ASSETS.SOLDIER_ATTACK.KEY,
        START_FRAME: 0,
        END_FRAME: 6,
        FRAME_RATE: 6,
        REPEAT: -1,
    },
};

export const ANIMATIONS = PLAYER_ANIMATIONS;

export const ANIMATION_SETS = {
    PLAYER: PLAYER_ANIMATIONS,
    ENEMY: ENEMY_ANIMATIONS,
};

export const ALL_ANIMATIONS = [
    ...Object.values(PLAYER_ANIMATIONS),
    ...Object.values(ENEMY_ANIMATIONS),
];

import { PLAYER } from './playerConfig.js';
import { ENEMY } from './enemyConfig.js';

export const TEAMS = {
    PLAYER: 'player',
    ENEMY: 'enemy',
    NEUTRAL: 'neutral',
};

export const PROJECTILES = {
    MAX_SIZE: 80,
    TEXTURE_KEY: 'bullet',
    BODY_WIDTH: 28,
    BODY_HEIGHT: 10,
    OUT_OF_WORLD_PADDING: 50,
};

export const WEAPONS = {
    PLAYER_RIFLE: {
        SPEED: 600,
        DAMAGE: 1,
        RANGE: PLAYER.BULLET_RANGE,
    },
    SOLDIER_RIFLE: {
        SPEED: ENEMY.BULLET_SPEED,
        DAMAGE: ENEMY.BULLET_DAMAGE,
        RANGE: ENEMY.BULLET_RANGE,
    },
};

export const ASSETS = {
    LEVEL1_BG: {
        KEY: 'level1_bg',
        IMAGE: 'sprites/Mission1.png',
        JSON: 'sprites/mapMission1.json',
    },
    HP: {
        KEY: 'hp',
        PATH: '/sprites/',
        IMAGE: 'hp.svg',
    },
    BULLET: {
        KEY: 'bullet',
        PATH: '/sprites/assets/',
        IMAGE: 'bullet.png',
        FRAME_WIDTH: 22,
        FRAME_HEIGHT: 4,
    },
    CLOUDS: {
        KEY: 'clouds',
        PATH: '/sprites/assets/',
        IMAGE: 'clouds2.png',
    },
    PLAYER_IDLE: {
        KEY: 'player',
        IMAGE: 'full_body.png',
        FRAME_WIDTH: 33.75,
        FRAME_HEIGHT: 37,
    },
    PLAYER_JUMP: {
        KEY: 'player-jump',
        IMAGE: 'jump.png',
        FRAME_WIDTH: 34,
        FRAME_HEIGHT: 48,
    },
    PLAYER_WALK: {
        KEY: 'player-walk',
        IMAGE: 'walk.png',
        FRAME_WIDTH: 34,
        FRAME_HEIGHT: 40,
    },
    PLAYER_IDLE_SHOOT: {
        KEY: 'player-idle-shoot',
        IMAGE: 'shoot_idle.png',
        SPRITE_MAP: 'shoot_idle.json',
    },
    PLAYER_DOWN_SHOOT: {
        KEY: 'player-down-shoot',
        IMAGE: 'down_shoot.png',
        SPRITE_MAP: 'shoot_down.json',
    },
    PLAYER_WALK_SHOOT: {
        KEY: 'player-walk-shoot',
        IMAGE: 'walk_shoot.png',
        FRAME_WIDTH: 54,
        FRAME_HEIGHT: 41,
    },
    PLAYER_RELOAD_SHOOT: {
        KEY: 'player-reload-shoot',
        IMAGE: 'walk_reload.png',
        SPRITE_MAP: 'walk_reload.json',
    },
    PLAYER_RUN: {
        KEY: 'player-run',
        IMAGE: 'run.png',
        FRAME_WIDTH: 40,
        FRAME_HEIGHT: 41,
    },
    PLAYER_RUN_SHOOT: {
        KEY: 'player-run-shoot',
        IMAGE: 'run_shoot.png',
        SPRITE_MAP: 'run_shoot.json',
    },
    PLAYER_DOWN: {
        KEY: 'player-down',
        IMAGE: 'down.png',
        FRAME_WIDTH: 36,
        FRAME_HEIGHT: 28,
    },
    PLAYER_DEATH_1: {
        KEY: 'player-death-1-sheet',
        IMAGE: 'death_1.png',
        SPRITE_MAP: 'player1_death_1.json',
    },
    PLAYER_DEATH_2: {
        KEY: 'player-death-2-sheet',
        IMAGE: 'death_2.png',
        SPRITE_MAP: 'player1_death_2.json',
    },
};

export const ENEMY_ASSETS = {
    SOLDIER: {
        KEY: 'soldier-run',
        PATH: '/sprites/solder/',
        IMAGE: 'solder_run.png',
        SPRITE_MAP: 'soldier_run.json',
    },
    SOLDIER_IDLE: {
        KEY: 'soldier-idle-sheet',
        PATH: '/sprites/solder/',
        IMAGE: 'solder_stop.png',
        SPRITE_MAP: 'soldier_stop.json',
    },
    SOLDIER_ATTACK: {
        KEY: 'soldier-attack-sheet',
        PATH: '/sprites/solder/',
        IMAGE: 'solder_shoot.png',
        SPRITE_MAP: 'soldier_shoot.json',
    },
    SOLDIER_DEATH_1: {
        KEY: 'soldier-death1-sheet',
        PATH: '/sprites/solder/',
        IMAGE: 'death_1.png',
        SPRITE_MAP: 'soldier_death_1.json',
    },
    SOLDIER_DEATH_2: {
        KEY: 'soldier-death2-sheet',
        PATH: '/sprites/solder/',
        IMAGE: 'death_2.png',
        SPRITE_MAP: 'soldier_death_2.json',
    },
};

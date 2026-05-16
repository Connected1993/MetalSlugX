/**
 * Игровые константы
 * Все магические числа, которые используются в коде, должны быть вынесены сюда
 */

export const MUZZLE_OFFSETS = {
    // Смещение от центра игрока до дульного среза пули при стрельбе
    'idle-shoot': {x:18, y: -22},
    'walk-shoot': {x: 18, y: -30},
    'run-shoot': {x: 18, y: -30},   
    'down-shoot': {x: 18, y: -17},
    'reload-shoot': {x: 18, y: -22},
}

export const CAMERA = {
    // Скорость ручного скроллинга камеры (пикселей за кадр)
    SCROLL_SPEED: 5
}

export const BACKGROUND = {
    CLOUDS_Y: 0,
    CLOUDS_SCROLL_FACTOR: 0.35,
    CLOUDS_DEPTH: -5,
}

export const PLAYER = {
    // Максимальное здоровье игрока
    MAX_HP: 5,
    // патронов до перезарядки
    MAX_AMMO: 40,
    // миллисекунд между выстрелами
    SHOOT_COOLDOWN: 0.1, 
    // Максимальная дальность полёта пули игрока
    BULLET_RANGE: 900,
    // Начальная X-позиция игрока
    START_X:50,
    // Скорость движения игрока (пикселей в секунду)
    MOVE_SPEED:50,
    RUN_SPEED: 75,
    // Начальная скорость прыжка (пиксели в секунду)
    JUMP_FORCE: 250,
    // Гравитация (пиксели в секунду²)
    GRAVITY: 600,
    // Глубина отрисовки (поверх фона)
    DEPTH:10,
    // Точка привязки по X(центр спрайта)
    ORIGIN_X: 0.5,
    // Точка привязки по Y(низ спрайта)
    ORIGIN_Y: 1
};

export const ENEMY = {
    // Базовое здоровье врага
    MAX_HP: 2,
    // Скорость движения солдата (пикселей в секунду)
    MOVE_SPEED: 30,
    // Радиус обнаружения игрока по X
    VISION_RANGE: 260,
    // Радиус атаки по X
    ATTACK_RANGE: 170,
    // Запас дистанции перед выходом из attack
    ATTACK_EXIT_BUFFER: 26,
    // Запас дистанции перед выходом из alert
    VISION_EXIT_BUFFER: 60,
    // Допустимая разница по Y при поиске цели
    TARGET_Y_TOLERANCE: 80,
    // Пауза между выстрелами
    ATTACK_COOLDOWN: 1.2,
    // Скорость пули врага
    BULLET_SPEED: 220,
    // Урон пули врага
    BULLET_DAMAGE: 1,
    // Максимальная дальность полёта пули врага
    BULLET_RANGE: 420,
    // Глубина отрисовки (поверх фона)
    DEPTH: 10,
    // Точка привязки по X(центр спрайта)
    ORIGIN_X: 0.5,
    // Точка привязки по Y(низ спрайта)
    ORIGIN_Y: 1,
    // Смещение вверх от нижней границы кадра до фактической точки опоры ног.
    // Нужен, если в кадре есть прозрачные пиксели под ступнями.
    GROUND_OFFSET_Y: 2,
    // Пауза на краях маршрута патруля перед разворотом.
    PATROL_WAIT_DURATION: 1.2

}

export const ANIMATIONS = {
    // Анимация бездействия (стояния)
    PLAYER_IDLE: {
        KEY: 'idle',
        START_FRAME: 0,
        END_FRAME: 0,
        FRAME_RATE: 0,
        REPEAT: 0
    },
    PLAYER_WALK: {
        KEY: 'walk',
        START_FRAME: 0,
        END_FRAME: 3,
        FRAME_RATE: 6,
        REPEAT: -1,
    },
    PLAYER_IDLE_SHOOT: {
        KEY: 'idle-shoot',
        START_FRAME: 0,
        END_FRAME: 3,
        FRAME_RATE: 12,
        REPEAT: -1
    },
    PLAYER_DOWN_SHOOT: {
        KEY: 'down-shoot',
        START_FRAME: 0,
        END_FRAME: 2,
        FRAME_RATE: 6,
        REPEAT: -1,
    },
    PLAYER_WALK_SHOOT: {
        KEY: 'walk-shoot',
        START_FRAME: 0,
        END_FRAME: 2,
        FRAME_RATE: 6,
        REPEAT: -1,
    },
    PLAYER_RELOAD_SHOOT: {
        KEY: 'reload-shoot',
        START_FRAME: 0,
        END_FRAME: 18,
        FRAME_RATE: 10,
        REPEAT: 0,
    },
    PLAYER_DOWN: {
        KEY: 'down',
        START_FRAME: 0,
        END_FRAME: 2,
        FRAME_RATE: 3,
        REPEAT: 0,          
    },
    PLAYER_RUN: {
        KEY: 'run',
        START_FRAME: 0,
        END_FRAME: 10,
        FRAME_RATE: 10,
        REPEAT: -1,
    },
    PLAYER_RUN_SHOOT: {
        KEY: 'run-shoot',
        START_FRAME: 0,
        END_FRAME: 3,  
        FRAME_RATE: 9,   
        REPEAT: -1,
    },
    PLAYER_JUMP: {
        KEY: 'jump',
        START_FRAME: 0,
        END_FRAME: 4,
        FRAME_RATE: 10,
        REPEAT: 0,     
    },
}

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
    }
}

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
}

export const ASSETS = {
    LEVEL1_BG: {
        KEY: 'level1_bg',
        IMAGE: 'sprites/Mission1.png',
        // координаты для  фона
        JSON: 'sprites/mapMission1.json'
    },
    BULLET: {
        KEY: 'bullet',
        PATH: '/sprites/assets/',
        IMAGE: 'bullet.png',
        FRAME_WIDTH: 22,
        FRAME_HEIGHT: 4
    },
    CLOUDS: {
        KEY: 'clouds',
        PATH: '/sprites/assets/',
        IMAGE: 'clouds2.png',
    },
    PLAYER_IDLE:{
        KEY: 'player',
        IMAGE: 'full_body.png',
        FRAME_WIDTH: 33.75,
        FRAME_HEIGHT: 37
    },
    PLAYER_JUMP: {
        KEY: 'player-jump',
        IMAGE: 'jump.png',
        FRAME_WIDTH: 34,
        FRAME_HEIGHT: 48
    },
    PLAYER_WALK: {
        KEY: 'player-walk',
        IMAGE: 'walk.png',
        FRAME_WIDTH: 34,
        FRAME_HEIGHT: 40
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
        FRAME_HEIGHT: 41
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
    GROUND_DATA:{
        MISSION1: 'src/data/mission1_ground.json'
    }
};

// Порядок фреймов фона мисси 1 (слева на право)
export const LEVEL1_FRAME_ORDER = [
    'desert_dunes_far',
    'village_main',
    'village_entrance'
];

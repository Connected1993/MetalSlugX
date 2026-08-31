export const GAME_MODE = Object.freeze({
    OFFLINE: 'offline',
    ONLINE: 'online',
});

export const OFFLINE = Object.freeze({
    PLAYER_COUNT: 1,
    INTERPOLATION_DELAY_MS: 0,
});

export const MATH = Object.freeze({
    MILLISECONDS_PER_SECOND: 1000,
    HALF: 0.5,
});

export const SIMULATION = Object.freeze({
    TICK_RATE: 60,
    FIXED_DELTA_MS: MATH.MILLISECONDS_PER_SECOND / 60,
    SNAPSHOT_DECIMALS: 3,
});

export const PLAYER_IDLE = Object.freeze({
    DRINK_DELAY_MS: 5000,
    DRINK_DURATION_MS: 1800,
});

export const NETWORK = Object.freeze({
    PROTOCOL_VERSION: 2,
    SERVER_PORT: 8100,
    MAX_PLAYERS_PER_ROOM: 2,
    ROOM_CODE_LENGTH: 4,
    ROOM_CODE_ALPHABET: 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789',
    SNAPSHOT_RATE: 20,
    INPUT_TIMEOUT_MS: 300,
    CONNECTION_TIMEOUT_MS: 5000,
    HEARTBEAT_INTERVAL_MS: 10000,
    FINISHED_ROOM_TTL_MS: 3000,
    MAX_ROOM_CODE_LENGTH: 12,
});

export const CLIENT = Object.freeze({
    INTERPOLATION_DELAY_MS: 100,
    MAX_BUFFERED_SNAPSHOTS: 120,
    MAX_INPUT_STEPS_PER_FRAME: 5,
    ROOM_CLOSE_RETURN_DELAY_MS: 1500,
});

export const CLIENT_REGISTRY_KEYS = Object.freeze({
    DEFINITIONS: 'game-definitions',
    NETWORK: 'network-client',
});

export const GAME = Object.freeze({
    INITIAL_LEVEL_ID: 'mission1',
    DEFAULT_RANDOM_SEED: 1831565813,
    MAX_RANDOM_SEED: 4294967295,
});

export const RENDER = Object.freeze({
    DEFAULT_ORIGIN_X: MATH.HALF,
    DEFAULT_ORIGIN_Y: 1,
    DEFAULT_DEPTH: 10,
    MAP_DEPTH: 0,
    DECORATION_DEPTH: 5,
    CLOUD_SPEED: 8,
    CLOUD_DIRECTION: 1,
});

export const CAMERA = Object.freeze({
    ZONE_TRANSITION_SPEED: 8,
    MIN_VIEW_HEIGHT: 1,
});

export const HUD = Object.freeze({
    ICON_SIZE_PX: 18,
    ICON_GAP_PX: 4,
    PADDING_PX: 16,
    ROW_GAP_PX: 8,
    ICON_URL: '/sprites/hp.svg',
});

export const INPUT = Object.freeze({
    MIN_AXIS: -1,
    MAX_AXIS: 1,
    JUMP_ON_HOLD: true,
    BINDINGS: Object.freeze({
        up: 'W',
        down: 'S',
        left: 'A',
        right: 'D',
        run: 'SHIFT',
        shoot: 'SPACE',
        reload: 'R',
    }),
});

export const RANDOM = Object.freeze({
    SHIFT_A: 13,
    SHIFT_B: 17,
    SHIFT_C: 5,
    UINT32_RANGE: 4294967296,
});

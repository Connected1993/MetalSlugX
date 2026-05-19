const isDev = import.meta.env.DEV;

export const DEBUG = {
    ENEMY: isDev && import.meta.env.VITE_DEBUG_ENEMY === 'true',
    ENEMY_SAMPLE_INTERVAL_MS: 250,
    ENEMY_LOG_ENDPOINT: import.meta.env.VITE_ENEMY_DEBUG_ENDPOINT ?? 'http://127.0.0.1:8787/enemy-log',
    GROUND_LINE: isDev && import.meta.env.VITE_DEBUG_GROUND === 'true',
    PLAYER_FRAME: isDev && import.meta.env.VITE_DEBUG_PLAYER_FRAME === 'true',
    PLAYER_MUZZLE: isDev && import.meta.env.VITE_DEBUG_PLAYER_MUZZLE === 'true',
};

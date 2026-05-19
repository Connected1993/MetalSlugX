export const PLAYER_INPUT_DEFAULT = Object.freeze({
    frame: 0,
    playerId: null,
    moveX: 0,
    jump: false,
    crouch: false,
    run: false,
    shoot: false,
    reload: false,
    aimX: 0,
    aimY: 0,
});

export const PLAYER_CONTROLS = {
    PLAYER_1: {
        up: 'W',
        down: 'S',
        left: 'A',
        right: 'D',
        run: 'SHIFT',
        shoot: 'SPACE',
    },
    PLAYER_2: {
        up: 'I',
        down: 'K',
        left: 'J',
        right: 'L',
        run: 'U',
        shoot: 'O',
    },
};

export function createPlayerInput(overrides = {}) {
    return {
        ...PLAYER_INPUT_DEFAULT,
        ...overrides,
    };
}

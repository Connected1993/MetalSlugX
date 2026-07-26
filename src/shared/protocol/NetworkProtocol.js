import { NETWORK } from '../../config/runtimeConfig.js';

export const NETWORK_MESSAGE_TYPES = Object.freeze({
    CREATE_ROOM: 'create_room',
    JOIN_ROOM: 'join_room',
    ROOM_JOINED: 'room_joined',
    ROOM_STATE: 'room_state',
    GAME_START: 'game_start',
    INPUT_COMMAND: 'input_command',
    WORLD_SNAPSHOT: 'world_snapshot',
    GAME_FINISHED: 'game_finished',
    ROOM_CLOSED: 'room_closed',
    ERROR: 'error',
});

export const NETWORK_ERROR_CODES = Object.freeze({
    INVALID_MESSAGE: 'invalid_message',
    VERSION_MISMATCH: 'version_mismatch',
    ROOM_NOT_FOUND: 'room_not_found',
    ROOM_FULL: 'room_full',
    ROOM_ALREADY_STARTED: 'room_already_started',
    ALREADY_IN_ROOM: 'already_in_room',
    NOT_IN_ROOM: 'not_in_room',
    INVALID_CHARACTER: 'invalid_character',
});

/** Создаёт базовое сетевое сообщение с актуальной версией протокола. */
export function createMessage(type, payload = {}) {
    return {
        type,
        version: NETWORK.PROTOCOL_VERSION,
        ...payload,
    };
}

/** Создаёт запрос клиента на новую игровую комнату. */
export function createRoomRequest(characterId) {
    return createMessage(NETWORK_MESSAGE_TYPES.CREATE_ROOM, { characterId });
}

/** Создаёт запрос клиента на подключение к комнате по коду. */
export function joinRoomRequest(roomId, characterId) {
    return createMessage(NETWORK_MESSAGE_TYPES.JOIN_ROOM, { roomId, characterId });
}

/** Создаёт сообщение с очередной командой локального игрока. */
export function inputCommandMessage(input) {
    return createMessage(NETWORK_MESSAGE_TYPES.INPUT_COMMAND, { input });
}

/** Создаёт нейтральную команду, прекращающую движение и действия игрока. */
export function createNeutralInput(sequence = 0) {
    return {
        sequence,
        moveX: 0,
        aimX: 0,
        aimY: 0,
        jumpPressed: false,
        crouch: false,
        run: false,
        shootPressed: false,
        reloadPressed: false,
    };
}

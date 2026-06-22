export const NETWORK_PROTOCOL_VERSION = 1;

export const NETWORK_MESSAGE_TYPES = {
    CREATE_ROOM: 'create_room',
    JOIN_ROOM: 'join_room',
    ROOM_JOINED: 'room_joined',
    GAME_START: 'game_start',
    INPUT_BATCH: 'input_batch',
    WORLD_SNAPSHOT: 'world_snapshot',
    ROOM_CLOSED: 'room_closed',
    ERROR: 'error'
};

export function createInputBatchMessage({ clientId, frame, inputs }) {
    return {
        type: NETWORK_MESSAGE_TYPES.INPUT_BATCH,
        version: NETWORK_PROTOCOL_VERSION,
        clientId,
        frame,
        inputs,
    };
}

export function createWorldSnapshotMessage(snapshot) {
    return {
        type: NETWORK_MESSAGE_TYPES.WORLD_SNAPSHOT,
        version: NETWORK_PROTOCOL_VERSION,
        snapshot,
    };
}

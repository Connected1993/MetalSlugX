import { WebSocket } from 'ws';
import { createMessage, NETWORK_MESSAGE_TYPES } from '../shared/protocol/NetworkProtocol.js';

/** Отправляет сериализованное сообщение только открытому WebSocket-соединению. */
export function sendWebSocketMessage(socket, message) {
    if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
}

/** Отправляет клиенту стандартизированную ошибку сетевого протокола. */
export function sendProtocolError(socket, code, message) {
    sendWebSocketMessage(socket, createMessage(NETWORK_MESSAGE_TYPES.ERROR, { code, message }));
}

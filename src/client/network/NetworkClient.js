import { NETWORK } from '../../config/runtimeConfig.js';
import {
    createRoomRequest,
    inputCommandMessage,
    joinRoomRequest,
    NETWORK_MESSAGE_TYPES,
} from '../../shared/protocol/NetworkProtocol.js';

export const CLIENT_NETWORK_EVENTS = Object.freeze({
    OPEN: 'client_open',
    CLOSE: 'client_close',
    ERROR: 'client_error',
});

/** Управляет клиентским WebSocket-соединением и маршрутизирует сообщения протокола подписчикам. */
export class NetworkClient {
    /** Сохраняет адрес сервера и подготавливает коллекцию обработчиков. */
    constructor(url) {
        this.url = url;
        this.socket = null;
        this.handlers = new Map();
        this.roomId = null;
        this.playerId = null;
    }

    /** Открывает WebSocket-соединение либо отклоняет обещание по ошибке или таймауту. */
    connect() {
        if (this.socket?.readyState === WebSocket.OPEN) return Promise.resolve();
        return new Promise((resolve, reject) => {
            const socket = new WebSocket(this.url);
            this.socket = socket;
            const timeout = window.setTimeout(() => {
                socket.close();
                reject(new Error('Connection timeout'));
            }, NETWORK.CONNECTION_TIMEOUT_MS);

            socket.addEventListener('open', () => {
                window.clearTimeout(timeout);
                this.emit(CLIENT_NETWORK_EVENTS.OPEN);
                resolve();
            }, { once: true });
            socket.addEventListener('message', event => this.handleMessage(event.data));
            socket.addEventListener('close', event => this.emit(CLIENT_NETWORK_EVENTS.CLOSE, event));
            socket.addEventListener('error', event => {
                window.clearTimeout(timeout);
                this.emit(CLIENT_NETWORK_EVENTS.ERROR, event);
                reject(new Error('WebSocket connection failed'));
            }, { once: true });
        });
    }

    /** Закрывает текущее соединение и очищает назначение комнаты и игрока. */
    disconnect() {
        this.socket?.close();
        this.socket = null;
        this.roomId = null;
        this.playerId = null;
    }

    /** Регистрирует независимый обработчик указанного сетевого события. */
    on(type, handler) {
        const handlers = this.handlers.get(type) ?? new Set();
        handlers.add(handler);
        this.handlers.set(type, handlers);
        return () => this.off(type, handler);
    }

    /** Удаляет ранее зарегистрированный обработчик сетевого события. */
    off(type, handler) {
        const handlers = this.handlers.get(type);
        handlers?.delete(handler);
        if (handlers?.size === 0) this.handlers.delete(type);
    }

    /** Вызывает всех подписчиков события с переданной полезной нагрузкой. */
    emit(type, payload) {
        this.handlers.get(type)?.forEach(handler => handler(payload));
    }

    /** Разбирает серверное сообщение и отклоняет несовместимую версию протокола. */
    handleMessage(raw) {
        try {
            const message = JSON.parse(raw);
            if (message.version !== NETWORK.PROTOCOL_VERSION) {
                this.emit(NETWORK_MESSAGE_TYPES.ERROR, {
                    code: 'version_mismatch',
                    message: 'Версия сервера несовместима с клиентом.',
                });
                return;
            }
            if (message.type === NETWORK_MESSAGE_TYPES.ROOM_JOINED) {
                this.roomId = message.roomId;
                this.playerId = message.playerId;
            }
            this.emit(message.type, message);
        } catch {
            this.emit(NETWORK_MESSAGE_TYPES.ERROR, {
                code: 'invalid_server_message',
                message: 'Сервер отправил некорректное сообщение.',
            });
        }
    }

    /** Сериализует и отправляет сообщение открытому WebSocket-соединению. */
    send(message) {
        if (this.socket?.readyState !== WebSocket.OPEN) return false;
        this.socket.send(JSON.stringify(message));
        return true;
    }

    /** Запрашивает создание новой комнаты для текущего соединения. */
    createRoom(characterId) {
        return this.send(createRoomRequest(characterId));
    }

    /** Запрашивает подключение текущего соединения к указанной комнате. */
    joinRoom(roomId, characterId) {
        return this.send(joinRoomRequest(roomId, characterId));
    }

    /** Отправляет очередную команду локального игрока авторитетному серверу. */
    sendInput(input) {
        return this.send(inputCommandMessage(input));
    }
}

/** Формирует WebSocket URL из окружения Vite либо текущего адреса браузера. */
export function resolveWebSocketUrl() {
    if (import.meta.env.VITE_WS_URL) return import.meta.env.VITE_WS_URL;
    const scheme = window.location.protocol === 'https:' ? 'wss' : 'ws';
    return `${scheme}://${window.location.hostname}:${NETWORK.SERVER_PORT}`;
}

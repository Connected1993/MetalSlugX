import { WebSocketServer } from 'ws';
import { NETWORK } from '../config/runtimeConfig.js';
import { createGameRegistry } from '../shared/domain/createGameRegistry.js';
import { NETWORK_MESSAGE_TYPES } from '../shared/protocol/NetworkProtocol.js';
import { ProtocolValidator } from '../shared/protocol/ProtocolValidator.js';
import { RoomManager } from './RoomManager.js';
import { ServerLogger } from './ServerLogger.js';
import { sendProtocolError } from './transport.js';

/** Принимает WebSocket-соединения и направляет проверенные сообщения менеджеру комнат. */
export class GameServer {
    /** Настраивает порт, зависимости и жизненный цикл авторитетного сервера. */
    constructor({ port = NETWORK.SERVER_PORT, registry = createGameRegistry(), logger = new ServerLogger() } = {}) {
        this.port = port;
        this.logger = logger;
        this.validator = new ProtocolValidator();
        this.roomManager = new RoomManager({ registry, logger });
        this.webSocketServer = null;
        this.heartbeatTimer = null;
    }

    /** Запускает WebSocket-сервер и начинает принимать игровые соединения. */
    start() {
        if (this.webSocketServer) return Promise.resolve(this.getPort());
        return new Promise((resolve, reject) => {
            const server = new WebSocketServer({ port: this.port });
            this.webSocketServer = server;
            server.once('error', reject);
            server.on('error', error => this.logger.error('server_error', error));
            server.on('connection', socket => this.handleConnection(socket));
            server.on('listening', () => {
                server.off('error', reject);
                this.startHeartbeat();
                const activePort = this.getPort();
                this.logger.info('server_started', { port: activePort });
                resolve(activePort);
            });
        });
    }

    /** Закрывает комнаты, соединения, heartbeat и сетевой слушатель. */
    stop() {
        if (!this.webSocketServer) return Promise.resolve();
        this.roomManager.closeAll('server_stopped');
        this.stopHeartbeat();
        const server = this.webSocketServer;
        this.webSocketServer = null;
        server.clients.forEach(socket => socket.terminate());
        return new Promise(resolve => server.close(resolve));
    }

    /** Регистрирует обработчики сообщений, закрытия, ошибок и heartbeat нового клиента. */
    handleConnection(socket) {
        socket.isAlive = true;
        socket.on('pong', () => {
            socket.isAlive = true;
        });
        socket.on('message', raw => this.handleMessage(socket, raw));
        socket.on('close', () => this.roomManager.disconnect(socket));
        socket.on('error', error => this.logger.error('socket_error', error));
    }

    /** Разбирает сообщение, проверяет протокол и вызывает соответствующую операцию комнаты. */
    handleMessage(socket, raw) {
        let message;
        try {
            message = JSON.parse(raw.toString());
        } catch {
            sendProtocolError(socket, 'invalid_json', 'Сообщение не является корректным JSON.');
            return;
        }

        const result = this.validator.validate(message);
        if (!result.ok) {
            sendProtocolError(socket, result.code, result.message);
            return;
        }

        switch (result.message.type) {
            case NETWORK_MESSAGE_TYPES.CREATE_ROOM:
                this.roomManager.createRoom(socket, result.message.characterId);
                break;
            case NETWORK_MESSAGE_TYPES.JOIN_ROOM:
                this.roomManager.joinRoom(
                    socket,
                    result.message.roomId,
                    result.message.characterId,
                );
                break;
            case NETWORK_MESSAGE_TYPES.INPUT_COMMAND:
                this.roomManager.receiveInput(socket, result.message.input);
                break;
            default:
                break;
        }
    }

    /** Запускает периодическую проверку зависших WebSocket-соединений. */
    startHeartbeat() {
        this.heartbeatTimer = setInterval(() => {
            this.webSocketServer?.clients.forEach(socket => {
                if (!socket.isAlive) {
                    socket.terminate();
                    return;
                }
                socket.isAlive = false;
                socket.ping();
            });
        }, NETWORK.HEARTBEAT_INTERVAL_MS);
    }

    /** Останавливает периодическую проверку сетевых соединений. */
    stopHeartbeat() {
        if (!this.heartbeatTimer) return;
        clearInterval(this.heartbeatTimer);
        this.heartbeatTimer = null;
    }

    /** Возвращает фактически занятый сервером порт после запуска. */
    getPort() {
        const address = this.webSocketServer?.address();
        return typeof address === 'object' && address ? address.port : this.port;
    }
}

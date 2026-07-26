import { randomInt } from 'node:crypto';
import { GAME, NETWORK } from '../config/runtimeConfig.js';
import { NETWORK_ERROR_CODES } from '../shared/protocol/NetworkProtocol.js';
import { GameRoom } from './GameRoom.js';
import { sendProtocolError } from './transport.js';

/** Создаёт комнаты, назначает игроков и отслеживает принадлежность WebSocket-соединений. */
export class RoomManager {
    /** Сохраняет реестр, журнал и коллекции активных комнат и участников. */
    constructor({ registry, logger }) {
        this.registry = registry;
        this.logger = logger;
        this.rooms = new Map();
        this.memberships = new WeakMap();
    }

    /** Создаёт комнату для свободного соединения и назначает первого игрока. */
    createRoom(socket, characterId) {
        if (this.rejectExistingMembership(socket)) return null;
        const roomId = this.generateRoomCode();
        const room = new GameRoom({
            id: roomId,
            registry: this.registry,
            levelId: GAME.INITIAL_LEVEL_ID,
            seed: this.createSeed(),
            logger: this.logger,
            onClosed: (closedRoom, sockets) => this.handleRoomClosed(closedRoom, sockets),
        });
        this.rooms.set(roomId, room);
        const playerId = room.addClient(socket, characterId);
        this.memberships.set(socket, { roomId, playerId });
        this.logger.info('room_created', { roomId, playerId });
        return room;
    }

    /** Подключает свободное соединение к существующей ожидающей комнате. */
    joinRoom(socket, roomId, characterId) {
        if (this.rejectExistingMembership(socket)) return null;
        const room = this.rooms.get(roomId);
        if (!room) {
            sendProtocolError(socket, NETWORK_ERROR_CODES.ROOM_NOT_FOUND, 'Комната не найдена.');
            return null;
        }
        if (room.clients.size >= NETWORK.MAX_PLAYERS_PER_ROOM) {
            sendProtocolError(socket, NETWORK_ERROR_CODES.ROOM_FULL, 'Комната заполнена.');
            return null;
        }

        try {
            const playerId = room.addClient(socket, characterId);
            this.memberships.set(socket, { roomId, playerId });
            room.start();
            this.logger.info('room_joined', { roomId, playerId });
            return room;
        } catch (error) {
            sendProtocolError(socket, NETWORK_ERROR_CODES.ROOM_ALREADY_STARTED, 'Матч уже запущен.');
            this.logger.error('room_join_failed', error, { roomId });
            return null;
        }
    }

    /** Передаёт проверенную команду комнате, определяя игрока по WebSocket-соединению. */
    receiveInput(socket, command) {
        const membership = this.memberships.get(socket);
        if (!membership) {
            sendProtocolError(socket, NETWORK_ERROR_CODES.NOT_IN_ROOM, 'Соединение не состоит в комнате.');
            return;
        }
        this.rooms.get(membership.roomId)?.receiveInput(membership.playerId, command);
    }

    /** Закрывает комнату отключившегося соединения и очищает его членство. */
    disconnect(socket) {
        const membership = this.memberships.get(socket);
        if (!membership) return;
        this.memberships.delete(socket);
        this.rooms.get(membership.roomId)?.removeClient(membership.playerId, 'player_disconnected');
    }

    /** Закрывает все комнаты при штатной остановке WebSocket-сервера. */
    closeAll(reason) {
        [...this.rooms.values()].forEach(room => room.close(reason));
    }

    /** Удаляет закрытую комнату и членство всех её оставшихся соединений. */
    handleRoomClosed(room, sockets) {
        this.rooms.delete(room.id);
        sockets.forEach(socket => this.memberships.delete(socket));
    }

    /** Отклоняет повторное создание или подключение уже занятого соединения. */
    rejectExistingMembership(socket) {
        if (!this.memberships.has(socket)) return false;
        sendProtocolError(socket, NETWORK_ERROR_CODES.ALREADY_IN_ROOM, 'Соединение уже состоит в комнате.');
        return true;
    }

    /** Создаёт уникальный читаемый код комнаты из безопасного алфавита. */
    generateRoomCode() {
        let roomId;
        do {
            roomId = Array.from({ length: NETWORK.ROOM_CODE_LENGTH }, () => {
                const index = randomInt(NETWORK.ROOM_CODE_ALPHABET.length);
                return NETWORK.ROOM_CODE_ALPHABET[index];
            }).join('');
        } while (this.rooms.has(roomId));
        return roomId;
    }

    /** Создаёт случайный положительный seed для воспроизводимой симуляции комнаты. */
    createSeed() {
        return randomInt(1, GAME.MAX_RANDOM_SEED);
    }
}

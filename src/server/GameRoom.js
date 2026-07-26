import { NETWORK, SIMULATION } from '../config/runtimeConfig.js';
import { ROOM_STATES, WORLD_STATES } from '../shared/domain/constants.js';
import { GameWorld } from '../shared/simulation/GameWorld.js';
import {
    createMessage,
    createNeutralInput,
    NETWORK_MESSAGE_TYPES,
} from '../shared/protocol/NetworkProtocol.js';
import { sendWebSocketMessage } from './transport.js';

/** Управляет участниками, вводом и авторитетной симуляцией одной игровой комнаты. */
export class GameRoom {
    /** Создаёт ожидающую комнату и подготавливает общий игровой мир. */
    constructor({ id, registry, levelId, seed, logger, onClosed }) {
        this.id = id;
        this.logger = logger;
        this.onClosed = onClosed;
        this.seed = seed;
        this.state = ROOM_STATES.WAITING;
        this.clients = new Map();
        this.inputs = new Map();
        this.world = new GameWorld({ registry, levelId, seed });
        this.timer = null;
        this.finishTimer = null;
        this.snapshotTickInterval = Math.max(
            1,
            Math.round(SIMULATION.TICK_RATE / NETWORK.SNAPSHOT_RATE),
        );
    }

    /** Подключает клиента к следующему свободному игроку и возвращает его идентификатор. */
    addClient(socket, characterId) {
        if (this.state !== ROOM_STATES.WAITING) throw new Error('Room already started');
        const playerId = this.world.getPlayerIds().find(id => !this.clients.has(id));
        if (!playerId) throw new Error('Room is full');

        this.world.setPlayerCharacter(playerId, characterId);
        this.clients.set(playerId, socket);
        this.inputs.set(playerId, {
            command: createNeutralInput(),
            receivedAt: Date.now(),
            appliedSequence: -1,
        });
        sendWebSocketMessage(socket, createMessage(NETWORK_MESSAGE_TYPES.ROOM_JOINED, {
            roomId: this.id,
            playerId,
        }));
        this.broadcastRoomState();
        return playerId;
    }

    /** Запускает фиксированный цикл после подключения требуемого количества игроков. */
    start() {
        if (this.state !== ROOM_STATES.WAITING) return;
        if (this.clients.size !== NETWORK.MAX_PLAYERS_PER_ROOM) return;

        this.state = ROOM_STATES.RUNNING;
        this.broadcast(createMessage(NETWORK_MESSAGE_TYPES.GAME_START, {
            roomId: this.id,
            levelId: this.world.level.id,
            seed: this.seed,
            playerIds: [...this.clients.keys()],
        }));
        this.timer = setInterval(() => this.tick(), SIMULATION.FIXED_DELTA_MS);
        this.logger.info('room_started', { roomId: this.id });
    }

    /** Сохраняет только более новую проверенную команду принадлежащего комнате игрока. */
    receiveInput(playerId, command) {
        const state = this.inputs.get(playerId);
        if (!state || command.sequence <= state.command.sequence) return;
        state.command = { ...command };
        state.receivedAt = Date.now();
    }

    /** Выполняет тик мира, рассылает снапшоты и завершает законченный матч. */
    tick() {
        if (this.state !== ROOM_STATES.RUNNING) return;
        this.world.step(SIMULATION.FIXED_DELTA_MS, this.consumeInputs());

        if (this.world.frame % this.snapshotTickInterval === 0) this.broadcastSnapshot();
        if (this.world.status !== WORLD_STATES.FINISHED) return;

        this.state = ROOM_STATES.FINISHED;
        this.stopTimer();
        this.broadcastSnapshot();
        this.broadcast(createMessage(NETWORK_MESSAGE_TYPES.GAME_FINISHED, {
            roomId: this.id,
            events: this.world.events,
        }));
        this.finishTimer = setTimeout(() => this.close('game_finished'), NETWORK.FINISHED_ROOM_TTL_MS);
        this.logger.info('room_finished', { roomId: this.id, frame: this.world.frame });
    }

    /** Преобразует последние команды в тик-ввод и однократно применяет импульсные действия. */
    consumeInputs() {
        const now = Date.now();
        const commands = new Map();
        this.inputs.forEach((state, playerId) => {
            if (now - state.receivedAt > NETWORK.INPUT_TIMEOUT_MS) {
                commands.set(playerId, createNeutralInput(state.command.sequence));
                return;
            }
            const isFresh = state.command.sequence > state.appliedSequence;
            commands.set(playerId, {
                ...state.command,
                jumpPressed: isFresh && state.command.jumpPressed,
                reloadPressed: isFresh && state.command.reloadPressed,
            });
            if (isFresh) state.appliedSequence = state.command.sequence;
        });
        return commands;
    }

    /** Удаляет отключившегося игрока и закрывает матч согласно правилам MVP. */
    removeClient(playerId, reason) {
        if (!this.clients.has(playerId)) return;
        this.clients.delete(playerId);
        this.inputs.delete(playerId);
        this.close(reason);
    }

    /** Закрывает комнату, уведомляет оставшихся клиентов и освобождает серверные ресурсы. */
    close(reason) {
        if (this.state === ROOM_STATES.CLOSED) return;
        const sockets = [...this.clients.values()];
        this.state = ROOM_STATES.CLOSED;
        this.stopTimer();
        this.stopFinishTimer();
        this.broadcast(createMessage(NETWORK_MESSAGE_TYPES.ROOM_CLOSED, {
            roomId: this.id,
            reason,
        }));
        this.clients.clear();
        this.inputs.clear();
        this.onClosed(this, sockets);
        this.logger.info('room_closed', { roomId: this.id, reason });
    }

    /** Останавливает фиксированный серверный таймер комнаты. */
    stopTimer() {
        if (!this.timer) return;
        clearInterval(this.timer);
        this.timer = null;
    }

    /** Останавливает отложенное закрытие завершённой комнаты. */
    stopFinishTimer() {
        if (!this.finishTimer) return;
        clearTimeout(this.finishTimer);
        this.finishTimer = null;
    }

    /** Рассылает текущее состояние ожидания всем участникам комнаты. */
    broadcastRoomState() {
        this.broadcast(createMessage(NETWORK_MESSAGE_TYPES.ROOM_STATE, {
            roomId: this.id,
            state: this.state,
            playerCount: this.clients.size,
            maxPlayers: NETWORK.MAX_PLAYERS_PER_ROOM,
        }));
    }

    /** Формирует и рассылает актуальный снапшот авторитетного мира. */
    broadcastSnapshot() {
        this.broadcast(createMessage(NETWORK_MESSAGE_TYPES.WORLD_SNAPSHOT, {
            snapshot: this.world.createSnapshot(Date.now()),
        }));
    }

    /** Отправляет сообщение каждому текущему участнику комнаты. */
    broadcast(message) {
        this.clients.forEach(socket => sendWebSocketMessage(socket, message));
    }
}

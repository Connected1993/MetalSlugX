import Phaser from 'phaser';
import { LobbyView } from '../client/ui/LobbyView.js';
import {
    CLIENT_NETWORK_EVENTS,
    NetworkClient,
    resolveWebSocketUrl,
} from '../client/network/NetworkClient.js';
import { CLIENT_REGISTRY_KEYS, GAME, GAME_MODE } from '../config/runtimeConfig.js';
import { NETWORK_MESSAGE_TYPES } from '../shared/protocol/NetworkProtocol.js';

/** Управляет подключением, созданием комнаты и переходом в online-матч. */
export class LobbyScene extends Phaser.Scene {
    /** Регистрирует lobby под стабильным Phaser-ключом. */
    constructor() {
        super({ key: 'LobbyScene' });
    }

    /** Создаёт lobby-интерфейс, сетевой клиент и подписки протокола. */
    create() {
        this.view = new LobbyView();
        this.view.setBusy(true);
        this.network = new NetworkClient(resolveWebSocketUrl());
        this.registry.set(CLIENT_REGISTRY_KEYS.NETWORK, this.network);
        this.unsubscribe = [];
        this.registerNetworkHandlers();
        this.view.setActions({
            onSolo: () => this.startOffline(),
            onCreate: () => this.createRoom(),
            onJoin: roomId => this.joinRoom(roomId),
        });
        this.network.connect()
            .then(() => this.view.showReady())
            .catch(() => this.view.showError('Сервер недоступен'));
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.cleanup());
    }

    /** Запускает одиночный матч без подключения к серверу. */
    startOffline() {
        this.network.disconnect();

        this.scene.start('MainScene', {
            mode: GAME_MODE.OFFLINE,
            levelId: GAME.INITIAL_LEVEL_ID,
        });
    }

    /** Подписывает lobby на назначения комнаты, состояние, запуск и ошибки сервера. */
    registerNetworkHandlers() {
        this.unsubscribe.push(
            this.network.on(NETWORK_MESSAGE_TYPES.ROOM_STATE, message => {
                this.view.showWaiting(message.roomId, message.playerCount, message.maxPlayers);
            }),
            this.network.on(NETWORK_MESSAGE_TYPES.GAME_START, message => this.startGame(message)),
            this.network.on(NETWORK_MESSAGE_TYPES.ERROR, message => this.view.showError(message.message)),
            this.network.on(CLIENT_NETWORK_EVENTS.CLOSE, () => this.view.showError('Соединение закрыто')),
        );
    }

    /** Отправляет запрос создания комнаты и блокирует повторные команды. */
    createRoom() {
        this.view.setBusy(true);
        this.network.createRoom();
    }

    /** Отправляет нормализованный код комнаты либо показывает ошибку ввода. */
    joinRoom(roomId) {
        if (!roomId) {
            this.view.showError('Введите код комнаты');
            return;
        }
        this.view.setBusy(true);
        this.network.joinRoom(roomId);
    }

    /** Передаёт назначение игрока и уровня игровой сцене. */
    startGame(message) {
        this.scene.start('MainScene', {
            mode: GAME_MODE.ONLINE,
            levelId: message.levelId,
            playerId: this.network.playerId,
        });
    }

    /** Удаляет DOM и сетевые подписки завершённой lobby-сцены. */
    cleanup() {
        this.unsubscribe?.forEach(unsubscribe => unsubscribe());
        this.unsubscribe = [];
        this.view?.destroy();
    }
}

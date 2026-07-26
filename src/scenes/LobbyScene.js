import Phaser from 'phaser';
import { CharacterSelectView } from '../client/ui/CharacterSelectView.js';
import { LobbyView } from '../client/ui/LobbyView.js';
import {
    CLIENT_NETWORK_EVENTS,
    NetworkClient,
    resolveWebSocketUrl,
} from '../client/network/NetworkClient.js';
import { CLIENT_REGISTRY_KEYS, GAME, GAME_MODE } from '../config/runtimeConfig.js';
import {
    CHARACTERS,
    DEFAULT_CHARACTER_ID,
    getCharacter,
} from '../data/characters.js';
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
        this.characterView = new CharacterSelectView(CHARACTERS);
        const savedCharacterId = localStorage.getItem('metal-slug-character');
        this.selectedCharacterId = getCharacter(savedCharacterId)
            ? savedCharacterId
            : DEFAULT_CHARACTER_ID;
        this.pendingAction = null;
        this.pendingRoomId = null;
        this.view.setBusy(true);
        this.network = new NetworkClient(resolveWebSocketUrl());
        this.registry.set(CLIENT_REGISTRY_KEYS.NETWORK, this.network);
        this.unsubscribe = [];
        this.registerNetworkHandlers();
        this.view.setActions({
            onSolo: () => this.openCharacterSelect('solo'),
            onCreate: () => this.openCharacterSelect('create'),
            onJoin: roomId => {
                if (!roomId) {
                    this.view.showError('Введите код комнаты');
                    return;
                }
                this.pendingRoomId = roomId;
                this.openCharacterSelect('join');
            },
        });
        this.characterView.setActions({
            onConfirm: characterId => this.confirmCharacter(characterId),
            onBack: () => {
                this.pendingAction = null;
                this.characterView.hide();
                this.view.show();
            },
        });
        this.network.connect()
            .then(() => this.view.showReady())
            .catch(() => this.view.showError('Сервер недоступен'));
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.cleanup());
    }

    /** Открывает выбор персонажа для указанного действия lobby. */
    openCharacterSelect(action) {
        this.pendingAction = action;
        this.view.hide();
        this.characterView.show(this.selectedCharacterId);
    }

    /** Сохраняет допустимый выбор и продолжает отложенное действие. */
    confirmCharacter(characterId) {
        if (!getCharacter(characterId)) return;
        this.selectedCharacterId = characterId;
        localStorage.setItem('metal-slug-character', characterId);
        this.characterView.hide();

        if (this.pendingAction === 'solo') {
            this.startOffline(characterId);
            return;
        }

        this.view.show();
        if (this.pendingAction === 'create') {
            this.createRoom(characterId);
            return;
        }
        if (this.pendingAction === 'join') {
            this.joinRoom(this.pendingRoomId, characterId);
        }
    }

    /** Запускает одиночный матч без подключения к серверу. */
    startOffline(characterId) {
        this.network.disconnect();

        this.scene.start('MainScene', {
            mode: GAME_MODE.OFFLINE,
            levelId: GAME.INITIAL_LEVEL_ID,
            characterId,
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
    createRoom(characterId) {
        this.view.setBusy(true);
        this.network.createRoom(characterId);
    }

    /** Отправляет нормализованный код комнаты либо показывает ошибку ввода. */
    joinRoom(roomId, characterId) {
        if (!roomId) {
            this.view.showError('Введите код комнаты');
            return;
        }
        this.view.setBusy(true);
        this.network.joinRoom(roomId, characterId);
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
        this.characterView?.destroy();
        this.view?.destroy();
    }
}

import Phaser from 'phaser';
import { KeyboardInputSource } from '../client/input/KeyboardInputSource.js';
import { SnapshotBuffer } from '../client/network/SnapshotBuffer.js';
import { CameraController } from '../client/rendering/CameraController.js';
import { EntityRenderer } from '../client/rendering/EntityRenderer.js';
import { EntityViewFactory } from '../client/rendering/EntityViewFactory.js';
import { LevelRenderer } from '../client/rendering/LevelRenderer.js';
import { HudView } from '../client/ui/HudView.js';
import { MatchStatusView } from '../client/ui/MatchStatusView.js';
import {
    CLIENT,
    CLIENT_REGISTRY_KEYS,
    SIMULATION,
    GAME_MODE,
    OFFLINE,
} from '../config/runtimeConfig.js';
import { NETWORK_MESSAGE_TYPES } from '../shared/protocol/NetworkProtocol.js';
import { LocalGameSession } from '../client/game/LocalGameSession.js';
import { WORLD_STATES } from '../shared/domain/constants.js';

/** Связывает online-ввод, снапшоты, Phaser-рендер, камеру и HUD без расчёта игрового мира. */
export class MainScene extends Phaser.Scene {
    /** Регистрирует игровую сцену и начальные значения online-сеанса. */
    constructor() {
        super({ key: 'MainScene' });
        this.inputAccumulatorMs = 0;
        this.unsubscribe = [];
    }

    /** Принимает назначенные сервером идентификаторы уровня и локального игрока. */
    init({ mode = GAME_MODE.ONLINE, levelId, playerId, characterId }) {
        this.mode = mode;
        this.levelId = levelId;
        this.playerId = playerId;
        this.characterId = characterId;
        this.matchFinished = false;
        this.inputAccumulatorMs = 0;
    }

    /** Создаёт клиентские подсистемы и подписывается на авторитетные сообщения комнаты. */
    create() {
        this.definitions = this.registry.get(CLIENT_REGISTRY_KEYS.DEFINITIONS);
        this.network = this.registry.get(CLIENT_REGISTRY_KEYS.NETWORK);
        if (!this.definitions) throw new Error('Game definitions are not initialized');
        if (this.mode === GAME_MODE.ONLINE && !this.network) {
            throw new Error('Online session is not initialized');
        }
        this.session = this.mode === GAME_MODE.OFFLINE ? new LocalGameSession({
            // передаём определения и уровень, чтобы симуляция могла создать мир без сервера
            registry: this.definitions,
            levelId: this.levelId,
            characterId: this.characterId,
        }) : this.network;

        if (this.mode === GAME_MODE.OFFLINE) {
            this.playerId = this.session.playerId;
        }

        this.snapshotBuffer = new SnapshotBuffer({
            interpolationDelayMs: this.mode === GAME_MODE.OFFLINE
            // в оффлайне нет задержки, чтобы игрок видел мгновенный отклик на ввод
                ? OFFLINE.INTERPOLATION_DELAY_MS
                : CLIENT.INTERPOLATION_DELAY_MS,
        });
        this.inputSource = new KeyboardInputSource(this);
        this.levelRenderer = new LevelRenderer(this);
        this.cameraController = new CameraController(this);
        this.entityRenderer = new EntityRenderer(new EntityViewFactory(this, this.definitions));
        this.hud = new HudView();
        this.matchStatus = new MatchStatusView();
        this.loadLevel(this.levelId);
        // подписываемся на события локальной симуляции, если это оффлайн-матч
        if (this.mode === GAME_MODE.OFFLINE) {
            this.unsubscribe.push(
                this.session.onSnapshot(snapshot => {
                    this.snapshotBuffer.push(snapshot);
                })
            );
        } else {
            // подписываемся на события сетевого протокола, если это online-матч
            this.registerNetworkHandlers();
        }
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.cleanup());
    }

    /** Отправляет ввод фиксированно и отображает интерполированное серверное состояние. */
    update(_time, deltaMs) {
        this.levelRenderer.update(deltaMs);
        if (!this.matchFinished) this.sendFixedInput(deltaMs);
        const snapshot = this.snapshotBuffer.sample();
        if (!snapshot) return;
        if (snapshot.levelId !== this.levelId) this.loadLevel(snapshot.levelId);
        this.entityRenderer.sync(snapshot);
        this.cameraController.follow(this.entityRenderer.getCameraTargets(), deltaMs);
        this.hud.update(snapshot, this.playerId);
        if (this.mode === GAME_MODE.OFFLINE && snapshot.status === WORLD_STATES.FINISHED) {
            this.handleGameFinished({ events: snapshot.events });
        }
    }

    /** Отправляет команды на частоте симуляции с ограничением догоняющих шагов. */
    sendFixedInput(deltaMs) {
        this.inputAccumulatorMs += deltaMs;
        let steps = 0;
        while (this.inputAccumulatorMs >= SIMULATION.FIXED_DELTA_MS && steps < CLIENT.MAX_INPUT_STEPS_PER_FRAME) {
            this.session.sendInput(this.inputSource.read());
            if (this.mode === GAME_MODE.OFFLINE) {
                // в оффлайне симуляция выполняется локально без сервера
                this.session.update(SIMULATION.FIXED_DELTA_MS);
            }
            this.inputAccumulatorMs -= SIMULATION.FIXED_DELTA_MS;
            steps += 1;
        }
        if (steps >= CLIENT.MAX_INPUT_STEPS_PER_FRAME) this.inputAccumulatorMs = 0;
    }

    /** Подписывает сцену на снапшоты, завершение матча и закрытие комнаты. */
    registerNetworkHandlers() {
        this.unsubscribe.push(
            this.network.on(NETWORK_MESSAGE_TYPES.WORLD_SNAPSHOT, message => {
                this.snapshotBuffer.push(message.snapshot);
            }),
            this.network.on(NETWORK_MESSAGE_TYPES.GAME_FINISHED, message => this.handleGameFinished(message)),
            this.network.on(NETWORK_MESSAGE_TYPES.ROOM_CLOSED, message => this.handleRoomClosed(message)),
            this.network.on(NETWORK_MESSAGE_TYPES.ERROR, message => this.matchStatus.show(message.message)),
        );
    }

    /** Перестраивает фон и камеру при запуске или смене уровня. */
    loadLevel(levelId) {
        this.levelId = levelId;
        const level = this.definitions.getLevel(levelId);
        this.levelRenderer.render(level);
        this.cameraController.setup(level.cameraBounds ?? level.bounds, level.cameraZones);
    }

    /** Показывает результат завершённой авторитетной симуляции. */
    handleGameFinished(message) {
        if (this.matchFinished) return;
        this.matchFinished = true;
        const reason = message.events?.find(event => event.type === 'game_finished')?.reason;
        if (reason !== 'players_defeated') {
            this.matchStatus.show('Миссия выполнена!');
            return;
        }
        this.matchStatus.showResult({
            message: 'Миссия провалена!',
            actionLabel: 'Начать заново',
            onAction: () => this.restartMatch(),
        });
    }

    /** Перезапускает одиночный уровень либо возвращает online-команду в lobby. */
    restartMatch() {
        if (this.mode === GAME_MODE.OFFLINE) {
            this.scene.restart({
                mode: GAME_MODE.OFFLINE,
                levelId: this.levelId,
                characterId: this.characterId,
            });
            return;
        }
        this.network.disconnect();
        this.scene.start('LobbyScene');
    }

    /** Показывает закрытие комнаты и возвращает пользователя в lobby. */
    handleRoomClosed(message) {
        if (this.matchFinished) return;
        this.matchStatus.show(`Room closed: ${message.reason}`);
        this.time.delayedCall(CLIENT.ROOM_CLOSE_RETURN_DELAY_MS, () => {
            this.network.disconnect();
            this.scene.start('LobbyScene');
        });
    }

    /** Освобождает DOM, Phaser-объекты, клавиши и сетевые подписки сцены. */
    cleanup() {
        this.unsubscribe.forEach(unsubscribe => unsubscribe());
        this.unsubscribe = [];
        this.inputSource?.destroy();
        this.entityRenderer?.destroy();
        this.levelRenderer?.destroy();
        this.hud?.destroy();
        this.matchStatus?.destroy();
        // удаляем подписки локальной симуляции, если это оффлайн-матч
        if (this.mode === GAME_MODE.OFFLINE) {
            this.session?.destroy();
        }
    }
}

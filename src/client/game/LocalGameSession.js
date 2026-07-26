import {
    GAME,
    OFFLINE,
} from '../../config/runtimeConfig.js';
import { createNeutralInput } from '../../shared/protocol/NetworkProtocol.js';
import { GameWorld } from '../../shared/simulation/GameWorld.js';

/** Управляет одиночной симуляцией и публикует её снимки без сетевого сервера. */
export class LocalGameSession {
    /** Создаёт локальную симуляцию для одного игрока без сервера. */
    constructor({ registry, levelId, characterId }) {
        this.world = new GameWorld({
            registry,
            levelId,
            seed: GAME.DEFAULT_RANDOM_SEED,
            activePlayerCount: OFFLINE.PLAYER_COUNT,
        });

        this.playerId = this.world.getPlayerIds()[0];
        this.world.setPlayerCharacter(this.playerId, characterId);
        this.pendingInput = createNeutralInput();
        this.snapshotListeners = new Set();
    }

    /** Подписывает обработчик на локальные снимки игрового мира. */
    onSnapshot(listener) {
        this.snapshotListeners.add(listener);
        return () => this.snapshotListeners.delete(listener);
    }

    /** Сохраняет последнюю команду локального игрока. */
    sendInput(command) {
        this.pendingInput = command;
    }

    /** Выполняет один фиксированный шаг локальной симуляции. */
    update(deltaMs) {
        const inputs = new Map([
            [this.playerId, this.pendingInput],
        ]);

        this.world.step(deltaMs, inputs);

        const snapshot = this.world.createSnapshot(Date.now());
        this.snapshotListeners.forEach(listener => listener(snapshot));
    }

    /** Удаляет подписки завершённой локальной сессии. */
    destroy() {
        this.snapshotListeners.clear();
    }
}

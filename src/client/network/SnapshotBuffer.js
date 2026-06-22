import { CLIENT } from '../../config/runtimeConfig.js';

/** Хранит серверные снапшоты и интерполирует координаты для плавного отображения. */
export class SnapshotBuffer {
    /** Создаёт пустой буфер с настраиваемой задержкой отображения. */
    constructor({ interpolationDelayMs = CLIENT.INTERPOLATION_DELAY_MS } = {}) {
        this.interpolationDelayMs = interpolationDelayMs;
        this.entries = [];
    }

    /** Добавляет новый снапшот и ограничивает размер буфера. */
    push(snapshot, receivedAt = Date.now()) {
        const last = this.entries[this.entries.length - 1];
        if (last && snapshot.frame <= last.snapshot.frame) return;
        this.entries.push({ snapshot, receivedAt });
        if (this.entries.length > CLIENT.MAX_BUFFERED_SNAPSHOTS) this.entries.shift();
    }

    /** Возвращает интерполированный снапшот для текущего клиентского времени. */
    sample(now = Date.now()) {
        if (this.entries.length === 0) return null;
        const targetTime = now - this.interpolationDelayMs;
        const first = this.entries[0];
        const last = this.entries[this.entries.length - 1];
        if (targetTime <= first.receivedAt) return first.snapshot;
        if (targetTime >= last.receivedAt) return last.snapshot;

        const nextIndex = this.entries.findIndex(entry => entry.receivedAt >= targetTime);
        const previous = this.entries[nextIndex - 1];
        const next = this.entries[nextIndex];
        const duration = next.receivedAt - previous.receivedAt;
        const ratio = duration > 0 ? (targetTime - previous.receivedAt) / duration : 1;
        return this.interpolate(previous.snapshot, next.snapshot, ratio);
    }

    /** Удаляет все снапшоты перед запуском нового матча или уровня. */
    clear() {
        this.entries = [];
    }

    /** Создаёт промежуточный снапшот, сохраняя дискретное состояние более нового кадра. */
    interpolate(previous, next, ratio) {
        return {
            ...next,
            entities: this.interpolateCollection(previous.entities, next.entities, ratio),
            projectiles: this.interpolateCollection(previous.projectiles, next.projectiles, ratio),
        };
    }

    /** Интерполирует координаты сущностей, сопоставляя элементы по стабильному идентификатору. */
    interpolateCollection(previousItems, nextItems, ratio) {
        const previousById = new Map(previousItems.map(item => [item.id, item]));
        return nextItems.map(item => {
            const previous = previousById.get(item.id);
            if (!previous) return item;
            return {
                ...item,
                x: previous.x + (item.x - previous.x) * ratio,
                y: previous.y + (item.y - previous.y) * ratio,
            };
        });
    }
}

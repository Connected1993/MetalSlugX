import { RANDOM } from '../../config/runtimeConfig.js';

/** Генерирует воспроизводимые случайные значения для одинакового серверного seed. */
export class SeededRandom {
    /** Инициализирует генератор ненулевым целочисленным seed. */
    constructor(seed) {
        this.state = seed >>> 0 || 1;
    }

    /** Возвращает следующее псевдослучайное число в полуинтервале от нуля до единицы. */
    next() {
        let value = this.state;
        value ^= value << RANDOM.SHIFT_A;
        value ^= value >>> RANDOM.SHIFT_B;
        value ^= value << RANDOM.SHIFT_C;
        this.state = value >>> 0;
        return this.state / RANDOM.UINT32_RANGE;
    }

    /** Возвращает воспроизводимый индекс существующего элемента коллекции. */
    index(length) {
        if (length <= 0) return 0;
        return Math.floor(this.next() * length);
    }
}

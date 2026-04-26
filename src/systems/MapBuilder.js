/**
 * MapBuilder.js - Сборка карты из фреймов атласа
 *
 * Берёт список ключей фреймов, размещает их горизонтально
 * слева направо, выравнивая по нижнему краю.
 * Поддерживает обрезку фреймов через поле y2 в customData.
 */

export class MapBuilder {
    /**
     * @param {Phaser.Scene} scene - Ссылка на сцену
     */
    constructor(scene) {
        this.scene = scene;
    }

    /**
     * Собирает карту из фреймов атласа.
     *
     * @param {string} atlasKey   - Ключ атласа текстур
     * @param {string[]} frameKeys - Массив ключей фреймов в порядке слева→направо
     * @returns {{ width: number, height: number }} Размеры собранной карты
     */
    build(atlasKey, frameKeys) {
        const atlas = this.scene.textures.get(atlasKey);

        // Получаем данные фреймов
        const frames = frameKeys.map(key => {
            const frame = atlas.get(key);
            return {
                key,
                width: frame.width,
                height: frame.height,
                x2: frame.customData.frame.x2,
                y2: frame.customData.frame.y2,
            };
        });

        // Максимальная высота — общая высота карты
        const mapHeight = Math.max(...frames.map(f => f.height));

        // Размещаем фреймы горизонтально
        let currentX = 0;

        frames.forEach(frame => {
            // Выравнивание по нижнему краю
            const y = mapHeight - frame.height;

            if (frame.y2) {
                // Фрейм с обрезкой снизу
                const img = this.scene.add.image(currentX, y, atlasKey, frame.key).setOrigin(0, 0);
                img.setCrop(0, 0, frame.width, frame.height - frame.y2);
            } else {
                this.scene.add.image(currentX, y, atlasKey, frame.key).setOrigin(0, 0);
            }

            currentX += frame.width;
        });

        return {
            width: currentX,
            height: mapHeight,
        };
    }
}

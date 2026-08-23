import { MATH, RENDER } from '../../config/runtimeConfig.js';

/** Создаёт фон уровня из data-driven atlas-кадров и обновляет облачный слой. */
export class LevelRenderer {
    /** Сохраняет сцену и подготавливает коллекцию созданных объектов. */
    constructor(scene) {
        this.scene = scene;
        this.objects = [];
        this.cloudLayer = null;
        this.cloudConfig = null;
    }

    /** Отрисовывает фон и облака выбранного определения уровня. */
    render(level) {
        this.destroy();
        const atlas = this.scene.textures.get(level.background.atlasKey);
        const frames = level.background.frameOrder.map(key => this.describeFrame(atlas, key));
        const mapHeight = Math.max(...frames.map(frame => frame.height));
        let currentX = level.bounds.x;

        frames.forEach(frame => {
            const x = level.background.framePositions?.[frame.key] ?? currentX;
            const y = level.bounds.y + mapHeight - frame.height;
            const image = this.scene.add.image(x, y, level.background.atlasKey, frame.key)
                .setOrigin(0, 0)
                .setDepth(RENDER.MAP_DEPTH);
            if (frame.cropBottom > 0) image.setCrop(0, 0, frame.width, frame.height - frame.cropBottom);
            this.objects.push(image);
            currentX = Math.max(currentX, x + frame.width);
        });
        this.createDecorations(level);
        this.createCloudLayer(level);
        return { width: currentX - level.bounds.x, height: mapHeight };
    }

    /** Создаёт настроенные декоративные изображения поверх фонового атласа уровня. */
    createDecorations(level) {
        (level.decorations ?? []).forEach(config => {
            const image = this.scene.add.image(
                config.x,
                config.y,
                level.background.atlasKey,
                config.frame,
            )
            .setVisible(config.visible ?? true)
            // позиционирование 
            .setOrigin(config.originX ?? MATH.HALF, config.originY ?? 1)
            // уровень слоя
            .setDepth(config.depth ?? RENDER.DECORATION_DEPTH)
            // направление
            .setFlipX(config.flipX ?? false)
            // масштаб
            .setScale(config.scale ?? 1);
            // добавление в коллекцию для последующего удаления
            this.objects.push(image);
        })
    }

    /** Извлекает размеры и нижнюю обрезку atlas-кадра. */
    describeFrame(atlas, key) {
        const frame = atlas.get(key);
        return {
            key,
            width: frame.width,
            height: frame.height,
            cropBottom: frame.customData?.frame?.y2 ?? 0,
        };
    }

    /** Создаёт повторяемый облачный слой согласно данным уровня. */
    createCloudLayer(level) {
        const config = level.background.clouds;
        if (!config) return;
        const source = this.scene.textures.get(config.textureKey).getSourceImage();
        this.cloudLayer = this.scene.add.tileSprite(
            level.bounds.x,
            config.y,
            level.bounds.width,
            source.height,
            config.textureKey,
        )
            .setOrigin(0, MATH.HALF)
            .setDepth(config.depth)
            .setScrollFactor(config.scrollFactor, 1);
        this.cloudConfig = config;
        this.objects.push(this.cloudLayer);
    }

    /** Сдвигает облачную текстуру с настроенной скоростью и направлением. */
    update(deltaMs) {
        if (!this.cloudLayer || !this.cloudConfig) return;
        const deltaSeconds = deltaMs / MATH.MILLISECONDS_PER_SECOND;
        this.cloudLayer.tilePositionX += this.cloudConfig.speed * this.cloudConfig.direction * deltaSeconds;
    }

    /** Удаляет все объекты предыдущего уровня перед повторной отрисовкой. */
    destroy() {
        this.objects.forEach(object => object.destroy());
        this.objects = [];
        this.cloudLayer = null;
        this.cloudConfig = null;
    }
}

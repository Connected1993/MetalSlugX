/** Создаёт Phaser-анимации из единого клиентского манифеста. */
export class AnimationRegistry {
    /** Сохраняет сцену и набор data-driven определений анимаций. */
    constructor(scene, definitions) {
        this.scene = scene;
        this.definitions = definitions;
    }

    /** Создаёт все отсутствующие анимации зарегистрированного манифеста. */
    createAll() {
        this.definitions.forEach(definition => this.create(definition));
    }

    /** Создаёт одну анимацию из последовательности кадров указанной текстуры. */
    create(definition) {
        if (this.scene.anims.exists(definition.id)) return;
        const frameNames = definition.frames ?? this.createNumericFrameRange(definition);
        const frames = frameNames.map(frame => ({ key: definition.textureKey, frame }));
        this.scene.anims.create({
            key: definition.id,
            frames,
            frameRate: definition.frameRate,
            repeat: definition.repeat,
        });
    }

    /** Сохраняет поддержку spritesheet-определений с числовыми индексами кадров. */
    createNumericFrameRange(definition) {
        const frames = [];
        for (let frame = definition.startFrame; frame <= definition.endFrame; frame += 1) {
            frames.push(frame);
        }
        return frames;
    }
}

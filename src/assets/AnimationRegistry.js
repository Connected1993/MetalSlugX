import { ALL_ANIMATIONS } from '../config/animations.js';

export class AnimationRegistry {
    constructor(scene) {
        this.scene = scene;
    }

    createAll() {
        ALL_ANIMATIONS.forEach(animation => this.create(animation));
    }

    create(animation) {
        if (this.scene.anims.exists(animation.KEY)) {
            return;
        }

        if (!this.scene.textures.exists(animation.TEXTURE_KEY)) {
            console.warn(`[AnimationRegistry] Missing texture: ${animation.TEXTURE_KEY} for animation ${animation.KEY}`);
            return;
        }

        const frames = [];
        for (let frame = animation.START_FRAME; frame <= animation.END_FRAME; frame++) {
            frames.push({ key: animation.TEXTURE_KEY, frame });
        }

        if (frames.length === 0) {
            console.warn(`[AnimationRegistry] No frames for animation: ${animation.KEY}`);
            return;
        }

        this.scene.anims.create({
            key: animation.KEY,
            frames,
            frameRate: animation.FRAME_RATE > 0 ? animation.FRAME_RATE : 1,
            repeat: animation.REPEAT,
        });
    }
}

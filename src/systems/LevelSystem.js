import { MapBuilder } from './MapBuilder.js';
import { GroundLine } from './GroundLine.js';

export class LevelSystem {
    constructor(scene) {
        this.scene = scene;
        this.mapBuilder = new MapBuilder(scene);
        this.currentLevel = null;
    }

    build(levelKey) {
        const data = this.scene.cache.json.get(levelKey);
        if (!data) {
            throw new Error(`Level data not loaded: ${levelKey}`);
        }

        const map = this.mapBuilder.build(data.background.atlasKey, data.background.frameOrder);
        const bounds = this.resolveBounds(data.bounds, map);
        const cameraBounds = this.resolveBounds(data.cameraBounds ?? data.bounds, map);
        const groundLine = new GroundLine(data.groundLine, {
            minX: bounds.x,
            maxX: bounds.x + bounds.width,
        });

        this.scene.physics.world.setBounds(bounds.x, bounds.y, bounds.width, bounds.height);

        this.currentLevel = {
            id: data.id,
            data,
            map,
            bounds,
            cameraBounds,
            groundLine,
            background: data.background,
            playerSpawns: data.playerSpawns ?? [],
            enemySpawns: data.enemySpawns ?? [],
            triggers: data.triggers ?? [],
        };

        return this.currentLevel;
    }

    resolveBounds(bounds, map) {
        return {
            x: bounds?.x ?? 0,
            y: bounds?.y ?? 0,
            width: bounds?.width ?? map.width,
            height: bounds?.height ?? map.height,
        };
    }
}

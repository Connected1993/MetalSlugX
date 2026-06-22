/**
 * BootScene.js - Сцена загрузки ресурсов
 *
 * Загружает все ассеты (атласы, спрайтшиты, данные карт) перед запуском игры.
 * После загрузки переходит в MainScene.
 */

import Phaser from 'phaser';
import { AnimationRegistry } from '../assets/AnimationRegistry.js';
import { ASSETS, ENEMY_ASSETS } from '../config/assets.js';
import { LEVELS } from '../config/levelConfig.js';

export class BootScene extends Phaser.Scene {
    constructor() {
        super({ key: 'BootScene' });
    }

    preload() {
        this.load.atlas(
            ASSETS.LEVEL1_BG.KEY,
            ASSETS.LEVEL1_BG.IMAGE,
            ASSETS.LEVEL1_BG.JSON
        );

        const atlasMapPath = 'src/data/';
        this.loadAssetCollection(ASSETS, atlasMapPath);
        this.loadAssetCollection(ENEMY_ASSETS, atlasMapPath);
        this.load.json(LEVELS.MISSION1.KEY, LEVELS.MISSION1.JSON);
    }

    create() {
        this.addSpriteMapFrames(ASSETS);
        this.addSpriteMapFrames(ENEMY_ASSETS);
        new AnimationRegistry(this).createAll();
        this.scene.start('MainScene');
    }

    loadAssetCollection(assetCollection, atlasMapPath) {
        const defaultPath = '/sprites/player1/';

        Object.values(assetCollection).forEach(asset => {
            const assetPath = asset.PATH ? asset.PATH : defaultPath;

            if (asset.SPRITE_MAP) {
                this.load.image(asset.KEY, assetPath + asset.IMAGE);
                this.load.json(`${asset.KEY}-map`, atlasMapPath + asset.SPRITE_MAP);
                return;
            }

            if (asset.FRAME_WIDTH && asset.FRAME_HEIGHT) {
                this.load.spritesheet(asset.KEY, assetPath + asset.IMAGE, {
                    frameWidth: asset.FRAME_WIDTH,
                    frameHeight: asset.FRAME_HEIGHT,
                });
                return;
            }

            if (asset.IMAGE?.endsWith('.svg')) {
                this.load.svg(asset.KEY, assetPath + asset.IMAGE, {
                    width: 60,
                    height: 60,
                });
                return;
            }

            if (asset.IMAGE && !asset.JSON) {
                this.load.image(asset.KEY, assetPath + asset.IMAGE);
            }
        });
    }

    addSpriteMapFrames(assetCollection) {
        Object.values(assetCollection).forEach(asset => {
            if (!asset.SPRITE_MAP) {
                return;
            }

            const mapData = this.cache.json.get(`${asset.KEY}-map`);
            const texture = this.textures.get(asset.KEY);

            if (!mapData || !texture) {
                return;
            }

            this.sortSpriteMapFrames(mapData).forEach((sprite, index) => {
                texture.add(index, 0, sprite.x, sprite.y, sprite.width, sprite.height);
            });
        });
    }

    sortSpriteMapFrames(mapData) {
        return [...mapData].sort((a, b) => this.getFrameNumber(a) - this.getFrameNumber(b));
    }

    getFrameNumber(sprite) {
        const match = /^frame(\d+)$/i.exec(sprite.name ?? '');
        return match ? Number(match[1]) : 0;
    }

}

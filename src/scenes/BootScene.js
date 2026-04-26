/**
 * BootScene.js - Сцена загрузки ресурсов
 *
 * Загружает все ассеты (атласы, спрайтшиты, данные карт) перед запуском игры.
 * После загрузки переходит в MainScene.
 */

import Phaser from 'phaser';
import { ASSETS, ENEMY_ASSETS, ENEMY_ANIMATIONS } from '../config/constants.js';

export class BootScene extends Phaser.Scene {
    constructor() {
        super({ key: 'BootScene' });
    }

    preload() {
        // Атлас фонов миссии 1
        this.load.atlas(
            ASSETS.LEVEL1_BG.KEY,
            ASSETS.LEVEL1_BG.IMAGE,
            ASSETS.LEVEL1_BG.JSON
        );

        const PATH_ATLAS_MAP = 'src/data/';
        this.loadAssetCollection(ASSETS, PATH_ATLAS_MAP);
        this.loadAssetCollection(ENEMY_ASSETS, PATH_ATLAS_MAP);
        
        // Данные линии поверхности миссии 1
        this.load.json('mission1-ground', ASSETS.GROUND_DATA.MISSION1);
    }

    create() {
        this.addSpriteMapFrames(ASSETS);
        this.addSpriteMapFrames(ENEMY_ASSETS);
        this.createEnemyAnimations();

        // Все ресурсы загружены — переход в основную сцену
        this.scene.start('MainScene');
    }

    loadAssetCollection(assetCollection, atlasMapPath) {
        const defaultPath = '/sprites/player1/';

        Object.values(assetCollection).forEach(asset => {
            if (asset.SPRITE_MAP) {
                this.load.image(asset.KEY, defaultPath + asset.IMAGE);
                this.load.json(asset.KEY + '-map', atlasMapPath + asset.SPRITE_MAP);
                console.log(`Загружен спрайтмап: ${asset.KEY}`);
                return;
            }

            if (asset.FRAME_WIDTH && asset.FRAME_HEIGHT) {
                const assetPath = asset.PATH ? asset.PATH : defaultPath;

                this.load.spritesheet(
                    asset.KEY,
                    assetPath + asset.IMAGE,
                    {
                        frameWidth: asset.FRAME_WIDTH,
                        frameHeight: asset.FRAME_HEIGHT,
                    }
                );
                console.log(`Загружен спрайтшит: ${asset.KEY}`);
                return;
            }

            if (asset.IMAGE && !asset.JSON) {
                const assetPath = asset.PATH ? asset.PATH : defaultPath;
                this.load.image(asset.KEY, assetPath + asset.IMAGE);
                console.log(`Загружено изображение: ${asset.KEY}`);
            }
        });
    }

    addSpriteMapFrames(assetCollection) {
        Object.values(assetCollection).forEach(asset => {
            if (!asset.SPRITE_MAP) {
                return;
            }

            const mapData = this.cache.json.get(asset.KEY + '-map');
            const texture = this.textures.get(asset.KEY);

            if (mapData && texture) {
                mapData.forEach((sprite, index) => {
                    texture.add(index, 0, sprite.x, sprite.y, sprite.width, sprite.height);
                });
                console.log(`Создано ${mapData.length} кадров для ${asset.KEY}`);
            }
        });
    }

    createEnemyAnimations() {
        Object.values(ENEMY_ANIMATIONS).forEach(animation => {
            if (this.anims.exists(animation.KEY)) {
                return;
            }

            this.anims.create({
                key: animation.KEY,
                frames: this.anims.generateFrameNumbers(animation.TEXTURE_KEY, {
                    start: animation.START_FRAME,
                    end: animation.END_FRAME,
                }),
                frameRate: animation.FRAME_RATE,
                repeat: animation.REPEAT,
            });
        });
    }
}

/**
 * BootScene.js - Сцена загрузки ресурсов
 *
 * Загружает все ассеты (атласы, спрайтшиты, данные карт) перед запуском игры.
 * После загрузки переходит в MainScene.
 */

import Phaser from 'phaser';
import { ASSETS, PLAYER } from '../config/constants.js';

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

        // Загружаем спрайтшиты
        const spriteSheetKeys = [...Object.values(ASSETS)]
        const PATH = '/sprites/player1/';
        const PATH_ATLAS_MAP = 'src/data/';
        spriteSheetKeys.forEach(ASSET => {
            if (ASSET.SPRITE_MAP) {
                // Спрайтмап — загружаем картинку и JSON отдельно
                this.load.image(ASSET.KEY, PATH + ASSET.IMAGE);
                this.load.json(ASSET.KEY + '-map', PATH_ATLAS_MAP + ASSET.SPRITE_MAP);
                console.log(`Загружен спрайтмап: ${ASSET.KEY}`);
            } else if (ASSET.FRAME_WIDTH && ASSET.FRAME_HEIGHT) {

                const isPath = ASSET.PATH ? ASSET.PATH : PATH;

                // Спрайтшит с равномерной сеткой
                this.load.spritesheet(
                    ASSET.KEY,
                    isPath + ASSET.IMAGE,
                    {
                        frameWidth: ASSET.FRAME_WIDTH,
                        frameHeight: ASSET.FRAME_HEIGHT,
                    }
                );
                console.log(`Загружен спрайтшит: ${ASSET.KEY}`);
            } else if (ASSET.IMAGE && !ASSET.JSON) {
                const isPath = ASSET.PATH ? ASSET.PATH : PATH;
                this.load.image(ASSET.KEY, isPath + ASSET.IMAGE);
                console.log(`Загружено изображение: ${ASSET.KEY}`);
            }
        })
        
        // Данные линии поверхности миссии 1
        this.load.json('mission1-ground', ASSETS.GROUND_DATA.MISSION1);
    }

    create() {
        // Конвертируем спрайтмапы в кадры текстуры
        Object.values(ASSETS).forEach(ASSET => {
            if (ASSET.SPRITE_MAP) {
                const mapData = this.cache.json.get(ASSET.KEY + '-map');
                const texture = this.textures.get(ASSET.KEY);
                if (mapData && texture) {
                    mapData.forEach((sprite, index) => {
                        texture.add(index, 0, sprite.x, sprite.y, sprite.width, sprite.height);
                    });
                    console.log(`Создано ${mapData.length} кадров для ${ASSET.KEY}`);
                }
            }
        });

        // Все ресурсы загружены — переход в основную сцену
        this.scene.start('MainScene');
    }
}

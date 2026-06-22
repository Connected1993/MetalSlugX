import Phaser from 'phaser';
import { AnimationRegistry } from '../client/rendering/AnimationRegistry.js';
import { CLIENT_REGISTRY_KEYS } from '../config/runtimeConfig.js';
import {
    ANIMATION_MANIFEST,
    ASSET_MANIFEST,
    VISUAL_PROFILES,
} from '../data/visualManifest.js';
import { createGameRegistry } from '../shared/domain/createGameRegistry.js';

/** Загружает data-driven ассеты и создаёт клиентский реестр перед открытием lobby. */
export class BootScene extends Phaser.Scene {
    /** Регистрирует сцену загрузки под стабильным Phaser-ключом. */
    constructor() {
        super({ key: 'BootScene' });
    }

    /** Загружает все текстуры и atlas-данные клиентского манифеста. */
    preload() {
        ASSET_MANIFEST.forEach(asset => this.loadAsset(asset));
    }

    /** Добавляет mapped-кадры, создаёт анимации и запускает lobby. */
    create() {
        ASSET_MANIFEST.filter(asset => asset.type === 'mapped').forEach(asset => this.addMappedFrames(asset));
        new AnimationRegistry(this, ANIMATION_MANIFEST).createAll();
        const definitions = createGameRegistry({ visuals: VISUAL_PROFILES });
        this.registry.set(CLIENT_REGISTRY_KEYS.DEFINITIONS, definitions);
        this.scene.start('LobbyScene');
    }

    /** Выбирает Phaser-loader согласно типу data-driven ассета. */
    loadAsset(asset) {
        if (asset.type === 'atlas') {
            this.load.atlas(asset.id, asset.imageUrl, asset.dataUrl);
            return;
        }
        if (asset.type === 'spritesheet') {
            this.load.spritesheet(asset.id, asset.imageUrl, {
                frameWidth: asset.frameWidth,
                frameHeight: asset.frameHeight,
            });
            return;
        }
        this.load.image(asset.id, asset.imageUrl);
    }

    /** Добавляет произвольные прямоугольные кадры mapped-текстуры в Phaser. */
    addMappedFrames(asset) {
        const texture = this.textures.get(asset.id);
        this.sortFrames(asset.frameMap).forEach((frame, index) => {
            texture.add(index, 0, frame.x, frame.y, frame.width, frame.height);
        });
    }

    /** Сортирует именованные кадры и сохраняет исходный порядок безымянных кадров. */
    sortFrames(frames) {
        return frames
            .map((frame, index) => ({ frame, order: this.getFrameOrder(frame, index) }))
            .sort((left, right) => left.order - right.order)
            .map(entry => entry.frame);
    }

    /** Извлекает числовой суффикс frame-name либо возвращает исходный индекс. */
    getFrameOrder(frame, fallbackIndex) {
        const match = /^frame(\d+)$/i.exec(frame.name ?? '');
        return match ? Number(match[1]) : fallbackIndex;
    }
}

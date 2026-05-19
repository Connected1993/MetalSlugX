/**
 * CameraManager.js - Управление камерой
 *
 * Решает ключевую проблему Phaser 3.90: setBounds не учитывает zoom
 * при clamp midPoint камеры. Этот менеджер рассчитывает offset
 * и корректирует bounds/scroll для правильного позиционирования.
 *
 * Формулы:
 *   midPoint = scrollPos + camera.screenSize / 2
 *   worldView = midPoint - camera.screenSize / (2 * zoom)
 *   offset = camera.screenSize / 2 - camera.screenSize / (2 * zoom)
 *   scroll для worldView=0: scroll = -offset
 */

import Phaser from 'phaser';

export class CameraManager {
    /**
     * @param {Phaser.Scene} scene - Ссылка на сцену
     */
    constructor(scene) {
        this.scene = scene;
        this.cam = scene.cameras.main;

        this.mapWidth = 0;
        this.mapHeight = 0;
        this.visibleWidth = 0;
        this.visibleHeight = 0;
        this.offsetX = 0;
        this.offsetY = 0;
        this.zoom = 1;
    }

    /**
     * Настраивает камеру под размеры карты.
     * Автоматический зум по высоте: карта полностью помещается по высоте экрана.
     *
     * @param {number} mapWidth  - Ширина карты в мировых координатах
     * @param {number} mapHeight - Высота карты в мировых координатах
     */
    setup(mapWidth, mapHeight) {
        this.mapWidth = mapWidth;
        this.mapHeight = mapHeight;

        // Зум: карта помещается по высоте экрана
        this.zoom = this.scene.scale.height / mapHeight;
        this.cam.setZoom(this.zoom);

        // Видимая область в мировых координатах
        this.visibleWidth = this.scene.scale.width / this.zoom;
        this.visibleHeight = this.scene.scale.height / this.zoom;

        // Offset для компенсации бага Phaser setBounds + zoom
        this.offsetX = this.cam.width / 2 - this.cam.width / (2 * this.zoom);
        this.offsetY = this.cam.height / 2 - this.cam.height / (2 * this.zoom);

        // setBounds с расширенными границами
        this.cam.setBounds(
            -this.offsetX,
            -this.offsetY,
            mapWidth + this.offsetX * 2,
            mapHeight + this.offsetY * 2
        );

        // Начальная позиция: worldView = (0, 0)
        this.cam.scrollX = -this.offsetX;
        this.cam.scrollY = -this.offsetY;
    }

    /**
     * Вызывается каждый кадр из update сцены.
     * Ограничивает камеру в пределах карты.
     */
    update() {
        const minScrollX = -this.offsetX;
        const maxScrollX = this.mapWidth - this.visibleWidth - this.offsetX;

        this.cam.scrollX = Phaser.Math.Clamp(
            this.cam.scrollX,
            minScrollX,
            Math.max(minScrollX, maxScrollX)
        );

        // Y фиксирован — карта полностью помещается по высоте
        this.cam.scrollY = -this.offsetY;
    }

    /**
     * Прокручивает камеру на указанное смещение (в мировых пикселях).
     * @param {number} dx - Смещение по X
     */
    scrollBy(dx) {
        this.cam.scrollX += dx;
    }

    /**
     * Центрирует камеру по X на указанной мировой координате.
     * Используется для слежения за игроком.
     *
     * @param {number} worldX - Мировая X-координата (позиция игрока)
     */
    followX(worldX) {
        // worldView.x = midPoint.x - visibleWidth/2
        // midPoint.x = scrollX + cam.width/2
        // Чтобы worldView.x = worldX - visibleWidth/2 (игрок по центру):
        // scrollX + cam.width/2 - visibleWidth/2 = worldX - visibleWidth/2
        // scrollX = worldX - cam.width/2
        // Но с учётом offset: scrollX = worldX - visibleWidth/2 - offsetX
        this.cam.scrollX = worldX - this.visibleWidth / 2 - this.offsetX;
    }

    followGroupX(targets) {
        const activeTargets = (targets ?? [])
            .filter(target => target && !target.isDead && typeof target.x === 'number');

        if (activeTargets.length === 0) {
            return;
        }

        const minX = Math.min(...activeTargets.map(target => target.x));
        const maxX = Math.max(...activeTargets.map(target => target.x));
        this.followX((minX + maxX) / 2);
    }

    /**
     * Возвращает текущую видимую область в мировых координатах.
     * @returns {{ x: number, y: number, width: number, height: number }}
     */
    getWorldView() {
        return {
            x: this.cam.scrollX + this.offsetX,
            y: this.cam.scrollY + this.offsetY,
            width: this.visibleWidth,
            height: this.visibleHeight,
        };
    }
}

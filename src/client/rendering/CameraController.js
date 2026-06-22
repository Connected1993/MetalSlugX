import Phaser from 'phaser';
import { MATH } from '../../config/runtimeConfig.js';

/** Настраивает масштаб камеры и сопровождает группу живых игроков внутри уровня. */
export class CameraController {
    /** Сохраняет главную камеру Phaser и начальные геометрические значения. */
    constructor(scene) {
        this.scene = scene;
        this.camera = scene.cameras.main;
        this.offsetX = 0;
        this.offsetY = 0;
        this.visibleWidth = 0;
        this.bounds = null;
    }

    /** Подгоняет масштаб по высоте уровня и устанавливает корректные границы прокрутки. */
    setup(bounds) {
        this.bounds = bounds;
        const zoom = this.scene.scale.height / bounds.height;
        this.camera.setZoom(zoom);
        this.visibleWidth = this.scene.scale.width / zoom;
        this.offsetX = this.camera.width * MATH.HALF - this.camera.width * MATH.HALF / zoom;
        this.offsetY = this.camera.height * MATH.HALF - this.camera.height * MATH.HALF / zoom;
        this.camera.setBounds(
            bounds.x - this.offsetX,
            bounds.y - this.offsetY,
            bounds.width + this.offsetX / MATH.HALF,
            bounds.height + this.offsetY / MATH.HALF,
        );
        this.camera.scrollX = bounds.x - this.offsetX;
        this.camera.scrollY = bounds.y - this.offsetY;
    }

    /** Центрирует камеру между крайними живыми игроками и ограничивает уровень. */
    follow(targets) {
        if (!this.bounds || targets.length === 0) return;
        const positions = targets.map(target => target.x);
        const centerX = (Math.min(...positions) + Math.max(...positions)) * MATH.HALF;
        this.camera.scrollX = centerX - this.visibleWidth * MATH.HALF - this.offsetX;
        const minScroll = this.bounds.x - this.offsetX;
        const maxScroll = this.bounds.x + this.bounds.width - this.visibleWidth - this.offsetX;
        this.camera.scrollX = Phaser.Math.Clamp(this.camera.scrollX, minScroll, Math.max(minScroll, maxScroll));
        this.camera.scrollY = this.bounds.y - this.offsetY;
    }
}

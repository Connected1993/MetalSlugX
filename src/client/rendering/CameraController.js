import { CAMERA, MATH } from '../../config/runtimeConfig.js';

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
        this.zones = [];
        this.defaultViewport = null;
        this.viewportY = 0;
        this.viewportHeight = 0;
    }

    /** Подгоняет масштаб по высоте уровня и сохраняет зоны с отдельным кадрированием. */
    setup(bounds, zones = []) {
        this.bounds = bounds;
        this.zones = [...zones].sort((left, right) => left.startX - right.startX);
        this.defaultViewport = { y: bounds.y, height: bounds.height };
        this.viewportY = this.defaultViewport.y;
        this.viewportHeight = this.defaultViewport.height;
        this.applyViewport();
        this.camera.scrollX = bounds.x - this.offsetX;
    }

    /** Применяет текущую логическую область обзора к масштабу и границам Phaser-камеры. */
    applyViewport() {
        const height = Math.max(CAMERA.MIN_VIEW_HEIGHT, this.viewportHeight);
        const zoom = this.scene.scale.height / height;
        this.camera.setZoom(zoom);
        this.visibleWidth = this.camera.width / zoom;
        this.offsetX = this.camera.width * MATH.HALF - this.camera.width * MATH.HALF / zoom;
        this.offsetY = this.camera.height * MATH.HALF - this.camera.height * MATH.HALF / zoom;
        this.camera.setBounds(
            this.bounds.x - this.offsetX,
            this.bounds.y - this.offsetY,
            this.bounds.width + this.offsetX / MATH.HALF,
            this.bounds.height + this.offsetY / MATH.HALF,
        );
        this.camera.scrollY = this.viewportY - this.offsetY;
    }

    /** Центрирует камеру между крайними живыми игроками и ограничивает уровень. */
    follow(targets, deltaMs) {
        if (!this.bounds || targets.length === 0) return;
        const positions = targets.map(target => target.x);
        const centerX = (Math.min(...positions) + Math.max(...positions)) * MATH.HALF;
        this.updateViewport(centerX, deltaMs);
        this.camera.scrollX = centerX - this.visibleWidth * MATH.HALF - this.offsetX;
        const minScroll = this.bounds.x - this.offsetX;
        const maxScroll = this.bounds.x + this.bounds.width - this.visibleWidth - this.offsetX;
        this.camera.scrollX = Math.max(minScroll, Math.min(Math.max(minScroll, maxScroll), this.camera.scrollX));
        this.camera.scrollY = this.viewportY - this.offsetY;
    }

    /** Плавно приближает область обзора к зоне, в которой находится центр группы игроков. */
    updateViewport(centerX, deltaMs) {
        const target = this.findZone(centerX) ?? this.defaultViewport;
        const progress = this.getTransitionProgress(deltaMs);
        this.viewportY += (target.y - this.viewportY) * progress;
        this.viewportHeight += (target.height - this.viewportHeight) * progress;
        this.applyViewport();
    }

    /** Возвращает первую камеру-зону, содержащую указанную мировую координату. */
    findZone(worldX) {
        return this.zones.find(zone => worldX >= zone.startX && worldX <= zone.endX);
    }

    /** Делает скорость перехода независимой от частоты кадров; без delta выполняет мгновенный переход. */
    getTransitionProgress(deltaMs) {
        if (!Number.isFinite(deltaMs)) return 1;
        const deltaSeconds = Math.max(0, deltaMs) / MATH.MILLISECONDS_PER_SECOND;
        return 1 - Math.exp(-CAMERA.ZONE_TRANSITION_SPEED * deltaSeconds);
    }
}

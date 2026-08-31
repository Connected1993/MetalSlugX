import { describe, expect, it, vi } from 'vitest';
import { CameraController } from '../../src/client/rendering/CameraController.js';

const createController = () => {
    const camera = {
        width: 1000,
        height: 500,
        scrollX: 0,
        scrollY: 0,
        setZoom: vi.fn(function setZoom(zoom) {
            this.zoom = zoom;
            return this;
        }),
        setBounds: vi.fn(),
    };
    const scene = {
        scale: { width: 1000, height: 500 },
        cameras: { main: camera },
    };
    return { camera, controller: new CameraController(scene) };
};

describe('CameraController', () => {
    const bounds = Object.freeze({ x: 0, y: 0, width: 1000, height: 250 });
    const zones = Object.freeze([
        Object.freeze({ startX: 100, endX: 200, y: 10, height: 200 }),
    ]);

    it('использует стандартную высоту обзора вне зон', () => {
        const { camera, controller } = createController();
        controller.setup(bounds, zones);
        controller.follow([{ x: 50 }]);

        expect(camera.zoom).toBe(2);
        expect(controller.viewportY).toBe(0);
        expect(controller.viewportHeight).toBe(250);
    });

    it('масштабирует и перемещает камеру внутри зоны', () => {
        const { camera, controller } = createController();
        controller.setup(bounds, zones);
        controller.follow([{ x: 150 }]);

        expect(camera.zoom).toBe(2.5);
        expect(controller.viewportY).toBe(10);
        expect(controller.viewportHeight).toBe(200);
        expect(camera.scrollY).toBe(-140);
    });

    it('плавно интерполирует высоту обзора при наличии delta', () => {
        const { camera, controller } = createController();
        controller.setup(bounds, zones);
        controller.follow([{ x: 150 }], 16);

        expect(camera.zoom).toBeGreaterThan(2);
        expect(camera.zoom).toBeLessThan(2.5);
        expect(controller.viewportY).toBeGreaterThan(0);
        expect(controller.viewportY).toBeLessThan(10);
    });
});

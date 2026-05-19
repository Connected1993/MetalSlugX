import Phaser from 'phaser';
import { PROJECTILES, TEAMS } from '../config/combatConfig.js';

export class Bullet extends Phaser.Physics.Arcade.Sprite {
    /**
     * @param {Phaser.Scene} scene - сцена, на которой создаётся пуля
     * @param {number} x - стартовая позиция X
     * @param {number} y - стартовая позиция Y
     * @param {string} texture - ключ текстуры пули
     */
    constructor(scene, x, y, texture) {
        super(scene, x, y, texture);

        // Добавляем пулю на сцену и включаем физику
        scene.add.existing(this);
        scene.physics.add.existing(this);

        // Отключаем гравитацию для пули
        this.body.setAllowGravity(false);

        // По умолчанию пуля неактивна и невидима
        this.setActive(false);
        this.setVisible(false);
        this.body.setSize(PROJECTILES.BODY_WIDTH, PROJECTILES.BODY_HEIGHT, true);

        this.id = 'projectile-0';
        this.type = 'projectile';
        this.ownerId = 'neutral';
        this.team = TEAMS.NEUTRAL;
        this.damage = 1;
        this.startX = x;
        this.maxDistance = 0;
    }

    /**
     * Запускает пулю в нужном направлении
     * @param {number} x - стартовая позиция X
     * @param {number} y - стартовая позиция Y
     * @param {number} velocityX - скорость по X
     * @param {{
     *   ownerId?: string,
     *   team?: string,
     *   damage?: number,
     *   maxDistance?: number,
     * }} [options]
     */
    fire(x, y, velocityX, options = {}) {
        this.setPosition(x, y);
        this.setActive(true);
        this.setVisible(true);
        this.body.enable = true;
        this.setTexture(PROJECTILES.TEXTURE_KEY);
        this.id = options.id ?? this.id;
        this.ownerId = options.ownerId ?? 'neutral';
        this.team = options.team ?? TEAMS.NEUTRAL;
        this.damage = options.damage ?? 1;
        this.startX = x;
        this.maxDistance = options.maxDistance ?? 0;
        this.setFlipX(velocityX < 0);
        this.body.setSize(PROJECTILES.BODY_WIDTH, PROJECTILES.BODY_HEIGHT, true);
        // Устанавливаем скорость по X для полёта пули
        this.body.setVelocityX(velocityX);
        // Останавливаем движение по Y, чтобы пуля летела прямо
        this.body.setVelocityY(0);
        // Отключаем гравитацию для пули
        this.body.setAllowGravity(false);
    }

    deactivate() {
        this.setActive(false);
        this.setVisible(false);
        this.body.setVelocity(0, 0);
        this.body.enable = false;
    }

    /**
     * Вызывается каждый кадр для проверки выхода за экран
     */
    preUpdate(time, delta) {
        super.preUpdate(time, delta);

        if (!this.active) {
            return;
        }

        const worldBounds = this.scene.physics.world.bounds;
        const padding = PROJECTILES.OUT_OF_WORLD_PADDING;
        const isOutOfWorld = this.x < worldBounds.x - padding || this.x > worldBounds.right + padding;
        const travelledTooFar = this.maxDistance > 0 && Math.abs(this.x - this.startX) >= this.maxDistance;

        if (isOutOfWorld || travelledTooFar) {
            this.deactivate();
        }
    }
}

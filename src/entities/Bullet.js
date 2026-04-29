import Phaser from 'phaser';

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
        this.body.setSize(28, 10, true);

        this.owner = 'neutral';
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
     *   owner?: string,
     *   damage?: number,
     *   maxDistance?: number,
     * }} [options]
     */
    fire(x, y, velocityX, options = {}) {
        this.setPosition(x, y);
        this.setActive(true);
        this.setVisible(true);
        this.body.enable = true;
        this.setTexture('bullet');
        this.owner = options.owner ?? 'neutral';
        this.damage = options.damage ?? 1;
        this.startX = x;
        this.maxDistance = options.maxDistance ?? 0;
        this.setFlipX(velocityX < 0);
        this.body.setSize(28, 10, true);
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
        const isOutOfWorld = this.x < worldBounds.x - 50 || this.x > worldBounds.right + 50;
        const travelledTooFar = this.maxDistance > 0 && Math.abs(this.x - this.startX) >= this.maxDistance;

        if (isOutOfWorld || travelledTooFar) {
            this.deactivate();
        }
    }
}
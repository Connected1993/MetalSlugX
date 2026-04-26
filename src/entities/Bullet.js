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
    }

    /**
     * Запускает пулю в нужном направлении
     * @param {number} x - стартовая позиция X
     * @param {number} y - стартовая позиция Y
     * @param {number} velocityX - скорость по X
     */
    fire(x, y, velocityX) {
        this.setPosition(x, y);
        this.setActive(true);
        this.setVisible(true);
        this.setTexture('bullet');
        this.play('bullet-anim');
        // Устанавливаем скорость по X для полёта пули
        this.body.setVelocityX(velocityX);
        // Останавливаем движение по Y, чтобы пуля летела прямо
        this.body.setVelocityY(0);
        // Отключаем гравитацию для пули
        this.body.setAllowGravity(false);
    }

    /**
     * Вызывается каждый кадр для проверки выхода за экран
     */
    preUpdate(time, delta) {
        super.preUpdate(time, delta);

        // Если пуля вышла за пределы экрана — деактивируем
        if (this.x < -50 || this.x > this.scene.sys.canvas.width + 50) {
            this.setActive(false);
            this.setVisible(false);
            this.body.setVelocityX(0);
        }
    }
}
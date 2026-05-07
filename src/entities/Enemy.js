/**
 * Enemy.js - Базовая сущность врага
 *
 * Минимальный каркас для MVP:
 * - обёртка над Phaser sprite
 * - patrol между patrolMinX и patrolMaxX
 * - привязка к GroundLine
 * - состояния idle/patrol/alert/attack/dead
 */

import { ENEMY } from '../config/constants.js';

const ENEMY_STATES = {
    IDLE: 'idle',
    PATROL: 'patrol',
    ALERT: 'alert',
    ATTACK: 'attack',
    DEAD: 'dead',
};

export class Enemy {
    /**
     * @param {Phaser.Scene} scene
     * @param {number} x
     * @param {number} y
     * @param {string} spriteKey
     * @param {{
     *   facing?: number,
     *   hp?: number,
     *   moveSpeed?: number,
     *   patrolMinX?: number,
     *   patrolMaxX?: number,
     *   state?: string,
     *   target?: unknown,
     *   animationKeys?: Partial<Record<'idle'|'patrol'|'alert'|'attack'|'dead', string>>,
     * }} [options]
     */
    constructor(scene, x, y, spriteKey, options = {}) {
        this.scene = scene;
        this.spriteKey = spriteKey;
        // Ссылка на систему линии поверхности для получения Y-позиции врага в зависимости от X-позиции
        /** @type {import('../systems/GroundLine.js').GroundLine|null} */
        this.groundLine = null;
        // Цель для преследования (обычно игрок)
        this.target = options.target ?? null;
        // Направление, в котором смотрит враг: 1 = вправо, -1 = влево
        this.facing = options.facing === -1 ? -1 : 1;
        // Текущее состояние врага (idle, patrol, alert, attack, dead)
        this.state = options.state ?? ENEMY_STATES.PATROL;
        // Текущее здоровье врага
        this.hp = options.hp ?? ENEMY.MAX_HP;
        // Скорость движения врага (пикселей в секунду)
        this.moveSpeed = options.moveSpeed ?? ENEMY.MOVE_SPEED;
        // Флаг, указывающий, мёртв ли враг
        this.isDead = false;
        // Текущая Y-позиция врага, которая будет обновляться в зависимости от линии поверхности
        this.groundY = y;
        // Радиус обнаружения игрока по X
        this.visionRange = options.visionRange ?? ENEMY.VISION_RANGE;
        // Радиус атаки врага по X
        this.attackRange = options.attackRange ?? ENEMY.ATTACK_RANGE;
        // Буфер выхода из атаки
        this.attackExitBuffer = options.attackExitBuffer ?? ENEMY.ATTACK_EXIT_BUFFER;
        // Буфер выхода из обнаружения
        this.visionExitBuffer = options.visionExitBuffer ?? ENEMY.VISION_EXIT_BUFFER;
        // Допустимая разница по Y при поиске цели
        this.targetYTolerance = options.targetYTolerance ?? ENEMY.TARGET_Y_TOLERANCE;
        // Таймер перезарядки между атаками
        this.attackCooldown = 0;
        // Интервал между атаками
        this.attackInterval = options.attackCooldown ?? ENEMY.ATTACK_COOLDOWN;
        // Скорость пули врага
        this.bulletSpeed = options.bulletSpeed ?? ENEMY.BULLET_SPEED;
        // Урон пули врага
        this.bulletDamage = options.bulletDamage ?? ENEMY.BULLET_DAMAGE;
        // Максимальная дальность полёта пули врага
        this.bulletRange = options.bulletRange ?? ENEMY.BULLET_RANGE;
        // Границы патруля по X
        const rawPatrolMinX = options.patrolMinX ?? x - 32;
        // Границы патруля корректируются так, чтобы patrolMinX всегда был меньше или равен patrolMaxX
        const rawPatrolMaxX = options.patrolMaxX ?? x + 32;
        this.patrolMinX = Math.min(rawPatrolMinX, rawPatrolMaxX);
        this.patrolMaxX = Math.max(rawPatrolMinX, rawPatrolMaxX);
        // Ключи анимаций для разных состояний врага
        this.animationKeys = {
            idle: `${spriteKey}-idle`,
            patrol: `${spriteKey}-patrol`,
            alert: `${spriteKey}-alert`,
            attack: `${spriteKey}-attack`,
            dead: `${spriteKey}-dead`,
            ...options.animationKeys,
        };
        // Создаём спрайт врага с физикой
        this.sprite = scene.physics.add.sprite(x, y, spriteKey)
            .setOrigin(ENEMY.ORIGIN_X, ENEMY.ORIGIN_Y)
            .setDepth(ENEMY.DEPTH);
        // Отключаем гравитацию для врага, так как его Y-позиция будет управляться вручную в зависимости от линии поверхности
        this.sprite.body.setAllowGravity(false);
        this.sprite.body.setSize(26, 36, true);
    }

    /**
     * @param {import('../systems/GroundLine.js').GroundLine} groundLine
     */
    // Устанавливает систему линии поверхности для врага, чтобы он мог корректно позиционироваться по Y в зависимости от X
    setGroundLine(groundLine) {
        this.groundLine = groundLine;
        this.alignToGround();
    }

    /**
     * @param {unknown} target
     */
    setTarget(target) {
        this.target = target;
    }

    /**
     * @param {number} delta
     * @param {unknown} [target]
     */
    update(delta, target) {
        // Если передана новая цель, обновляем её
        if (target !== undefined) {
            this.target = target;
        }
        // Если враг мёртв, не обновляем его состояние
        if (this.isDead) {
            return;
        }
        // Обновляем таймер перезарядки атаки
        const dt = delta / 1000;
        if (this.attackCooldown > 0) {
            this.attackCooldown -= dt;
        }
        // Обновляем состояние врага в зависимости от положения цели
        this.updateState();
        // Выполняем действия в зависимости от текущего состояния
        if (this.state === ENEMY_STATES.PATROL) {
            // В режиме патруля враг перемещается между patrolMinX и patrolMaxX
            this.updatePatrol(dt);
        } else if (this.state === ENEMY_STATES.ALERT) {
            // В режиме тревоги враг смотрит в сторону цели, но не двигается
            this.faceTarget();
        } else if (this.state === ENEMY_STATES.ATTACK) {
            // В режиме атаки враг смотрит в сторону цели и пытается атаковать
            this.faceTarget();
            this.tryAttack();
        }
        // Выравниваем врага по линии поверхности
        this.alignToGround();
        // Обновляем анимацию в зависимости от состояния
        this.updateAnimation();
    }

    /**
     * @param {number} damage
     */
    // Вызывается при получении урона врагом. 
    // Уменьшает здоровье и проверяет, не умер ли враг
    takeDamage(damage = 1, source = null) {
        if (this.isDead) {
            return;
        }
        // Определяем направление, в котором должен смотреть враг после получения урона
        if (source && typeof source.x === 'number') {
            this.facing = source.x >= this.sprite.x ? 1 : -1;
        }
        // Уменьшаем здоровье врага на величину урона
        this.hp -= damage;
        // Мерцание красным при получении урона
        this.sprite.setTint(0xffaaaa);
        // Снимаем мерцание через короткое время
        this.scene.time.delayedCall(100, () => {
            if (!this.isDead) {
                this.sprite.clearTint();
            }
        });
        // Если здоровье упало до нуля или ниже, враг умирает
        if (this.hp <= 0) {
            this.die();
        }
    }

    // Вызывается при смерти врага
    die() {
        if (this.isDead) {
            return;
        }

        this.isDead = true;
        // При смерти враг переходит в состояние DEAD, останавливает движение и отключает физику
        this.state = ENEMY_STATES.DEAD;
        this.sprite.body.setVelocity(0, 0);
        this.sprite.body.enable = false;
        this.sprite.setTint(0x555555);
        this.updateAnimation();
    }

    updateAnimation() {
        this.sprite.setFlipX(this.facing < 0);

        // Выбираем анимацию в зависимости от текущего состояния врага
        const animationKey = this.getAnimationKeyForState();
        if (!animationKey || !this.scene.anims.exists(animationKey)) {
            return;
        }
        // Если текущая анимация уже играет, не перезапускаем её
        const currentAnim = this.sprite.anims.currentAnim;
        if (!currentAnim || currentAnim.key !== animationKey) {
            this.sprite.play(animationKey, true);
        }
    }

    /** @returns {number} */
    get x() {
        return this.sprite.x;
    }

    /** @returns {number} */
    get y() {
        return this.sprite.y;
    }

    // Логика патрулирования между patrolMinX и patrolMaxX
    updatePatrol(dt) {
        if (this.patrolMinX >= this.patrolMaxX) {
            return;
        }

        let nextX = this.sprite.x + this.moveSpeed * this.facing * dt;

        if (nextX <= this.patrolMinX) {
            nextX = this.patrolMinX;
            this.facing = 1;
        } else if (nextX >= this.patrolMaxX) {
            nextX = this.patrolMaxX;
            this.facing = -1;
        }

        if (this.groundLine) {
            // Ограничивыем X врага в пределах линии поверхности, чтобы он не мог выйти за её границы
            nextX = this.groundLine.clampX(nextX);
        }

        this.sprite.x = nextX;
    }

    updateState() {
        // Если нет цели или цель мертва, враг возвращается в режим патруля
        if (!this.target || this.target.isDead) {
            this.state = ENEMY_STATES.PATROL;
            return;
        }

        const dx = this.target.x - this.sprite.x;
        const absX = Math.abs(dx);
        const absY = Math.abs(this.target.y - this.sprite.y);
        // В режиме атаки враг продолжает атаковать, пока цель не выйдет за пределы attackRange + buffer
        const loseSightRange = this.visionRange + this.visionExitBuffer;
        const leaveAttackRange = this.attackRange + this.attackExitBuffer;
        if (this.state === ENEMY_STATES.ATTACK) {
            if (absY <= this.targetYTolerance && absX <= leaveAttackRange) {
                this.facing = dx >= 0 ? 1 : -1;
                return;
            }
        }

        if (this.state === ENEMY_STATES.ALERT) {
            if (absY <= this.targetYTolerance && absX <= loseSightRange) {
                this.facing = dx >= 0 ? 1 : -1;
                if (absX <= this.attackRange) {
                    this.state = ENEMY_STATES.ATTACK;
                }
                return;
            }
        }
        // Если цель находится выше допустимого по Y или дальше, чем радиус обнаружения, враг возвращается в режим патруля
        if (absY > this.targetYTolerance || absX > this.visionRange) {
            this.state = ENEMY_STATES.PATROL;
            return;
        }

        this.facing = dx >= 0 ? 1 : -1;
        // Если цель находится в пределах радиуса атаки, враг переходит в режим атаки, иначе — в режим тревоги
        if (absX <= this.attackRange) {
            this.state = ENEMY_STATES.ATTACK;
            return;
        }

        this.state = ENEMY_STATES.ALERT;
    }

    faceTarget() {
        if (!this.target) {
            return;
        }
        // Враг смотрит в сторону цели, но не двигается
        this.facing = this.target.x >= this.sprite.x ? 1 : -1;
    }

    // Враг пытается атаковать, если цель в пределах радиуса атаки и атака не на перезарядке
    tryAttack() {
        if (this.attackCooldown > 0 || !this.scene.enemyBullets) {
            return;
        }

        const bullet = this.scene.enemyBullets.get();
        if (!bullet) {
            return;
        }

        const muzzleX = this.sprite.x + this.facing * 18;
        const muzzleY = this.sprite.y - 18;
        const velocityX = this.facing * this.bulletSpeed;
        // Запускаем пулю в нужном направлении с параметрами, определёнными в конфигурации врага
        bullet.fire(muzzleX, muzzleY, velocityX, {
            owner: 'enemy',
            damage: this.bulletDamage,
            maxDistance: this.bulletRange,
        });
        this.attackCooldown = this.attackInterval;
    }

    // Выравнивает врага по линии поверхности
    alignToGround() {
        if (!this.groundLine) {
            return;
        }

        this.groundY = this.groundLine.getGroundY(this.sprite.x);
        this.sprite.y = this.groundY;
    }

    getAnimationKeyForState() {
        switch (this.state) {
            case ENEMY_STATES.IDLE:
                return this.animationKeys.idle;
            case ENEMY_STATES.PATROL:
                return this.animationKeys.patrol;
            case ENEMY_STATES.ALERT:
                return this.animationKeys.alert;
            case ENEMY_STATES.ATTACK:
                return this.animationKeys.attack;
            case ENEMY_STATES.DEAD:
                return this.animationKeys.dead;
            default:
                return null;
        }
    }
}

Enemy.STATES = ENEMY_STATES;
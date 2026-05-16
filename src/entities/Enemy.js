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
        this.worldX = x;
        // Ссылка на систему линии поверхности для получения Y-позиции врага в зависимости от X-позиции
        /** @type {import('../systems/GroundLine.js').GroundLine|null} */
        this.groundLine = null;
        // Цель для преследования (обычно игрок)
        this.target = options.target ?? null;
        // Направление, в котором смотрит враг: 1 = вправо, -1 = влево
        this.facing = options.facing === -1 ? -1 : 1;
        // Текущее состояние врага (idle, patrol, alert, attack, dead)
        this.state = options.state ?? ENEMY_STATES.PATROL;
        this.stateElapsed = 0;
        this.attackAnimTimer = 0;
        this.patrolWaitTimer = 0;
        this.patrolWaitDuration = options.patrolWaitDuration ?? ENEMY.PATROL_WAIT_DURATION;
        this.debugEnabled = false;
        this.debugId = null;
        this.debugText = null;
        this.debugStateChanges = 0;
        this.debugAnimationChanges = 0;
        this.lastAnimationKey = null;
        // Текущее здоровье врага
        this.hp = options.hp ?? ENEMY.MAX_HP;
        // Скорость движения врага (пикселей в секунду)
        this.moveSpeed = options.moveSpeed ?? ENEMY.MOVE_SPEED;
        // Флаг, указывающий, мёртв ли враг
        this.isDead = false;
        // Текущая Y-позиция врага, которая будет обновляться в зависимости от линии поверхности
        this.groundY = y;
        // Смещение между нижней границей кадра и точкой опоры ног.
        this.groundOffsetY = options.groundOffsetY ?? ENEMY.GROUND_OFFSET_Y;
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
        this.configurePhysicsBody();
    }

    /**
     * @param {import('../systems/GroundLine.js').GroundLine} groundLine
     */
    // Устанавливает систему линии поверхности для врага, чтобы он мог корректно позиционироваться по Y в зависимости от X
    setGroundLine(groundLine) {
        this.groundLine = groundLine;
        this.alignToGround();
        this.updateAnimation();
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
        if (this.attackAnimTimer > 0) {
            this.attackAnimTimer -= dt;
        }
        // Обновляем состояние врага в зависимости от положения цели
        this.updateState(dt);
        // Выполняем действия в зависимости от текущего состояния
        if (this.state === ENEMY_STATES.PATROL) {
            // В режиме патруля враг перемещается между patrolMinX и patrolMaxX
            this.updatePatrol(dt);
        } else if (this.state === ENEMY_STATES.ALERT) {
            this.updateChase(dt);
        } else if (this.state === ENEMY_STATES.ATTACK) {
            // В режиме атаки враг смотрит в сторону цели и пытается атаковать
            this.faceTarget();
            this.tryAttack();
        }
        // Выравниваем врага по линии поверхности
        this.alignToGround();
        // Обновляем анимацию в зависимости от состояния
        this.updateAnimation();
        this.updateDebugOverlay();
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
        this.sprite.setFlipX(this.facing > 0);

        // Выбираем анимацию в зависимости от текущего состояния врага
        const animationKey = this.getAnimationKeyForState();
        if (!animationKey || !this.scene.anims.exists(animationKey)) {
            return;
        }
        // Если текущая анимация уже играет, не перезапускаем её
        const currentAnim = this.sprite.anims.currentAnim;
        if (!currentAnim || currentAnim.key !== animationKey) {
            this.logAnimationChange(currentAnim ? currentAnim.key : null, animationKey);
            this.sprite.play(animationKey, true);
        }
    }

    /** @returns {number} */
    get x() {
        return this.worldX;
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

        if (this.patrolWaitTimer > 0) {
            this.patrolWaitTimer = Math.max(0, this.patrolWaitTimer - dt);
            return;
        }

        let nextX = this.worldX + this.moveSpeed * this.facing * dt;

        if (nextX <= this.patrolMinX) {
            nextX = this.patrolMinX;
            this.facing = 1;
            this.patrolWaitTimer = this.patrolWaitDuration;
        } else if (nextX >= this.patrolMaxX) {
            nextX = this.patrolMaxX;
            this.facing = -1;
            this.patrolWaitTimer = this.patrolWaitDuration;
        }

        if (this.groundLine) {
            // Ограничивыем X врага в пределах линии поверхности, чтобы он не мог выйти за её границы
            nextX = this.groundLine.clampX(nextX);
        }

        this.setWorldX(nextX);
    }

    updateChase(dt) {
        if (!this.target) {
            return;
        }

        this.facing = this.target.x >= this.worldX ? 1 : -1;
        let nextX = this.worldX + this.moveSpeed * this.facing * dt;

        if (this.groundLine) {
            nextX = this.groundLine.clampX(nextX);
        }

        this.setWorldX(nextX);
    }

    updateState(dt = 0) {
        this.stateElapsed += dt;

        // Если нет цели или цель мертва, враг возвращается в режим патруля
        if (!this.target || this.target.isDead) {
            this.setState(ENEMY_STATES.PATROL);
            return;
        }

        const dx = this.target.x - this.worldX;
        const absX = Math.abs(dx);
        const absY = Math.abs(this.target.y - this.sprite.y);
        const loseSightRange = this.visionRange + this.visionExitBuffer;
        const leaveAttackRange = this.attackRange + this.attackExitBuffer;
        const hasLineOfSight = absY <= this.targetYTolerance && absX <= loseSightRange;
        const isInAttackWindow = absY <= this.targetYTolerance && absX <= leaveAttackRange;

        if (!hasLineOfSight) {
            this.setState(ENEMY_STATES.PATROL);
            return;
        }

        this.facing = dx >= 0 ? 1 : -1;

        // После входа в атаку удерживаем её, пока цель не выйдет за расширенный радиус.
        if (this.state === ENEMY_STATES.ATTACK && isInAttackWindow) {
            return;
        }

        if (absX <= this.attackRange) {
            this.setState(ENEMY_STATES.ATTACK);
            return;
        }

        this.setState(ENEMY_STATES.ALERT);
    }

    setState(nextState) {
        if (this.state === nextState) {
            return;
        }

        const previousState = this.state;
        const minStateDuration = this.state === ENEMY_STATES.ATTACK ? 0.35 : 0.18;
        if (this.state !== ENEMY_STATES.DEAD && this.stateElapsed < minStateDuration) {
            return;
        }

        this.state = nextState;
        this.stateElapsed = 0;
        if (nextState !== ENEMY_STATES.PATROL) {
            this.patrolWaitTimer = 0;
        }
        this.debugStateChanges++;

        if (this.debugEnabled) {
            console.info('[Enemy debug] state', this.debugId, previousState, '->', nextState, this.getDebugSnapshot());
            this.scene.sendEnemyDebugLog?.('state-change');
        }
    }

    faceTarget() {
        if (!this.target) {
            return;
        }
        // Враг смотрит в сторону цели, но не двигается
        this.facing = this.target.x >= this.worldX ? 1 : -1;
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
        this.attackAnimTimer = 0.2;
        this.attackCooldown = this.attackInterval;
    }

    configurePhysicsBody() {
        if (!this.sprite.body) {
            return;
        }

        this.sprite.body.setAllowGravity(false);
        this.sprite.body.setVelocity(0, 0);
        this.sprite.body.setSize(26, 36, true);
        this.sprite.body.setImmovable(true);
        this.sprite.body.moves = false;
    }

    // Выравнивает врага по линии поверхности
    alignToGround() {
        if (!this.groundLine) {
            this.sprite.x = Math.round(this.worldX);
            return;
        }

        this.sprite.x = Math.round(this.worldX);
        this.groundY = this.groundLine.getGroundY(this.worldX);
        this.sprite.y = Math.round(this.groundY - this.groundOffsetY);
    }

    setWorldX(nextX) {
        this.worldX = nextX;
        this.sprite.x = Math.round(this.worldX);
    }

    getAnimationKeyForState() {
        if (this.attackAnimTimer > 0) {
            return this.animationKeys.attack;
        }

        switch (this.state) {
            case ENEMY_STATES.IDLE:
                return this.animationKeys.idle;
            case ENEMY_STATES.PATROL:
                if (this.patrolWaitTimer > 0) {
                    return this.animationKeys.idle;
                }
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

    setDebugEnabled(enabled, id = null) {
        this.debugEnabled = enabled;
        this.debugId = id ?? this.debugId;

        if (!enabled) {
            if (this.debugText) {
                this.debugText.destroy();
                this.debugText = null;
            }
            return;
        }

        if (!this.debugText) {
            this.debugText = this.scene.add.text(0, 0, '', {
                fontSize: '8px',
                color: '#ffff00',
                backgroundColor: '#000000',
                padding: { x: 2, y: 1 },
            }).setDepth(1000);
        }

        this.updateDebugOverlay();
    }

    updateDebugOverlay() {
        if (!this.debugEnabled || !this.debugText) {
            return;
        }

        const snapshot = this.getDebugSnapshot();
        this.debugText
            .setPosition(this.sprite.x - 32, this.sprite.y - 58)
            .setText([
                `#${snapshot.id} ${snapshot.state} ${snapshot.anim}`,
                `f:${snapshot.animFrame}/${snapshot.animFrames} tex:${snapshot.textureKey}:${snapshot.textureFrame}`,
                `x:${snapshot.worldX}->${snapshot.spriteX} y:${snapshot.spriteY} face:${snapshot.facing} flip:${snapshot.flipX}`,
                `chg s:${snapshot.stateChanges} a:${snapshot.animationChanges}`,
            ]);
    }

    getDebugSnapshot() {
        const currentAnim = this.sprite.anims.currentAnim;
        const currentFrame = this.sprite.anims.currentFrame;
        const textureFrame = this.sprite.frame;

        return {
            id: this.debugId,
            state: this.state,
            stateElapsed: Number(this.stateElapsed.toFixed(3)),
            anim: currentAnim ? currentAnim.key : 'none',
            animFrame: currentFrame ? currentFrame.index : null,
            animFrames: currentAnim ? currentAnim.frames.length : 0,
            textureKey: textureFrame && textureFrame.texture ? textureFrame.texture.key : this.sprite.texture.key,
            textureFrame: textureFrame ? textureFrame.name : null,
            worldX: Number(this.worldX.toFixed(3)),
            spriteX: this.sprite.x,
            spriteY: this.sprite.y,
            groundY: Number(this.groundY.toFixed(3)),
            facing: this.facing,
            flipX: this.sprite.flipX,
            alpha: this.sprite.alpha,
            visible: this.sprite.visible,
            active: this.sprite.active,
            bodyEnabled: this.sprite.body ? this.sprite.body.enable : null,
            attackCooldown: Number(this.attackCooldown.toFixed(3)),
            attackAnimTimer: Number(this.attackAnimTimer.toFixed(3)),
            patrolWaitTimer: Number(this.patrolWaitTimer.toFixed(3)),
            stateChanges: this.debugStateChanges,
            animationChanges: this.debugAnimationChanges,
        };
    }

    logAnimationChange(previousAnimation, nextAnimation) {
        if (this.lastAnimationKey === nextAnimation) {
            return;
        }

        this.debugAnimationChanges++;
        this.lastAnimationKey = nextAnimation;

        if (this.debugEnabled) {
            console.info('[Enemy debug] anim', this.debugId, previousAnimation, '->', nextAnimation, this.getDebugSnapshot());
            this.scene.sendEnemyDebugLog?.('animation-change');
        }
    }
}

Enemy.STATES = ENEMY_STATES;

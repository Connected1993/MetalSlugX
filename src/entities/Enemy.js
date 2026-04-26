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

        /** @type {import('../systems/GroundLine.js').GroundLine|null} */
        this.groundLine = null;

        this.target = options.target ?? null;
        this.facing = options.facing === -1 ? -1 : 1;
        this.state = options.state ?? ENEMY_STATES.PATROL;
        this.hp = options.hp ?? 1;
        this.moveSpeed = options.moveSpeed ?? ENEMY.MOVE_SPEED;
        this.isDead = false;
        this.groundY = y;

        const rawPatrolMinX = options.patrolMinX ?? x - 32;
        const rawPatrolMaxX = options.patrolMaxX ?? x + 32;
        this.patrolMinX = Math.min(rawPatrolMinX, rawPatrolMaxX);
        this.patrolMaxX = Math.max(rawPatrolMinX, rawPatrolMaxX);

        this.animationKeys = {
            idle: `${spriteKey}-idle`,
            patrol: `${spriteKey}-patrol`,
            alert: `${spriteKey}-alert`,
            attack: `${spriteKey}-attack`,
            dead: `${spriteKey}-dead`,
            ...options.animationKeys,
        };

        this.sprite = scene.physics.add.sprite(x, y, spriteKey)
            .setOrigin(ENEMY.ORIGIN_X, ENEMY.ORIGIN_Y)
            .setDepth(ENEMY.DEPTH);

        this.sprite.body.setAllowGravity(false);
    }

    /**
     * @param {import('../systems/GroundLine.js').GroundLine} groundLine
     */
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
        if (target !== undefined) {
            this.target = target;
        }

        if (this.isDead) {
            return;
        }

        const dt = delta / 1000;

        if (this.state === ENEMY_STATES.PATROL) {
            this.updatePatrol(dt);
        }

        this.alignToGround();
        this.updateAnimation();
    }

    /**
     * @param {number} damage
     */
    takeDamage(damage = 1) {
        if (this.isDead) {
            return;
        }

        this.hp -= damage;

        if (this.hp <= 0) {
            this.die();
        }
    }

    die() {
        if (this.isDead) {
            return;
        }

        this.isDead = true;
        this.state = ENEMY_STATES.DEAD;
        this.sprite.body.setVelocity(0, 0);
        this.sprite.body.enable = false;
        this.updateAnimation();
    }

    updateAnimation() {
        this.sprite.setFlipX(this.facing < 0);

        const animationKey = this.getAnimationKeyForState();
        if (!animationKey || !this.scene.anims.exists(animationKey)) {
            return;
        }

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
            nextX = this.groundLine.clampX(nextX);
        }

        this.sprite.x = nextX;
    }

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
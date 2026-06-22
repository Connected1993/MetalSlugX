import { ENEMY } from '../config/enemyConfig.js';
import { TEAMS, WEAPONS } from '../config/combatConfig.js';

export const ENEMY_STATES = {
    PATROL: 'patrol',
    PATROL_WAIT: 'patrol_wait',
    ALERT: 'alert',
    ATTACK: 'attack',
    DEAD: 'dead',
};

export class Enemy {
    constructor(scene, x, y, spriteKey, options = {}) {
        this.scene = scene;
        this.spriteKey = spriteKey;
        this.id = options.id ?? `${spriteKey}-${Math.round(x)}-${Math.round(y)}`;
        this.type = options.type ?? 'enemy';
        this.team = options.team ?? TEAMS.ENEMY;
        this.projectileSystem = options.projectileSystem ?? null;
        this.worldX = x;
        this.groundLine = null;
        this.ai = options.ai ?? null;
        this.target = options.target ?? null;
        this.targets = this.target ? [this.target] : [];

        this.facing = options.facing === -1 ? -1 : 1;
        this.state = options.state ?? ENEMY_STATES.PATROL;
        this.stateElapsed = 0;

        this.hp = options.hp ?? ENEMY.MAX_HP;
        this.moveSpeed = options.moveSpeed ?? ENEMY.MOVE_SPEED;
        this.isDead = false;
        this.groundY = y;
        this.groundOffsetY = options.groundOffsetY ?? ENEMY.GROUND_OFFSET_Y;

        this.visionRange = options.visionRange ?? ENEMY.VISION_RANGE;
        this.attackRange = options.attackRange ?? ENEMY.ATTACK_RANGE;
        this.attackExitBuffer = options.attackExitBuffer ?? ENEMY.ATTACK_EXIT_BUFFER;
        this.visionExitBuffer = options.visionExitBuffer ?? ENEMY.VISION_EXIT_BUFFER;
        this.targetYTolerance = options.targetYTolerance ?? ENEMY.TARGET_Y_TOLERANCE;

        this.attackCooldown = 0;
        this.attackInterval = options.attackCooldown ?? ENEMY.ATTACK_COOLDOWN;
        this.bulletSpeed = options.bulletSpeed ?? WEAPONS.SOLDIER_RIFLE.SPEED;
        this.bulletDamage = options.bulletDamage ?? WEAPONS.SOLDIER_RIFLE.DAMAGE;
        this.bulletRange = options.bulletRange ?? WEAPONS.SOLDIER_RIFLE.RANGE;

        const rawPatrolMinX = options.patrolMinX ?? x - 32;
        const rawPatrolMaxX = options.patrolMaxX ?? x + 32;
        this.patrolMinX = Math.min(rawPatrolMinX, rawPatrolMaxX);
        this.patrolMaxX = Math.max(rawPatrolMinX, rawPatrolMaxX);
        this.patrolWaitDuration = options.patrolWaitDuration ?? ENEMY.PATROL_WAIT_DURATION;
        this.patrolWaitRemaining = 0;

        this.animationKeys = {
            patrol: `${spriteKey}-patrol`,
            patrolWait: `${spriteKey}-idle`,
            alert: `${spriteKey}-alert`,
            attack: `${spriteKey}-attack`,
            dead: `${spriteKey}-dead`,
            ...options.animationKeys,
        };

        this.sprite = scene.physics.add.sprite(x, y, spriteKey)
            .setOrigin(ENEMY.ORIGIN_X, ENEMY.ORIGIN_Y)
            .setDepth(ENEMY.DEPTH);
        this.configurePhysicsBody();
    }

    setGroundLine(groundLine) {
        this.groundLine = groundLine;
        this.alignToGround();
        this.updateAnimation();
    }

    setAI(ai) {
        this.ai = ai;
    }

    setTarget(target) {
        this.target = target;
        this.targets = target ? [target] : [];
    }

    setTargets(targets) {
        this.targets = (targets ?? []).filter(Boolean);
        this.target = this.targets[0] ?? null;
    }

    update(delta, target) {
        if (target !== undefined) {
            if (Array.isArray(target)) {
                this.setTargets(target);
            } else {
                this.setTarget(target);
            }
        }

        if (this.isDead) {
            return;
        }

        const dt = delta / 1000;
        this.stateElapsed += dt;
        this.updateTimers(dt);
        this.ai?.update(dt);
        this.alignToGround();
        this.updateAnimation();
    }

    updateTimers(dt) {
        if (this.attackCooldown > 0) {
            this.attackCooldown = Math.max(0, this.attackCooldown - dt);
        }

        if (this.patrolWaitRemaining > 0) {
            this.patrolWaitRemaining = Math.max(0, this.patrolWaitRemaining - dt);
        }
    }

    setState(nextState) {
        if (this.state === nextState) {
            return false;
        }

        this.state = nextState;
        this.stateElapsed = 0;

        if (nextState !== ENEMY_STATES.PATROL_WAIT) {
            this.patrolWaitRemaining = 0;
        }

        return true;
    }

    startPatrolWait(nextFacing) {
        this.facing = nextFacing;
        this.patrolWaitRemaining = this.patrolWaitDuration;
        this.setState(ENEMY_STATES.PATROL_WAIT);
    }

    faceTarget(target = this.target) {
        if (!target) {
            return;
        }

        this.facing = target.x >= this.worldX ? 1 : -1;
    }

    moveBy(deltaX) {
        this.moveToX(this.worldX + deltaX);
    }

    moveToX(nextX) {
        const clampedX = this.groundLine ? this.groundLine.clampX(nextX) : nextX;
        this.setWorldX(clampedX);
    }

    tryAttack() {
        if (this.attackCooldown > 0 || !this.projectileSystem) {
            return;
        }

        const muzzleX = this.sprite.x + this.facing * 18;
        const muzzleY = this.sprite.y - 18;
        const velocityX = this.facing * this.bulletSpeed;
        this.projectileSystem.fire({
            x: muzzleX,
            y: muzzleY,
            velocityX,
            ownerId: this.id,
            team: this.team,
            damage: this.bulletDamage,
            maxDistance: this.bulletRange,
        });
        this.attackCooldown = this.attackInterval;
    }

    takeDamage(damage = 1, source = null) {
        if (this.isDead) {
            return;
        }

        if (source && typeof source.x === 'number') {
            this.facing = source.x >= this.sprite.x ? 1 : -1;
        }

        this.hp -= damage;
        this.sprite.setTint(0xffaaaa);
        this.scene.time.delayedCall(100, () => {
            if (!this.isDead) {
                this.sprite.clearTint();
            }
        });

        if (this.hp <= 0) {
            this.die();
        }
    }

    die() {
        if (this.isDead) {
            return;
        }

        this.isDead = true;
        this.setState(ENEMY_STATES.DEAD);
        this.sprite.setTint(0xaa0000);
        this.sprite.body.setVelocity(0,0);
        this.sprite.body.enable = false;
        
        // Случайно выбираем одну из двух анимаций смерти
        const deathAnims = ['soldier-death-1','soldier-death-2'];
        const randomDeathAnim = Phaser.Utils.Array.GetRandom(deathAnims);
        // Воспроизводим анимацию смерти
        this.sprite.play(randomDeathAnim);
        // После завершения анимации удаляем врага со сцены
        this.sprite.on('animationcomplete', () => {
            this.sprite.destroy();
        });
    }

    updateAnimation() {
        this.sprite.setFlipX(this.facing > 0);

        const animationKey = this.getAnimationKeyForState();
        if (!animationKey || !this.scene.anims.exists(animationKey)) {
            return;
        }

        const currentAnim = this.sprite.anims.currentAnim;
        if (!currentAnim || currentAnim.key !== animationKey) {
            this.sprite.play(animationKey, true);
        }
    }

    getAnimationKeyForState() {
        switch (this.state) {
            case ENEMY_STATES.PATROL:
                return this.animationKeys.patrol;
            case ENEMY_STATES.PATROL_WAIT:
                return this.animationKeys.patrolWait;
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

    get x() {
        return this.worldX;
    }

    get y() {
        return this.sprite.y;
    }
}

Enemy.STATES = ENEMY_STATES;

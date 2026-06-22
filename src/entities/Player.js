import { ANIMATIONS } from '../config/animations.js';
import { PLAYER, MUZZLE_OFFSETS } from '../config/playerConfig.js';
import { PLAYER_INPUT_DEFAULT } from '../config/inputConfig.js';
import { TEAMS, WEAPONS } from '../config/combatConfig.js';
import { DEBUG } from '../config/debugConfig.js';

export class Player {
    constructor(scene, x, y, spriteKey, options = {}) {
        this.scene = scene;
        this.id = options.id ?? 'player-1';
        this.type = options.type ?? 'player';
        this.team = options.team ?? TEAMS.PLAYER;
        this.projectileSystem = options.projectileSystem ?? null;
        this.frameText = null;
        this.groundLine = null;

        this.moveSpeed = PLAYER.MOVE_SPEED;
        this.facing = options.facing === -1 ? -1 : 1;
        this.hp = PLAYER.MAX_HP;
        this.isDead = false;
        this.damageCooldown = 0;

        this.isJumping = false;
        this.jumpVelocity = 0;
        this.groundY = y;
        this.jumpPhase = 'ground';

        this.ammo = PLAYER.MAX_AMMO;
        this.isReloading = false;
        this.shootCooldown = 0;
        this.isRunning = false;
        this.isMoving = false;
        this.isShooting = false;
        this.isDown = false;

        this.sprite = scene.physics.add.sprite(x, y, spriteKey)
            .setOrigin(PLAYER.ORIGIN_X, PLAYER.ORIGIN_Y);
        this.sprite.body.setAllowGravity(false);
        this.sprite.body.setSize(24, 36, true);
        this.sprite.setDepth(PLAYER.DEPTH);
        this.sprite.setFlipX(this.facing < 0);

        this.muzzleDebug = DEBUG.PLAYER_MUZZLE
            ? scene.add.rectangle(x, y, 3, 3, 0xff0000).setDepth(PLAYER.DEPTH + 1)
            : null;

        this.sprite.play(ANIMATIONS.PLAYER_IDLE.KEY);
    }

    setGroundLine(groundLine) {
        this.groundLine = groundLine;
        this.groundY = this.groundLine.getGroundY(this.sprite.x);
        this.sprite.y = this.groundY;
    }

    getMuzzlePosition() {
        const anim = this.sprite.anims.currentAnim;
        const key = anim ? anim.key : null;
        const offset = MUZZLE_OFFSETS[key] ?? { x: 0, y: -10 };
        const dirX = this.facing === 1 ? 1 : -1;

        return {
            x: this.sprite.x + offset.x * dirX,
            y: this.sprite.y + offset.y,
        };
    }

    fireBullet() {
        if (!this.projectileSystem) {
            return;
        }

        const weapon = WEAPONS.PLAYER_RIFLE;
        const velocity = this.facing * weapon.SPEED;
        const { x, y } = this.getMuzzlePosition();
        this.projectileSystem.fire({
            x,
            y,
            velocityX: velocity,
            ownerId: this.id,
            team: this.team,
            damage: weapon.DAMAGE,
            maxDistance: weapon.RANGE,
        });
    }

    update(delta, input = PLAYER_INPUT_DEFAULT) {
        if (this.isDead) {
            return;
        }

        const dt = delta / 1000;
        let dx = 0;
        const moveX = Math.max(-1, Math.min(1, input.moveX ?? 0));

        if (this.damageCooldown > 0) {
            this.damageCooldown -= dt;
        }

        this.isRunning = input.run;
        this.isMoving = false;
        this.isShooting = input.shoot;

        const currentSpeed = this.isRunning ? PLAYER.RUN_SPEED : PLAYER.MOVE_SPEED;

        if (this.shootCooldown > 0) {
            this.shootCooldown -= dt;
        }

        if (this.isReloading && input.jump) {
            return;
        }

        if (this.isShooting && this.shootCooldown <= 0 && this.ammo > 0) {
            this.shoot();
        }

        if (moveX < 0) {
            dx = -currentSpeed * dt;
            this.facing = -1;
            this.sprite.setFlipX(true);
            this.moving();
        } else if (moveX > 0) {
            dx = currentSpeed * dt;
            this.facing = 1;
            this.sprite.setFlipX(false);
            this.moving();
        }

        if (input.jump && !this.isJumping) {
            this.jump();
        }

        this.isDown = input.crouch && !this.isJumping;

        if (dx !== 0) {
            this.setWorldX(this.sprite.x + dx);
        }

        if (this.isJumping) {
            this.updateJump(dt);
        } else if (this.groundLine) {
            this.groundY = this.groundLine.getGroundY(this.sprite.x);
            this.sprite.y = this.groundY;
        }

        this.updateAnimation();
        this.updateDebugMarkers();
    }

    shoot() {
        this.ammo--;
        this.shootCooldown = PLAYER.SHOOT_COOLDOWN;

        if (this.ammo <= 0) {
            this.reload();
            return;
        }

        this.fireBullet();
    }

    reload() {
        this.isReloading = true;
        this.sprite.play(ANIMATIONS.PLAYER_RELOAD_SHOOT.KEY);
        this.sprite.once('animationcomplete', () => {
            this.isReloading = false;
            this.ammo = PLAYER.MAX_AMMO;
        });
    }

    moving() {
        this.isMoving = true;
    }

    takeDamage(damage = 1) {
        if (this.isDead || this.damageCooldown > 0) {
            return;
        }

        this.hp -= damage;
        this.damageCooldown = 0.35;
        this.sprite.setTint(0xff9999);
        this.scene.time.delayedCall(120, () => {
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
        this.isReloading = false;
        this.isShooting = false;
        this.isMoving = false;
        this.isRunning = false;
        this.isDown = false;
        this.isJumping = false;
        this.jumpVelocity = 0;
        this.jumpPhase = 'dead';
        this.sprite.clearTint();
        this.sprite.body.enable = false;
        this.muzzleDebug?.setVisible(false);

        const deathAnimationKey = Math.random() < 0.5
            ? ANIMATIONS.PLAYER_DEATH_1.KEY
            : ANIMATIONS.PLAYER_DEATH_2.KEY;

        if (this.scene.anims.exists(deathAnimationKey)) {
            this.sprite.play(deathAnimationKey);
        }
    }

    jump() {
        this.isJumping = true;
        this.jumpVelocity = -PLAYER.JUMP_FORCE;
        this.jumpPhase = 'rising';
        this.sprite.play(ANIMATIONS.PLAYER_JUMP.KEY);
    }

    updateJump(dt) {
        this.jumpVelocity += PLAYER.GRAVITY * dt;
        this.sprite.y += this.jumpVelocity * dt;

        if (this.jumpPhase === 'rising' && this.jumpVelocity > 0) {
            this.jumpPhase = 'falling';
        }

        if (this.sprite.y >= this.groundY) {
            this.sprite.y = this.groundY;
            this.isJumping = false;
            this.jumpVelocity = 0;
            this.jumpPhase = 'ground';

            if (this.isMoving) {
                const key = this.isRunning ? ANIMATIONS.PLAYER_RUN.KEY : ANIMATIONS.PLAYER_WALK.KEY;
                this.sprite.play(key, true);
            } else {
                this.sprite.play(ANIMATIONS.PLAYER_IDLE.KEY, true);
            }
        }
    }

    updateAnimation() {
        const currentAnim = this.sprite.anims.currentAnim;

        if (this.isReloading) {
            return;
        }

        if (this.isDown && this.isShooting && !this.isMoving) {
            this.playAnimationIfChanged(currentAnim, ANIMATIONS.PLAYER_DOWN_SHOOT.KEY);
            return;
        }

        if (!this.isMoving && this.isShooting) {
            this.playAnimationIfChanged(currentAnim, ANIMATIONS.PLAYER_IDLE_SHOOT.KEY);
            return;
        }

        if (this.isMoving && this.isShooting && !this.isRunning) {
            this.playAnimationIfChanged(currentAnim, ANIMATIONS.PLAYER_WALK_SHOOT.KEY);
            return;
        }

        if (this.isMoving && this.isShooting && this.isRunning) {
            this.playAnimationIfChanged(currentAnim, ANIMATIONS.PLAYER_RUN_SHOOT.KEY);
            return;
        }

        if (this.isJumping) {
            this.playAnimationIfChanged(currentAnim, ANIMATIONS.PLAYER_JUMP.KEY);
            return;
        }

        if (this.isMoving) {
            const key = this.isRunning ? ANIMATIONS.PLAYER_RUN.KEY : ANIMATIONS.PLAYER_WALK.KEY;
            this.playAnimationIfChanged(currentAnim, key);
            return;
        }

        if (this.isDown) {
            this.playAnimationIfChanged(currentAnim, ANIMATIONS.PLAYER_DOWN.KEY);
            return;
        }

        this.playAnimationIfChanged(currentAnim, ANIMATIONS.PLAYER_IDLE.KEY);
    }

    playAnimationIfChanged(currentAnim, animationKey) {
        if (!currentAnim || currentAnim.key !== animationKey) {
            this.sprite.play(animationKey, true);
        }
    }

    updateDebugMarkers() {
        if (!this.muzzleDebug) {
            return;
        }

        const muzzle = this.getMuzzlePosition();
        this.muzzleDebug.setPosition(muzzle.x, muzzle.y);
    }

    setWorldX(nextX) {
        const clampedX = this.groundLine ? this.groundLine.clampX(nextX) : nextX;
        this.sprite.x = clampedX;

        if (!this.groundLine) {
            return;
        }

        this.groundY = this.groundLine.getGroundY(clampedX);

        if (!this.isJumping) {
            this.sprite.y = this.groundY;
        }
    }

    get x() {
        return this.sprite.x;
    }

    get y() {
        return this.sprite.y;
    }
}

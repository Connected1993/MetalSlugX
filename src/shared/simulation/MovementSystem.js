import { MATH, PLAYER_IDLE } from '../../config/runtimeConfig.js';
import { ACTOR_STATES, ENTITY_KINDS } from '../domain/constants.js';

/** Обновляет движение, прыжки, поверхность и кооперативные ограничения живых актёров. */
export class MovementSystem {
    /** Перемещает актёров по намерениям и фиксированному временному шагу. */
    update(world, deltaMs) {
        const deltaSeconds = deltaMs / MATH.MILLISECONDS_PER_SECOND;
        world.actors.forEach(actor => {
            if (actor.dead) return;
            this.updateActor(world, actor, deltaSeconds, deltaMs);
        });
        this.constrainPlayers(world);
    }

    /** Обновляет горизонтальное движение, прыжок и базовое визуальное состояние актёра. */
    updateActor(world, actor, deltaSeconds, deltaMs) {
        const moveX = Math.max(-1, Math.min(1, actor.intent.moveX));
        const speed = actor.intent.run ? actor.stats.runSpeed : actor.stats.moveSpeed;

        if (actor.descent && !actor.descent.completed) {
            this.updateDescent(world, actor, deltaSeconds, deltaMs);
            return;
        }

        if (moveX !== 0) {
            actor.x = world.groundLine.clampX(actor.x + moveX * speed * deltaSeconds);
            actor.facing = moveX < 0 ? -1 : 1;
        }

        if (actor.kind === ENTITY_KINDS.PLAYER) {
            this.updatePlayerVerticalMovement(world, actor, deltaSeconds);
            this.updatePlayerState(actor, moveX, deltaMs);
            return;
        }

        actor.y = world.groundLine.getGroundY(actor.x);
    }

    /** Медленно опускает парашютиста, фиксирует касание земли и выдерживает анимацию приземления. */
    updateDescent(world, actor, deltaSeconds, deltaMs) {
        const groundY = world.groundLine.getGroundY(actor.x);
        if (!actor.descent.attached) {
            actor.y = groundY;
            actor.descent.landingRemainingMs = Math.max(
                0,
                actor.descent.landingRemainingMs - deltaMs,
            );
            actor.state = ACTOR_STATES.LANDING;
            if (actor.descent.landingRemainingMs > 0) return;

            actor.descent.completed = true;
            actor.state = ACTOR_STATES.PATROL_WAIT;
            return;
        }

        actor.y += actor.descent.speed * deltaSeconds;
        actor.state = actor.intent.shootPressed
            ? ACTOR_STATES.PARACHUTE_ATTACK
            : ACTOR_STATES.PARACHUTE;
        if (actor.y < groundY) return;

        actor.y = groundY;
        actor.velocityY = 0;
        actor.grounded = true;
        actor.descent.attached = false;
        actor.descent.landingRemainingMs = actor.descent.landingDurationMs;
        actor.intent.moveX = 0;
        actor.intent.shootPressed = false;
        actor.state = ACTOR_STATES.LANDING;
    }

    /** Запускает прыжок и возвращает игрока на интерполированную поверхность. */
    updatePlayerVerticalMovement(world, actor, deltaSeconds) {
        if (actor.intent.jumpPressed && actor.grounded) {
            actor.grounded = false;
            actor.velocityY = -actor.stats.jumpForce;
        }

        if (actor.grounded) {
            actor.y = world.groundLine.getGroundY(actor.x);
            return;
        }

        actor.velocityY += actor.stats.gravity * deltaSeconds;
        actor.y += actor.velocityY * deltaSeconds;
        const groundY = world.groundLine.getGroundY(actor.x);
        if (actor.y < groundY) return;

        actor.y = groundY;
        actor.velocityY = 0;
        actor.grounded = true;
    }

    /** Выбирает базовое состояние игрока до применения оружия и перезарядки. */
    updatePlayerState(actor, moveX, deltaMs) {
        if (!actor.grounded) {
            this.resetIdle(actor);
            actor.state = ACTOR_STATES.JUMP;
            return;
        }
        if (actor.intent.crouch) {
            this.resetIdle(actor);
            actor.state = ACTOR_STATES.CROUCH;
            return;
        }
        if (moveX === 0) {
            this.updateIdleState(actor, deltaMs);
            return;
        }
        this.resetIdle(actor);
        actor.state = actor.intent.run ? ACTOR_STATES.RUN : ACTOR_STATES.WALK;
    }

    /** Переключает покачивание и питьё воды после непрерывного бездействия игрока. */
    updateIdleState(actor, deltaMs) {
        const weaponActive = actor.intent.shootPressed
            || actor.intent.reloadPressed
            || actor.weapon.shootStateRemainingMs > 0
            || actor.weapon.reloadRemainingMs > 0;
        if (weaponActive) {
            this.resetIdle(actor);
            actor.state = ACTOR_STATES.IDLE;
            return;
        }

        const cycleDurationMs = PLAYER_IDLE.DRINK_DELAY_MS + PLAYER_IDLE.DRINK_DURATION_MS;
        actor.idleElapsedMs = (actor.idleElapsedMs + deltaMs) % cycleDurationMs;
        actor.state = actor.idleElapsedMs >= PLAYER_IDLE.DRINK_DELAY_MS
            ? ACTOR_STATES.IDLE_DRINK
            : ACTOR_STATES.IDLE;
    }

    /** Сбрасывает косметический цикл бездействия при любом действии игрока. */
    resetIdle(actor) {
        actor.idleElapsedMs = 0;
    }

    /** Ограничивает максимальное расстояние между живыми игроками правилами уровня. */
    constrainPlayers(world) {
        const players = world.getActors(ENTITY_KINDS.PLAYER).filter(player => !player.dead);
        if (players.length < world.minimumGroupSize) return;

        const positions = players.map(player => player.x);
        const minX = Math.min(...positions);
        const maxX = Math.max(...positions);
        const maximumDistance = world.level.rules.maxPlayerDistance;
        if (maxX - minX <= maximumDistance) return;

        const centerX = (minX + maxX) * MATH.HALF;
        const halfDistance = maximumDistance * MATH.HALF;
        players.forEach(player => {
            player.x = world.groundLine.clampX(Math.max(centerX - halfDistance, Math.min(centerX + halfDistance, player.x)));
        });
    }
}

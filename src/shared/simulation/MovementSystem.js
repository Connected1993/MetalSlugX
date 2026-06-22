import { MATH } from '../../config/runtimeConfig.js';
import { ACTOR_STATES, ENTITY_KINDS } from '../domain/constants.js';

/** Обновляет движение, прыжки, поверхность и кооперативные ограничения живых актёров. */
export class MovementSystem {
    /** Перемещает актёров по намерениям и фиксированному временному шагу. */
    update(world, deltaMs) {
        const deltaSeconds = deltaMs / MATH.MILLISECONDS_PER_SECOND;
        world.actors.forEach(actor => {
            if (actor.dead) return;
            this.updateActor(world, actor, deltaSeconds);
        });
        this.constrainPlayers(world);
    }

    /** Обновляет горизонтальное движение, прыжок и базовое визуальное состояние актёра. */
    updateActor(world, actor, deltaSeconds) {
        const moveX = Math.max(-1, Math.min(1, actor.intent.moveX));
        const speed = actor.intent.run ? actor.stats.runSpeed : actor.stats.moveSpeed;

        if (moveX !== 0) {
            actor.x = world.groundLine.clampX(actor.x + moveX * speed * deltaSeconds);
            actor.facing = moveX < 0 ? -1 : 1;
        }

        if (actor.kind === ENTITY_KINDS.PLAYER) {
            this.updatePlayerVerticalMovement(world, actor, deltaSeconds);
            this.updatePlayerState(actor, moveX);
            return;
        }

        actor.y = world.groundLine.getGroundY(actor.x);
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
    updatePlayerState(actor, moveX) {
        if (!actor.grounded) {
            actor.state = ACTOR_STATES.JUMP;
            return;
        }
        if (actor.intent.crouch) {
            actor.state = ACTOR_STATES.CROUCH;
            return;
        }
        if (moveX === 0) {
            actor.state = ACTOR_STATES.IDLE;
            return;
        }
        actor.state = actor.intent.run ? ACTOR_STATES.RUN : ACTOR_STATES.WALK;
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

import { ACTOR_STATES, ENTITY_KINDS, WORLD_EVENT_TYPES, WORLD_STATES } from '../domain/constants.js';

/** Завершает жизненный цикл сущностей и фиксирует смерть либо поражение игроков. */
export class LifecycleSystem {
    /** Уменьшает временные защитные таймеры перед расчётом нового тика. */
    updateTimers(world, deltaMs) {
        world.actors.forEach(actor => {
            actor.damageCooldownMs = Math.max(0, actor.damageCooldownMs - deltaMs);
            actor.hitFlashRemainingMs = Math.max(0, actor.hitFlashRemainingMs - deltaMs);
        });
    }

    /** Обрабатывает новые смерти, удаляет снаряды и проверяет поражение команды игроков. */
    finalize(world) {
        world.actors.forEach(actor => {
            if (!actor.dead && actor.hp <= 0) this.killActor(world, actor);
        });
        world.projectiles.forEach(projectile => {
            if (projectile.dead) world.projectiles.delete(projectile.id);
        });

        const players = world.getActors(ENTITY_KINDS.PLAYER);
        if (players.some(player => player.dead)) {
            world.status = WORLD_STATES.FINISHED;
            world.events.push({ type: WORLD_EVENT_TYPES.GAME_FINISHED, reason: 'players_defeated' });
        }
    }

    /** Переводит актёра в смерть и выбирает воспроизводимый визуальный вариант. */
    killActor(world, actor) {
        const definition = world.registry.getActor(actor.archetypeId);
        actor.dead = true;
        actor.state = ACTOR_STATES.DEAD;
        actor.velocityY = 0;
        actor.intent.moveX = 0;
        actor.intent.shootPressed = false;
        actor.deathVariant = world.random.index(definition.deathVariants);
        world.events.push({
            type: WORLD_EVENT_TYPES.ACTOR_DIED,
            actorId: actor.id,
            variant: actor.deathVariant,
        });
    }
}

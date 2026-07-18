import { MATH } from '../../config/runtimeConfig.js';
import { WORLD_EVENT_TYPES } from '../domain/constants.js';

/** Определяет попадания снарядов и применяет авторитетный урон подходящим целям. */
export class CombatSystem {
    /** Проверяет активные снаряды против живых актёров противоположной команды. */
    update(world) {
        world.projectiles.forEach(projectile => {
            if (projectile.dead) return;
            const target = [...world.actors.values()].find(actor => this.canHit(projectile, actor) && this.overlaps(projectile, actor));
            if (!target) return;
            this.applyHit(world, projectile, target);
        });
    }

    /** Проверяет команду, владельца, смерть и временную неуязвимость цели. */
    canHit(projectile, actor) {
        return !actor.dead
            && actor.id !== projectile.ownerId
            && actor.team !== projectile.team
            && actor.damageCooldownMs <= 0;
    }

    /** Проверяет пересечение прямоугольных коллайдеров с нижней опорой актёра. */
    overlaps(projectile, actor) {
        const projectileLeft = projectile.x - projectile.collider.width * MATH.HALF;
        const projectileRight = projectile.x + projectile.collider.width * MATH.HALF;
        const projectileTop = projectile.y - projectile.collider.height * MATH.HALF;
        const projectileBottom = projectile.y + projectile.collider.height * MATH.HALF;
        const actorLeft = actor.x - actor.collider.width * MATH.HALF;
        const actorRight = actor.x + actor.collider.width * MATH.HALF;
        const actorTop = actor.y - actor.collider.height;
        const actorBottom = actor.y;
        return projectileRight >= actorLeft
            && projectileLeft <= actorRight
            && projectileBottom >= actorTop
            && projectileTop <= actorBottom;
    }

    /** Снижает здоровье цели, включает неуязвимость и завершает попавший снаряд. */
    applyHit(world, projectile, actor) {
        actor.hp = Math.max(0, actor.hp - projectile.damage);
        actor.damageCooldownMs = actor.stats.damageCooldownMs;
        actor.hitFlashRemainingMs = actor.stats.hitFlashMs;
        projectile.dead = true;
        world.events.push({
            type: WORLD_EVENT_TYPES.ACTOR_HIT,
            actorId: actor.id,
            sourceId: projectile.ownerId,
            damage: projectile.damage,
        });
    }
}

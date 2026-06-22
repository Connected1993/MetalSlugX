import { ENTITY_KINDS, WORLD_EVENT_TYPES, WORLD_STATES } from '../domain/constants.js';

/** Завершает очищенный уровень и загружает следующий зарегистрированный уровень. */
export class LevelProgressionSystem {
    /** Отслеживает живых врагов и применяет настроенную задержку завершения уровня. */
    update(world, deltaMs) {
        if (world.status === WORLD_STATES.FINISHED) return;
        const aliveEnemies = world.getActors(ENTITY_KINDS.ENEMY).filter(enemy => !enemy.dead);
        if (aliveEnemies.length > 0) {
            world.completionRemainingMs = null;
            return;
        }

        if (world.completionRemainingMs === null) {
            world.completionRemainingMs = world.level.rules.completionDelayMs;
        }
        world.completionRemainingMs = Math.max(0, world.completionRemainingMs - deltaMs);
        if (world.completionRemainingMs > 0) return;

        if (world.level.nextLevelId) {
            world.loadLevel(world.level.nextLevelId);
            world.events.push({ type: WORLD_EVENT_TYPES.LEVEL_CHANGED, levelId: world.level.id });
            return;
        }

        world.status = WORLD_STATES.FINISHED;
        world.events.push({ type: WORLD_EVENT_TYPES.GAME_FINISHED, reason: 'level_completed' });
    }
}

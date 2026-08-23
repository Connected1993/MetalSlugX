import { ACTOR_STATES, ENTITY_KINDS } from '../domain/constants.js';

/** Выбирает цели врагов и формирует намерения движения и атаки. */
export class AISystem {
    /** Обновляет решения всех живых врагов по ближайшим доступным игрокам. */
    update(world, deltaMs) {
        const players = world.getActors(ENTITY_KINDS.PLAYER).filter(player => !player.dead);
        world.getActors(ENTITY_KINDS.ENEMY).forEach(enemy => {
            if (enemy.dead || !enemy.ai) return;
            this.updateEnemy(world, enemy, players, deltaMs);
        });
    }

    /** Выбирает атаку, преследование или патруль для конкретного врага. */
    updateEnemy(world, enemy, players, deltaMs) {
        const profile = world.registry.getAI(enemy.ai.definitionId);
        if (enemy.descent && !enemy.descent.completed) {
            this.updateDescendingEnemy(enemy, players, profile);
            return;
        }
        const target = this.findNearestVisibleTarget(enemy, players, profile);

        if (!target) {
            this.updatePatrol(enemy, profile, deltaMs);
            return;
        }

        const distanceX = target.x - enemy.x;
        const absoluteX = Math.abs(distanceX);
        const attackLimit = enemy.ai.engaged
            ? profile.attackRange + profile.attackExitBuffer
            : profile.attackRange;

        enemy.ai.targetId = target.id;
        enemy.ai.engaged = true;
        enemy.facing = distanceX < 0 ? -1 : 1;
        enemy.intent.crouch = false;
        enemy.intent.run = false;

        if (absoluteX <= attackLimit) {
            enemy.intent.moveX = 0;
            enemy.intent.shootPressed = true;
            enemy.state = ACTOR_STATES.ATTACK;
            return;
        }

        enemy.intent.moveX = enemy.facing;
        enemy.intent.run = Boolean(profile.runWhenAlert);
        enemy.intent.shootPressed = false;
        enemy.state = ACTOR_STATES.ALERT;
    }

    /** Удерживает парашютиста в воздухе, выбирает цель и разрешает огонь во время спуска. */
    updateDescendingEnemy(enemy, players, profile) {
        enemy.intent.moveX = 0;
        enemy.intent.run = false;
        enemy.intent.crouch = false;

        if (!enemy.descent.attached) {
            enemy.intent.shootPressed = false;
            enemy.state = ACTOR_STATES.LANDING;
            return;
        }

        const target = this.findNearestVisibleTarget(enemy, players, profile);
        if (!target) {
            enemy.ai.targetId = null;
            enemy.ai.engaged = false;
            enemy.intent.shootPressed = false;
            enemy.state = ACTOR_STATES.PARACHUTE;
            return;
        }

        const distanceX = target.x - enemy.x;
        const attackRange = profile.airAttackRange ?? profile.attackRange;
        enemy.ai.targetId = target.id;
        enemy.ai.engaged = true;
        enemy.facing = distanceX < 0 ? -1 : 1;
        enemy.intent.shootPressed = Math.abs(distanceX) <= attackRange;
        enemy.state = enemy.weapon.shootStateRemainingMs > 0
            ? ACTOR_STATES.PARACHUTE_ATTACK
            : ACTOR_STATES.PARACHUTE;
    }

    /** Возвращает ближайшего живого игрока внутри видимости и вертикального допуска. */
    findNearestVisibleTarget(enemy, players, profile) {
        const visionLimit = enemy.ai.engaged
            ? profile.visionRange + profile.visionExitBuffer
            : profile.visionRange;
        return players
            .map(player => ({
                player,
                distanceX: Math.abs(player.x - enemy.x),
                distanceY: Math.abs(player.y - enemy.y),
            }))
            .filter(candidate => candidate.distanceX <= visionLimit && candidate.distanceY <= profile.targetYTolerance)
            .sort((left, right) => left.distanceX - right.distanceX)[0]?.player ?? null;
    }

    /** Перемещает врага по маршруту и выдерживает паузу на границах патруля. */
    updatePatrol(enemy, profile, deltaMs) {
        enemy.ai.targetId = null;
        enemy.ai.engaged = false;
        enemy.intent.shootPressed = false;

        if (enemy.ai.patrolMinX >= enemy.ai.patrolMaxX) {
            enemy.x = enemy.ai.patrolMinX;
            enemy.intent.moveX = 0;
            enemy.state = ACTOR_STATES.PATROL_WAIT;
            return;
        }

        if (enemy.ai.waitRemainingMs > 0) {
            enemy.ai.waitRemainingMs = Math.max(0, enemy.ai.waitRemainingMs - deltaMs);
            enemy.intent.moveX = 0;
            enemy.state = ACTOR_STATES.PATROL_WAIT;
            return;
        }

        if (enemy.x <= enemy.ai.patrolMinX) {
            enemy.x = enemy.ai.patrolMinX;
            enemy.facing = 1;
        }
        if (enemy.x >= enemy.ai.patrolMaxX) {
            enemy.x = enemy.ai.patrolMaxX;
            enemy.facing = -1;
        }

        const reachedBoundary = enemy.x <= enemy.ai.patrolMinX || enemy.x >= enemy.ai.patrolMaxX;
        if (reachedBoundary && enemy.state === ACTOR_STATES.PATROL) {
            enemy.ai.waitRemainingMs = profile.patrolWaitMs;
            enemy.intent.moveX = 0;
            enemy.state = ACTOR_STATES.PATROL_WAIT;
            return;
        }

        enemy.intent.moveX = enemy.facing;
        enemy.state = ACTOR_STATES.PATROL;
    }
}

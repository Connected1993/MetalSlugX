import { ACTOR_STATES, WORLD_EVENT_TYPES } from '../domain/constants.js';

/** Управляет боезапасом, задержками, перезарядкой и созданием снарядов. */
export class WeaponSystem {
    /** Обновляет оружие всех живых актёров и обрабатывает намерение стрельбы. */
    update(world, deltaMs) {
        world.actors.forEach(actor => {
            if (actor.dead) return;
            this.updateActorWeapon(world, actor, deltaMs);
        });
    }

    /** Обрабатывает таймеры, перезарядку и возможный выстрел конкретного актёра. */
    updateActorWeapon(world, actor, deltaMs) {
        const weapon = world.registry.getWeapon(actor.weapon.definitionId);
        actor.weapon.cooldownMs = Math.max(0, actor.weapon.cooldownMs - deltaMs);
        actor.weapon.shootStateRemainingMs = Math.max(0, actor.weapon.shootStateRemainingMs - deltaMs);

        if (actor.weapon.reloadRemainingMs > 0) {
            actor.weapon.reloadRemainingMs = Math.max(0, actor.weapon.reloadRemainingMs - deltaMs);
            actor.state = ACTOR_STATES.RELOAD;
            if (actor.weapon.reloadRemainingMs === 0) actor.weapon.ammo = weapon.magazineSize;
            return;
        }

        if (actor.intent.reloadPressed || actor.weapon.ammo <= 0) {
            this.startReload(actor, weapon);
            return;
        }
        
        // Если актёр пытается стрелять и оружие готово, создаём снаряд и применяем состояние стрельбы.
        if (actor.intent.shootPressed && actor.weapon.cooldownMs <= 0) {
            this.fire(world, actor, weapon);
            return;
        }
        // Если актёр всё ещё в состоянии стрельбы, продолжаем применять соответствующее состояние.
        if (actor.weapon.shootStateRemainingMs > 0) this.applyShootingState(actor);
    }

    /** Запускает перезарядку неполного магазина и устанавливает соответствующее состояние. */
    startReload(actor, weapon) {
        if (actor.weapon.ammo >= weapon.magazineSize) return;
        actor.weapon.reloadRemainingMs = weapon.reloadMs;
        actor.weapon.shootStateRemainingMs = 0;
        actor.state = ACTOR_STATES.RELOAD;
    }

    /** Создаёт авторитетный снаряд, расходует патрон и устанавливает задержку оружия. */
    fire(world, actor, weapon) {
        const mountX = actor.x + actor.weaponMount.x * actor.facing;
        const mountY = actor.y + actor.weaponMount.y;
        const projectile = world.spawnProjectile({
            projectileId: weapon.projectileId,
            owner: actor,
            weapon,
            x: mountX,
            y: mountY,
            velocityX: weapon.speed * actor.facing,
        });

        actor.weapon.ammo -= 1;
        actor.weapon.cooldownMs = weapon.cooldownMs;
        actor.weapon.shootStateRemainingMs = weapon.shootStateMs;
        this.applyShootingState(actor);
        world.events.push({
            type: WORLD_EVENT_TYPES.PROJECTILE_FIRED,
            actorId: actor.id,
            projectileId: projectile.id,
        });
    }

    /** Выбирает анимационное состояние стрельбы по движению и положению игрока. */
    applyShootingState(actor) {
        if (actor.descent && !actor.descent.completed) {
            actor.state = actor.descent.attached
                ? ACTOR_STATES.PARACHUTE_ATTACK
                : ACTOR_STATES.LANDING;
            return;
        }
        if (actor.ai) {
            actor.state = ACTOR_STATES.ATTACK;
            return;
        }
        if (actor.intent.crouch) {
            actor.state = ACTOR_STATES.CROUCH_SHOOT;
            return;
        }
        if (actor.state === ACTOR_STATES.RUN) {
            actor.state = ACTOR_STATES.RUN_SHOOT;
            return;
        }
        if (actor.state === ACTOR_STATES.WALK) {
            actor.state = ACTOR_STATES.WALK_SHOOT;
            return;
        }
        actor.state = ACTOR_STATES.SHOOT;
    }
}

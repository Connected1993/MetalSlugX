import { ACTOR_STATES, ENTITY_KINDS } from './constants.js';

/** Создаёт серверные сущности из зарегистрированных определений и spawn-данных уровня. */
export class EntityFactory {
    /** Сохраняет реестр определений для создания актёров и снарядов. */
    constructor(registry) {
        this.registry = registry;
    }

    /** Создаёт состояние актёра, объединяя definition и разрешённые spawn-переопределения. */
    createActor(spawn, groundLine) {
        const definition = this.registry.getActor(spawn.actorId);
        const stats = { ...definition.stats, ...(spawn.stats ?? {}) };
        const x = groundLine.clampX(spawn.x);
        const y = spawn.y ?? groundLine.getGroundY(x);
        const descent = this.createDescentState(definition.descent);
        return {
            id: spawn.id,
            kind: definition.kind,
            archetypeId: definition.id,
            visualProfileId: definition.visualProfileId,
            team: definition.team,
            x,
            y,
            velocityY: 0,
            facing: spawn.facing < 0 ? -1 : 1,
            hp: stats.maxHp,
            maxHp: stats.maxHp,
            stats,
            collider: { ...definition.collider },
            weaponMount: { ...definition.weaponMount },
            state: definition.initialState,
            idleElapsedMs: 0,
            dead: false,
            grounded: !descent,
            damageCooldownMs: 0,
            hitFlashRemainingMs: 0,
            deathVariant: 0,
            intent: this.createIntent(),
            weapon: this.createWeaponState(definition.weaponId),
            ai: this.createAIState(definition.aiProfileId, spawn),
            descent,
        };
    }

    /** Создаёт состояние снаряда из оружия, владельца и зарегистрированного типа. */
    createProjectile({ id, projectileId, owner, weapon, x, y, velocityX }) {
        const definition = this.registry.getProjectile(projectileId);
        return {
            id,
            kind: ENTITY_KINDS.PROJECTILE,
            archetypeId: definition.id,
            visualProfileId: definition.visualProfileId,
            ownerId: owner.id,
            team: owner.team,
            x,
            y,
            velocityX,
            facing: velocityX < 0 ? -1 : 1,
            damage: weapon.damage,
            remainingRange: weapon.range,
            collider: { ...definition.collider },
            dead: false,
        };
    }

    /** Создаёт нейтральное намерение, изменяемое вводом игрока или AI. */
    createIntent() {
        return {
            moveX: 0,
            jumpPressed: false,
            crouch: false,
            run: false,
            shootPressed: false,
            reloadPressed: false,
        };
    }

    /** Создаёт боевое состояние оружия с полным магазином. */
    createWeaponState(weaponId) {
        const definition = this.registry.getWeapon(weaponId);
        return {
            definitionId: weaponId,
            ammo: definition.magazineSize,
            cooldownMs: 0,
            shootStateRemainingMs: 0,
            reloadRemainingMs: 0,
        };
    }

    /** Создаёт состояние AI и маршрут патруля из spawn-данных. */
    createAIState(aiProfileId, spawn) {
        if (!aiProfileId) return null;
        return {
            definitionId: aiProfileId,
            targetId: null,
            patrolMinX: spawn.patrolMinX ?? spawn.x,
            patrolMaxX: spawn.patrolMaxX ?? spawn.x,
            waitRemainingMs: 0,
            engaged: false,
            state: ACTOR_STATES.PATROL,
        };
    }

    /** Создаёт фазу управляемого спуска для актёров, появляющихся над землёй. */
    createDescentState(definition) {
        if (!definition) return null;
        return {
            speed: definition.speed,
            landingDurationMs: definition.landingDurationMs,
            landingRemainingMs: 0,
            attached: true,
            completed: false,
        };
    }
}

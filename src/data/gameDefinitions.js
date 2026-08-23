import { ACTOR_STATES, ENTITY_KINDS, TEAMS } from '../shared/domain/constants.js';

export const ACTOR_DEFINITIONS = Object.freeze([
    Object.freeze({
        id: 'commando',
        kind: ENTITY_KINDS.PLAYER,
        team: TEAMS.PLAYER,
        visualProfileId: 'commando',
        weaponId: 'commando-rifle',
        collider: Object.freeze({ width: 24, height: 36 }),
        weaponMount: Object.freeze({ x: 18, y: -22 }),
        stats: Object.freeze({
            maxHp: 50,
            moveSpeed: 50,
            runSpeed: 375,
            jumpForce: 250,
            gravity: 600,
            damageCooldownMs: 350,
            hitFlashMs: 160,
        }),
        initialState: ACTOR_STATES.IDLE,
        deathVariants: 2,
    }),
    Object.freeze({
        id: 'commando-tarma',
        kind: ENTITY_KINDS.PLAYER,
        team: TEAMS.PLAYER,
        visualProfileId: 'commando-tarma',
        weaponId: 'commando-rifle',
        collider: Object.freeze({ width: 24, height: 36 }),
        weaponMount: Object.freeze({ x: 18, y: -22 }),
        stats: Object.freeze({
            maxHp: 5,
            moveSpeed: 50,
            runSpeed: 75,
            jumpForce: 250,
            gravity: 600,
            damageCooldownMs: 350,
            hitFlashMs: 160,
        }),
        initialState: ACTOR_STATES.IDLE,
        deathVariants: 2,
    }),
    Object.freeze({
        id: 'soldier',
        kind: ENTITY_KINDS.ENEMY,
        team: TEAMS.ENEMY,
        visualProfileId: 'soldier',
        weaponId: 'soldier-rifle',
        aiProfileId: 'soldier-basic',
        collider: Object.freeze({ width: 26, height: 36 }),
        weaponMount: Object.freeze({ x: 18, y: -18 }),
        stats: Object.freeze({
            maxHp: 2,
            moveSpeed: 30,
            runSpeed: 30,
            jumpForce: 0,
            gravity: 0,
            damageCooldownMs: 0,
            hitFlashMs: 160,
        }),
        initialState: ACTOR_STATES.PATROL,
        deathVariants: 2,
    }),
    Object.freeze({
        id: 'soldier-fast',
        kind: ENTITY_KINDS.ENEMY,
        team: TEAMS.ENEMY,
        visualProfileId: 'soldier',
        weaponId: 'rapid-soldier-rifle',
        aiProfileId: 'soldier-basic',
        collider: Object.freeze({ width: 26, height: 36 }),
        weaponMount: Object.freeze({ x: 18, y: -15 }),
        stats: Object.freeze({
            maxHp: Math.random()*5 + 1,
            moveSpeed: 50,
            runSpeed: 75,
            jumpForce: 0,
            gravity: 0,
            damageCooldownMs: 0,
            // задержка между миганием при получении урона, чтобы игрок не мог убить их слишком быстро
            hitFlashMs: 500,
        }),
        initialState: ACTOR_STATES.PATROL,
        deathVariants: 2,
    }),
    Object.freeze({
        id: 'soldier-bazooka',
        kind: ENTITY_KINDS.ENEMY,
        team: TEAMS.ENEMY,
        visualProfileId: 'soldier-bazooka',
        weaponId: 'soldier-bazooka-launcher',
        aiProfileId: 'soldier-bazooka',
        collider: Object.freeze({ width: 30, height: 42 }),
        weaponMount: Object.freeze({ x: 22, y: -24 }),
        stats: Object.freeze({
            maxHp: 4,
            moveSpeed: 24,
            runSpeed: 54,
            jumpForce: 0,
            gravity: 0,
            damageCooldownMs: 0,
            hitFlashMs: 220,
        }),
        descent: Object.freeze({
            speed: 18,
            landingDurationMs: 1500,
        }),
        initialState: ACTOR_STATES.PARACHUTE,
        deathVariants: 2,
    }),
]);

export const WEAPON_DEFINITIONS = Object.freeze([
    Object.freeze({
        id: 'commando-rifle',
        projectileId: 'bullet',
        damage: 1,
        speed: 600,
        range: 900,
        cooldownMs: 500,
        shootStateMs: 180,
        magazineSize: 40,
        reloadMs: 1900,
    }),
    Object.freeze({
        id: 'soldier-rifle',
        projectileId: 'bullet',
        damage: 1,
        speed: 220,
        range: 420,
        cooldownMs: 1200,
        shootStateMs: 220,
        magazineSize: 12,
        reloadMs: 1800,
    }),
    Object.freeze({
        id: 'rapid-soldier-rifle',
        projectileId: 'bullet',
        // Урон
        damage: 1,
        // Скорость
        speed: 520,
        // Дальность стрельбы
        range: 1000,
        // Задержка между выстрелами
        cooldownMs: 600,
        // Время, которое игрок проводит в состоянии стрельбы
        shootStateMs: 220,
        // Размер магазина
        magazineSize: 2,
        // Время перезарядки
        reloadMs: 2000,
    }),
    Object.freeze({
        id: 'soldier-bazooka-launcher',
        projectileId: 'bullet',
        damage: 2,
        speed: 240,
        range: 460,
        cooldownMs: 1500,
        shootStateMs: 420,
        magazineSize: 99,
        reloadMs: 2200,
    }),
]);

export const PROJECTILE_DEFINITIONS = Object.freeze([
    Object.freeze({
        id: 'bullet',
        visualProfileId: 'bullet',
        collider: Object.freeze({ width: 28, height: 10 }),
    }),
]);

export const AI_DEFINITIONS = Object.freeze([
    Object.freeze({
        id: 'soldier-basic',
        visionRange: 260,
        visionExitBuffer: 60,
        attackRange: 170,
        attackExitBuffer: 26,
        targetYTolerance: 80,
        patrolWaitMs: 1200,
    }),
    Object.freeze({
        id: 'soldier-bazooka',
        visionRange: 500,
        visionExitBuffer: 80,
        attackRange: 190,
        airAttackRange: 420,
        attackExitBuffer: 30,
        targetYTolerance: 260,
        patrolWaitMs: 900,
        runWhenAlert: true,
    }),
]);

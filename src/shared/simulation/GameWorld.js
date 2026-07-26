import { MATH, NETWORK, SIMULATION } from '../../config/runtimeConfig.js';
import { EntityFactory } from '../domain/EntityFactory.js';
import { ENTITY_KINDS, WORLD_STATES } from '../domain/constants.js';
import { AISystem } from './AISystem.js';
import { CombatSystem } from './CombatSystem.js';
import { GroundLine } from './GroundLine.js';
import { InputSystem } from './InputSystem.js';
import { LevelProgressionSystem } from './LevelProgressionSystem.js';
import { LifecycleSystem } from './LifecycleSystem.js';
import { MovementSystem } from './MovementSystem.js';
import { ProjectileSystem } from './ProjectileSystem.js';
import { SeededRandom } from './SeededRandom.js';
import { WeaponSystem } from './WeaponSystem.js';
import { resolveCharacter } from '../../data/characters.js';


/** Выполняет независимую от Phaser авторитетную симуляцию зарегистрированного игрового мира. */
export class GameWorld {
    /** Создаёт системы, генератор случайности и загружает начальный уровень. */
    constructor({ registry, levelId, seed, activePlayerCount = NETWORK.MAX_PLAYERS_PER_ROOM }) {
        this.registry = registry;
        this.activePlayerCount = activePlayerCount;
        this.factory = new EntityFactory(registry);
        this.random = new SeededRandom(seed);
        this.actors = new Map();
        this.projectiles = new Map();
        this.events = [];
        this.frame = 0;
        this.status = WORLD_STATES.RUNNING;
        this.nextProjectileNumber = 1;
        this.completionRemainingMs = null;
        this.minimumGroupSize = activePlayerCount;
        this.inputSystem = new InputSystem();
        this.aiSystem = new AISystem();
        this.movementSystem = new MovementSystem();
        this.weaponSystem = new WeaponSystem();
        this.projectileSystem = new ProjectileSystem();
        this.combatSystem = new CombatSystem();
        this.lifecycleSystem = new LifecycleSystem();
        this.levelProgressionSystem = new LevelProgressionSystem();
        this.playerCharacters = new Map();
        this.loadLevel(levelId);
    }

    /** Назначает игроку допустимый визуальный профиль и сохраняет выбор для следующих уровней. */
    setPlayerCharacter(playerId, characterId) {
        const character = resolveCharacter(characterId);
        this.playerCharacters.set(playerId, character.id);
        const player = this.actors.get(playerId);
        if (player) {
            player.visualProfileId = character.visualProfileId;
        }
    }

    /** Загружает уровень, создаёт поверхность и порождает настроенных актёров. */
    loadLevel(levelId) {
        this.level = this.registry.getLevel(levelId);
        this.bounds = {
            minX: this.level.bounds.x,
            maxX: this.level.bounds.x + this.level.bounds.width,
            minY: this.level.bounds.y,
            maxY: this.level.bounds.y + this.level.bounds.height,
        };
        this.groundLine = new GroundLine(this.level.groundLine, this.bounds);
        this.actors.clear();
        this.projectiles.clear();
        this.completionRemainingMs = null;
        const playerSpawns = this.level.playerSpawns.slice(0, this.activePlayerCount);
        [...playerSpawns, ...this.level.enemySpawns].forEach(spawn => {
            const actor = this.factory.createActor(spawn, this.groundLine);
            const characterId = this.playerCharacters.get(actor.id);
            if (characterId) {
                actor.visualProfileId = resolveCharacter(characterId).visualProfileId;
            }
            this.actors.set(actor.id, actor);
        });
    }

    /** Выполняет один фиксированный тик всех игровых систем в установленном порядке. */
    step(deltaMs, inputs = new Map()) {
        if (this.status === WORLD_STATES.FINISHED) return;
        this.frame += 1;
        this.events = [];
        this.lifecycleSystem.updateTimers(this, deltaMs);
        this.inputSystem.update(this, inputs);
        this.aiSystem.update(this, deltaMs);
        this.movementSystem.update(this, deltaMs);
        this.weaponSystem.update(this, deltaMs);
        this.projectileSystem.update(this, deltaMs);
        this.combatSystem.update(this);
        this.lifecycleSystem.finalize(this);
        this.levelProgressionSystem.update(this, deltaMs);
    }

    /** Возвращает актёров указанного вида либо всех актёров мира. */
    getActors(kind = null) {
        const actors = [...this.actors.values()];
        return kind ? actors.filter(actor => actor.kind === kind) : actors;
    }

    /** Возвращает идентификаторы игроков в порядке spawn-точек текущего уровня. */
    getPlayerIds() {
        return this.level.playerSpawns.slice(0, this.activePlayerCount).map(spawn => spawn.id);
    }

    /** Вычисляет активную горизонтальную область снарядов вокруг живых игроков. */
    getProjectileActiveBounds() {
        const configuredWidth = this.level.rules.projectileActiveAreaWidth;
        const players = this.getActors(ENTITY_KINDS.PLAYER).filter(player => !player.dead);
        if (!configuredWidth || players.length === 0) return this.bounds;

        const positions = players.map(player => player.x);
        const centerX = (Math.min(...positions) + Math.max(...positions)) * MATH.HALF;
        const width = Math.min(configuredWidth, this.bounds.maxX - this.bounds.minX);
        const halfWidth = width * MATH.HALF;
        const unclampedMinX = centerX - halfWidth;
        const minX = Math.max(
            this.bounds.minX,
            Math.min(unclampedMinX, this.bounds.maxX - width),
        );
        return { minX, maxX: minX + width };
    }

    /** Создаёт снаряд с уникальным серверным идентификатором и сохраняет его в мире. */
    spawnProjectile(payload) {
        const id = `projectile-${this.nextProjectileNumber}`;
        this.nextProjectileNumber += 1;
        const projectile = this.factory.createProjectile({ id, ...payload });
        this.projectiles.set(projectile.id, projectile);
        return projectile;
    }

    /** Формирует сериализуемый снапшот состояния для сетевых клиентов. */
    createSnapshot(serverTime) {
        return {
            frame: this.frame,
            serverTime,
            levelId: this.level.id,
            status: this.status,
            entities: this.getActors().map(actor => this.snapshotActor(actor)),
            projectiles: [...this.projectiles.values()].map(projectile => this.snapshotProjectile(projectile)),
            events: this.events.map(event => ({ ...event })),
        };
    }

    /** Сериализует игровое и визуальное состояние одного актёра. */
    snapshotActor(actor) {
        return {
            id: actor.id,
            kind: actor.kind,
            archetypeId: actor.archetypeId,
            visualProfileId: actor.visualProfileId,
            team: actor.team,
            x: this.round(actor.x),
            y: this.round(actor.y),
            facing: actor.facing,
            hp: actor.hp,
            maxHp: actor.maxHp,
            state: actor.state,
            dead: actor.dead,
            hit: actor.hitFlashRemainingMs > 0,
            deathVariant: actor.deathVariant,
            weapon: {
                id: actor.weapon.definitionId,
                ammo: actor.weapon.ammo,
                reloading: actor.weapon.reloadRemainingMs > 0,
            },
        };
    }

    /** Сериализует положение и принадлежность активного снаряда. */
    snapshotProjectile(projectile) {
        return {
            id: projectile.id,
            kind: ENTITY_KINDS.PROJECTILE,
            archetypeId: projectile.archetypeId,
            visualProfileId: projectile.visualProfileId,
            ownerId: projectile.ownerId,
            team: projectile.team,
            x: this.round(projectile.x),
            y: this.round(projectile.y),
            facing: projectile.facing,
        };
    }

    /** Округляет сетевые координаты без изменения внутренней точности симуляции. */
    round(value) {
        return Number(value.toFixed(SIMULATION.SNAPSHOT_DECIMALS));
    }
}

/** Хранит проверенные определения игрового контента и разрешает ссылки между ними. */
export class DefinitionRegistry {
    /** Создаёт индексированные коллекции и проверяет целостность входных определений. */
    constructor({ actors, weapons, projectiles, aiProfiles, levels, visuals = [] }) {
        this.actors = this.createIndex('actors', actors);
        this.weapons = this.createIndex('weapons', weapons);
        this.projectiles = this.createIndex('projectiles', projectiles);
        this.aiProfiles = this.createIndex('aiProfiles', aiProfiles);
        this.levels = this.createIndex('levels', levels);
        this.visuals = this.createIndex('visuals', visuals);
        this.validateReferences();
    }

    /** Возвращает определение актёра по стабильному идентификатору. */
    getActor(id) {
        return this.getRequired(this.actors, 'actor', id);
    }

    /** Возвращает определение оружия по стабильному идентификатору. */
    getWeapon(id) {
        return this.getRequired(this.weapons, 'weapon', id);
    }

    /** Возвращает определение снаряда по стабильному идентификатору. */
    getProjectile(id) {
        return this.getRequired(this.projectiles, 'projectile', id);
    }

    /** Возвращает профиль искусственного интеллекта по идентификатору. */
    getAI(id) {
        return this.getRequired(this.aiProfiles, 'aiProfile', id);
    }

    /** Возвращает определение уровня по стабильному идентификатору. */
    getLevel(id) {
        return this.getRequired(this.levels, 'level', id);
    }

    /** Возвращает клиентский визуальный профиль по идентификатору. */
    getVisual(id) {
        return this.getRequired(this.visuals, 'visual', id);
    }

    /** Создаёт индекс определений и отклоняет отсутствующие либо повторяющиеся идентификаторы. */
    createIndex(collectionName, definitions = []) {
        const index = new Map();
        definitions.forEach(definition => {
            if (!definition?.id) {
                throw new Error(`Definition without id in ${collectionName}`);
            }
            if (index.has(definition.id)) {
                throw new Error(`Duplicate ${collectionName} definition: ${definition.id}`);
            }
            index.set(definition.id, definition);
        });
        return index;
    }

    /** Возвращает обязательное определение или сообщает точную ошибку конфигурации. */
    getRequired(index, kind, id) {
        const definition = index.get(id);
        if (!definition) {
            throw new Error(`Unknown ${kind} definition: ${id}`);
        }
        return definition;
    }

    /** Проверяет ссылки актёров, оружия, снарядов и уровней перед запуском матча. */
    validateReferences() {
        this.actors.forEach(actor => {
            this.getWeapon(actor.weaponId);
            if (actor.aiProfileId) this.getAI(actor.aiProfileId);
            if (this.visuals.size > 0) this.getVisual(actor.visualProfileId);
        });
        this.weapons.forEach(weapon => this.getProjectile(weapon.projectileId));
        this.projectiles.forEach(projectile => {
            if (this.visuals.size > 0) this.getVisual(projectile.visualProfileId);
        });
        this.levels.forEach(level => {
            level.playerSpawns.forEach(spawn => this.getActor(spawn.actorId));
            level.enemySpawns.forEach(spawn => this.getActor(spawn.actorId));
            if (level.nextLevelId) this.getLevel(level.nextLevelId);
        });
    }
}

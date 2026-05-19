import { TEAMS } from '../config/combatConfig.js';

export class CombatSystem {
    constructor(scene, { projectileSystem, players = [], enemies = [] }) {
        this.scene = scene;
        this.projectileSystem = projectileSystem;
        this.players = [];
        this.enemies = [];
        this.pendingProjectileHits = [];
        this.playerSprites = scene.physics.add.group({ allowGravity: false });
        this.enemySprites = scene.physics.add.group({ allowGravity: false });

        this.setPlayers(players);
        this.setEnemies(enemies);
    }

    setPlayers(players) {
        this.players = players ?? [];
        this.playerSprites.clear(false, false);
        this.players.forEach(player => {
            this.markActorSprite(player);
            this.playerSprites.add(player.sprite);
        });
    }

    setEnemies(enemies) {
        this.enemies = enemies ?? [];
        this.enemySprites.clear(false, false);
        this.enemies.forEach(enemy => {
            this.markActorSprite(enemy);
            this.enemySprites.add(enemy.sprite);
        });
    }

    registerCollisions() {
        const projectileGroup = this.projectileSystem.getGroup();
        this.scene.physics.add.overlap(projectileGroup, this.playerSprites, this.handleProjectileHitActor, null, this);
        this.scene.physics.add.overlap(projectileGroup, this.enemySprites, this.handleProjectileHitActor, null, this);
    }

    markActorSprite(actor) {
        actor.sprite.setData('actorRef', actor);
        actor.sprite.setData('type', actor.type);
        actor.sprite.setData('team', actor.team);
        actor.sprite.setData('entityId', actor.id);
    }

    handleProjectileHitActor(projectile, actorSprite) {
        this.pendingProjectileHits.push({ projectile, actorSprite });
    }

    update() {
        if (this.pendingProjectileHits.length === 0) {
            return;
        }

        const hits = this.pendingProjectileHits.splice(0);

        hits.forEach(hit => this.applyProjectileHit(hit.projectile, hit.actorSprite));
    }

    applyProjectileHit(projectile, actorSprite) {
        const actor = actorSprite.getData('actorRef');

        if (!actor || actor.isDead || !projectile.active || !this.canDamage(projectile, actor)) {
            return;
        }

        actor.takeDamage(projectile.damage, {
            id: projectile.ownerId,
            team: projectile.team,
            x: projectile.startX,
        });
        projectile.deactivate();
    }

    canDamage(projectile, actor) {
        if (!projectile.team || projectile.team === TEAMS.NEUTRAL) {
            return true;
        }

        return projectile.team !== actor.team;
    }
}

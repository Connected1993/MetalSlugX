import { Bullet } from '../entities/Bullet.js';
import { PROJECTILES, TEAMS } from '../config/combatConfig.js';

export class ProjectileSystem {
    constructor(scene, options = {}) {
        this.scene = scene;
        this.nextProjectileId = 1;
        this.group = scene.physics.add.group({
            classType: Bullet,
            maxSize: options.maxSize ?? PROJECTILES.MAX_SIZE,
            runChildUpdate: true,
            defaultKey: PROJECTILES.TEXTURE_KEY,
        });
    }

    fire({ x, y, velocityX, ownerId = 'neutral', team = TEAMS.NEUTRAL, damage = 1, maxDistance = 0 }) {
        const bullet = this.group.get();
        if (!bullet) {
            return null;
        }

        bullet.fire(x, y, velocityX, {
            id: `projectile-${this.nextProjectileId++}`,
            ownerId,
            team,
            damage,
            maxDistance,
        });
        return bullet;
    }

    getGroup() {
        return this.group;
    }

    getActiveProjectiles() {
        return this.group.getChildren().filter(projectile => projectile.active);
    }
}

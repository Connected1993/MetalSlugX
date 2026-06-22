import { MATH } from '../../config/runtimeConfig.js';

/** Перемещает снаряды и завершает их после исчерпания разрешённой дальности. */
export class ProjectileSystem {
    /** Обновляет положение и оставшуюся дальность каждого активного снаряда. */
    update(world, deltaMs) {
        const deltaSeconds = deltaMs / MATH.MILLISECONDS_PER_SECOND;
        world.projectiles.forEach(projectile => {
            if (projectile.dead) return;
            const displacement = projectile.velocityX * deltaSeconds;
            projectile.x += displacement;
            projectile.remainingRange -= Math.abs(displacement);
            const outside = projectile.x < world.bounds.minX || projectile.x > world.bounds.maxX;
            if (outside || projectile.remainingRange <= 0) projectile.dead = true;
        });
    }
}

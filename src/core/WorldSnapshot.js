function round(value) {
    return Number(value.toFixed(3));
}

function snapshotActor(actor, fallbackType) {
    return {
        id: actor.id,
        type: actor.type ?? fallbackType,
        team: actor.team,
        x: round(actor.x),
        y: round(actor.y),
        hp: actor.hp ?? null,
        state: actor.state ?? actor.jumpPhase ?? null,
        facing: actor.facing ?? 1,
        dead: Boolean(actor.isDead),
    };
}

function snapshotProjectile(projectile) {
    return {
        id: projectile.id,
        type: projectile.type ?? 'projectile',
        team: projectile.team,
        ownerId: projectile.ownerId,
        x: round(projectile.x),
        y: round(projectile.y),
        hp: null,
        state: projectile.active ? 'active' : 'inactive',
        facing: projectile.body?.velocity?.x < 0 ? -1 : 1,
        dead: !projectile.active,
    };
}

export function createWorldSnapshot({ frame, time, levelId, players = [], enemies = [], projectiles = [] }) {
    return {
        frame,
        time,
        levelId,
        entities: [
            ...players.map(player => snapshotActor(player, 'player')),
            ...enemies.map(enemy => snapshotActor(enemy, 'enemy')),
            ...projectiles.map(snapshotProjectile),
        ],
    };
}

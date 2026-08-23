export const ENTITY_KINDS = Object.freeze({
    PLAYER: 'player',
    ENEMY: 'enemy',
    PROJECTILE: 'projectile',
});

export const TEAMS = Object.freeze({
    PLAYER: 'player',
    ENEMY: 'enemy',
    NEUTRAL: 'neutral',
});

export const ACTOR_STATES = Object.freeze({
    IDLE: 'idle',
    IDLE_DRINK: 'idle_drink',
    WALK: 'walk',
    RUN: 'run',
    JUMP: 'jump',
    CROUCH: 'crouch',
    CROUCH_SHOOT: 'crouch_shoot',
    SHOOT: 'shoot',
    WALK_SHOOT: 'walk_shoot',
    RUN_SHOOT: 'run_shoot',
    RELOAD: 'reload',
    PATROL: 'patrol',
    PATROL_WAIT: 'patrol_wait',
    ALERT: 'alert',
    ATTACK: 'attack',
    PARACHUTE: 'parachute',
    PARACHUTE_ATTACK: 'parachute_attack',
    LANDING: 'landing',
    DEAD: 'dead',
});

export const WORLD_STATES = Object.freeze({
    RUNNING: 'running',
    FINISHED: 'finished',
});

export const ROOM_STATES = Object.freeze({
    WAITING: 'waiting',
    RUNNING: 'running',
    FINISHED: 'finished',
    CLOSED: 'closed',
});

export const WORLD_EVENT_TYPES = Object.freeze({
    PROJECTILE_FIRED: 'projectile_fired',
    ACTOR_HIT: 'actor_hit',
    ACTOR_DIED: 'actor_died',
    LEVEL_CHANGED: 'level_changed',
    GAME_FINISHED: 'game_finished',
});

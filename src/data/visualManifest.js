import { ACTOR_STATES } from '../shared/domain/constants.js';
import soldierRunFrames from './soldier_run.json';
import soldierIdleFrames from './soldier_stop.json';
import soldierAttackFrames from './soldier_shoot.json';
import soldierDeath1Frames from './soldier_death_1.json';
import soldierDeath2Frames from './soldier_death_2.json';

// Функция для генерации массива кадров анимации для персонажа Marco
const marcoFrames = (animation, count) => Object.freeze(
    Array.from({ length: count }, (_, index) => `${animation}_${String(index).padStart(2, '0')}`),
);

// Функция для генерации массива кадров анимации для персонажа Tarma
const tarmaFrames = (animation, count) => Object.freeze(
    Array.from({ length: count }, (_, index) => `${animation}_${String(index).padStart(2, '0')}`),
);

const bazookaFrames = (animation, count) => Object.freeze(
    Array.from({ length: count }, (_, index) => `${animation}_${String(index).padStart(2, '0')}`),
);

export const ASSET_MANIFEST = Object.freeze([
    Object.freeze({ id: 'level1-bg', type: 'atlas', imageUrl: '/sprites/Mission1.png', dataUrl: '/sprites/mapMission1.json' }),
    Object.freeze({ id: 'clouds', type: 'image', imageUrl: '/sprites/assets/clouds2.png' }),
    Object.freeze({ id: 'bullet', type: 'image', imageUrl: '/sprites/assets/bullet.png' }),
    Object.freeze({
        id: 'marco-atlas',
        type: 'atlas',
        imageUrl: '/sprites/player1/marco/marco-atlas.png',
        dataUrl: '/sprites/player1/marco/marco-atlas.json',
    }),
    Object.freeze({
        id: 'tarma-atlas',
        type: 'atlas',
        imageUrl: '/sprites/player2/tarma/tarma-atlas.png',
        dataUrl: '/sprites/player2/tarma/tarma-atlas.json',
    }),
    Object.freeze({
        id: 'soldier-bazooka-atlas',
        type: 'atlas',
        imageUrl: '/sprites/soldier-bazooka/soldier-bazooka-atlas.png',
        dataUrl: '/sprites/soldier-bazooka/soldier-bazooka-atlas.json',
    }),
    Object.freeze({ id: 'soldier-run-sheet', type: 'mapped', imageUrl: '/sprites/solder/solder_run.png', frameMap: soldierRunFrames }),
    Object.freeze({ id: 'soldier-idle-sheet', type: 'mapped', imageUrl: '/sprites/solder/solder_stop.png', frameMap: soldierIdleFrames }),
    Object.freeze({ id: 'soldier-attack-sheet', type: 'mapped', imageUrl: '/sprites/solder/solder_shoot.png', frameMap: soldierAttackFrames }),
    Object.freeze({ id: 'soldier-death-1-sheet', type: 'mapped', imageUrl: '/sprites/solder/death_1.png', frameMap: soldierDeath1Frames }),
    Object.freeze({ id: 'soldier-death-2-sheet', type: 'mapped', imageUrl: '/sprites/solder/death_2.png', frameMap: soldierDeath2Frames }),
]);

export const ANIMATION_MANIFEST = Object.freeze([
    Object.freeze({ id: 'player-idle', textureKey: 'marco-atlas', frames: marcoFrames('idle', 4), frameRate: 2, repeat: -1 }),
    Object.freeze({ id: 'player-idle-drink', textureKey: 'marco-atlas', frames: marcoFrames('idle_drink', 18), frameRate: 10, repeat: 0 }),
    Object.freeze({ id: 'player-walk', textureKey: 'marco-atlas', frames: marcoFrames('walk', 4), frameRate: 6, repeat: -1 }),
    Object.freeze({ id: 'player-run', textureKey: 'marco-atlas', frames: marcoFrames('run', 12), frameRate: 10, repeat: -1 }),
    Object.freeze({ id: 'player-jump', textureKey: 'marco-atlas', frames: marcoFrames('jump', 6), frameRate: 10, repeat: 0 }),
    Object.freeze({ id: 'player-crouch', textureKey: 'marco-atlas', frames: marcoFrames('crouch', 3), frameRate: 3, repeat: 0 }),
    Object.freeze({ id: 'player-shoot', textureKey: 'marco-atlas', frames: marcoFrames('shoot', 4), frameRate: 12, repeat: -1 }),
    Object.freeze({ id: 'player-crouch-shoot', textureKey: 'marco-atlas', frames: marcoFrames('crouch_shoot', 3), frameRate: 6, repeat: -1 }),
    Object.freeze({ id: 'player-walk-shoot', textureKey: 'marco-atlas', frames: marcoFrames('walk_shoot', 3), frameRate: 6, repeat: -1 }),
    Object.freeze({ id: 'player-run-shoot', textureKey: 'marco-atlas', frames: marcoFrames('run_shoot', 4), frameRate: 9, repeat: -1 }),
    Object.freeze({ id: 'player-reload', textureKey: 'marco-atlas', frames: marcoFrames('reload', 19), frameRate: 10, repeat: 0 }),
    Object.freeze({ id: 'player-death-1', textureKey: 'marco-atlas', frames: marcoFrames('death_1', 19), frameRate: 12, repeat: 0 }),
    Object.freeze({ id: 'player-death-2', textureKey: 'marco-atlas', frames: marcoFrames('death_2', 10), frameRate: 12, repeat: 0 }),
    Object.freeze({ id: 'tarma-idle', textureKey: 'tarma-atlas', frames: tarmaFrames('idle', 4), frameRate: 2, repeat: -1 }),
    Object.freeze({ id: 'tarma-idle-drink', textureKey: 'tarma-atlas', frames: tarmaFrames('idle_drink', 22), frameRate: 10, repeat: 0 }),
    Object.freeze({ id: 'tarma-walk', textureKey: 'tarma-atlas', frames: tarmaFrames('walk', 4), frameRate: 6, repeat: -1 }),
    Object.freeze({ id: 'tarma-run', textureKey: 'tarma-atlas', frames: tarmaFrames('run', 12), frameRate: 10, repeat: -1 }),
    Object.freeze({ id: 'tarma-jump', textureKey: 'tarma-atlas', frames: tarmaFrames('jump', 6), frameRate: 10, repeat: 0 }),
    Object.freeze({ id: 'tarma-crouch', textureKey: 'tarma-atlas', frames: tarmaFrames('crouch', 7), frameRate: 7, repeat: 0 }),
    Object.freeze({ id: 'tarma-shoot', textureKey: 'tarma-atlas', frames: tarmaFrames('shoot', 6), frameRate: 12, repeat: -1 }),
    Object.freeze({ id: 'tarma-crouch-shoot', textureKey: 'tarma-atlas', frames: tarmaFrames('crouch_shoot', 10), frameRate: 6, repeat: -1 }),
    Object.freeze({ id: 'tarma-walk-shoot', textureKey: 'tarma-atlas', frames: tarmaFrames('walk_shoot', 12), frameRate: 6, repeat: -1 }),
    Object.freeze({ id: 'tarma-run-shoot', textureKey: 'tarma-atlas', frames: tarmaFrames('run_shoot', 12), frameRate: 9, repeat: -1 }),
    Object.freeze({ id: 'tarma-reload', textureKey: 'tarma-atlas', frames: tarmaFrames('reload', 7), frameRate: 10, repeat: 0 }),
    Object.freeze({ id: 'tarma-death-1', textureKey: 'tarma-atlas', frames: tarmaFrames('death_1', 18), frameRate: 12, repeat: 0 }),
    Object.freeze({ id: 'tarma-death-2', textureKey: 'tarma-atlas', frames: tarmaFrames('death_2', 6), frameRate: 12, repeat: 0 }),
    Object.freeze({ id: 'bazooka-parachute-body', textureKey: 'soldier-bazooka-atlas', frames: bazookaFrames('airborne', 11), frameRate: 8, repeat: -1 }),
    Object.freeze({ id: 'bazooka-parachute-attack', textureKey: 'soldier-bazooka-atlas', frames: bazookaFrames('jump_shoot', 8), frameRate: 8, repeat: 0 }),
    Object.freeze({ id: 'bazooka-landing', textureKey: 'soldier-bazooka-atlas', frames: bazookaFrames('idle_carry_b', 6), frameRate: 6, repeat: 0 }),
    Object.freeze({ id: 'bazooka-idle', textureKey: 'soldier-bazooka-atlas', frames: bazookaFrames('idle_carry_a', 6), frameRate: 4, repeat: -1 }),
    Object.freeze({ id: 'bazooka-patrol', textureKey: 'soldier-bazooka-atlas', frames: bazookaFrames('walk_carry', 3), frameRate: 6, repeat: -1 }),
    Object.freeze({ id: 'bazooka-alert', textureKey: 'soldier-bazooka-atlas', frames: bazookaFrames('run_aim', 11), frameRate: 10, repeat: -1 }),
    Object.freeze({ id: 'bazooka-attack', textureKey: 'soldier-bazooka-atlas', frames: bazookaFrames('shoot', 3), frameRate: 8, repeat: 0 }),
    Object.freeze({ id: 'bazooka-reload', textureKey: 'soldier-bazooka-atlas', frames: bazookaFrames('reload', 9), frameRate: 8, repeat: 0 }),
    Object.freeze({ id: 'bazooka-parachute-descent', textureKey: 'soldier-bazooka-atlas', frames: bazookaFrames('parachute_descent', 9), frameRate: 6, repeat: -1 }),
    Object.freeze({ id: 'bazooka-parachute-destroy', textureKey: 'soldier-bazooka-atlas', frames: bazookaFrames('parachute_destroy', 17), frameRate: 12, repeat: 0 }),
    Object.freeze({ id: 'soldier-idle', textureKey: 'soldier-idle-sheet', startFrame: 0, endFrame: 0, frameRate: 1, repeat: 0 }),
    Object.freeze({ id: 'soldier-patrol', textureKey: 'soldier-run-sheet', startFrame: 0, endFrame: 11, frameRate: 10, repeat: -1 }),
    Object.freeze({ id: 'soldier-attack', textureKey: 'soldier-attack-sheet', startFrame: 0, endFrame: 6, frameRate: 6, repeat: -1 }),
    Object.freeze({ id: 'soldier-death-1', textureKey: 'soldier-death-1-sheet', startFrame: 0, endFrame: 8, frameRate: 8, repeat: 0 }),
    Object.freeze({ id: 'soldier-death-2', textureKey: 'soldier-death-2-sheet', startFrame: 0, endFrame: 7, frameRate: 7, repeat: 0 }),
]);

export const VISUAL_PROFILES = Object.freeze([
    Object.freeze({
        id: 'commando',
        defaultTextureKey: 'marco-atlas',
        defaultFrameKey: 'idle_00',
        nativeFacing: 1,
        hitOutline: Object.freeze({
            color: 0xff0000,
            // толщина контура
            thickness: 1,
            // глубина слоя
            depthOffset: 1,
        }),
        origin: Object.freeze({ x: 0.5, y: 1 }),
        depth: 10,
        animations: Object.freeze({
            [ACTOR_STATES.IDLE]: 'player-idle',
            [ACTOR_STATES.IDLE_DRINK]: 'player-idle-drink',
            [ACTOR_STATES.WALK]: 'player-walk',
            [ACTOR_STATES.RUN]: 'player-run',
            [ACTOR_STATES.JUMP]: 'player-jump',
            [ACTOR_STATES.CROUCH]: 'player-crouch',
            [ACTOR_STATES.CROUCH_SHOOT]: 'player-crouch-shoot',
            [ACTOR_STATES.SHOOT]: 'player-shoot',
            [ACTOR_STATES.WALK_SHOOT]: 'player-walk-shoot',
            [ACTOR_STATES.RUN_SHOOT]: 'player-run-shoot',
            [ACTOR_STATES.RELOAD]: 'player-reload',
            [ACTOR_STATES.DEAD]: Object.freeze(['player-death-1', 'player-death-2']),
        }),
    }),
    Object.freeze({
        id: 'commando-tarma',
        defaultTextureKey: 'tarma-atlas',
        defaultFrameKey: 'idle_00',
        nativeFacing: 1,
        hitOutline: Object.freeze({
            color: 0xff0000,
            thickness: 1,
            depthOffset: 1,
        }),
        origin: Object.freeze({ x: 0.5, y: 1 }),
        depth: 10,
        animations: Object.freeze({
            [ACTOR_STATES.IDLE]: 'tarma-idle',
            [ACTOR_STATES.IDLE_DRINK]: 'tarma-idle-drink',
            [ACTOR_STATES.WALK]: 'tarma-walk',
            [ACTOR_STATES.RUN]: 'tarma-run',
            [ACTOR_STATES.JUMP]: 'tarma-jump',
            [ACTOR_STATES.CROUCH]: 'tarma-crouch',
            [ACTOR_STATES.CROUCH_SHOOT]: 'tarma-crouch-shoot',
            [ACTOR_STATES.SHOOT]: 'tarma-shoot',
            [ACTOR_STATES.WALK_SHOOT]: 'tarma-walk-shoot',
            [ACTOR_STATES.RUN_SHOOT]: 'tarma-run-shoot',
            [ACTOR_STATES.RELOAD]: 'tarma-reload',
            [ACTOR_STATES.DEAD]: Object.freeze(['tarma-death-1', 'tarma-death-2']),
        }),
    }),
    Object.freeze({
        id: 'soldier',
        defaultTextureKey: 'soldier-run-sheet',
        nativeFacing: -1,
        hitOutline: Object.freeze({
            color: 0xff0000,
            // толщина контура
            thickness: 1,
            // глубина слоя
            depthOffset: 1,
        }),
        origin: Object.freeze({ x: 0.5, y: 1 }),
        depth: 10,
        animations: Object.freeze({
            [ACTOR_STATES.PATROL]: 'soldier-patrol',
            [ACTOR_STATES.PATROL_WAIT]: 'soldier-idle',
            [ACTOR_STATES.ALERT]: 'soldier-patrol',
            [ACTOR_STATES.ATTACK]: 'soldier-attack',
            [ACTOR_STATES.DEAD]: Object.freeze(['soldier-death-1', 'soldier-death-2']),
        }),
    }),
    Object.freeze({
        id: 'soldier-bazooka',
        defaultTextureKey: 'soldier-bazooka-atlas',
        defaultFrameKey: 'airborne_00',
        nativeFacing: -1,
        hitOutline: Object.freeze({
            color: 0xff0000,
            thickness: 1,
            depthOffset: 1,
        }),
        origin: Object.freeze({ x: 0.5, y: 1 }),
        depth: 10,
        animations: Object.freeze({
            [ACTOR_STATES.PARACHUTE]: 'bazooka-parachute-body',
            [ACTOR_STATES.PARACHUTE_ATTACK]: 'bazooka-parachute-attack',
            [ACTOR_STATES.LANDING]: 'bazooka-landing',
            [ACTOR_STATES.IDLE]: 'bazooka-idle',
            [ACTOR_STATES.PATROL]: 'bazooka-patrol',
            [ACTOR_STATES.PATROL_WAIT]: 'bazooka-idle',
            [ACTOR_STATES.ALERT]: 'bazooka-alert',
            [ACTOR_STATES.ATTACK]: 'bazooka-attack',
            [ACTOR_STATES.RELOAD]: 'bazooka-reload',
            [ACTOR_STATES.DEAD]: Object.freeze(['soldier-death-1', 'soldier-death-2']),
        }),
        attachments: Object.freeze([
            Object.freeze({
                id: 'parachute',
                textureKey: 'soldier-bazooka-atlas',
                defaultFrameKey: 'parachute_descent_00',
                offset: Object.freeze({ x: 0, y: -38 }),
                origin: Object.freeze({ x: 0.5, y: 1 }),
                depth: 9,
                flipWithFacing: false,
                animations: Object.freeze({
                    [ACTOR_STATES.PARACHUTE]: 'bazooka-parachute-descent',
                    [ACTOR_STATES.PARACHUTE_ATTACK]: 'bazooka-parachute-descent',
                    [ACTOR_STATES.LANDING]: 'bazooka-parachute-destroy',
                }),
            }),
        ]),
    }),
    Object.freeze({
        id: 'bullet',
        defaultTextureKey: 'bullet',
        nativeFacing: 1,
        origin: Object.freeze({ x: 0.5, y: 0.5 }),
        depth: 9,
        animations: Object.freeze({}),
    }),
]);

import { ACTOR_STATES } from '../shared/domain/constants.js';
import playerDeath1Frames from './player1_death_1.json';
import playerDeath2Frames from './player1_death_2.json';
import playerIdleShootFrames from './shoot_idle.json';
import playerCrouchShootFrames from './shoot_down.json';
import playerRunShootFrames from './run_shoot.json';
import playerReloadFrames from './walk_reload.json';
import soldierRunFrames from './soldier_run.json';
import soldierIdleFrames from './soldier_stop.json';
import soldierAttackFrames from './soldier_shoot.json';
import soldierDeath1Frames from './soldier_death_1.json';
import soldierDeath2Frames from './soldier_death_2.json';

export const ASSET_MANIFEST = Object.freeze([
    Object.freeze({ id: 'level1-bg', type: 'atlas', imageUrl: '/sprites/Mission1.png', dataUrl: '/sprites/mapMission1.json' }),
    Object.freeze({ id: 'clouds', type: 'image', imageUrl: '/sprites/assets/clouds2.png' }),
    Object.freeze({ id: 'bullet', type: 'image', imageUrl: '/sprites/assets/bullet.png' }),
    Object.freeze({ id: 'player-idle-sheet', type: 'spritesheet', imageUrl: '/sprites/player1/full_body.png', frameWidth: 33.75, frameHeight: 37 }),
    Object.freeze({ id: 'player-walk-sheet', type: 'spritesheet', imageUrl: '/sprites/player1/walk.png', frameWidth: 34, frameHeight: 40 }),
    Object.freeze({ id: 'player-run-sheet', type: 'spritesheet', imageUrl: '/sprites/player1/run.png', frameWidth: 40, frameHeight: 41 }),
    Object.freeze({ id: 'player-jump-sheet', type: 'spritesheet', imageUrl: '/sprites/player1/jump.png', frameWidth: 34, frameHeight: 48 }),
    Object.freeze({ id: 'player-crouch-sheet', type: 'spritesheet', imageUrl: '/sprites/player1/down.png', frameWidth: 36, frameHeight: 28 }),
    Object.freeze({ id: 'player-walk-shoot-sheet', type: 'spritesheet', imageUrl: '/sprites/player1/walk_shoot.png', frameWidth: 54, frameHeight: 41 }),
    Object.freeze({ id: 'player-idle-shoot-sheet', type: 'mapped', imageUrl: '/sprites/player1/shoot_idle.png', frameMap: playerIdleShootFrames }),
    Object.freeze({ id: 'player-crouch-shoot-sheet', type: 'mapped', imageUrl: '/sprites/player1/down_shoot.png', frameMap: playerCrouchShootFrames }),
    Object.freeze({ id: 'player-run-shoot-sheet', type: 'mapped', imageUrl: '/sprites/player1/run_shoot.png', frameMap: playerRunShootFrames }),
    Object.freeze({ id: 'player-reload-sheet', type: 'mapped', imageUrl: '/sprites/player1/walk_reload.png', frameMap: playerReloadFrames }),
    Object.freeze({ id: 'player-death-1-sheet', type: 'mapped', imageUrl: '/sprites/player1/death_1.png', frameMap: playerDeath1Frames }),
    Object.freeze({ id: 'player-death-2-sheet', type: 'mapped', imageUrl: '/sprites/player1/death_2.png', frameMap: playerDeath2Frames }),
    Object.freeze({ id: 'soldier-run-sheet', type: 'mapped', imageUrl: '/sprites/solder/solder_run.png', frameMap: soldierRunFrames }),
    Object.freeze({ id: 'soldier-idle-sheet', type: 'mapped', imageUrl: '/sprites/solder/solder_stop.png', frameMap: soldierIdleFrames }),
    Object.freeze({ id: 'soldier-attack-sheet', type: 'mapped', imageUrl: '/sprites/solder/solder_shoot.png', frameMap: soldierAttackFrames }),
    Object.freeze({ id: 'soldier-death-1-sheet', type: 'mapped', imageUrl: '/sprites/solder/death_1.png', frameMap: soldierDeath1Frames }),
    Object.freeze({ id: 'soldier-death-2-sheet', type: 'mapped', imageUrl: '/sprites/solder/death_2.png', frameMap: soldierDeath2Frames }),
]);

export const ANIMATION_MANIFEST = Object.freeze([
    Object.freeze({ id: 'player-idle', textureKey: 'player-idle-sheet', startFrame: 0, endFrame: 0, frameRate: 1, repeat: 0 }),
    Object.freeze({ id: 'player-walk', textureKey: 'player-walk-sheet', startFrame: 0, endFrame: 3, frameRate: 6, repeat: -1 }),
    Object.freeze({ id: 'player-run', textureKey: 'player-run-sheet', startFrame: 0, endFrame: 10, frameRate: 10, repeat: -1 }),
    Object.freeze({ id: 'player-jump', textureKey: 'player-jump-sheet', startFrame: 0, endFrame: 4, frameRate: 10, repeat: 0 }),
    Object.freeze({ id: 'player-crouch', textureKey: 'player-crouch-sheet', startFrame: 0, endFrame: 2, frameRate: 3, repeat: 0 }),
    Object.freeze({ id: 'player-shoot', textureKey: 'player-idle-shoot-sheet', startFrame: 0, endFrame: 3, frameRate: 12, repeat: -1 }),
    Object.freeze({ id: 'player-crouch-shoot', textureKey: 'player-crouch-shoot-sheet', startFrame: 0, endFrame: 2, frameRate: 6, repeat: -1 }),
    Object.freeze({ id: 'player-walk-shoot', textureKey: 'player-walk-shoot-sheet', startFrame: 0, endFrame: 2, frameRate: 6, repeat: -1 }),
    Object.freeze({ id: 'player-run-shoot', textureKey: 'player-run-shoot-sheet', startFrame: 0, endFrame: 3, frameRate: 9, repeat: -1 }),
    Object.freeze({ id: 'player-reload', textureKey: 'player-reload-sheet', startFrame: 0, endFrame: 18, frameRate: 10, repeat: 0 }),
    Object.freeze({ id: 'player-death-1', textureKey: 'player-death-1-sheet', startFrame: 0, endFrame: 18, frameRate: 12, repeat: 0 }),
    Object.freeze({ id: 'player-death-2', textureKey: 'player-death-2-sheet', startFrame: 0, endFrame: 9, frameRate: 12, repeat: 0 }),
    Object.freeze({ id: 'soldier-idle', textureKey: 'soldier-idle-sheet', startFrame: 0, endFrame: 0, frameRate: 1, repeat: 0 }),
    Object.freeze({ id: 'soldier-patrol', textureKey: 'soldier-run-sheet', startFrame: 0, endFrame: 11, frameRate: 10, repeat: -1 }),
    Object.freeze({ id: 'soldier-attack', textureKey: 'soldier-attack-sheet', startFrame: 0, endFrame: 6, frameRate: 6, repeat: -1 }),
    Object.freeze({ id: 'soldier-death-1', textureKey: 'soldier-death-1-sheet', startFrame: 0, endFrame: 8, frameRate: 8, repeat: 0 }),
    Object.freeze({ id: 'soldier-death-2', textureKey: 'soldier-death-2-sheet', startFrame: 0, endFrame: 7, frameRate: 7, repeat: 0 }),
]);

export const VISUAL_PROFILES = Object.freeze([
    Object.freeze({
        id: 'commando',
        defaultTextureKey: 'player-idle-sheet',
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
        id: 'bullet',
        defaultTextureKey: 'bullet',
        nativeFacing: 1,
        origin: Object.freeze({ x: 0.5, y: 0.5 }),
        depth: 9,
        animations: Object.freeze({}),
    }),
]);

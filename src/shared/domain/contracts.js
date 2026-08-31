/**
 * @typedef {Object} ActorDefinition
 * @property {string} id
 * @property {'player'|'enemy'} kind
 * @property {string} team
 * @property {Object} stats
 * @property {{width:number,height:number}} collider
 * @property {string} weaponId
 * @property {string} visualProfileId
 * @property {string=} aiProfileId
 * @property {{x:number,y:number}} weaponMount
 */

/**
 * @typedef {Object} VisualProfile
 * @property {string} id
 * @property {string} defaultTextureKey
 * @property {-1|1} nativeFacing
 * @property {{color:number,thickness:number,depthOffset:number}=} hitOutline
 * @property {{x:number,y:number}} origin
 * @property {number} depth
 * @property {Object<string,string|string[]>} animations
 */

/**
 * @typedef {Object} WeaponDefinition
 * @property {string} id
 * @property {string} projectileId
 * @property {number} damage
 * @property {number} speed
 * @property {number} range
 * @property {number} cooldownMs
 * @property {number} shootStateMs
 * @property {number} magazineSize
 * @property {number} reloadMs
 */

/**
 * @typedef {Object} InputCommand
 * @property {number} sequence
 * @property {number} moveX
 * @property {number} aimX
 * @property {number} aimY
 * @property {boolean} jumpPressed
 * @property {boolean} crouch
 * @property {boolean} run
 * @property {boolean} shootPressed
 * @property {boolean} reloadPressed
 */

/**
 * @typedef {Object} WorldSnapshot
 * @property {number} frame
 * @property {number} serverTime
 * @property {string} levelId
 * @property {Array<Object>} entities
 * @property {Array<Object>} projectiles
 * @property {Array<Object>} events
 */

/**
 * @typedef {Object} LevelDefinition
 * @property {string} id
 * @property {string|null} nextLevelId
 * @property {{x:number,y:number,width:number,height:number}} bounds
 * @property {{x:number,y:number,width:number,height:number}=} cameraBounds
 * @property {Array<{startX:number,endX:number,y:number,height:number}>=} cameraZones
 * @property {{maxPlayerDistance:number,projectileActiveAreaWidth:number,completionDelayMs:number}} rules
 * @property {Array<Object>} playerSpawns
 * @property {Array<Object>} enemySpawns
 */

export const CONTRACTS_DOCUMENTED = true;

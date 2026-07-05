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

export const CONTRACTS_DOCUMENTED = true;

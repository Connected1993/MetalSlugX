import {
    ACTOR_DEFINITIONS,
    AI_DEFINITIONS,
    PROJECTILE_DEFINITIONS,
    WEAPON_DEFINITIONS,
} from '../../data/gameDefinitions.js';
import { LEVEL_DEFINITIONS } from '../../data/levels/mission1.js';
import { DefinitionRegistry } from './DefinitionRegistry.js';

/** Создаёт единый реестр игрового контента для сервера и клиента. */
export function createGameRegistry({ visuals = [] } = {}) {
    return new DefinitionRegistry({
        actors: ACTOR_DEFINITIONS,
        weapons: WEAPON_DEFINITIONS,
        projectiles: PROJECTILE_DEFINITIONS,
        aiProfiles: AI_DEFINITIONS,
        levels: LEVEL_DEFINITIONS,
        visuals,
    });
}

import { describe, expect, it } from 'vitest';
import { createGameRegistry } from '../../src/shared/domain/createGameRegistry.js';
import { DefinitionRegistry } from '../../src/shared/domain/DefinitionRegistry.js';

describe('DefinitionRegistry', () => {
    it('разрешает связанные определения текущего контента', () => {
        const registry = createGameRegistry();
        expect(registry.getActor('commando').weaponId).toBe('commando-rifle');
        expect(registry.getActor('commando-tarma').visualProfileId).toBe('commando-tarma');
        expect(registry.getActor('soldier-bazooka').initialState).toBe('parachute');
        expect(registry.getWeapon('commando-rifle').projectileId).toBe('bullet');
        expect(registry.getLevel('mission1').playerSpawns).toHaveLength(2);
    });

    it('отклоняет повторяющиеся идентификаторы', () => {
        const duplicate = { id: 'duplicate' };
        expect(() => new DefinitionRegistry({
            actors: [duplicate, duplicate],
            weapons: [],
            projectiles: [],
            aiProfiles: [],
            levels: [],
        })).toThrow(/Duplicate/u);
    });
});

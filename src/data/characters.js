export const DEFAULT_CHARACTERS_ID = 'player1';

export const CHARACTERS = Object.freeze([
    Object.freeze({
        id: 'player1',
        name: 'Marco Rossi',
        description: 'Опытный солдат, лидер команды, мастер огнестрельного оружия и тактики.',
        previewUrl: '/sprites/player1/preview.png',
        visialProfileId: 'player1',
    }),
    Object.freeze({
        id: 'player2',
        name: 'Tarma Roving',
        description: 'Опытный разведчик, специализирующийся на скрытом перемещении и сборе информации.',
        previewUrl: '/sprites/player2/preview.png',
        visialProfileId: 'player2',
    }),
    Object.freeze({
        id: 'player3',
        name: 'Fiolina Germi',
        description: 'Мастер взрывчатки и инженерных устройств, способная создавать сложные механизмы.',
        previewUrl: '/sprites/player3/preview.png',
        visialProfileId: 'player3',
    }),
    Object.freeze({
        id: 'player4',
        name: 'Eri Kasamoto',
        description: 'Опытный снайпер и специалист по скрытным операциям, обладающая высокой точностью и вниманием к деталям.',
        previewUrl: '/sprites/player4/preview.png',
        visialProfileId: 'player4',
    })
]);

export const ENTITY_CHARACTERS = Object.freeze([
    Object.freeze({
        id: 'soldier1',
        name: 'Rebel Soldier',
        description: 'Опытный солдат повстанцев, вооружённый автоматическим оружием и гранатами.',
        previewUrl: '/sprites/soldier1/preview.png',
        visialProfileId: 'soldier1',
    }),
    Object.freeze({
        id: 'soldier2',
        name: 'Rebel Soldier(Bazooka)',
        description: 'Опытный солдат повстанцев, вооружённый гранатомётом и взрывчаткой.', 
        previewUrl: '/sprites/soldier2/preview.png',
        visialProfileId: 'soldier2',
    }),
    Object.freeze({
        id: 'soldier3',
        name: 'Rebel Soldier(Rifle)',
        description: 'Опытный солдат повстанцев, вооружённый винтовкой и снайперским прицелом.',
        previewUrl: '/sprites/soldier3/preview.png',
        visialProfileId: 'soldier3',
    })
]);

/** Возвращает персонажа по идентификатору либо null. */
export function getCharacter(characterId) {
    return CHARACTERS.find(character => character.id === characterId) ?? null;
}

/** Возвращает выбранного персонажа с резервом на Marco. */
export function resolveCharacter(characterId) {
    return getCharacter(characterId) ?? getCharacter(DEFAULT_CHARACTERS_ID);
}

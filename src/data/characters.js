export const DEFAULT_CHARACTER_ID = 'player1';

export const CHARACTERS = Object.freeze([
    Object.freeze({
        id: 'player1',
        name: 'Marco Rossi',
        description: 'Опытный солдат и лидер команды.',
        previewUrl: '/sprites/player1/marco/frames/idle/idle_00.png',
        visualProfileId: 'commando',
    }),
    Object.freeze({
        id: 'player2',
        name: 'Tarma Roving',
        description: 'Разведчик и специалист по технике.',
        previewUrl: '/sprites/player2/tarma/frames/idle/idle_00.png',
        visualProfileId: 'commando-tarma',
    }),
    Object.freeze({
        id: 'player3',
        name: 'Fiolina Germi',
        description: 'Опытный снайпер',
        previewUrl: '/sprites/player3/preview.gif',
        visualProfileId: 'fiolina',  
    })
]);

export const ENTITY_CHARACTERS = Object.freeze([
    Object.freeze({
        id: 'soldier1',
        name: 'Rebel Soldier',
        description: 'Опытный солдат повстанцев, вооружённый автоматическим оружием и гранатами.',
        previewUrl: '/sprites/soldier1/preview.png',
        visualProfileId: 'soldier1',
    }),
    Object.freeze({
        id: 'soldier2',
        name: 'Rebel Soldier(Bazooka)',
        description: 'Опытный солдат повстанцев, вооружённый гранатомётом и взрывчаткой.', 
        previewUrl: '/sprites/soldier2/preview.png',
        visualProfileId: 'soldier2',
    }),
    Object.freeze({
        id: 'soldier3',
        name: 'Rebel Soldier(Rifle)',
        description: 'Опытный солдат повстанцев, вооружённый винтовкой и снайперским прицелом.',
        previewUrl: '/sprites/soldier3/preview.png',
        visualProfileId: 'soldier3',
    })
]);

/** Возвращает персонажа по идентификатору либо null. */
export function getCharacter(characterId) {
    return CHARACTERS.find(character => character.id === characterId) ?? null;
}

/** Возвращает выбранного персонажа с резервом на Marco. */
export function resolveCharacter(characterId) {
    return getCharacter(characterId) ?? getCharacter(DEFAULT_CHARACTER_ID);
}

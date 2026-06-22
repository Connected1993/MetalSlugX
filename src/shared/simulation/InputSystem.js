import { ENTITY_KINDS } from '../domain/constants.js';

/** Преобразует проверенные сетевые команды в намерения управляемых игроками сущностей. */
export class InputSystem {
    /** Применяет команду каждого игрока и сбрасывает отсутствующий ввод. */
    update(world, inputs) {
        world.getActors(ENTITY_KINDS.PLAYER).forEach(player => {
            const command = inputs.get(player.id);
            player.intent.moveX = command?.moveX ?? 0;
            player.intent.jumpPressed = command?.jumpPressed ?? false;
            player.intent.crouch = command?.crouch ?? false;
            player.intent.run = command?.run ?? false;
            player.intent.shootPressed = command?.shootPressed ?? false;
            player.intent.reloadPressed = command?.reloadPressed ?? false;
        });
    }
}

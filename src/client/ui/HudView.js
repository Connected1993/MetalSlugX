import { HUD } from '../../config/runtimeConfig.js';
import { ENTITY_KINDS } from '../../shared/domain/constants.js';

/** Отображает здоровье всех игроков из последнего серверного снапшота. */
export class HudView {
    /** Создаёт закреплённый DOM-контейнер игрового интерфейса. */
    constructor(container = document.body) {
        this.root = document.createElement('aside');
        this.root.className = 'game-hud';
        this.signature = '';
        container.appendChild(this.root);
    }

    /** Перестраивает строки здоровья только после изменения значений игроков. */
    update(snapshot, localPlayerId) {
        const players = snapshot.entities.filter(entity => entity.kind === ENTITY_KINDS.PLAYER);
        const signature = players.map(player => `${player.id}:${player.hp}:${player.maxHp}`).join('|');
        if (signature === this.signature) return;
        this.signature = signature;
        this.root.replaceChildren(...players.map(player => this.createPlayerRow(player, localPlayerId)));
    }

    /** Создаёт строку игрока с подписью и текущим количеством иконок здоровья. */
    createPlayerRow(player, localPlayerId) {
        const row = document.createElement('div');
        row.className = 'hud-row';
        const label = document.createElement('span');
        label.textContent = player.id === localPlayerId ? 'YOU' : player.id.toUpperCase();
        row.appendChild(label);
        for (let hp = 0; hp < player.hp; hp += 1) {
            const icon = document.createElement('img');
            icon.src = HUD.ICON_URL;
            icon.width = HUD.ICON_SIZE_PX;
            icon.height = HUD.ICON_SIZE_PX;
            icon.alt = '';
            row.appendChild(icon);
        }
        return row;
    }

    /** Удаляет DOM-интерфейс после завершения игровой сцены. */
    destroy() {
        this.root.remove();
    }
}

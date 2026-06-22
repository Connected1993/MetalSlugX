/** Показывает краткое состояние завершённого матча поверх игрового canvas. */
export class MatchStatusView {
    /** Создаёт скрытый DOM-баннер результата матча. */
    constructor(container = document.body) {
        this.root = document.createElement('div');
        this.root.className = 'match-status';
        this.root.hidden = true;
        container.appendChild(this.root);
    }

    /** Показывает итоговый текст матча. */
    show(message) {
        this.root.textContent = message;
        this.root.hidden = false;
    }

    /** Удаляет баннер завершённой игровой сцены. */
    destroy() {
        this.root.remove();
    }
}

/** Показывает уведомления и итоговое модальное окно поверх игрового canvas. */
export class MatchStatusView {
    /** Создаёт скрытый контейнер состояния матча. */
    constructor(container = document.body) {
        this.root = document.createElement('div');
        this.root.className = 'match-status';
        this.root.hidden = true;
        this.onAction = null;
        this.handleAction = () => this.onAction?.();
        container.appendChild(this.root);
    }

    /** Показывает краткое уведомление без блокировки игры. */
    show(message) {
        this.onAction = null;
        this.root.className = 'match-status match-status--banner';
        this.root.textContent = message;
        this.root.hidden = false;
    }

    /** Затемняет игру и показывает результат с доступным действием. */
    showResult({ message, actionLabel, onAction }) {
        this.onAction = onAction;
        this.root.className = 'match-status match-status--modal';
        this.root.replaceChildren();

        const dialog = document.createElement('section');
        dialog.className = 'match-status-dialog';
        dialog.setAttribute('role', 'dialog');
        dialog.setAttribute('aria-modal', 'true');

        const title = document.createElement('h2');
        title.textContent = message;

        const action = document.createElement('button');
        action.className = 'primary-command';
        action.type = 'button';
        action.textContent = actionLabel;
        action.addEventListener('click', this.handleAction, { once: true });

        dialog.append(title, action);
        this.root.appendChild(dialog);
        this.root.hidden = false;
        action.focus();
    }

    /** Удаляет итоговый интерфейс завершённой игровой сцены. */
    destroy() {
        this.root.remove();
        this.onAction = null;
    }
}

import { NETWORK } from '../../config/runtimeConfig.js';

/** Создаёт DOM-интерфейс создания, подключения и ожидания игровой комнаты. */
export class LobbyView {
    /** Строит элементы lobby и регистрирует локальные обработчики формы. */
    constructor(container = document.body) {
        this.root = document.createElement('section');
        this.root.className = 'lobby-panel';
        this.root.innerHTML = `
            <h1>Metal Slug X</h1>
            <p class="lobby-status" data-role="status">Подключение...</p>
            <button class="primary-command" data-role="solo" type="button">Играть одному</button>
            <button class="primary-command" data-role="create" type="button">Создать комнату</button>
            <form data-role="join">
                <label for="room-code">Код комнаты</label>
                <div class="join-row">
                    <input id="room-code" name="room" autocomplete="off" required>
                    <button type="submit">Войти</button>
                </div>
            </form>
        `;
        container.appendChild(this.root);
        this.status = this.root.querySelector('[data-role="status"]');
        this.soloButton = this.root.querySelector('[data-role="solo"]');
        this.createButton = this.root.querySelector('[data-role="create"]');
        this.joinForm = this.root.querySelector('[data-role="join"]');
        this.roomInput = this.root.querySelector('[name="room"]');
        this.roomInput.maxLength = NETWORK.MAX_ROOM_CODE_LENGTH;
        this.onCreate = null;
        this.onJoin = null;
        this.onSolo = null;
        this.handleSolo = () => this.onSolo?.();
        this.handleCreate = () => this.onCreate?.();
        this.handleJoin = event => {
            event.preventDefault();
            this.onJoin?.(this.roomInput.value.trim().toUpperCase());
        };
        this.soloButton.addEventListener('click', this.handleSolo);
        this.createButton.addEventListener('click', this.handleCreate);
        this.joinForm.addEventListener('submit', this.handleJoin);
    }

    /** Назначает команды создания и подключения, вызываемые пользовательскими действиями. */
    setActions({ onCreate, onJoin, onSolo }) {
        this.onCreate = onCreate;
        this.onJoin = onJoin;
        this.onSolo = onSolo;
    }

    /** Показывает готовность соединения и разблокирует команды lobby. */
    showReady() {
        this.status.textContent = 'Сервер подключён';
        this.setBusy(false);
    }

    /** Показывает код комнаты и количество подключённых игроков. */
    showWaiting(roomId, playerCount, maxPlayers) {
        this.status.textContent = `Комната ${roomId}: ${playerCount}/${maxPlayers}`;
        this.setBusy(true);
    }

    /** Показывает сетевую ошибку и возвращает доступность команд. */
    showError(message) {
        this.status.textContent = message;
        this.status.classList.add('error');
        this.setBusy(false);
    }

    /** Блокирует либо разрешает команды создания и подключения. */
    setBusy(busy) {
        this.createButton.disabled = busy;
        this.roomInput.disabled = busy;
        this.joinForm.querySelector('button').disabled = busy;
        if (!busy) this.status.classList.remove('error');
    }

    /** Показывает основной экран lobby. */
    show() {
        this.root.hidden = false;
    }

    /** Скрывает основной экран lobby. */
    hide() {
        this.root.hidden = true;
    }

    /** Удаляет обработчики и DOM-элементы завершённой lobby-сцены. */
    destroy() {
        this.createButton.removeEventListener('click', this.handleCreate);
        this.joinForm.removeEventListener('submit', this.handleJoin);
        this.soloButton.removeEventListener('click', this.handleSolo);
        this.root.remove();
    }
}

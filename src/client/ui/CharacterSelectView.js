/** Создаёт DOM-экран выбора визуального персонажа перед запуском матча. */
export class CharacterSelectView {
    /** Строит карточки персонажей и локальные обработчики выбора. */
    constructor(characters, container = document.body) {
        this.characters = characters;
        this.selectedCharacterId = characters[0]?.id ?? null;
        this.onConfirm = null;
        this.onBack = null;

        this.root = document.createElement('section');
        this.root.className = 'character-select';
        this.root.hidden = true;
        this.root.innerHTML = `
            <h2>Выберите персонажа</h2>
            <div class="character-grid" data-role="characters"></div>
            <div class="character-actions">
                <button data-role="back" type="button">Назад</button>
                <button class="primary-command" data-role="confirm" type="button">
                    Продолжить
                </button>
            </div>
        `;

        this.grid = this.root.querySelector('[data-role="characters"]');
        this.backButton = this.root.querySelector('[data-role="back"]');
        this.confirmButton = this.root.querySelector('[data-role="confirm"]');
        this.cards = new Map();

        characters.forEach(character => {
            const card = document.createElement('button');
            card.className = 'character-card';
            card.type = 'button';
            card.dataset.characterId = character.id;
            card.innerHTML = `
                <img src="${character.previewUrl}" alt="">
                <strong>${character.name}</strong>
                <span>${character.description}</span>
            `;
            this.grid.appendChild(card);
            this.cards.set(character.id, card);
        });

        this.handleGridClick = event => {
            const card = event.target.closest('[data-character-id]');
            if (!card || !this.grid.contains(card)) return;
            this.select(card.dataset.characterId);
        };
        this.handleBack = () => this.onBack?.();
        this.handleConfirm = () => {
            if (this.selectedCharacterId) {
                this.onConfirm?.(this.selectedCharacterId);
            }
        };

        this.grid.addEventListener('click', this.handleGridClick);
        this.backButton.addEventListener('click', this.handleBack);
        this.confirmButton.addEventListener('click', this.handleConfirm);
        container.appendChild(this.root);
        this.select(this.selectedCharacterId);
    }

    /** Назначает действия подтверждения выбора и возврата в lobby. */
    setActions({ onConfirm, onBack }) {
        this.onConfirm = onConfirm;
        this.onBack = onBack;
    }

    /** Показывает экран и восстанавливает переданный допустимый выбор. */
    show(selectedCharacterId) {
        this.select(
            this.cards.has(selectedCharacterId)
                ? selectedCharacterId
                : this.characters[0]?.id,
        );
        this.root.hidden = false;
    }

    /** Скрывает экран выбора без сброса текущего персонажа. */
    hide() {
        this.root.hidden = true;
    }

    /** Выбирает существующую карточку и обновляет её визуальное состояние. */
    select(characterId) {
        if (!this.cards.has(characterId)) return;
        this.selectedCharacterId = characterId;
        this.cards.forEach((card, id) => {
            const selected = id === characterId;
            card.classList.toggle('selected', selected);
            card.setAttribute('aria-pressed', String(selected));
        });
    }

    /** Удаляет DOM и зарегистрированные обработчики завершённого экрана. */
    destroy() {
        this.grid.removeEventListener('click', this.handleGridClick);
        this.backButton.removeEventListener('click', this.handleBack);
        this.confirmButton.removeEventListener('click', this.handleConfirm);
        this.root.remove();
    }
}

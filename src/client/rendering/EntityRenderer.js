import { ENTITY_KINDS } from '../../shared/domain/constants.js';

/** Синхронизирует Phaser-представления с интерполированными серверными снапшотами. */
export class EntityRenderer {
    /** Создаёт пустой индекс представлений и сохраняет фабрику. */
    constructor(factory) {
        this.factory = factory;
        this.views = new Map();
        this.entities = [];
    }

    /** Создаёт, обновляет и удаляет представления согласно текущему снапшоту. */
    sync(snapshot) {
        const entities = [...snapshot.entities, ...snapshot.projectiles];
        const activeIds = new Set(entities.map(entity => entity.id));
        entities.forEach(entity => this.updateEntity(entity));
        this.views.forEach((view, id) => {
            if (activeIds.has(id)) return;
            this.destroyView(view);
            this.views.delete(id);
        });
        this.entities = snapshot.entities;
    }

    /** Обновляет позицию, направление и анимацию отдельной сущности. */
    updateEntity(entity) {
        let view = this.views.get(entity.id);
        if (view && view.profileId !== entity.visualProfileId) {
            this.destroyView(view);
            this.views.delete(entity.id);
            view = null;
        }
        view ??= this.createView(entity);
        view.sprite.setPosition(entity.x, entity.y);
        view.sprite.setFlipX(entity.facing !== view.profile.nativeFacing);
        this.updateOutlinePosition(view, entity);
        this.applyHitEffect(view, entity);
        this.applyAnimation(view, entity);
    }

    /** Размещает копии контура вокруг основного спрайта сущности. */
    updateOutlinePosition(view, entity) {
        const outline = view.profile.hitOutline;
        if (!outline) return;

        // Определяем, нужно ли переворачивать спрайты контура в зависимости от направления сущности
        const flipX = entity.facing !== view.profile.nativeFacing;

        // перебераем все спрайты контура и обновляем их позицию относительно основного спрайта
        view.outlineSprites.forEach(({ direction, sprite }) => {
            sprite.setPosition(
                entity.x + direction.x * outline.thickness,
                entity.y + direction.y * outline.thickness,
            );
            // Устанавливаем глубину слоя для контура
            sprite.setFlipX(flipX);
        });
    }

    /** Показывает контур только на время подтверждённого попадания. */
    applyHitEffect(view, entity) {
        view.outlineSprites.forEach(({ sprite }) => {
            sprite.setVisible(entity.hit);
        });
    }

    /** Создаёт отсутствующее представление и сохраняет его по идентификатору. */
    createView(entity) {
        const view = this.factory.create(entity);
        this.views.set(entity.id, view);
        return view;
    }

    /** Выбирает animation key из состояния и воспроизводимого варианта смерти. */
    applyAnimation(view, entity) {
        const configured = view.profile.animations[entity.state];
        const animationKey = Array.isArray(configured) && configured.length > 0
            ? configured[entity.deathVariant % configured.length]
            : configured;
        if (!animationKey || view.animationKey === animationKey) return;
        view.animationKey = animationKey;
        [view.sprite, ...view.outlineSprites.map(({ sprite }) => sprite)]
            .forEach(sprite => sprite.play(animationKey, true));
    }

    /** Возвращает живых игроков для группового слежения камеры. */
    getCameraTargets() {
        return this.entities
            .filter(entity => entity.kind === ENTITY_KINDS.PLAYER && !entity.dead)
            .map(entity => ({ x: entity.x, dead: entity.dead }));
    }

    /** Удаляет все Phaser-представления при завершении сцены. */
    destroy() {
        this.views.forEach(view => this.destroyView(view));
        this.views.clear();
        this.entities = [];
    }

    /** Удаляет основной спрайт сущности и созданные для него контуры. */
    destroyView(view) {
        view.sprite.destroy();
        view.outlineSprites.forEach(({ sprite }) => sprite.destroy());
    }
}

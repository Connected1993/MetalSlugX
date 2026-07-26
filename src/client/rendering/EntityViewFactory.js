// Направления для создания контура
const OUTLINE_DIRECTION = Object.freeze([
    // влево, вправо, вверх, вниз
    Object.freeze({ x: -1, y: 0 }),
    Object.freeze({ x: 1, y: 0 }),
    Object.freeze({ x: 0, y: -1 }),
    Object.freeze({ x: 0, y: 1 }),
]);
/** Создаёт Phaser-представления сущностей по зарегистрированным визуальным профилям. */
export class EntityViewFactory {
    /** Сохраняет сцену и реестр клиентских визуальных профилей. */
    constructor(scene, registry) {
        this.scene = scene;
        this.registry = registry;
    }

    /** Создаёт спрайт сущности с настроенными origin, depth и направлением. */
    create(entity) {
        const profile = this.registry.getVisual(entity.visualProfileId);
        const sprite = this.scene.add.sprite(entity.x, entity.y, profile.defaultTextureKey, profile.defaultFrameKey)
            .setOrigin(profile.origin.x, profile.origin.y)
            .setDepth(profile.depth)
            .setFlipX(entity.facing !== profile.nativeFacing);
        return {
            id: entity.id,
            profileId: profile.id,
            profile,
            sprite,
            outlineSprites: this.createOutlineSprites(entity, profile),
            animationKey: null,
        };
    }
    /** Создает скрытые копии спрайта для контура при получении урона */
    createOutlineSprites(entity, profile) {
        // Если профиль не имеет контура, возвращаем пустой массив
        if (!profile.hitOutline) return [];

        // Создаем спрайты для каждой из направлений контура
        return OUTLINE_DIRECTION.map(direction => ({
                direction,
                sprite: this.scene.add.sprite(
                    entity.x,
                    entity.y,
                    profile.defaultTextureKey,
                    profile.defaultFrameKey,
                )
                // Устанавливаем цвет контура и прозрачность
                .setOrigin(profile.origin.x, profile.origin.y)
                // Устанавливаем глубину слоя для контура
                .setDepth(profile.depth - profile.hitOutline.depthOffset)
                // Устанавливаем цвет контура
                .setTintFill(profile.hitOutline.color)
                // Устанавливаем прозрачность контура
                .setVisible(false),
            }));
    }
}

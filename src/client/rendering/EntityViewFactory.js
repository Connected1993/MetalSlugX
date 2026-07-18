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
        const sprite = this.scene.add.sprite(entity.x, entity.y, profile.defaultTextureKey)
            .setOrigin(profile.origin.x, profile.origin.y)
            .setDepth(profile.depth)
            .setFlipX(entity.facing !== profile.nativeFacing);
        return {
            id: entity.id,
            profileId: profile.id,
            profile,
            sprite,
            animationKey: null,
        };
    }
}

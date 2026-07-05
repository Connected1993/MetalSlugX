import Phaser from 'phaser';
import { INPUT } from '../../config/runtimeConfig.js';
import { createNeutralInput } from '../../shared/protocol/NetworkProtocol.js';

/** Преобразует один локальный набор клавиш в последовательные сетевые команды. */
export class KeyboardInputSource {
    /** Создаёт Phaser-клавиши и начальное направление прицеливания. */
    constructor(scene, bindings = INPUT.BINDINGS) {
        this.scene = scene;
        this.sequence = 0;
        this.aimX = 1;
        this.keys = scene.input.keyboard.addKeys(this.toKeyCodeMap(bindings));
    }

    /** Считывает удерживаемые и импульсные действия в формате InputCommand. */
    read() {
        this.sequence += 1;
        const left = this.keys.left.isDown;
        const right = this.keys.right.isDown;
        const moveX = (left ? -1 : 0) + (right ? 1 : 0);
        if (moveX !== 0) this.aimX = moveX;
        return {
            ...createNeutralInput(this.sequence),
            moveX,
            aimX: this.aimX,
            jumpPressed: INPUT.JUMP_ON_HOLD ? this.keys.up.isDown : Phaser.Input.Keyboard.JustDown(this.keys.up),
            crouch: this.keys.down.isDown,
            run: this.keys.run.isDown,
            shootPressed: this.keys.shoot.isDown,
            reloadPressed: Phaser.Input.Keyboard.JustDown(this.keys.reload),
        };
    }

    /** Преобразует символьные привязки в коды клавиш Phaser. */
    toKeyCodeMap(bindings) {
        return Object.fromEntries(Object.entries(bindings).map(([action, key]) => {
            const keyCode = Phaser.Input.Keyboard.KeyCodes[key];
            if (keyCode === undefined) throw new Error(`Unknown keyboard binding: ${key}`);
            return [action, keyCode];
        }));
    }

    /** Освобождает созданные клавиши при завершении игровой сцены. */
    destroy() {
        Object.values(this.keys).forEach(key => key.destroy());
    }
}

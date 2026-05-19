import Phaser from 'phaser';
import { PLAYER_CONTROLS, createPlayerInput } from '../config/inputConfig.js';

export class KeyboardPlayerController {
    constructor(scene, bindings = PLAYER_CONTROLS.PLAYER_1, options = {}) {
        this.scene = scene;
        this.bindings = bindings;
        this.playerId = options.playerId ?? null;
        this.keys = scene.input.keyboard.addKeys(this.toKeyCodeMap(bindings));
    }

    getInput(frame = 0) {
        const left = this.keys.left?.isDown ?? false;
        const right = this.keys.right?.isDown ?? false;
        const moveX = (left ? -1 : 0) + (right ? 1 : 0);

        return createPlayerInput({
            frame,
            playerId: this.playerId,
            moveX,
            jump: this.keys.up?.isDown ?? false,
            crouch: this.keys.down?.isDown ?? false,
            run: this.keys.run?.isDown ?? false,
            shoot: this.keys.shoot?.isDown ?? false,
        });
    }

    toKeyCodeMap(bindings) {
        return Object.fromEntries(
            Object.entries(bindings).map(([action, key]) => [action, this.resolveKeyCode(key)])
        );
    }

    resolveKeyCode(key) {
        if (typeof key === 'number') {
            return key;
        }

        const keyCode = Phaser.Input.Keyboard.KeyCodes[key];
        if (keyCode === undefined) {
            throw new Error(`Unknown keyboard key binding: ${key}`);
        }

        return keyCode;
    }
}

import { describe, expect, it, vi } from 'vitest';
import { AnimationRegistry } from '../../src/client/rendering/AnimationRegistry.js';

describe('AnimationRegistry', () => {
    it('creates an animation from named atlas frames', () => {
        const scene = {
            anims: {
                exists: vi.fn(() => false),
                create: vi.fn(),
            },
        };
        const registry = new AnimationRegistry(scene, []);

        registry.create({
            id: 'player-run',
            textureKey: 'marco-atlas',
            frames: ['run_00', 'run_01'],
            frameRate: 10,
            repeat: -1,
        });

        expect(scene.anims.create).toHaveBeenCalledWith({
            key: 'player-run',
            frames: [
                { key: 'marco-atlas', frame: 'run_00' },
                { key: 'marco-atlas', frame: 'run_01' },
            ],
            frameRate: 10,
            repeat: -1,
        });
    });

    it('keeps support for numeric spritesheet frame ranges', () => {
        const scene = {
            anims: {
                exists: vi.fn(() => false),
                create: vi.fn(),
            },
        };
        const registry = new AnimationRegistry(scene, []);

        registry.create({
            id: 'soldier-run',
            textureKey: 'soldier-sheet',
            startFrame: 1,
            endFrame: 3,
            frameRate: 8,
            repeat: -1,
        });

        expect(scene.anims.create.mock.calls[0][0].frames).toEqual([
            { key: 'soldier-sheet', frame: 1 },
            { key: 'soldier-sheet', frame: 2 },
            { key: 'soldier-sheet', frame: 3 },
        ]);
    });
});

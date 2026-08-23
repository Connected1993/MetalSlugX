import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
    ANIMATION_MANIFEST,
    ASSET_MANIFEST,
    VISUAL_PROFILES,
} from '../../src/data/visualManifest.js';

describe('visual manifest', () => {
    it('keeps asset and animation identifiers unique', () => {
        const assetIds = ASSET_MANIFEST.map(asset => asset.id);
        const animationIds = ANIMATION_MANIFEST.map(animation => animation.id);

        expect(new Set(assetIds).size).toBe(assetIds.length);
        expect(new Set(animationIds).size).toBe(animationIds.length);
    });

    it('references existing Tarma atlas frames from every Tarma animation', () => {
        const atlas = JSON.parse(readFileSync(
            new URL('../../sprites/player2/tarma/tarma-atlas.json', import.meta.url),
            'utf8',
        ));
        const tarmaAnimations = ANIMATION_MANIFEST.filter(
            animation => animation.textureKey === 'tarma-atlas',
        );
        const profile = VISUAL_PROFILES.find(visual => visual.id === 'commando-tarma');

        expect(profile?.defaultTextureKey).toBe('tarma-atlas');
        tarmaAnimations.forEach(animation => {
            expect(animation.frames.length).toBeGreaterThan(0);
            animation.frames.forEach(frame => expect(atlas.frames).toHaveProperty(frame));
        });
    });

    it('references existing bazooka soldier and parachute atlas frames', () => {
        const atlas = JSON.parse(readFileSync(
            new URL('../../sprites/soldier-bazooka/soldier-bazooka-atlas.json', import.meta.url),
            'utf8',
        ));
        const animations = ANIMATION_MANIFEST.filter(
            animation => animation.textureKey === 'soldier-bazooka-atlas',
        );
        const profile = VISUAL_PROFILES.find(visual => visual.id === 'soldier-bazooka');

        expect(profile?.defaultTextureKey).toBe('soldier-bazooka-atlas');
        expect(profile?.attachments?.[0]?.id).toBe('parachute');
        animations.forEach(animation => {
            expect(animation.frames.length).toBeGreaterThan(0);
            animation.frames.forEach(frame => expect(atlas.frames).toHaveProperty(frame));
        });
    });
});

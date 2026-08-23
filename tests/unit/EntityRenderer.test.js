import { describe, expect, it, vi } from 'vitest';
import { EntityRenderer } from '../../src/client/rendering/EntityRenderer.js';
import { ACTOR_STATES } from '../../src/shared/domain/constants.js';

function createAttachment() {
    const sprite = {
        play: vi.fn(),
        setFlipX: vi.fn(),
        setPosition: vi.fn(),
        setVisible: vi.fn(),
        stop: vi.fn(),
    };
    return {
        animationKey: null,
        definition: {
            offset: { x: 0, y: -38 },
            flipWithFacing: false,
            animations: {
                [ACTOR_STATES.PARACHUTE]: 'parachute-descent',
                [ACTOR_STATES.LANDING]: 'parachute-destroy',
            },
        },
        sprite,
    };
}

describe('EntityRenderer attachments', () => {
    it('keeps the parachute bound to an airborne actor and hides it on the ground', () => {
        const renderer = new EntityRenderer({});
        const attachment = createAttachment();
        const view = {
            profile: { nativeFacing: -1 },
            attachments: [attachment],
        };
        const entity = {
            x: 430,
            y: 88,
            facing: -1,
            state: ACTOR_STATES.PARACHUTE,
        };

        renderer.updateAttachments(view, entity);
        expect(attachment.sprite.setPosition).toHaveBeenCalledWith(430, 50);
        expect(attachment.sprite.setVisible).toHaveBeenCalledWith(true);
        expect(attachment.sprite.play).toHaveBeenCalledWith('parachute-descent', true);

        renderer.updateAttachments(view, { ...entity, state: ACTOR_STATES.PATROL });
        expect(attachment.sprite.setVisible).toHaveBeenLastCalledWith(false);
        expect(attachment.sprite.stop).toHaveBeenCalled();
    });
});

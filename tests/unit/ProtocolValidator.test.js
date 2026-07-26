import { describe, expect, it } from 'vitest';
import { NETWORK } from '../../src/config/runtimeConfig.js';
import {
    createNeutralInput,
    createRoomRequest,
    inputCommandMessage,
    joinRoomRequest,
    NETWORK_ERROR_CODES,
} from '../../src/shared/protocol/NetworkProtocol.js';
import { ProtocolValidator } from '../../src/shared/protocol/ProtocolValidator.js';

describe('ProtocolValidator', () => {
    it('принимает корректную команду игрока', () => {
        const validator = new ProtocolValidator();
        const result = validator.validate(inputCommandMessage(createNeutralInput(1)));
        expect(result.ok).toBe(true);
    });

    it('отклоняет несовместимую версию протокола', () => {
        const validator = new ProtocolValidator();
        const message = inputCommandMessage(createNeutralInput(1));
        message.version = NETWORK.PROTOCOL_VERSION + 1;
        const result = validator.validate(message);
        expect(result.ok).toBe(false);
        expect(result.code).toBe(NETWORK_ERROR_CODES.VERSION_MISMATCH);
    });

    it('отклоняет ось вне разрешённого диапазона', () => {
        const validator = new ProtocolValidator();
        const message = inputCommandMessage({ ...createNeutralInput(1), moveX: 2 });
        expect(validator.validate(message).ok).toBe(false);
    });

    it('принимает выбор существующего персонажа для создания и входа в комнату', () => {
        const validator = new ProtocolValidator();
        expect(validator.validate(createRoomRequest('player1')).ok).toBe(true);
        const joinResult = validator.validate(joinRoomRequest(' ab12 ', 'player2'));
        expect(joinResult.ok).toBe(true);
        expect(joinResult.message.roomId).toBe('AB12');
    });

    it('отклоняет неизвестного персонажа комнаты', () => {
        const validator = new ProtocolValidator();
        const result = validator.validate(createRoomRequest('unknown'));
        expect(result.ok).toBe(false);
        expect(result.code).toBe(NETWORK_ERROR_CODES.INVALID_CHARACTER);
    });
});

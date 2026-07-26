import { INPUT, NETWORK } from '../../config/runtimeConfig.js';
import { getCharacter } from '../../data/characters.js';
import { NETWORK_ERROR_CODES, NETWORK_MESSAGE_TYPES } from './NetworkProtocol.js';

/** Проверяет структуру клиентских сообщений и нормализует допустимые команды. */
export class ProtocolValidator {
    /** Проверяет общую структуру, версию и полезную нагрузку известного сообщения. */
    validate(message) {
        if (!message || typeof message !== 'object' || typeof message.type !== 'string') {
            return this.failure(NETWORK_ERROR_CODES.INVALID_MESSAGE, 'Сообщение имеет неверную структуру.');
        }
        if (message.version !== NETWORK.PROTOCOL_VERSION) {
            return this.failure(NETWORK_ERROR_CODES.VERSION_MISMATCH, 'Версия протокола не поддерживается.');
        }

        switch (message.type) {
            case NETWORK_MESSAGE_TYPES.CREATE_ROOM:
                return this.validateCharacter(message);
            case NETWORK_MESSAGE_TYPES.JOIN_ROOM:
                return this.validateJoin(message);
            case NETWORK_MESSAGE_TYPES.INPUT_COMMAND:
                return this.validateInput(message);
            default:
                return this.failure(NETWORK_ERROR_CODES.INVALID_MESSAGE, 'Тип сообщения не поддерживается.');
        }
    }

    /** Проверяет и нормализует код комнаты для безопасного поиска. */
    validateJoin(message) {
        if (typeof message.roomId !== 'string') {
            return this.failure(NETWORK_ERROR_CODES.INVALID_MESSAGE, 'Код комнаты обязателен.');
        }
        const roomId = message.roomId.trim().toUpperCase();
        if (!roomId || roomId.length > NETWORK.MAX_ROOM_CODE_LENGTH) {
            return this.failure(NETWORK_ERROR_CODES.INVALID_MESSAGE, 'Код комнаты имеет неверную длину.');
        }
        return this.validateCharacter({ ...message, roomId });
    }

    /** Проверяет идентификатор выбранного игрового персонажа. */
    validateCharacter(message) {
        if (typeof message.characterId !== 'string' || !getCharacter(message.characterId)) {
            return this.failure(
                NETWORK_ERROR_CODES.INVALID_CHARACTER,
                'Неизвестный персонаж.',
            );
        }
        return this.success({ ...message, characterId: message.characterId });
    }

    /** Проверяет sequence, диапазоны осей и логические действия команды игрока. */
    validateInput(message) {
        const input = message.input;
        if (!input || !Number.isSafeInteger(input.sequence) || input.sequence < 0) {
            return this.failure(NETWORK_ERROR_CODES.INVALID_MESSAGE, 'Sequence команды должен быть целым неотрицательным числом.');
        }
        if (!this.isAxis(input.moveX) || !this.isAxis(input.aimX) || !this.isAxis(input.aimY)) {
            return this.failure(NETWORK_ERROR_CODES.INVALID_MESSAGE, 'Оси команды выходят за допустимый диапазон.');
        }

        const flags = ['jumpPressed', 'crouch', 'run', 'shootPressed', 'reloadPressed'];
        if (!flags.every(flag => typeof input[flag] === 'boolean')) {
            return this.failure(NETWORK_ERROR_CODES.INVALID_MESSAGE, 'Действия команды должны быть логическими значениями.');
        }
        return this.success({ ...message, input: { ...input } });
    }

    /** Определяет принадлежность числовой оси разрешённому нормализованному диапазону. */
    isAxis(value) {
        return Number.isFinite(value) && value >= INPUT.MIN_AXIS && value <= INPUT.MAX_AXIS;
    }

    /** Формирует успешный результат с нормализованным сообщением. */
    success(message) {
        return { ok: true, message };
    }

    /** Формирует отклонённый результат с машинным кодом и русским описанием. */
    failure(code, message) {
        return { ok: false, code, message };
    }
}

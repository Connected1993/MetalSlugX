/** Выводит структурированные события сервера через предоставленный журнал. */
export class ServerLogger {
    /** Сохраняет совместимый с console приёмник сообщений. */
    constructor(sink = console) {
        this.sink = sink;
    }

    /** Записывает информационное событие с дополнительными полями. */
    info(event, fields = {}) {
        this.sink.log(JSON.stringify({ level: 'info', event, ...fields }));
    }

    /** Записывает ошибку с нормализованным текстом исключения. */
    error(event, error, fields = {}) {
        this.sink.error(JSON.stringify({
            level: 'error',
            event,
            message: error instanceof Error ? error.message : String(error),
            ...fields,
        }));
    }
}

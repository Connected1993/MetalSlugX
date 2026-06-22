export class NetworkClient {
    constructor(url) {
        this.url = url;
        this.ws = null;
        this.roomId = null;
        this.playerId = null;
        this.handlers = new Map();
    }

    // Подключается к серверу
    connect() {
        this.ws = new WebSocket(this.url);

        this.ws.addEventListener('message', event => {
            const msg = JSON.parse(event.data);
            this.emit(msg.type, msg);
        });

        return new Promise(resolve => {
            this.ws.addEventListener('open', resolve, { once: true });
        });
    }

    // Регистрирует обработчик для типа сообщения
    on(type, handler) {
        this.handlers.set(type, handler);
    }

    // Вызывает обработчик для типа сообщения
    emit(type, msg) {
        this.handlers.get(type)?.(msg);
    }

    // Отправляет сообщение на сервер
    send(msg) {
        if (this.ws?.readyState == WebSocket.OPEN) {
            this.ws.send(JSON.stringify(msg));
        }
    }

    // Создает комнату на сервере
    createRoom() {
        this.send({ type: 'createRoom' });
    }

    // Присоединяется к комнате на сервере
    joinRoom(roomId) {
        this.send({ type: 'joinRoom', roomId });
    }

    // Отправляет игровые действия на сервер
    sendInputs(inputs) {
        this.send({
            type: 'input_batch',
            roomId: this.roomId,
            playerId: this.playerId,
            frame: inputs.at(-1)?.frame ?? 0,
            inputs
        })
    }
}
import { WebSocket } from 'ws';
import { afterEach, describe, expect, it } from 'vitest';
import { GameServer } from '../../src/server/GameServer.js';
import { ServerLogger } from '../../src/server/ServerLogger.js';
import {
    createRoomRequest,
    joinRoomRequest,
    NETWORK_MESSAGE_TYPES,
} from '../../src/shared/protocol/NetworkProtocol.js';

function openSocket(url) {
    return new Promise((resolve, reject) => {
        const socket = new WebSocket(url);
        socket.once('open', () => resolve(socket));
        socket.once('error', reject);
    });
}

function createInbox(socket) {
    const messages = [];
    const waiters = [];
    socket.on('message', raw => {
        const message = JSON.parse(raw.toString());
        const waiterIndex = waiters.findIndex(waiter => waiter.type === message.type);
        if (waiterIndex >= 0) {
            const [waiter] = waiters.splice(waiterIndex, 1);
            waiter.resolve(message);
            return;
        }
        messages.push(message);
    });
    return {
        waitFor(type) {
            const index = messages.findIndex(message => message.type === type);
            if (index >= 0) return Promise.resolve(messages.splice(index, 1)[0]);
            return new Promise(resolve => waiters.push({ type, resolve }));
        },
    };
}

describe('GameServer', () => {
    let server;
    const sockets = [];

    afterEach(async () => {
        sockets.forEach(socket => socket.terminate());
        if (server) await server.stop();
    });

    it('запускает матч двух клиентов и рассылает одинаковый снапшот', async () => {
        const silentSink = { log() {}, error() {} };
        server = new GameServer({ port: 0, logger: new ServerLogger(silentSink) });
        const port = await server.start();
        const first = await openSocket(`ws://127.0.0.1:${port}`);
        const second = await openSocket(`ws://127.0.0.1:${port}`);
        sockets.push(first, second);
        const firstInbox = createInbox(first);
        const secondInbox = createInbox(second);

        first.send(JSON.stringify(createRoomRequest('player1')));
        const assignment = await firstInbox.waitFor(NETWORK_MESSAGE_TYPES.ROOM_JOINED);
        second.send(JSON.stringify(joinRoomRequest(assignment.roomId, 'player2')));

        const [firstStart, secondStart] = await Promise.all([
            firstInbox.waitFor(NETWORK_MESSAGE_TYPES.GAME_START),
            secondInbox.waitFor(NETWORK_MESSAGE_TYPES.GAME_START),
        ]);
        expect(firstStart.levelId).toBe(secondStart.levelId);

        const [firstSnapshot, secondSnapshot] = await Promise.all([
            firstInbox.waitFor(NETWORK_MESSAGE_TYPES.WORLD_SNAPSHOT),
            secondInbox.waitFor(NETWORK_MESSAGE_TYPES.WORLD_SNAPSHOT),
        ]);
        expect(firstSnapshot.snapshot.frame).toBe(secondSnapshot.snapshot.frame);
        expect(firstSnapshot.snapshot.entities).toEqual(secondSnapshot.snapshot.entities);
        expect(firstSnapshot.snapshot.entities.find(entity => entity.id === 'player-1')?.visualProfileId)
            .toBe('commando');
        expect(firstSnapshot.snapshot.entities.find(entity => entity.id === 'player-2')?.visualProfileId)
            .toBe('commando-tarma');
    });
});

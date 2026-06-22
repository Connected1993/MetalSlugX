import { WebSocketServer } from "ws";
import { PLAYER } from "../config/playerConfig";

const PORT = process.env.PORT || 8100;
// скорость обмена данными в секунду
const TICK_RATE = 60;
// 
const FIXED_DELTA_MS = 1000 / TICK_RATE;

const rooms = new Map();

const wss = new WebSocketServer({ port: PORT});

wss.on('connection', ws => {
    ws.playerId = null;
    ws.roomId = null;

    ws.on('message', raw => {
        let msg;
        try {
            msg = JSON.parse(raw);
        } catch {
            send(ws, {type: 'error', message: 'Bad JSON'});
            return;
        }

        if (msg.type === 'create_room') {
            createRoom(ws);
        }

        if (msg.type === 'join_room') {
            joinRoom(ws);
        }

        if (msg.type === 'input_batch') {
            handleInput(ws, msg);
        }

    });

    ws.on('close', () => {
        closeRoom(ws.roomId, 'player_disconnected');
    });
});

function createRoom(ws){
    const roomId = Math.random().toString(36).slice(2,6).toUpperCase();

    const room = {
        id: roomId,
        clients: new Map(),
        inputs: new Map(),
        frame: 0,
        world: createInitialWorld(),
        timer: null,
    }

    rooms.set(roomId, room);
    attachClient(room, ws, 'player-1');
}

function joinRoom(ws, roomId) {
    const room = rooms.get(roomId);

    if (!room) {
        send(ws, { type: 'error', mesage: 'Room not found'});
        return;
    }

    if (room.clients.size >= 2) {
        send(ws, {type: 'error', message: 'Room is full'});
    }

    attachClient(room, ws , 'player-2');

    // Если в комнате уже 2 игрока, запускаем игру
    if (room.clients.size === 2) {
        startRoom(room);
    }
}

function attachClient(room, ws, playerId) {
    ws.roomId = room.id;
    ws.playerId = playerId;

    room.clients.set(playerId, ws);
    room.inputs.set(playerId, []);

    send(ws, {
        type: 'room_joined',
        roomId: room.id,
        playerId
    })
}

function startRoom(room) {
    broadcast(room, {
        type: 'game_start',
        roomId: room.id,
        leavelId: 'mission1',
    });

    room.timer = setInterval(()=>{
        room.frame += 1;

        const input1 = consumeInput(room, 'player-1', room.frame);
        const input2 = consumeInput(room, 'player-2', room.frame);
        updateServerWorld(room.world, FIXED_DELTA_MS, [input1, input2]);

        broadcast(room, {
            type: 'world_snapshot',
            snapshot: createSnapshot(room),
        });
    }, FIXED_DELTA_MS);

}

function handleInput(ws, msg) {
    const room = rooms.get(ws.roomId);
    if (!room) return;

    const playerId = ws.playerId;
    const queue = room.inputs.get(playerId);

    if (!queue) return;

    for (const input of msg.inputs ?? []) {
        queue.push({
            ...input,
            playerId
        });
    }
}

function consumeInput(room, playerId, frame) {
    const queue = room.inputs.get(playerId) ?? [];
    const input = queue.shift();

    return input ?? {
        frame,
        playerId,
        moveX: 0,
        jump: false,
        crouch: false,
        run: false,
        shoot: false,
        reload: false,
        aimX: 0,
        aimY: 0,
    };
}

function send(ws, msg) {
    if (ws.readyState == ws.OPEN) {
        ws.send(JSON.stringify(msg));
    }
}

function broadcast(room, msg) {
    for (const ws of room.clients.values()) {
        send(ws, msg);
    }
}

function closeRoom(roomId, reason) {
    if (!roomId) return;

    const room = rooms.get(roomId);

    if (!room) return;

    clearInterval(room.timer);
    broadcast(room, {type: 'room_closed', reason});
    rooms.delete(roomId);
}

console.log(`WebSocket server listening on :${PORT}`);

function createInitialWorld() {
    return {
        levelId: 'mission1',
        players: [
            { id: 'player-1', x: 50, y: 248, hp: 5, facing: 1, dead: false },
            { id: 'player-2', x: 80, y: 248, hp: 5, facing: 1, dead: false },
        ],
        enemies: [],
        projectiles: [],
    };
}


function updateServerWorld(world, deltaMs, inputs) {
    const dt = deltaMs / 1000;

    for (const input of inputs) {
        const player = world.players.find( p=> p.id === input.playerId);

        if (!player || player.dead) continue;

        const speed = input.run ? PLAYER.RUN_SPEED : PLAYER.MOVE_SPEED;
        const moveX = Math.max(-1, Math.min(1,input.moveX ?? 0)); 
        
        if (moveX !== 0) {
            player.x += moveX * speed * dt;
            player.facing = moveX > 0 ? 1: -1;
        }

        player.x = Math.max(0, Math.min(2651, player.x));
    }
}

function createSnapshot(room) {
    const world = room.world;

    return {
        frame: room.frame,
        levelId: world.levelId,
        entities: [
            ...world.players.map(p => ({
                id: p.id,
                type: 'player',
                team: 'player',
                x: p.x,
                y: p.y,
                hp: p.hp,
                state: 'ground',
                facing: p.facing,
                dead: p.dead
            }))
        ]
    }
}

import { NETWORK } from '../config/runtimeConfig.js';
import { GameServer } from './GameServer.js';

const configuredPort = Number(process.env.PORT ?? NETWORK.SERVER_PORT);
const server = new GameServer({ port: configuredPort });

await server.start();

const shutdown = async () => {
    await server.stop();
    process.exitCode = 0;
};

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);

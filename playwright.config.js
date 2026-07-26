import { defineConfig } from '@playwright/test';

export default defineConfig({
    testDir: './tests/e2e',
    timeout: 30000,
    fullyParallel: false,
    workers: 1,
    use: {
        baseURL: 'http://127.0.0.1:4173',
        channel: 'msedge',
        headless: true,
        viewport: { width: 1280, height: 720 },
    },
    webServer: [
        {
            command: 'npm run server',
            port: 8100,
            reuseExistingServer: true,
            timeout: 15000,
        },
        {
            command: 'npm run dev -- --host 127.0.0.1 --port 4173',
            url: 'http://127.0.0.1:4173',
            env: {
                VITE_WS_URL: 'ws://127.0.0.1:8100',
            },
            reuseExistingServer: true,
            timeout: 15000,
        },
    ],
});

import { cpSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';

const ROOT_DIR = fileURLToPath(new URL('.', import.meta.url));
const BUILD_DIR = 'dist';
const SPRITES_DIR = 'sprites';

function copySpritesPlugin() {
    return {
        name: 'copy-sprites',
        closeBundle() {
            const source = resolve(ROOT_DIR, SPRITES_DIR);
            const target = resolve(ROOT_DIR, BUILD_DIR, SPRITES_DIR);
            if (!existsSync(source)) return;
            cpSync(source, target, { recursive: true });
        },
    };
}

export default defineConfig({
    root: '',
    plugins: [copySpritesPlugin()],
    build: {
        outDir: BUILD_DIR,
        emptyOutDir: true,
    },
});

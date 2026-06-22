import js from '@eslint/js';
import globals from 'globals';

export default [
    {
        ignores: ['dist/**', 'node_modules/**', 'sprites/**', 'debug/**', 'plans/**'],
    },
    js.configs.recommended,
    {
        files: ['src/**/*.js'],
        languageOptions: {
            ecmaVersion: 'latest',
            sourceType: 'module',
        },
        rules: {
            'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
            'no-magic-numbers': ['error', {
                ignore: [-1, 0, 1],
                ignoreArrayIndexes: true,
                ignoreDefaultValues: true,
                enforceConst: true,
                detectObjects: false,
            }],
        },
    },
    {
        files: ['src/client/**/*.js', 'src/scenes/**/*.js', 'src/index.js', 'src/config/gameConfig.js'],
        languageOptions: {
            globals: globals.browser,
        },
    },
    {
        files: ['src/server/**/*.js'],
        languageOptions: {
            globals: globals.node,
        },
    },
    {
        files: ['src/data/**/*.js', 'src/config/**/*.js', 'tests/**/*.js', 'eslint.config.js', 'scripts/**/*.js'],
        languageOptions: {
            globals: { ...globals.node, ...globals.browser },
        },
        rules: {
            'no-magic-numbers': 'off',
        },
    },
];

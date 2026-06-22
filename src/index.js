import Phaser from 'phaser';
import gameConfig from './config/gameConfig.js';

const game = new Phaser.Game(gameConfig);
if (import.meta.env.DEV) window.__METAL_SLUG_GAME__ = game;

/**
 * index.js - Точка входа игры Metal Slug X
 *
 * Создаёт экземпляр Phaser.Game с конфигурацией.
 */

import Phaser from 'phaser';
import gameConfig from './config/gameConfig.js';

const game = new Phaser.Game(gameConfig);

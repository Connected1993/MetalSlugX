/**
 * Конфигурация игры Phaser
 * Централизованное место для всех настроек игры, таких как размеры экрана, физика, сцены и т.д.
 */

import Phaser from 'phaser';
import { BootScene } from '../scenes/BootScene';;
import { MainScene } from "../scenes/MainScene";

const gameConfig = {
    type: Phaser.AUTO, // Phaser будет выбирать между WebGL и Canvas
    parent: 'game',
    width: window.innerWidth,
    height: window.innerHeight,
    render: {
        pixelArt: true, // Включаем пиксельную графику
    },
    physics: {
        default: 'arcade', // Используем физику Arcade
        arcade: {
            gravity: { y:300 },
            debug: false, 
        },
    },
    // Регистрируем сцены, которые будут использоваться в игре
    scene: [BootScene, MainScene]
}

export default gameConfig;
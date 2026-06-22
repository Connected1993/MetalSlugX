import Phaser from 'phaser';
import { BootScene } from '../scenes/BootScene.js';
import { LobbyScene } from '../scenes/LobbyScene.js';
import { MainScene } from '../scenes/MainScene.js';

const gameConfig = {
    type: Phaser.AUTO,
    parent: 'game',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#101215',
    render: {
        pixelArt: true,
        antialias: false,
    },
    scene: [BootScene, LobbyScene, MainScene],
};

export default gameConfig;

/**
 * MainScene.js - Основная игровая сцена
 *
 * Оркестрирует системы: карту, камеру, игрока, ввод.
 * Вся тяжёлая логика вынесена в отдельные модули.
 */

import Phaser from 'phaser';
import { CameraManager } from '../systems/CameraManager.js';
import { MapBuilder } from '../systems/MapBuilder.js';
import { GroundLine } from '../systems/GroundLine.js';
import { Player } from '../entities/Player.js';
import { Enemy } from '../entities/Enemy.js';
import { ASSETS, BACKGROUND, CAMERA, LEVEL1_FRAME_ORDER } from '../config/constants.js';
import { Bullet } from '../entities/Bullet.js';

export class MainScene extends Phaser.Scene {
    constructor() {
        super({ key: 'MainScene' });
        this.frameCount = 0;
        this.enemyDebugEnabled = false;
        this.enemyDebugSampleElapsed = 0;
    }

    create() {
        // Отладочный текст для отображения количества кадров
        this.frameText = this.add.text(10, 10, 'Frames: 0', { fontSize: '16px', color: '#ffffff' });

        // 1. Собираем карту из фреймов атласа
        const mapBuilder = new MapBuilder(this);
        const map = mapBuilder.build(ASSETS.LEVEL1_BG.KEY, LEVEL1_FRAME_ORDER);
        this.physics.world.setBounds(0, 0, map.width, map.height);

        // const gradientMidY = Math.floor(map.height / 2);
        // this.skyBg = this.add.graphics()
        //     .setDepth(-10)
        //     .setScrollFactor(0.2, 1);
        // this.skyBg.fillGradientStyle(0xd7f0f7, 0xd7f0f7, 0x90b8d0, 0x90b8d0, 1);
        // this.skyBg.fillRect(0, 0, map.width, gradientMidY);
        // this.skyBg.fillGradientStyle(0x90b8d0, 0x90b8d0, 0xd0f0f0, 0xd0f0f0, 1);
        // this.skyBg.fillRect(0, gradientMidY, map.width, map.height - gradientMidY);

        const cloudsTexture = this.textures.get(ASSETS.CLOUDS.KEY).getSourceImage();
         // скорость движения облаков в пикселях в секунду
        this.cloudSpeed = 8;
        // случайное направление для облаков (влево или вправо)
        this.cloudDirection = Phaser.Math.Between(0, 1) === 0 ? -1 : 1; 
        // создаём тайлспрайт для облаков, который будет повторяться по горизонтали
        this.cloudsLayer = this.add.tileSprite(
            0,
            BACKGROUND.CLOUDS_Y,
            map.width,
            cloudsTexture.height,
            ASSETS.CLOUDS.KEY
        )
        // случайная вертикальная позиция для вариации
        .setOrigin(0, Phaser.Math.FloatBetween(0.3, 0.7)) 
        .setDepth(BACKGROUND.CLOUDS_DEPTH)
        .setScrollFactor(BACKGROUND.CLOUDS_SCROLL_FACTOR, 1);

        // 2. Загружаем линию поверхности
        const groundData = this.cache.json.get('mission1-ground');
        this.groundLine = new GroundLine(groundData.groundLine, groundData.boundaries);

        // Отладка: рисуем линию поверхности (зелёная линия)
        this.groundLine.drawDebug(this);

        // 3. Настраиваем камеру
        this.cameraManager = new CameraManager(this);
        this.cameraManager.setup(map.width, map.height);

        // 4. Создаём игрока на стартовой позиции из ground data
        this.player = new Player(
            this,
            groundData.playerStart.x,
            groundData.playerStart.y,
            ASSETS.PLAYER_IDLE.KEY
        );

        // Привязываем игрока к линии поверхности
        this.player.setGroundLine(this.groundLine);

        // 5. Создаём группы для пуль
        this.bullets = this.createBulletGroup();
        this.enemyBullets = this.createBulletGroup(20);

        // 6. Создаём врагов из данных уровня
        this.enemySprites = this.physics.add.group();
        this.enemies = this.createEnemies(groundData.enemies ?? []);

        // 7. Настраиваем управление камерой (стрелки)
        this.cursors = this.input.keyboard.createCursorKeys();
        this.input.keyboard.on('keydown-F2', () => this.toggleEnemyDebug());
        this.input.keyboard.on('keydown-F3', () => this.dumpEnemyDebug());

        // 8. Настраиваем боевые overlap'ы
        this.physics.add.overlap(this.enemyBullets, this.player.sprite, this.handleEnemyBulletHitPlayer, null, this);
    }

    update(time, delta) {

        // this.cloudsLayer.tilePositionX += this.cloudSpeed * (delta / 1000) * this.cloudDirection;

        // Обработка стрелок — ручной скроллинг камеры
        if (this.cursors.left.isDown) {
            this.cameraManager.scrollBy(-CAMERA.SCROLL_SPEED);
        }
        if (this.cursors.right.isDown) {
            this.cameraManager.scrollBy(CAMERA.SCROLL_SPEED);
        }

        // Обновление игрока (WASD движение + привязка к поверхности)
        this.player.update(delta);
        this.enemies.forEach(enemy => {
            if (this.shouldUpdateEnemy(enemy)) {
                enemy.update(delta, this.player);
            }
        });

        if (this.enemyDebugEnabled) {
            this.enemyDebugSampleElapsed += delta;
            if (this.enemyDebugSampleElapsed >= 250) {
                this.enemyDebugSampleElapsed = 0;
                this.sendEnemyDebugLog('sample');
            }
        }

        // Камера следит за игроком по X
        this.cameraManager.followX(this.player.x);

        // Обновление камеры (clamp)
        this.cameraManager.update();

        
        // Отображаем текущую анимацию и кадр игрока
        const sprite = this.player.sprite;
        // Получаем текущую анимацию и кадр
        const currentAnim = sprite.anims.currentAnim;
        const currentFrame = sprite.anims.currentFrame;

        // Пересчитываем позицию текста с учётом зума и скролла камеры
        const zoom = this.cameraManager.zoom;
        const offsetX = this.cameraManager.offsetX;
        const offsetY = this.cameraManager.offsetY;
        const scrollX = this.cameraManager.cam.scrollX;
        const scrollY = this.cameraManager.cam.scrollY;

        // Экранная позиция (20, 20) → мировая с учётом zoom и offset
        const worldX = scrollX + 20 / zoom + offsetX;
        const worldY = scrollY + 20 / zoom + offsetY;

        this.frameText.setPosition(worldX, worldY);

        if (currentAnim && currentFrame) {
            this.frameText.setText(
                 `Animation: ${currentAnim.key}\n`+
                 `Frame: ${currentFrame.index + 1} / ${currentAnim.frames.length}`
            );
        } else {
            this.frameText.setText('No animation');
        }

    }

    createBulletGroup(maxSize = 30) {
        return this.physics.add.group({
            classType: Bullet,
            maxSize,
            runChildUpdate: true,
            defaultKey: 'bullet',
        });
    }

    createEnemies(enemyEntries) {
        return enemyEntries.map((entry, index) => {
            const enemy = new Enemy(
                this,
                entry.x,
                this.groundLine.getGroundY(entry.x),
                'soldier-run',
                {
                    patrolMinX: entry.patrolMinX,
                    patrolMaxX: entry.patrolMaxX,
                    hp: entry.hp,
                    facing: entry.facing,
                    animationKeys: {
                        idle: 'soldier-idle',
                        patrol: 'soldier-patrol',
                        alert: 'soldier-patrol',
                        attack: 'soldier-attack',
                        dead: null,
                    },
                }
            );

            enemy.setGroundLine(this.groundLine);
            enemy.setDebugEnabled(this.enemyDebugEnabled, index);
            enemy.sprite.setData('enemyRef', enemy);
            enemy.sprite.setData('enemyType', entry.type ?? 'soldier');
            enemy.sprite.setData('enemyId', index);
            this.enemySprites.add(enemy.sprite);
            enemy.configurePhysicsBody();
            this.physics.add.overlap(this.bullets, enemy.sprite, this.handlePlayerBulletHitEnemy, null, this);
            return enemy;
        });
    }

    toggleEnemyDebug() {
        this.enemyDebugEnabled = !this.enemyDebugEnabled;
        this.enemies.forEach((enemy, index) => {
            enemy.setDebugEnabled(this.enemyDebugEnabled, index);
        });

        console.info(`[Enemy debug] ${this.enemyDebugEnabled ? 'enabled' : 'disabled'}`);
        if (this.enemyDebugEnabled) {
            this.dumpEnemyDebug();
            this.sendEnemyDebugLog('enabled');
        }
    }

    dumpEnemyDebug() {
        console.table(this.enemies.map(enemy => enemy.getDebugSnapshot()));
        this.sendEnemyDebugLog('manual-dump');
    }

    sendEnemyDebugLog(eventName) {
        if (!this.enemies || typeof fetch !== 'function') {
            return;
        }

        fetch('http://127.0.0.1:8787/enemy-log', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                event: eventName,
                sceneTime: Math.round(this.time.now),
                player: {
                    x: Number(this.player.x.toFixed(3)),
                    y: Number(this.player.y.toFixed(3)),
                    state: this.player.jumpPhase,
                    anim: this.player.sprite.anims.currentAnim ? this.player.sprite.anims.currentAnim.key : null,
                    frame: this.player.sprite.anims.currentFrame ? this.player.sprite.anims.currentFrame.index : null,
                },
                enemies: this.enemies.map(enemy => enemy.getDebugSnapshot()),
            }),
        }).catch(() => {});
    }

    shouldUpdateEnemy(enemy) {
        if (enemy.isDead) {
            return false;
        }

        const worldView = this.cameraManager.getWorldView();
        const minActiveX = Math.min(worldView.x, this.player.x) - 240;
        const maxActiveX = Math.max(worldView.x + worldView.width, this.player.x) + 240;
        return enemy.x >= minActiveX && enemy.x <= maxActiveX;
    }

    handlePlayerBulletHitEnemy(bullet, enemySprite) {
        const enemy = enemySprite.getData('enemyRef');
        if (!enemy || enemy.isDead || bullet.owner !== 'player') {
            return;
        }

        enemy.takeDamage(bullet.damage, this.player);
        bullet.deactivate();
    }

    handleEnemyBulletHitPlayer(bullet) {
        if (bullet.owner !== 'enemy') {
            return;
        }

        this.player.takeDamage(bullet.damage);
        bullet.deactivate();
    }
}

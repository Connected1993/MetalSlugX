import Phaser from 'phaser';
import { CameraManager } from '../systems/CameraManager.js';
import { LevelSystem } from '../systems/LevelSystem.js';
import { EnemyDebugSystem } from '../systems/DebugSystem.js';
import { ProjectileSystem } from '../systems/ProjectileSystem.js';
import { CombatSystem } from '../systems/CombatSystem.js';
import { SimulationClock } from '../core/SimulationClock.js';
import { createWorldSnapshot } from '../core/WorldSnapshot.js';
import { SoldierAI } from '../ai/SoldierAI.js';
import { KeyboardPlayerController } from '../controllers/KeyboardPlayerController.js';
import { Player } from '../entities/Player.js';
import { Enemy } from '../entities/Enemy.js';
import { ASSETS } from '../config/assets.js';
import { TEAMS } from '../config/combatConfig.js';
import { PLAYER_CONTROLS, createPlayerInput } from '../config/inputConfig.js';
import { COOP, PLAYER } from '../config/playerConfig.js';
import { ACTIVE_LEVEL_KEY, BACKGROUND, CAMERA } from '../config/levelConfig.js';
import { DEBUG } from '../config/debugConfig.js';

export class MainScene extends Phaser.Scene {
    constructor() {
        super({ key: 'MainScene' });
        this.playerHud = null;
        this.enemyDebug = null;
        this.frameText = null;
        this.simulationClock = null;
        this.worldSnapshot = null;
        this.lastInputCommands = [];
    }

    create() {
        this.createPlayerFrameDebugText();

        this.levelSystem = new LevelSystem(this);
        this.level = this.levelSystem.build(ACTIVE_LEVEL_KEY);
        this.groundLine = this.level.groundLine;
        this.createCloudLayer(this.level.map.width, this.level.background.clouds);

        if (DEBUG.GROUND_LINE) {
            this.groundLine.drawDebug(this);
        }

        this.cameraManager = new CameraManager(this);
        this.cameraManager.setup(this.level.cameraBounds.width, this.level.cameraBounds.height);
        this.simulationClock = new SimulationClock();
        this.projectiles = new ProjectileSystem(this);
        this.players = this.createPlayers(this.level.playerSpawns);
        this.player = this.players[0] ?? null;
        this.createPlayerHud();
        this.enemies = this.createEnemies(this.level.enemySpawns);
        this.combat = new CombatSystem(this, {
            projectileSystem: this.projectiles,
            players: this.players,
            enemies: this.enemies,
        });
        this.combat.registerCollisions();

        this.enemyDebug = new EnemyDebugSystem(this, { enabled: DEBUG.ENEMY });
        this.enemyDebug.setPlayers(this.players);
        this.enemyDebug.setEnemies(this.enemies);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.enemyDebug.attachHotkeys(this.input.keyboard);

        // Инициализация сетевого клиента для онлайн-режима
        this.isOnline = new URLSearchParams(window.location.search).get('online') === 'true';
        if (this.isOnline) {
            this.setupOnline();
            return;
        }
    }

    // Настройка сетевого клиента и синхронизация состояния для онлайн-режима
    async setupOnline() {
        const { NetworkClient } = await import ('../network/NetworkClient.js');
        // Инициализация сетевого клиента
        this.netWorkClient = new NetworkClient('ws://localhost:8080');

        await this.network.connect();
        
        // Регистрируем обработчик для получения информации о присоединении к комнате
        this.network.on('room_joined', msg => {
            this.network.roomId = msg.roomId;
            this.network.playerId = msg.playerId;
            console.log('Room:', msg.roomId, 'Player:', msg.playerId);
        });

        // Регистрируем обработчик для получения снимков мира от сервера
        this.network.on('world_snapshot', msg => {
            this.latestServerSnapshot = msg.snapshot;
        });

        // Проверяем наличие параметра room в URL для присоединения к существующей комнате или создания новой
        const roomId = new UrlSearchParams(location.search).get('room');

        if (roomId) {
            this.network.joinRoom(roomId);
        } else {
            this.network.createRoom();
        }
    }

    update(time, delta) {
        this.updateManualCameraScroll();
        this.simulationClock.update(delta, fixedDelta => this.fixedUpdate(fixedDelta));

        this.enemyDebug?.update(delta);
        this.updatePlayerFrameDebugText();
        this.updatePlayerHud();
    }

    createPlayerHud() {

        this.playerHudRows = this.players.map(player => {
            // Создаем иконки HP для игрока
            const icons = Array.from({ length: PLAYER.MAX_HP }, () => {
                return this.add.image(0, 0, ASSETS.HP.KEY)
                    // устанавливаем положение и размер иконки
                    .setOrigin(0, 0)
                    .setDepth(1000);
            }); 
            
            return {
                player,
                icons,
            };
        });
    }

    // Heads-Up Display
    updatePlayerHud() { 
        if (!this.playerHudRows || !this.cameraManager) return;

        const worldView = this.cameraManager.getWorldView();
        const zoom = this.cameraManager.zoom;

        const startX = worldView.x + 16 / zoom;
        const startY = worldView.y + 16 / zoom;
        const rowGap = 26 / zoom;
        const iconSize = 18 / zoom;
        const iconGap = 4 / zoom;

        this.playerHudRows.forEach((row, playerIndex) => {
            const visibleHp = Math.max(0, row.player.hp);
            const rowY = startY + playerIndex * rowGap;

            row.icons.forEach((icon, hpIndex) => {
                icon
                    .setPosition(startX + hpIndex * (iconSize + iconGap), rowY)
                    .setDisplaySize(iconSize, iconSize)
                    .setVisible(hpIndex < visibleHp);
            });
        });
    }

    fixedUpdate(delta) {
        const frame = this.simulationClock.frame;

        if (this.isOnline) {
            const localPlayer = this.players.find( p => p.id === this.network.playerId);
            // Получаем ввод от локального игрока для текущего кадра
            const input = localPlayer?.controller?.getInput(frame);

            if (input) {
                // Отправляем ввод на сервер
                this.network.sendInputs([input]);
            }

            if (this.latestServerSnapshot) {
                // Обновляем состояние игроков и врагов на основе снимка мира от сервера
                this.applyWorldSnapshot(this.latestServerSnapshot);
            }

            // Обновляем камеру, чтобы следовать за активными игроками
            this.cameraManager.followGroupX(this.getActivePlayers());
            // Обновляем камеру
            this.cameraManager.update();
            return;
        }


        const inputCommands = this.collectInputCommands(frame);

        this.updatePlayers(delta, inputCommands);
        this.constrainPlayersToCoopDistance();

        const activePlayers = this.getActivePlayers();
        this.enemies.forEach(enemy => {
            if (this.shouldUpdateEnemy(enemy)) {
                enemy.update(delta, activePlayers);
            }
        });

        this.combat.update();

        this.cameraManager.followGroupX(activePlayers);
        this.cameraManager.update();
        this.constrainPlayersToCameraView();
        this.updateWorldSnapshot(frame);
    }

    // Применяет снимок мира, полученный от сервера, к локальному состоянию игры
    applyWorldSnapshot(snapshot) {
        for (const entity of snapshot.entities) {
            if (entity.type === 'player') {
                const player = this.players.find(p => p.id === entity.id);
                if (!player) continue;
                // Обновляем позицию, здоровье и состояние игрока на основе данных из снимка мира
                player.sprite.x = entity.x;
                player.sprite.y = entity.y;
                player.hp = entity.hp;
                player.isDead = entity.isDead;
                player.facing = entity.facing;
                player.sprite.setFlipx(entity.facing < 0);
            }
        }
        this.worldSnapshot = snapshot;
    }

    createPlayerFrameDebugText() {
        if (!DEBUG.PLAYER_FRAME) {
            return;
        }

        this.frameText = this.add.text(10, 10, 'Frames: 0', {
            fontSize: '16px',
            color: '#ffffff',
        });
    }

    createCloudLayer(mapWidth, cloudConfig = {}) {
        const textureKey = cloudConfig.textureKey ?? ASSETS.CLOUDS.KEY;
        const cloudsTexture = this.textures.get(textureKey).getSourceImage();
        this.cloudSpeed = 8;
        this.cloudDirection = Phaser.Math.Between(0, 1) === 0 ? -1 : 1;
        this.cloudsLayer = this.add.tileSprite(
            0,
            cloudConfig.y ?? BACKGROUND.CLOUDS_Y,
            mapWidth,
            cloudsTexture.height,
            textureKey
        )
            .setOrigin(0, Phaser.Math.FloatBetween(0.3, 0.7))
            .setDepth(cloudConfig.depth ?? BACKGROUND.CLOUDS_DEPTH)
            .setScrollFactor(cloudConfig.scrollFactor ?? BACKGROUND.CLOUDS_SCROLL_FACTOR, 1);
    }

    createPlayers(playerSpawns) {
        return playerSpawns.map((spawn, index) => {
            const player = this.createPlayer(spawn, index);
            player.controller = this.createPlayerController(spawn, index);
            return player;
        });
    }

    createPlayer(spawn, index) {
        const player = new Player(
            this,
            spawn.x,
            spawn.y ?? this.groundLine.getGroundY(spawn.x),
            ASSETS.PLAYER_IDLE.KEY,
            {
                id: spawn.id ?? `player-${index + 1}`,
                team: TEAMS.PLAYER,
                facing: spawn.facing,
                projectileSystem: this.projectiles,
            }
        );

        player.setGroundLine(this.groundLine);
        return player;
    }

    createPlayerController(spawn, index) {
        const bindings = this.getPlayerControlBindings(spawn.id, index);
        return new KeyboardPlayerController(this, bindings, { playerId: spawn.id ?? `player-${index + 1}` });
    }

    getPlayerControlBindings(playerId, index) {
        if (playerId === 'player-2') {
            return PLAYER_CONTROLS.PLAYER_2;
        }

        if (index === 1) {
            return PLAYER_CONTROLS.PLAYER_2;
        }

        return PLAYER_CONTROLS.PLAYER_1;
    }

    collectInputCommands(frame) {
        this.lastInputCommands = this.players.map(player => (
            player.controller?.getInput(frame) ?? createPlayerInput({ frame, playerId: player.id })
        ));

        return this.lastInputCommands;
    }

    updatePlayers(delta, inputCommands) {
        const commandsByPlayerId = new Map(inputCommands.map(command => [command.playerId, command]));

        this.players.forEach(player => {
            const input = commandsByPlayerId.get(player.id);
            player.update(delta, input);
        });
    }

    getInputCommands() {
        return this.lastInputCommands;
    }

    updateWorldSnapshot(frame) {
        this.worldSnapshot = createWorldSnapshot({
            frame,
            time: Math.round(this.time.now),
            levelId: this.level.id,
            players: this.players,
            enemies: this.enemies,
            projectiles: this.projectiles.getActiveProjectiles(),
        });
    }

    getWorldSnapshot() {
        return this.worldSnapshot;
    }

    getActivePlayers() {
        return (this.players ?? []).filter(player => player && !player.isDead);
    }

    constrainPlayersToCoopDistance() {
        const activePlayers = this.getActivePlayers();

        if (activePlayers.length < 2) {
            return;
        }

        const minX = Math.min(...activePlayers.map(player => player.x));
        const maxX = Math.max(...activePlayers.map(player => player.x));

        if (maxX - minX <= COOP.MAX_PLAYER_DISTANCE) {
            return;
        }

        const centerX = (minX + maxX) / 2;
        const halfDistance = COOP.MAX_PLAYER_DISTANCE / 2;

        activePlayers.forEach(player => {
            player.setWorldX(Phaser.Math.Clamp(player.x, centerX - halfDistance, centerX + halfDistance));
        });
    }

    constrainPlayersToCameraView() {
        const activePlayers = this.getActivePlayers();

        if (activePlayers.length === 0) {
            return;
        }

        const worldView = this.cameraManager.getWorldView();
        const minX = worldView.x + COOP.SCREEN_PADDING;
        const maxX = worldView.x + worldView.width - COOP.SCREEN_PADDING;

        activePlayers.forEach(player => {
            player.setWorldX(Phaser.Math.Clamp(player.x, minX, maxX));
        });
    }

    updateManualCameraScroll() {
        if (this.cursors.left.isDown) {
            this.cameraManager.scrollBy(-CAMERA.SCROLL_SPEED);
        }

        if (this.cursors.right.isDown) {
            this.cameraManager.scrollBy(CAMERA.SCROLL_SPEED);
        }
    }

    updatePlayerFrameDebugText() {
        if (!this.frameText) {
            return;
        }

        const zoom = this.cameraManager.zoom;
        const offsetX = this.cameraManager.offsetX;
        const offsetY = this.cameraManager.offsetY;
        const scrollX = this.cameraManager.cam.scrollX;
        const scrollY = this.cameraManager.cam.scrollY;
        const worldX = scrollX + 20 / zoom + offsetX;
        const worldY = scrollY + 20 / zoom + offsetY;

        this.frameText.setPosition(worldX, worldY);

        if (!this.players || this.players.length === 0) {
            this.frameText.setText('No players');
            return;
        }

        this.frameText.setText(this.players.map(player => {
            const sprite = player.sprite;
            const currentAnim = sprite.anims.currentAnim;
            const currentFrame = sprite.anims.currentFrame;

            if (!currentAnim || !currentFrame) {
                return `${player.id}: no animation`;
            }

            return `${player.id}: ${currentAnim.key} ${currentFrame.index + 1}/${currentAnim.frames.length}`;
        }));
    }

    createEnemies(enemyEntries) {
        return enemyEntries.map((entry, index) => {
            const enemy = new Enemy(
                this,
                entry.x,
                entry.y ?? this.groundLine.getGroundY(entry.x),
                'soldier-run',
                {
                    patrolMinX: entry.patrolMinX,
                    patrolMaxX: entry.patrolMaxX,
                    hp: entry.hp,
                    facing: entry.facing,
                    id: entry.id ?? `enemy-${index}`,
                    type: entry.type ?? 'soldier',
                    team: TEAMS.ENEMY,
                    projectileSystem: this.projectiles,
                    animationKeys: {
                        patrol: 'soldier-patrol',
                        patrolWait: 'soldier-idle',
                        alert: 'soldier-patrol',
                        attack: 'soldier-attack'
                    },
                }
            );

            enemy.setGroundLine(this.groundLine);
            enemy.setAI(new SoldierAI(enemy));
            enemy.sprite.setData('enemyRef', enemy);
            enemy.sprite.setData('enemyType', entry.type ?? 'soldier');
            enemy.sprite.setData('enemyId', index);
            enemy.configurePhysicsBody();
            return enemy;
        });
    }

    shouldUpdateEnemy(enemy) {
        if (enemy.isDead) {
            return false;
        }

        const worldView = this.cameraManager.getWorldView();
        const activePlayers = this.getActivePlayers();
        const playerXs = activePlayers.map(player => player.x);
        const minPlayerX = playerXs.length > 0 ? Math.min(...playerXs) : worldView.x;
        const maxPlayerX = playerXs.length > 0 ? Math.max(...playerXs) : worldView.x + worldView.width;
        const minActiveX = Math.min(worldView.x, minPlayerX) - 240;
        const maxActiveX = Math.max(worldView.x + worldView.width, maxPlayerX) + 240;
        return enemy.x >= minActiveX && enemy.x <= maxActiveX;
    }

}

/**
 * Player.js - Класс игрока
 *
 * Управление: WASD + Shift 
 *   A/D   — движение влево/вправо вдоль линии поверхности (groundLine)
 *   W     — прыжок 
 *   S     — присед 
 *   Shift — бег 
 *
 * Y-позиция игрока определяется GroundLine — массивом точек поверхности.
 * Игрок «скользит» по ним, его Y интерполируется линейно.
 */

import Phaser from 'phaser';
import { PLAYER, ANIMATIONS, ASSETS, MUZZLE_OFFSETS } from '../config/constants.js';

export class Player {
    /**
     * @param {Phaser.Scene} scene      - Ссылка на сцену
     * @param {number}       x          - Начальная X-позиция
     * @param {number}       y          - Начальная Y-позиция
     * @param {string}       spriteKey  - Ключ спрайтшита
     */
    constructor(scene, x, y, spriteKey) {
        this.scene = scene;
        this.frameText = null;
        
        /** @type {import('../systems/GroundLine.js').GroundLine|null} */
        this.groundLine = null;

        // Скорость движения (мировые пиксели в секунду)
        this.moveSpeed = PLAYER.MOVE_SPEED;

        // Направление взгляда: 1 = вправо, -1 = влево
        this.facing = 1;
        this.hp = PLAYER.MAX_HP;
        this.isDead = false;
        this.damageCooldown = 0;

        // Состояние прыжка
        this.isJumping = false;
        this.jumpVelocity = 0;
        this.groundY = y;  // Запоминаем Y-позицию на земле
        // Фаза прыжка для отладки
        this.jumpPhase = 'ground'; // 'ground', 'rising', 'falling'

        // Текущий запас патронов
        this.ammo = PLAYER.MAX_AMMO; 
        // Флаг перезарядки
        this.isReloading = false; 
        // Таймер между выстрелами
        this.shootCooldown = 0; 

        // Создаём физический спрайт
        this.sprite = scene.physics.add.sprite(x, y, spriteKey)
            .setOrigin(PLAYER.ORIGIN_X, PLAYER.ORIGIN_Y);

        // Отключаем гравитацию — Y управляется через groundLine
        this.sprite.body.setAllowGravity(false);
        this.sprite.body.setSize(24, 36, true);

        // Глубина отрисовки (поверх фона)
        this.sprite.setDepth(PLAYER.DEPTH);

        // Отладочный прямоугольник для позиции дульного среза
        this.muzzleDebug = scene.add.rectangle(x, y, 3, 3, 0xff0000).setDepth(PLAYER.DEPTH + 1);

        // Создаём анимации
        this.createAnimations(spriteKey);

        // Запускаем idle-анимацию
        this.sprite.play(ANIMATIONS.PLAYER_IDLE.KEY);

        // Настройка клавиш WASD
        this.keys = scene.input.keyboard.addKeys({
            up: Phaser.Input.Keyboard.KeyCodes.W,
            down: Phaser.Input.Keyboard.KeyCodes.S,
            left: Phaser.Input.Keyboard.KeyCodes.A,
            right: Phaser.Input.Keyboard.KeyCodes.D,
            shift: Phaser.Input.Keyboard.KeyCodes.SHIFT,
            space: Phaser.Input.Keyboard.KeyCodes.SPACE
        });
    }
    /**
     * Привязывает игрока к линии поверхности.
     * После привязки Y-координата определяется groundLine.
     *
     * @param {import('../systems/GroundLine.js').GroundLine} groundLine
     */
    setGroundLine(groundLine) {
        this.groundLine = groundLine;
        // Сразу ставим игрока на поверхность
        this.sprite.y = this.groundLine.getGroundY(this.sprite.x);
    }

    /**
     * Создаёт все анимации игрока.
     * @param {string} spriteKey - Ключ спрайтшита
     */
    createAnimations(spriteKey) {

        for (const [name, config] of Object.entries(ANIMATIONS)) {
            // проверяем, что анимация с таким ключом ещё не создана
            if (!this.scene.anims.exists(config.KEY)) {
                const asset = ASSETS[name];
                const frames = this.scene.anims.generateFrameNumbers(asset.KEY, {
                    start: config.START_FRAME,
                    end: config.END_FRAME,
                });

                this.scene.anims.create({
                    key: config.KEY,
                    frames,
                    frameRate: config.FRAME_RATE,
                    repeat: config.REPEAT,
                });
            }
        }
    }

    /*
     * Вычисляет позицию дульного среза пули в зависимости от текущей анимации и направления.
     * Если для текущей анимации нет смещения, возвращает позицию по центру игрока.
     * @return {{x: number, y: number}} Позиция дульного среза пули
    */
    getMuzzlePosition() {
        const anim = this.sprite.anims.currentAnim;
        const key = anim ? anim.key : null;

        // Fallback к центру игрока, если анимация не определена или нет смещения для текущей анимации
        let offset = MUZZLE_OFFSETS[key] ?? {x:0, y: -10}

        // Учитываем направление игрока
        const dirX = this.facing === 1 ? 1 : -1;
        return {
            x: this.sprite.x + offset.x * dirX,
            y: this.sprite.y + offset.y
        };
    }

    fireBullet() {
        // Получаем пулю из пула
        const bullet = this.scene.bullets.get();
        if (bullet) {
            // Определяем направление (вправо/влево)
            const velocity = this.facing === 1 ? 600 : -600;
            const {x, y} = this.getMuzzlePosition();
            // Запускаем пулю из позиции игрока
            bullet.fire(x, y, velocity, {
                owner: 'player',
                damage: 1,
                maxDistance: PLAYER.BULLET_RANGE,
            });
        }
    }

    /**
     * Обновление каждый кадр.
     * Обрабатывает ввод WASD и привязывает игрока к поверхности.
     *
     * @param {number} delta - Время с прошлого кадра (мс)
     */
    update(delta) {
        if (this.isDead) {
            return;
        }

        const dt = delta / 1000; // Перевод в секунды
        let dx = 0;
        if (this.damageCooldown > 0) {
            this.damageCooldown -= dt;
        }
        // Флаг бега для управления скоростью и анимациями
        this.isRunning = this.keys.shift.isDown ? true : false;
        // Флаг движения для управления анимациями
        this.isMoving = false;
        // проверка зажат ли пробел для стрельбы
        this.isShooting = this.keys.space.isDown ? true : false;
        // Проверка зажат ли Shift для бега
        const currentSpeed = this.isRunning ? PLAYER.RUN_SPEED : PLAYER.MOVE_SPEED;
        // обновляем cooldown для стрельбы
        if (this.shootCooldown > 0) {
            this.shootCooldown -= dt;
        }

        // Если перезаряжаемся, не позволяем прыгнуть игроку
        if (this.isReloading && this.keys.up.isDown) {
            return;
        }
    
        // выстрел
        if (this.isShooting && this.shootCooldown <= 0 && this.ammo > 0) {
            this.shoot();
        }

        // Движение влево/вправо
        if (this.keys.left.isDown) {
            dx = -currentSpeed * dt;
            this.facing = -1;
            this.sprite.setFlipX(true);  // Зеркалим спрайт влево
            this.moving();

        } else if (this.keys.right.isDown) {
            dx = currentSpeed * dt;
            this.facing = 1;
            this.sprite.setFlipX(false);
            this.moving();
        }

        // Прыжок (W)
        if (this.keys.up.isDown && !this.isJumping) {
            this.jump();
        }

        // Проверка положения приседа
        this.isDown = this.keys.down.isDown && !this.isJumping

        // Применяем движение по X
        if (dx !== 0 && this.groundLine) {
            // Новая X-позиция с ограничением по карте
            const newX = this.groundLine.clampX(this.sprite.x + dx);
            this.sprite.x = newX;

            // Обновляем groundY для текущей X-позиции
            this.groundY = this.groundLine.getGroundY(newX);
        }

        // Обработка прыжка
        if (this.isJumping) {
            this.updateJump(dt);
        } else if (this.groundLine) {
            // Если не прыгаем, привязываем к поверхности
            this.sprite.y = this.groundLine.getGroundY(this.sprite.x);
        }

        // Управление анимациями
        this.updateAnimation();

        // Обновляем позицию debug-маркера каждый кадр
        const mz = this.getMuzzlePosition();
        this.muzzleDebug.setPosition(mz.x, mz.y);
    }

    shoot() {
        console.log('🔫 Выстрел! Патронов осталось:', this.ammo - 1);
        this.ammo--;
        this.shootCooldown = PLAYER.SHOOT_COOLDOWN;

        // если закончились патроны, запускаем перезарядку
        if (this.ammo <= 0) {
            this.reload();
        } else {
            this.fireBullet();
        }

    }

    reload() {
        this.isReloading = true;
        // запускаем анимацию перезарядки (atlas — setTexture не нужен, play сам подставит текстуру)
        this.sprite.play(ANIMATIONS.PLAYER_RELOAD_SHOOT.KEY);
        // слушаем событие окончания анимации (once — сработает один раз)
        this.sprite.once('animationcomplete', () => {
            // отключаем флаг перезарядки и пополняем патроны
            this.isReloading = false;
            this.ammo = PLAYER.MAX_AMMO;
        });
    }

    moving() {
        this.isMoving = true;
        // this.sprite.setTexture(ASSETS.PLAYER_WALK.KEY);
        // this.sprite.play(ANIMATIONS.PLAYER_WALK.KEY, true);
    }

    takeDamage(damage = 1) {
        if (this.isDead || this.damageCooldown > 0) {
            return;
        }

        this.hp -= damage;
        this.damageCooldown = 0.35;
        this.sprite.setTint(0xff9999);
        this.scene.time.delayedCall(120, () => {
            if (!this.isDead) {
                this.sprite.clearTint();
            }
        });

        if (this.hp <= 0) {
            this.die();
        }
    }

    die() {
        if (this.isDead) {
            return;
        }

        this.isDead = true;
        this.sprite.setTint(0xaa0000);
        this.sprite.body.enable = false;
        this.muzzleDebug.setVisible(false);
    }

    /**
     * Выполняет прыжок
     */
    jump() {
        this.isJumping = true;
        this.jumpVelocity = -PLAYER.JUMP_FORCE; // Отрицательная скорость = вверх
        this.jumpPhase = 'rising';       
        console.log('👰 Запуск анимации прыжка:', ANIMATIONS.PLAYER_JUMP.KEY);
        this.sprite.play(ANIMATIONS.PLAYER_JUMP.KEY);
    }

    /**
     * Обновляет физику прыжка
     * @param {number} dt - Дельта времени в секундах
     */
    updateJump(dt) {
        // Применяем гравитацию
        this.jumpVelocity += PLAYER.GRAVITY * dt;
        
        // Обновляем позицию по Y
        this.sprite.y += this.jumpVelocity * dt;
        
        // Отслеживаем фазы прыжка
        if (this.jumpPhase === 'rising' && this.jumpVelocity > 0) {
            // Перешли от подъёма к падению
            this.jumpPhase = 'falling';
            console.log('💃 Фаза падения прыжка');
        }
        
        // Проверяем приземление
        if (this.sprite.y >= this.groundY) {
            this.sprite.y = this.groundY;
            this.isJumping = false;
            this.jumpVelocity = 0;
            this.jumpPhase = 'ground';
            
            console.log('🌍 Приземление! Переключаем анимацию');
            
            // Возвращаем анимацию idle или walk в зависимости от состояния
            if (this.keys.left.isDown || this.keys.right.isDown) {
                this.sprite.play(ANIMATIONS.PLAYER_WALK.KEY, true);
            } else {
                this.sprite.play(ANIMATIONS.PLAYER_IDLE.KEY, true);
            }
        }
    }

    /**
     * Обновляет анимации в зависимости от состояния
     */
    updateAnimation() {
        // Получаем текущую анимацию
        const currentAnim = this.sprite.anims.currentAnim;

        if (this.isReloading) {
            return;
        }

        // Стрельба сидя
        if (this.isDown && this.isShooting && !this.isMoving){
            if (!currentAnim || currentAnim.key !== ANIMATIONS.PLAYER_DOWN_SHOOT.KEY) {
                this.sprite.play(ANIMATIONS.PLAYER_DOWN_SHOOT.KEY, true);
            }
            return;
        }

        // Если стреляем и не двигаемся, переключаем на анимацию стрельбы стоя
        if (!this.isMoving && this.isShooting) {
            // Проверяем, что анимация стрельбы стоя не активна
            if (!currentAnim || currentAnim.key !== ANIMATIONS.PLAYER_IDLE_SHOOT.KEY) {
                // Запускаем анимацию стрельбы стоя
                this.sprite.play(ANIMATIONS.PLAYER_IDLE_SHOOT.KEY, true);
            }
            return;
        }

        // Если стреляем и не бежим, переключаем на анимацию ходьбы со стрельбой
        if (this.isMoving && this.isShooting && !this.isRunning) {
            // Проверяем, что анимация ходьбы со стрельбой не активна
            if (!currentAnim || currentAnim.key !== ANIMATIONS.PLAYER_WALK_SHOOT.KEY) {
                // Запускаем анимацию ходьбы со стрельбой
                this.sprite.play(ANIMATIONS.PLAYER_WALK_SHOOT.KEY, true);
            }
            return;
        }

        // Если стреляем и бежим
        if (this.isMoving && this.isShooting && this.isRunning) {
            // Проверяем, что анимация бега со стрельбой не активна
            if (!currentAnim || currentAnim.key !== ANIMATIONS.PLAYER_RUN_SHOOT.KEY) {
                // Запускаем анимацию бега со стрельбой
                this.sprite.play(ANIMATIONS.PLAYER_RUN_SHOOT.KEY, true);
            }
            return
        }


        // Если прыгаем - сохраняем анимацию прыжка
        if (this.isJumping) {
            // Проверяем, что анимация прыжка действительно активна
            if (!currentAnim || currentAnim.key !== ANIMATIONS.PLAYER_JUMP.KEY) {
                console.log('⚠️ Восстанавливаем анимацию прыжка');
                this.sprite.play(ANIMATIONS.PLAYER_JUMP.KEY, true);
            }
            return;
        }
        
        // Выбираем анимацию на земле в зависимости от движения

        if (this.isMoving) {
            if (this.isRunning) {
                // переключаем на бег
                if (!currentAnim || currentAnim.key !== ANIMATIONS.PLAYER_RUN.KEY) {
                    // запустить анимацию
                    this.sprite.play(ANIMATIONS.PLAYER_RUN.KEY, true);
                }
            } else {
                // переключаем на ходьбу
                if (!currentAnim || currentAnim.key !== ANIMATIONS.PLAYER_WALK.KEY) {
                    console.log('🚶‍♂️ Переключаем на анимацию ходьбы');
                    // запустить анимацию
                    this.sprite.play(ANIMATIONS.PLAYER_WALK.KEY, true);
                }
            }
        } else {
            // Присед (S зажата, не двигаемся, не стреляем)
            if (this.isDown) {
                if (!currentAnim || currentAnim.key !== ANIMATIONS.PLAYER_DOWN.KEY) {
                    this.sprite.play(ANIMATIONS.PLAYER_DOWN.KEY, true);
                }
                return;
            }
            // Стоим на месте
            if (!currentAnim || currentAnim.key !== ANIMATIONS.PLAYER_IDLE.KEY) {
                this.sprite.play(ANIMATIONS.PLAYER_IDLE.KEY, true);
            }
        }
    }

    /** @returns {number} Позиция X */
    get x() { return this.sprite.x; }

    /** @returns {number} Позиция Y */
    get y() { return this.sprite.y; }
}

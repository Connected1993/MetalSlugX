import { DEBUG } from '../config/debugConfig.js';

export class EnemyDebugSystem {
    constructor(scene, options = {}) {
        this.scene = scene;
        this.enabled = Boolean(options.enabled);
        this.sampleInterval = options.sampleInterval ?? DEBUG.ENEMY_SAMPLE_INTERVAL_MS;
        this.endpoint = options.endpoint ?? DEBUG.ENEMY_LOG_ENDPOINT;
        this.player = null;
        this.players = [];
        this.enemies = [];
        this.sampleElapsed = 0;
        this.stats = new Map();
        this.overlays = new Map();
    }

    setPlayer(player) {
        this.player = player;
        this.players = player ? [player] : [];
    }

    setPlayers(players) {
        this.players = players ?? [];
        this.player = this.players[0] ?? null;
    }

    setEnemies(enemies) {
        this.enemies = enemies ?? [];
        this.enemies.forEach((enemy, index) => this.ensureStats(enemy, index));
        this.syncOverlays();
    }

    attachHotkeys(keyboard) {
        if (!import.meta.env.DEV || !keyboard) {
            return;
        }

        keyboard.on('keydown-F2', () => this.toggle());
        keyboard.on('keydown-F3', () => this.dump());
    }

    toggle() {
        this.setEnabled(!this.enabled);
        console.info(`[Enemy debug] ${this.enabled ? 'enabled' : 'disabled'}`);

        if (this.enabled) {
            this.dump();
            this.sendLog('enabled');
        }
    }

    setEnabled(enabled) {
        this.enabled = import.meta.env.DEV && Boolean(enabled);
        this.sampleElapsed = 0;
        this.syncOverlays();
    }

    update(delta) {
        if (!this.enabled) {
            return;
        }

        this.refreshStats();
        this.updateOverlays();
        this.sampleElapsed += delta;

        if (this.sampleElapsed >= this.sampleInterval) {
            this.sampleElapsed = 0;
            this.sendLog('sample');
        }
    }

    dump() {
        this.refreshStats();
        console.table(this.getEnemySnapshots());

        if (this.enabled) {
            this.sendLog('manual-dump');
        }
    }

    refreshStats() {
        this.enemies.forEach((enemy, index) => {
            const stats = this.ensureStats(enemy, index);
            const state = enemy.state;
            const anim = enemy.sprite?.anims?.currentAnim?.key ?? 'none';

            if (stats.lastState !== state) {
                const previousState = stats.lastState;
                stats.lastState = state;
                stats.stateChanges += 1;

                if (this.enabled) {
                    console.info('[Enemy debug] state', stats.id, previousState, '->', state, this.getEnemySnapshot(enemy, index));
                    this.sendLog('state-change');
                }
            }

            if (stats.lastAnim !== anim) {
                const previousAnim = stats.lastAnim;
                stats.lastAnim = anim;
                stats.animationChanges += 1;

                if (this.enabled) {
                    console.info('[Enemy debug] anim', stats.id, previousAnim, '->', anim, this.getEnemySnapshot(enemy, index));
                    this.sendLog('animation-change');
                }
            }
        });
    }

    ensureStats(enemy, index) {
        if (!this.stats.has(enemy)) {
            this.stats.set(enemy, {
                id: index,
                stateChanges: 0,
                animationChanges: 0,
                lastState: enemy.state,
                lastAnim: enemy.sprite?.anims?.currentAnim?.key ?? 'none',
            });
        }

        const stats = this.stats.get(enemy);
        stats.id = index;
        return stats;
    }

    syncOverlays() {
        if (!this.enabled) {
            this.destroyOverlays();
            return;
        }

        const activeEnemies = new Set(this.enemies);

        for (const [enemy, overlay] of this.overlays.entries()) {
            if (!activeEnemies.has(enemy)) {
                overlay.destroy();
                this.overlays.delete(enemy);
            }
        }

        this.enemies.forEach(enemy => {
            if (this.overlays.has(enemy)) {
                return;
            }

            const overlay = this.scene.add.text(0, 0, '', {
                fontSize: '8px',
                color: '#ffff00',
                backgroundColor: '#000000',
                padding: { x: 2, y: 1 },
            }).setDepth(1000);

            this.overlays.set(enemy, overlay);
        });
    }

    destroyOverlays() {
        for (const overlay of this.overlays.values()) {
            overlay.destroy();
        }

        this.overlays.clear();
    }

    updateOverlays() {
        this.enemies.forEach((enemy, index) => {
            const overlay = this.overlays.get(enemy);

            if (!overlay) {
                return;
            }

            const snapshot = this.getEnemySnapshot(enemy, index);
            overlay
                .setPosition(enemy.sprite.x - 32, enemy.sprite.y - 58)
                .setText([
                `#${snapshot.id} ${snapshot.state} ${snapshot.anim}`,
                `f:${snapshot.animFrame}/${snapshot.animFrames} tex:${snapshot.textureKey}:${snapshot.textureFrame}`,
                `x:${snapshot.worldX}->${snapshot.spriteX} y:${snapshot.spriteY} face:${snapshot.facing} flip:${snapshot.flipX}`,
                `wait:${snapshot.patrolWaitRemaining} cd:${snapshot.attackCooldown} chg s:${snapshot.stateChanges} a:${snapshot.animationChanges}`,
            ]);
        });
    }

    sendLog(eventName) {
        if (!this.enabled || !this.endpoint || typeof fetch !== 'function') {
            return;
        }

        fetch(this.endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                event: eventName,
                sceneTime: Math.round(this.scene.time.now),
                player: this.getPlayerSnapshot(),
                players: this.getPlayerSnapshots(),
                enemies: this.getEnemySnapshots(),
            }),
        }).catch(() => {});
    }

    getPlayerSnapshot() {
        const player = this.player ?? this.players[0];

        if (!player) {
            return null;
        }

        const sprite = player.sprite;
        return {
            id: player.id,
            x: Number(player.x.toFixed(3)),
            y: Number(player.y.toFixed(3)),
            state: player.jumpPhase,
            anim: sprite.anims.currentAnim ? sprite.anims.currentAnim.key : null,
            frame: sprite.anims.currentFrame ? sprite.anims.currentFrame.index : null,
        };
    }

    getPlayerSnapshots() {
        return this.players.map(player => {
            const sprite = player.sprite;

            return {
                id: player.id,
                x: Number(player.x.toFixed(3)),
                y: Number(player.y.toFixed(3)),
                state: player.jumpPhase,
                anim: sprite.anims.currentAnim ? sprite.anims.currentAnim.key : null,
                frame: sprite.anims.currentFrame ? sprite.anims.currentFrame.index : null,
                hp: player.hp,
                dead: player.isDead,
            };
        });
    }

    getEnemySnapshots() {
        return this.enemies.map((enemy, index) => this.getEnemySnapshot(enemy, index));
    }

    getEnemySnapshot(enemy, index) {
        const currentAnim = enemy.sprite.anims.currentAnim;
        const currentFrame = enemy.sprite.anims.currentFrame;
        const textureFrame = enemy.sprite.frame;
        const stats = this.ensureStats(enemy, index);

        return {
            id: stats.id,
            state: enemy.state,
            stateElapsed: Number(enemy.stateElapsed.toFixed(3)),
            anim: currentAnim ? currentAnim.key : 'none',
            animFrame: currentFrame ? currentFrame.index : null,
            animFrames: currentAnim ? currentAnim.frames.length : 0,
            textureKey: textureFrame && textureFrame.texture ? textureFrame.texture.key : enemy.sprite.texture.key,
            textureFrame: textureFrame ? textureFrame.name : null,
            worldX: Number(enemy.worldX.toFixed(3)),
            spriteX: enemy.sprite.x,
            spriteY: enemy.sprite.y,
            groundY: Number(enemy.groundY.toFixed(3)),
            facing: enemy.facing,
            flipX: enemy.sprite.flipX,
            alpha: enemy.sprite.alpha,
            visible: enemy.sprite.visible,
            active: enemy.sprite.active,
            bodyEnabled: enemy.sprite.body ? enemy.sprite.body.enable : null,
            attackCooldown: Number(enemy.attackCooldown.toFixed(3)),
            patrolWaitRemaining: Number(enemy.patrolWaitRemaining.toFixed(3)),
            stateChanges: stats.stateChanges,
            animationChanges: stats.animationChanges,
        };
    }
}

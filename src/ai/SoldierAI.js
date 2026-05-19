import { ENEMY_STATES } from '../entities/Enemy.js';

export class SoldierAI {
    constructor(enemy) {
        this.enemy = enemy;
    }

    update(dt) {
        const enemy = this.enemy;
        const targetInfo = this.getTargetInfo();

        if (!targetInfo || !targetInfo.hasLineOfSight) {
            this.updatePatrol(dt);
            return;
        }

        enemy.facing = targetInfo.direction;

        if (enemy.state === ENEMY_STATES.ATTACK && targetInfo.isInAttackWindow) {
            this.updateAttack();
            return;
        }

        if (targetInfo.isInAttackRange) {
            enemy.setState(ENEMY_STATES.ATTACK);
            this.updateAttack();
            return;
        }

        enemy.setState(ENEMY_STATES.ALERT);
        this.updateAlert(dt);
    }

    updatePatrol(dt) {
        const enemy = this.enemy;

        if (enemy.state !== ENEMY_STATES.PATROL && enemy.state !== ENEMY_STATES.PATROL_WAIT) {
            enemy.setState(ENEMY_STATES.PATROL);
        }

        if (enemy.patrolMinX >= enemy.patrolMaxX) {
            if (enemy.state !== ENEMY_STATES.PATROL_WAIT) {
                enemy.startPatrolWait(enemy.facing);
            }
            return;
        }

        if (enemy.state === ENEMY_STATES.PATROL_WAIT) {
            if (enemy.patrolWaitRemaining <= 0) {
                enemy.setState(ENEMY_STATES.PATROL);
            }
            return;
        }

        let nextX = enemy.worldX + enemy.moveSpeed * enemy.facing * dt;

        if (nextX <= enemy.patrolMinX) {
            enemy.moveToX(enemy.patrolMinX);
            enemy.startPatrolWait(1);
            return;
        }

        if (nextX >= enemy.patrolMaxX) {
            enemy.moveToX(enemy.patrolMaxX);
            enemy.startPatrolWait(-1);
            return;
        }

        enemy.moveToX(nextX);
    }

    updateAlert(dt) {
        const enemy = this.enemy;
        enemy.moveBy(enemy.moveSpeed * enemy.facing * dt);
    }

    updateAttack() {
        const enemy = this.enemy;
        enemy.faceTarget();
        enemy.tryAttack();
    }

    getTargetInfo() {
        const enemy = this.enemy;
        const targets = (enemy.targets?.length ? enemy.targets : [enemy.target])
            .filter(target => target && !target.isDead);

        if (targets.length === 0) {
            return null;
        }

        let nearestVisible = null;

        targets.forEach(target => {
            const info = this.getTargetInfoFor(target);

            if (!info.hasLineOfSight) {
                return;
            }

            if (!nearestVisible || info.absX < nearestVisible.absX) {
                nearestVisible = info;
            }
        });

        if (nearestVisible) {
            enemy.target = nearestVisible.target;
        }

        return nearestVisible;
    }

    getTargetInfoFor(target) {
        const enemy = this.enemy;

        const dx = target.x - enemy.worldX;
        const absX = Math.abs(dx);
        const absY = Math.abs(target.y - enemy.sprite.y);
        const hasYLineOfSight = absY <= enemy.targetYTolerance;
        const isEngaged = enemy.state === ENEMY_STATES.ALERT || enemy.state === ENEMY_STATES.ATTACK;
        const visionRange = isEngaged ? enemy.visionRange + enemy.visionExitBuffer : enemy.visionRange;
        const leaveAttackRange = enemy.attackRange + enemy.attackExitBuffer;

        return {
            target,
            dx,
            absX,
            absY,
            direction: dx >= 0 ? 1 : -1,
            hasLineOfSight: hasYLineOfSight && absX <= visionRange,
            isInAttackRange: hasYLineOfSight && absX <= enemy.attackRange,
            isInAttackWindow: hasYLineOfSight && absX <= leaveAttackRange,
        };
    }
}

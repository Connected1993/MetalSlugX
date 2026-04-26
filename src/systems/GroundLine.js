/**
 * GroundLine.js - Система линии поверхности
 *
 * Определяет Y-координату земли для любого X на карте.
 * Использует массив точек {x, y} и линейную интерполяцию между ними.
 *
 * Это позволяет игроку ходить по неровной поверхности:
 * подъёмы, спуски, ступеньки — всё задаётся в JSON-файле карты.
 *
 * Пример:
 *   groundLine = [{x:0, y:248}, {x:200, y:248}, {x:350, y:240}]
 *   getGroundY(100) → 248 (плоский участок)
 *   getGroundY(275) → 244 (линейная интерполяция между 248 и 240)
 */

export class GroundLine {
    /**
     * @param {Array<{x: number, y: number}>} points - Точки линии поверхности (слева→направо)
     * @param {{ minX: number, maxX: number }} boundaries - Границы карты по X
     */
    constructor(points, boundaries) {
        // Точки должны быть отсортированы по X
        this.points = points.sort((a, b) => a.x - b.x);
        this.minX = boundaries.minX;
        this.maxX = boundaries.maxX;
    }

    /**
     * Возвращает Y-координату земли для данного X.
     * Линейная интерполяция между ближайшими точками.
     *
     * @param {number} worldX - Позиция по X в мировых координатах
     * @returns {number} Y-координата поверхности земли
     */
    getGroundY(worldX) {
        const pts = this.points;

        // За пределами точек — вернуть крайнее значение
        if (worldX <= pts[0].x) return pts[0].y;
        if (worldX >= pts[pts.length - 1].x) return pts[pts.length - 1].y;

        // Находим два соседних point: pts[i].x <= worldX < pts[i+1].x
        for (let i = 0; i < pts.length - 1; i++) {
            if (worldX >= pts[i].x && worldX <= pts[i + 1].x) {
                // Линейная интерполяция (lerp)
                const segmentWidth = pts[i + 1].x - pts[i].x;
                if (segmentWidth === 0) return pts[i].y;

                const t = (worldX - pts[i].x) / segmentWidth;
                return pts[i].y + t * (pts[i + 1].y - pts[i].y);
            }
        }

        // Fallback (не должен сработать)
        return pts[pts.length - 1].y;
    }

    /**
     * Ограничивает X в пределах карты.
     *
     * @param {number} worldX - Желаемая позиция X
     * @returns {number} Ограниченная позиция X
     */
    clampX(worldX) {
        return Math.max(this.minX, Math.min(this.maxX, worldX));
    }

    /**
     * Отрисовка линии поверхности для отладки.
     * Рисует зелёную линию между всеми точками.
     *
     * @param {Phaser.Scene} scene - Ссылка на сцену
     * @returns {Phaser.GameObjects.Graphics} Графический объект для управления видимостью
     */
    drawDebug(scene) {
        const graphics = scene.add.graphics();
        graphics.lineStyle(2, 0x00ff00, 0.8); // Зелёная линия, 2px, 80% прозрачность
        graphics.setDepth(100);

        graphics.beginPath();
        graphics.moveTo(this.points[0].x, this.points[0].y);

        for (let i = 1; i < this.points.length; i++) {
            graphics.lineTo(this.points[i].x, this.points[i].y);
        }

        graphics.strokePath();

        // Рисуем точки-маркеры
        this.points.forEach(pt => {
            graphics.fillStyle(0xff0000, 1);
            graphics.fillCircle(pt.x, pt.y, 2);
        });

        return graphics;
    }
}

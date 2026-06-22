/** Вычисляет высоту поверхности и ограничивает координаты границами уровня. */
export class GroundLine {
    /** Копирует и сортирует точки поверхности, сохраняя горизонтальные границы. */
    constructor(points, boundaries) {
        this.points = [...points].sort((left, right) => left.x - right.x);
        this.minX = boundaries.minX;
        this.maxX = boundaries.maxX;
    }

    /** Возвращает интерполированную высоту поверхности для мировой координаты X. */
    getGroundY(worldX) {
        const firstPoint = this.points[0];
        const lastPoint = this.points[this.points.length - 1];

        if (worldX <= firstPoint.x) return firstPoint.y;
        if (worldX >= lastPoint.x) return lastPoint.y;

        for (let index = 0; index < this.points.length - 1; index += 1) {
            const start = this.points[index];
            const end = this.points[index + 1];
            if (worldX < start.x || worldX > end.x) continue;

            const width = end.x - start.x;
            if (width === 0) return start.y;
            const progress = (worldX - start.x) / width;
            return start.y + progress * (end.y - start.y);
        }

        return lastPoint.y;
    }

    /** Ограничивает мировую координату X горизонтальными границами уровня. */
    clampX(worldX) {
        return Math.max(this.minX, Math.min(this.maxX, worldX));
    }
}

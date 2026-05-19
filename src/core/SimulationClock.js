import { SIMULATION } from '../config/simulationConfig.js';

export class SimulationClock {
    constructor(options = {}) {
        this.fixedDeltaMs = options.fixedDeltaMs ?? SIMULATION.FIXED_DELTA_MS;
        this.maxStepsPerFrame = options.maxStepsPerFrame ?? SIMULATION.MAX_STEPS_PER_FRAME;
        this.accumulator = 0;
        this.frame = 0;
    }

    update(deltaMs, step) {
        const safeDelta = Math.min(deltaMs, this.fixedDeltaMs * this.maxStepsPerFrame);
        this.accumulator += safeDelta;

        let steps = 0;

        while (this.accumulator >= this.fixedDeltaMs && steps < this.maxStepsPerFrame) {
            this.frame += 1;
            step(this.fixedDeltaMs, this.frame);
            this.accumulator -= this.fixedDeltaMs;
            steps += 1;
        }

        if (steps >= this.maxStepsPerFrame && this.accumulator >= this.fixedDeltaMs) {
            this.accumulator = 0;
        }

        return steps;
    }
}

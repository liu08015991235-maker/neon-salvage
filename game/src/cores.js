// Golden cores: the prize that drops out of broken scrap. A core falls
// slower than the wreckage, pulses, and burns out after a few seconds.
// Catching one pays flat points and steps the chain multiplier up; letting
// one fall past the drone or burn out drops the multiplier back to x1.

import { CORE, COLOURS } from './config.js';
import { glowStroke } from './render.js';

export class Core {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.radius = CORE.radius;
    this.age = 0;
    this.alive = true;
    this.missed = false; // fell past the bottom edge
  }

  update(dt, fieldHeight) {
    this.age += dt;
    this.y += CORE.fallSpeed * dt;
    if (this.age >= CORE.lifetime) this.alive = false;
    if (this.y - this.radius > fieldHeight) {
      this.alive = false;
      this.missed = true;
    }
  }

  draw(ctx, time) {
    const pulse = 1 + Math.sin(time * 6 + this.x) * 0.16;
    const r = this.radius * pulse;
    // Blink fast in the last second of life so expiry never surprises.
    if (this.age > CORE.lifetime - 1 && Math.floor(time * 10) % 2 === 0) return;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(time * 1.8);
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r, 0);
    ctx.closePath();
    ctx.fillStyle = 'rgba(80, 58, 0, 0.8)';
    ctx.fill();
    glowStroke(ctx, COLOURS.core, 2.2, 9);
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.42);
    ctx.lineTo(r * 0.42, 0);
    ctx.lineTo(0, r * 0.42);
    ctx.lineTo(-r * 0.42, 0);
    ctx.closePath();
    ctx.fillStyle = COLOURS.coreHot;
    ctx.fill();
    ctx.restore();
  }
}

export class Cores {
  constructor() {
    this.list = [];
  }

  clear() {
    this.list.length = 0;
  }

  drop(x, y) {
    this.list.push(new Core(x, y));
  }

  /** Advance all cores; returns how many were lost this step. */
  update(dt, fieldHeight) {
    let lost = 0;
    for (const core of this.list) {
      core.update(dt, fieldHeight);
      // A core that fell past the drone or burned out is lost either way.
      if (!core.alive) lost += 1;
    }
    this.list = this.list.filter((core) => core.alive);
    return lost;
  }

  draw(ctx, time) {
    for (const core of this.list) core.draw(ctx, time);
  }
}

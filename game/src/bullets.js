// Player shots: thin neon bolts flying straight up. A bolt remembers which
// scrap it has already grazed, so one pass pays the near-miss bonus once.

import { BULLET, COLOURS } from './config.js';
import { glowStroke } from './render.js';

export class Bullets {
  constructor() {
    this.list = [];
  }

  clear() {
    this.list.length = 0;
  }

  spawn(x, y) {
    this.list.push({ x, y, alive: true, grazed: new Set() });
  }

  update(dt, fieldHeight) {
    for (const bolt of this.list) {
      bolt.y -= BULLET.speed * dt;
      if (bolt.y < -BULLET.length) bolt.alive = false;
    }
    this.list = this.list.filter((bolt) => bolt.alive);
  }

  draw(ctx) {
    ctx.lineCap = 'round';
    for (const bolt of this.list) {
      ctx.beginPath();
      ctx.moveTo(bolt.x, bolt.y);
      ctx.lineTo(bolt.x, bolt.y + BULLET.length);
      glowStroke(ctx, COLOURS.bullet, 3, 8);
    }
    ctx.lineCap = 'butt';
  }
}

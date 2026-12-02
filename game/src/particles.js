// Debris and announcements: when a rock breaks it does not vanish, it
// bursts into wireframe shards that tumble and fade; floating texts carry
// the score popups (+250 CORE, GRAZE x1.5, HULL BREACH) the HUD cannot.

import { range } from './random.js';
import { glowStroke, glowText } from './render.js';

export class Particles {
  constructor(rng) {
    this.rng = rng;
    this.shards = [];
    this.texts = [];
  }

  clear() {
    this.shards.length = 0;
    this.texts.length = 0;
  }

  /** Burst a broken rock (or the drone) into tumbling wireframe shards. */
  burst(x, y, colour, count = 9, speed = 190) {
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2 + range(this.rng, -0.4, 0.4);
      const v = speed * range(this.rng, 0.35, 1.1);
      this.shards.push({
        x, y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v,
        size: range(this.rng, 4, 11),
        angle: range(this.rng, 0, Math.PI * 2),
        spin: range(this.rng, -6, 6),
        life: range(this.rng, 0.45, 0.85),
        age: 0,
        colour,
      });
    }
  }

  /** A rising score popup that fades over about a second. */
  popup(x, y, text, colour, size = 17) {
    this.texts.push({ x, y, text, colour, size, age: 0, life: 1.05 });
  }

  update(dt) {
    for (const s of this.shards) {
      s.age += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 130 * dt; // wreckage drifts down as it dies
      s.angle += s.spin * dt;
    }
    this.shards = this.shards.filter((s) => s.age < s.life);
    for (const t of this.texts) {
      t.age += dt;
      t.y -= 34 * dt;
    }
    this.texts = this.texts.filter((t) => t.age < t.life);
  }

  draw(ctx) {
    for (const s of this.shards) {
      const fade = 1 - s.age / s.life;
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.angle);
      ctx.globalAlpha = fade;
      ctx.beginPath();
      ctx.moveTo(-s.size, s.size * 0.6);
      ctx.lineTo(0, -s.size);
      ctx.lineTo(s.size, s.size * 0.6);
      ctx.closePath();
      glowStroke(ctx, s.colour, 1.6, 5);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    for (const t of this.texts) {
      const fade = 1 - t.age / t.life;
      ctx.save();
      ctx.globalAlpha = fade;
      glowText(ctx, t.text, t.x, t.y, t.size, t.colour);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
}

// The salvage drone: a cyan wireframe dart the player flies. It moves by
// keyboard velocity, chases the pointer when the pointer is down or moved,
// blinks while invulnerable after a hit, and knows how to draw itself.

import { FIELD, PLAYER, COLOURS } from './config.js';
import { glowStroke } from './render.js';

export class Player {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = FIELD.width / 2;
    this.y = FIELD.height - 90;
    this.radius = PLAYER.radius;
    this.hull = PLAYER.startHull;
    this.invulnerable = 0;
    this.fireCooldown = 0;
    this.thrust = 0; // 0..1, drives the engine flame length
  }

  get alive() {
    return this.hull > 0;
  }

  /** Seconds of spawn protection left; while > 0 the drone cannot be hit. */
  get untouchable() {
    return this.invulnerable > 0;
  }

  hit() {
    this.hull -= 1;
    this.invulnerable = PLAYER.invulnerableTime;
    return this.hull;
  }

  update(dt, input) {
    if (this.invulnerable > 0) this.invulnerable -= dt;
    if (this.fireCooldown > 0) this.fireCooldown -= dt;

    const axis = input.axis();
    let moved = false;
    if (axis.x !== 0 || axis.y !== 0) {
      const len = Math.hypot(axis.x, axis.y) || 1;
      this.x += (axis.x / len) * PLAYER.speed * dt;
      this.y += (axis.y / len) * PLAYER.speed * dt;
      moved = true;
    }
    if (input.pointer && !moved) {
      // Chase the pointer with a stiff spring so the drone feels attached
      // to the hand but still has weight at the end of a fast flick.
      const ease = 1 - Math.exp(-PLAYER.mouseEase * dt);
      this.x += (input.pointer.x - this.x) * ease;
      this.y += (input.pointer.y - this.y) * ease;
    }
    this.thrust += (((axis.y < 0 || input.pointer) ? 1 : 0.45) - this.thrust) * Math.min(1, dt * 10);
    const m = this.radius + 4;
    this.x = Math.min(FIELD.width - m, Math.max(m, this.x));
    this.y = Math.min(FIELD.height - m, Math.max(m, this.y));
  }

  /** True when a shot may leave the nose this frame; consumes the cooldown. */
  tryFire() {
    if (this.fireCooldown > 0) return false;
    this.fireCooldown = PLAYER.fireInterval;
    return true;
  }

  draw(ctx, time) {
    // Blink at 12 Hz while invulnerable: half the frames the drone is gone.
    if (this.untouchable && Math.floor(time * 12) % 2 === 0) return;
    const { x, y } = this;
    ctx.save();
    ctx.translate(x, y);

    // Engine flame: a flickering wire triangle under the hull.
    const flame = 10 + this.thrust * 8 + Math.sin(time * 41) * 2.5;
    ctx.beginPath();
    ctx.moveTo(-6, 10);
    ctx.lineTo(0, 10 + flame);
    ctx.lineTo(6, 10);
    ctx.closePath();
    glowStroke(ctx, '#ff9f43', 1.6, 5);

    // Hull: a dart outline with a bright core diamond.
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(12, 8);
    ctx.lineTo(5, 12);
    ctx.lineTo(-5, 12);
    ctx.lineTo(-12, 8);
    ctx.closePath();
    ctx.fillStyle = 'rgba(6, 30, 44, 0.85)';
    ctx.fill();
    glowStroke(ctx, COLOURS.player, 2.2, 8);

    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(4, 2);
    ctx.lineTo(0, 7);
    ctx.lineTo(-4, 2);
    ctx.closePath();
    ctx.fillStyle = COLOURS.playerCore;
    ctx.fill();
    ctx.restore();
  }
}

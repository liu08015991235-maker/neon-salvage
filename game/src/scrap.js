// Falling space scrap and the wave director that throws it at the player.
// Scrap is an irregular wireframe rock in three sizes; large hulls split
// into smalls when broken. The director deals a wave's quota out in shaped
// groups — rows, diagonals, vees and scattered rain — so each wave reads
// as patterns, not noise, and later waves fall faster and thicker.

import { FIELD, SCRAP_TYPES, WAVES } from './config.js';
import { range, intRange, pick } from './random.js';
import { wireRock } from './render.js';

let nextId = 1;

export class Scrap {
  constructor(rng, size, x, y, fallSpeed) {
    const spec = SCRAP_TYPES[size];
    this.id = nextId++;
    this.size = size;
    this.spec = spec;
    this.x = x;
    this.y = y;
    this.vx = range(rng, -18, 18);
    this.vy = fallSpeed * range(rng, 0.85, 1.2);
    this.hp = spec.hp;
    this.angle = range(rng, 0, Math.PI * 2);
    this.spin = range(rng, -0.9, 0.9);
    this.flash = 0; // seconds of white hit-flash left
    // An irregular outline: per-vertex radii around the nominal radius.
    const sides = intRange(rng, 6, 9);
    this.radii = [];
    for (let i = 0; i < sides; i += 1) this.radii.push(spec.radius * range(rng, 0.72, 1.12));
    this.alive = true;
  }

  get radius() {
    return this.spec.radius;
  }

  /** Returns true when this hit breaks the rock. */
  damage() {
    this.hp -= 1;
    this.flash = 0.07;
    return this.hp <= 0;
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.angle += this.spin * dt;
    if (this.flash > 0) this.flash -= dt;
    if (this.x < this.radius) { this.x = this.radius; this.vx = Math.abs(this.vx); }
    if (this.x > FIELD.width - this.radius) { this.x = FIELD.width - this.radius; this.vx = -Math.abs(this.vx); }
    if (this.y - this.radius > FIELD.height) this.alive = false;
  }

  draw(ctx) {
    const colour = this.flash > 0 ? '#ffffff' : this.spec.colour;
    wireRock(ctx, this.x, this.y, this.radii, this.angle, colour);
    if (this.spec.hp > 1 && this.hp < this.spec.hp) {
      // Crack pips: one notch per hit taken, so damage reads at a glance.
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < this.spec.hp - this.hp; i += 1) {
        ctx.fillRect(this.x - 8 + i * 8, this.y - 2, 4, 4);
      }
    }
  }
}

/** The small rocks a broken large hull splits into, fanned out from it. */
export function splitPieces(rng, parent, fallSpeed) {
  const pieces = [];
  for (let i = 0; i < parent.spec.splits; i += 1) {
    const piece = new Scrap(rng, 'small', parent.x, parent.y, fallSpeed);
    const spread = (i - (parent.spec.splits - 1) / 2) * 55;
    piece.vx = parent.vx + spread;
    piece.vy = parent.vy * range(rng, 0.8, 1.15);
    piece.x += spread * 0.3;
    pieces.push(piece);
  }
  return pieces;
}

const PATTERNS = ['row', 'diagonal', 'vee', 'rain', 'pair'];

export class WaveDirector {
  constructor(rng) {
    this.rng = rng;
    this.wave = 0;
    this.toSpawn = 0;
    this.gapTimer = 0;
  }

  /** Begin a wave: set its quota. Returns the wave number. */
  begin(wave) {
    this.wave = wave;
    this.toSpawn = WAVES.baseCount + WAVES.perWaveCount * wave;
    this.gapTimer = 0;
    return wave;
  }

  get fallSpeed() {
    return WAVES.fallBase + WAVES.fallPerWave * this.wave;
  }

  get doneSpawning() {
    return this.toSpawn <= 0;
  }

  /**
   * Advance the spawn clock; returns the group of scrap to add this frame
   * (usually empty). Groups are capped by the remaining quota.
   */
  update(dt) {
    if (this.toSpawn <= 0) return [];
    this.gapTimer -= dt;
    if (this.gapTimer > 0) return [];
    const gap = Math.max(WAVES.groupGapFloor, WAVES.groupGap - this.wave * 0.06);
    this.gapTimer = gap * range(this.rng, 0.75, 1.25);
    const pattern = pick(this.rng, PATTERNS);
    const group = this.makeGroup(pattern);
    this.toSpawn -= group.length;
    return group;
  }

  makeGroup(pattern) {
    const rng = this.rng;
    const speed = this.fallSpeed + range(rng, 0, WAVES.fallJitter);
    const sizeFor = () => {
      const roll = rng();
      if (this.wave >= 2 && roll < 0.22) return 'large';
      if (roll < 0.55) return 'medium';
      return 'small';
    };
    const group = [];
    const add = (size, x, y) => {
      if (this.toSpawn - group.length > 0) group.push(new Scrap(rng, size, x, y, speed));
    };
    if (pattern === 'row') {
      const n = intRange(rng, 3, 5);
      const y = -40;
      const startX = range(rng, 90, FIELD.width - 90 - n * 95);
      for (let i = 0; i < n; i += 1) add(sizeFor(), startX + i * 95, y);
    } else if (pattern === 'diagonal') {
      const n = intRange(rng, 3, 5);
      const dir = rng() < 0.5 ? 1 : -1;
      const startX = dir > 0 ? range(rng, 60, 260) : range(rng, FIELD.width - 260, FIELD.width - 60);
      for (let i = 0; i < n; i += 1) add(sizeFor(), startX + dir * i * 72, -40 - i * 62);
    } else if (pattern === 'vee') {
      const cx = range(rng, 240, FIELD.width - 240);
      add('large', cx, -110);
      add(sizeFor(), cx - 80, -55);
      add(sizeFor(), cx + 80, -55);
      add(sizeFor(), cx - 150, -15);
      add(sizeFor(), cx + 150, -15);
    } else if (pattern === 'pair') {
      const x = range(rng, 120, FIELD.width - 120);
      add(this.wave >= 2 ? 'large' : 'medium', x, -50);
      add(sizeFor(), x + range(rng, -140, 140), -130);
    } else { // rain: a scattered handful across the top
      const n = intRange(rng, 3, 6);
      for (let i = 0; i < n; i += 1) add(sizeFor(), range(rng, 50, FIELD.width - 50), range(rng, -170, -35));
    }
    return group;
  }
}

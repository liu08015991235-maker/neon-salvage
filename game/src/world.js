// The world: every piece of game state and every rule that connects them —
// spawning, collisions, scoring, the chain multiplier, wave flow and the
// death of the drone. Rendering of the field itself lives here too; the
// screens and HUD draw on top.

import { FIELD, BULLET, CORE, MULTIPLIER, COLOURS } from './config.js';
import { range } from './random.js';
import { Player } from './player.js';
import { Bullets } from './bullets.js';
import { Scrap, WaveDirector, splitPieces } from './scrap.js';
import { Cores } from './cores.js';
import { Particles } from './particles.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const STEP_BONUS_PER_WAVE = 50;

export class World {
  constructor(rng, sound) {
    this.rng = rng;
    this.sound = sound;
    this.player = new Player();
    this.bullets = new Bullets();
    this.scrap = [];
    this.cores = new Cores();
    this.particles = new Particles(rng);
    this.director = new WaveDirector(rng);
    this.screen = SCREEN_TITLE;
    this.paused = false;
    this.muted = false;
    this.time = 0;
    this.score = 0;
    this.best = 0;
    this.multiplier = 1;
    this.wave = 0;
    this.banner = null;
    this.hitFlash = 0;
    this.deathNote = '';
    this.clearTimer = 0;
    this.ambientTimer = 0;
    this.stars = [];
    for (let i = 0; i < 110; i += 1) {
      this.stars.push({
        x: range(rng, 0, FIELD.width),
        y: range(rng, 0, FIELD.height),
        z: range(rng, 0.25, 1),
        tw: range(rng, 0, Math.PI * 2),
      });
    }
  }

  get multiplierText() {
    return this.multiplier;
  }

  startGame() {
    this.player.reset();
    this.bullets.clear();
    this.scrap = [];
    this.cores.clear();
    this.particles.clear();
    this.score = 0;
    this.multiplier = 1;
    this.wave = 0;
    this.hitFlash = 0;
    this.deathNote = '';
    this.clearTimer = 0;
    this.paused = false;
    this.screen = SCREEN_PLAY;
    this.nextWave();
  }

  nextWave() {
    this.wave = this.director.begin(this.wave + 1);
    this.banner = {
      title: `WAVE ${this.wave}`,
      subtitle: this.wave === 1 ? 'SALVAGE RUN START — GOOD HUNTING' : 'INBOUND SCRAP — STAY SHARP',
      remaining: 1.8,
      total: 1.8,
    };
    this.sound.waveHorn();
  }

  /** Award points through the chain multiplier. */
  award(base, x, y, label, colour, size = 17) {
    const points = Math.round(base * this.multiplier);
    this.score += points;
    if (label) this.particles.popup(x, y, `${label} +${points}`, colour, size);
    return points;
  }

  raiseChain(step) {
    this.multiplier = Math.min(MULTIPLIER.max, this.multiplier + step);
  }

  update(dt, input) {
    this.time += dt;
    for (const star of this.stars) {
      star.y += (6 + star.z * 16) * dt;
      if (star.y > FIELD.height) { star.y = 0; star.x = range(this.rng, 0, FIELD.width); }
    }
    this.particles.update(dt);
    if (this.hitFlash > 0) this.hitFlash -= dt;

    if (this.screen === SCREEN_TITLE) {
      this.updateAmbient(dt);
      return;
    }
    if (this.screen === SCREEN_OVER) {
      for (const rock of this.scrap) rock.update(dt);
      this.scrap = this.scrap.filter((rock) => rock.alive);
      return;
    }
    if (this.paused) return;

    if (this.banner) {
      this.banner.remaining -= dt;
      if (this.banner.remaining <= 0) this.banner = null;
    }

    this.player.update(dt, input);
    // The drone's cannon is always hot while it flies; holding SPACE or the
    // mouse simply feels the same, which keeps one rule: shoot everything.
    if (this.player.tryFire()) {
      this.bullets.spawn(this.player.x, this.player.y - 18);
      this.sound.shoot();
    }
    this.bullets.update(dt, FIELD.height);

    if (this.clearTimer > 0) {
      this.clearTimer -= dt;
      if (this.clearTimer <= 0) this.nextWave();
    } else {
      for (const rock of this.director.update(dt)) this.scrap.push(rock);
    }
    for (const rock of this.scrap) rock.update(dt);
    this.scrap = this.scrap.filter((rock) => rock.alive);

    const lost = this.cores.update(dt, FIELD.height);
    if (lost > 0 && this.multiplier > 1) {
      this.multiplier = 1;
      this.particles.popup(this.player.x, this.player.y - 34, 'CHAIN LOST', COLOURS.dim, 15);
      this.sound.coreLost();
    }

    this.collideBullets();
    this.collidePlayer();

    if (this.screen === SCREEN_PLAY && this.clearTimer <= 0
        && this.director.doneSpawning && this.scrap.length === 0) {
      const bonus = STEP_BONUS_PER_WAVE * this.wave;
      this.score += bonus;
      this.banner = {
        title: `WAVE ${this.wave} CLEAR`,
        subtitle: `SALVAGE BONUS +${bonus}`,
        remaining: 1.5,
        total: 1.5,
      };
      this.clearTimer = 1.6;
    }
  }

  /** On the title screen a few rocks drift past as scenery. */
  updateAmbient(dt) {
    this.ambientTimer -= dt;
    if (this.ambientTimer <= 0 && this.scrap.length < 5) {
      this.ambientTimer = 1.4;
      const rock = new Scrap(this.rng, 'medium', range(this.rng, 60, FIELD.width - 60), -40, 34);
      rock.vx = 0;
      this.scrap.push(rock);
    }
    for (const rock of this.scrap) rock.update(dt);
    this.scrap = this.scrap.filter((rock) => rock.alive);
  }

  collideBullets() {
    for (const bolt of this.bullets.list) {
      for (const rock of this.scrap) {
        const dist = Math.hypot(bolt.x - rock.x, bolt.y - rock.y);
        if (dist < rock.radius + BULLET.radius) {
          bolt.alive = false;
          if (rock.damage()) this.breakScrap(rock);
          else this.sound.blip(210, 120, 0.05, 'square', 0.14);
          break;
        }
        // Near miss: the bolt threads past the rock's flank — its path is
        // clearly beside the rock, yet inside the graze band around it. A
        // bolt aimed at the rock does not graze it on the way in.
        if (dist < rock.radius + MULTIPLIER.grazeBand + BULLET.radius
            && Math.abs(bolt.x - rock.x) > rock.radius * 0.85
            && !bolt.grazed.has(rock.id)) {
          bolt.grazed.add(rock.id);
          if (this.multiplier < MULTIPLIER.max) {
            this.raiseChain(MULTIPLIER.grazeStep);
            this.particles.popup(bolt.x, bolt.y - 8, 'GRAZE', '#7dfcd4', 12);
            this.sound.graze();
          }
        }
      }
    }
    this.bullets.list = this.bullets.list.filter((bolt) => bolt.alive);
    this.scrap = this.scrap.filter((rock) => rock.alive);
  }

  breakScrap(rock) {
    rock.alive = false;
    this.award(rock.spec.score, rock.x, rock.y, null, rock.spec.colour);
    this.particles.burst(rock.x, rock.y, rock.spec.colour, rock.size === 'large' ? 14 : 9);
    this.sound.explosion(rock.size);
    if (rock.spec.splits > 0) {
      for (const piece of splitPieces(this.rng, rock, this.director.fallSpeed)) this.scrap.push(piece);
      this.sound.split();
    }
    if (this.rng() < (CORE.dropChance[rock.size] ?? 0)) {
      this.cores.drop(rock.x, rock.y);
    }
  }

  collidePlayer() {
    const player = this.player;
    for (const core of this.cores.list) {
      if (Math.hypot(core.x - player.x, core.y - player.y) < core.radius + player.radius + 5) {
        core.alive = false;
        this.award(CORE.score, core.x, core.y - 14, 'CORE', COLOURS.core, 19);
        this.raiseChain(CORE.multiplierStep);
        this.sound.coreCatch();
      }
    }
    this.cores.list = this.cores.list.filter((core) => core.alive);

    if (player.untouchable) return;
    for (const rock of this.scrap) {
      const reach = rock.radius * 0.8 + player.radius * 0.85;
      if (Math.hypot(rock.x - player.x, rock.y - player.y) < reach) {
        rock.alive = false;
        this.particles.burst(rock.x, rock.y, rock.spec.colour, 10);
        this.particles.burst(player.x, player.y, COLOURS.player, 12);
        this.particles.popup(player.x, player.y - 36, 'HULL BREACH', COLOURS.danger, 20);
        this.hitFlash = 0.7;
        this.sound.hurt();
        if (player.hit() <= 0) this.gameOver();
        break;
      }
    }
    this.scrap = this.scrap.filter((rock) => rock.alive);
  }

  gameOver() {
    this.screen = SCREEN_OVER;
    this.deathNote = 'HULL BREACH — THE DRONE WENT DOWN';
    this.best = Math.max(this.best, this.score);
    this.banner = null;
    this.bullets.clear(); // no live fire hangs frozen over the end screen
    this.sound.gameOver();
  }

  drawBackground(ctx) {
    ctx.fillStyle = COLOURS.space;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const star of this.stars) {
      const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(this.time * 1.7 + star.tw));
      ctx.globalAlpha = twinkle * star.z;
      ctx.fillStyle = COLOURS.star;
      const s = star.z > 0.8 ? 2.4 : 1.4;
      ctx.fillRect(star.x, star.y, s, s);
    }
    ctx.globalAlpha = 1;
  }

  drawEntities(ctx) {
    this.cores.draw(ctx, this.time);
    for (const rock of this.scrap) rock.draw(ctx);
    this.bullets.draw(ctx);
    if (this.screen === SCREEN_PLAY) this.player.draw(ctx, this.time);
    this.particles.draw(ctx);
  }
}

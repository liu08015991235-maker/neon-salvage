// Screenshot staging behind ?shot=title|play|wave|over&seed=N.
// Each scene is the real game stepped forward at a fixed 1/60 from a seeded
// world, flown by the autopilot below, so the frame is honest gameplay and
// the same seed always lands on the same frame. The screenshot script only
// has to open the URL and press the shutter.

import { FIELD } from './config.js';
import { SCREEN_OVER, SCREEN_TITLE } from './world.js';

const STEP = 1 / 60;

function clampX(x) {
  return Math.min(FIELD.width - 30, Math.max(30, x));
}

/**
 * A competent pilot: chase the nearest core, sidestep any rock whose fall
 * line crosses the drone within the next second and a half, otherwise sit
 * under the lowest rock and let the cannon work.
 */
function pilotInput(world) {
  const p = world.player;
  let target = null;
  let bestDist = Infinity;
  for (const core of world.cores.list) {
    const d = Math.hypot(core.x - p.x, core.y - p.y);
    if (d < bestDist) { bestDist = d; target = { x: core.x, y: core.y }; }
  }
  if (!target) {
    let threat = null;
    let bestTime = Infinity;
    for (const rock of world.scrap) {
      if (rock.y > p.y - 10) continue;
      const t = (p.y - rock.y) / Math.max(20, rock.vy);
      const dx = Math.abs(rock.x + rock.vx * t - p.x);
      if (dx < 95 && t < bestTime) { bestTime = t; threat = rock; }
    }
    if (threat && bestTime < 1.5) {
      const away = p.x < threat.x ? -1 : 1;
      target = { x: clampX(p.x + away * 150), y: p.y };
    } else {
      let lowest = null;
      for (const rock of world.scrap) if (!lowest || rock.y > lowest.y) lowest = rock;
      target = lowest
        ? { x: clampX(lowest.x), y: FIELD.height - 90 }
        : { x: FIELD.width / 2, y: FIELD.height - 90 };
    }
  }
  return { axis: () => ({ x: 0, y: 0 }), pointer: target, firing: true };
}

/** A pilot who never moves: the run ends, and the score it earned stands. */
function doomedInput() {
  return {
    axis: () => ({ x: 0, y: 0 }),
    pointer: { x: FIELD.width / 2, y: FIELD.height - 90 },
    firing: true,
  };
}

function step(world, input, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) world.update(STEP, input);
}

/** Set the world to the named scene. Unknown names stage the title. */
export function stageShot(name, world) {
  if (name === 'play') {
    world.startGame();
    // Competent play, frozen mid-battle: the first moment after the
    // opening seconds with a crowded field, bolts in flight and no banner
    // up — never the lull right after a wave clears.
    for (let t = 0; t < 30; t += STEP) {
      world.update(STEP, pilotInput(world));
      if (world.screen === SCREEN_OVER) { world.startGame(); continue; }
      const spread = world.scrap.filter((rock) => rock.y > 150).length;
      if (t > 6 && !world.banner && world.scrap.length >= 6 && spread >= 2 && world.bullets.list.length >= 3) break;
    }
    return;
  }
  if (name === 'wave') {
    world.startGame();
    // Play until the WAVE 2 banner is up and its first group is inbound.
    for (let t = 0; t < 240; t += STEP) {
      world.update(STEP, pilotInput(world));
      if (world.screen === SCREEN_OVER) { world.startGame(); continue; }
      if (world.wave >= 2 && world.banner && world.banner.remaining < 1.15 && world.scrap.length >= 3) break;
    }
    return;
  }
  if (name === 'over') {
    world.startGame();
    const input = doomedInput();
    for (let t = 0; t < 240 && world.screen !== SCREEN_OVER; t += STEP) {
      world.update(STEP, input);
    }
    if (world.screen !== SCREEN_OVER) {
      // A stubborn drone: close the run out through the world's own ending.
      world.player.hull = 1;
      world.player.invulnerable = 0;
      world.gameOver();
    }
    step(world, input, 0.5);
    // Freeze on a clean end screen: no leftover score popups over the text.
    world.particles.clear();
    return;
  }
  // title: a few seconds of ambient drift behind the title art.
  world.screen = SCREEN_TITLE;
  step(world, pilotInput(world), 3);
}

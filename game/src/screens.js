// The full-screen states — title, wave banner, pause and game over. Each
// is a piece of neon art in its own right (rotating wireframe rings, a big
// drone sigil), never a bare text page, and the game over screen always
// shows the final score and the wave reached.

import { FIELD, COLOURS } from './config.js';
import { glowText, wirePolygon, glowStroke } from './render.js';

const W = FIELD.width;
const H = FIELD.height;

/** Slow decorative rings that turn behind the title and game-over art. */
function backdropRings(ctx, time, cx, cy) {
  for (let i = 0; i < 3; i += 1) {
    const radius = 120 + i * 52;
    const colour = ['#123a5c', '#0f4c5c', '#3c1050'][i];
    wirePolygon(ctx, cx, cy, radius, 6 + i * 2, time * (0.05 + i * 0.03) * (i % 2 ? -1 : 1), colour);
  }
}

/** The drone sigil: an oversized wireframe dart used as screen art. */
function droneSigil(ctx, cx, cy, scale, colour) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(12, 8);
  ctx.lineTo(5, 12);
  ctx.lineTo(-5, 12);
  ctx.lineTo(-12, 8);
  ctx.closePath();
  glowStroke(ctx, colour, 1.4, 6);
  ctx.restore();
}

export function drawTitle(ctx, time) {
  backdropRings(ctx, time, W / 2, 218);
  droneSigil(ctx, W / 2, 218, 3.2, COLOURS.player);
  glowText(ctx, 'NEON SALVAGE', W / 2, 108, 64, COLOURS.player);
  glowText(ctx, '霓 虹 打 捞', W / 2, 152, 20, COLOURS.dim);
  glowText(ctx, 'Blast the falling scrap. Catch the golden cores. Do not get hit.', W / 2, 356, 21, COLOURS.text);
  glowText(ctx, 'MOVE  ←→↑↓ / WASD / MOUSE      FIRE  AUTO / SPACE', W / 2, 396, 16, COLOURS.dim, 'center', 600);
  glowText(ctx, 'CORES +250 · GRAZED SHOTS AND CAUGHT CORES RAISE THE CHAIN', W / 2, 424, 16, COLOURS.core, 'center', 600);
  if (Math.floor(time * 1.6) % 2 === 0) {
    glowText(ctx, 'PRESS ENTER OR CLICK TO LAUNCH', W / 2, 478, 24, COLOURS.banner);
  }
}

/** The between-waves banner: shown over live play for its first moments. */
export function drawWaveBanner(ctx, state) {
  const banner = state.banner;
  if (!banner) return;
  const fade = Math.min(1, banner.remaining / 0.4, (banner.total - banner.remaining) / 0.25 + 0.2);
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, fade));
  ctx.fillStyle = 'rgba(3, 8, 20, 0.55)';
  ctx.fillRect(0, H / 2 - 58, W, 116);
  ctx.beginPath();
  ctx.moveTo(0, H / 2 - 58);
  ctx.lineTo(W, H / 2 - 58);
  ctx.moveTo(0, H / 2 + 58);
  ctx.lineTo(W, H / 2 + 58);
  glowStroke(ctx, COLOURS.banner, 1.6, 6);
  glowText(ctx, banner.title, W / 2, H / 2 - 16, 44, COLOURS.banner);
  if (banner.subtitle) glowText(ctx, banner.subtitle, W / 2, H / 2 + 30, 19, COLOURS.text, 'center', 600);
  ctx.restore();
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(2, 4, 12, 0.66)';
  ctx.fillRect(0, 0, W, H);
  glowText(ctx, 'PAUSED', W / 2, H / 2 - 14, 46, COLOURS.text);
  glowText(ctx, 'P TO RESUME · M MUTE · R RESTART', W / 2, H / 2 + 34, 17, COLOURS.dim, 'center', 600);
}

export function drawGameOver(ctx, state, time) {
  backdropRings(ctx, time, W / 2, 196);
  droneSigil(ctx, W / 2, 196, 2.6, COLOURS.danger);
  glowText(ctx, 'GAME OVER', W / 2, 92, 56, COLOURS.danger);
  if (state.deathNote) glowText(ctx, state.deathNote, W / 2, 138, 19, '#ff8fa3', 'center', 600);
  glowText(ctx, `FINAL SCORE  ${state.score}`, W / 2, 330, 34, COLOURS.text);
  glowText(ctx, `REACHED WAVE ${state.wave}`, W / 2, 374, 22, COLOURS.banner);
  const isBest = state.score >= state.best && state.score > 0;
  glowText(ctx, isBest ? `NEW BEST!  ${state.best}` : `BEST  ${state.best}`, W / 2, 412, 20, isBest ? COLOURS.core : COLOURS.dim);
  if (Math.floor(time * 1.6) % 2 === 0) {
    glowText(ctx, 'PRESS R OR ENTER TO FLY AGAIN', W / 2, 472, 22, COLOURS.player);
  }
}

/** A full-field red flash and caption the moment the hull is breached. */
export function drawHitFlash(ctx, state) {
  if (state.hitFlash <= 0) return;
  const alpha = Math.min(0.5, state.hitFlash * 1.4);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = COLOURS.danger;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
  if (state.hitFlash > 0.55) {
    glowText(ctx, 'HULL BREACH', W / 2, H * 0.3, 34, '#ffffff');
  }
}

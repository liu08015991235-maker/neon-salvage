// The heads-up display, drawn over the play field: score top-left with the
// chain multiplier under it, the wave number top-centre, and the remaining
// hull drawn as little drone icons top-right (a count in a corner, the way
// a cabinet game counts lives).

import { FIELD, PLAYER, COLOURS } from './config.js';
import { glowText, glowStroke } from './render.js';

/** One small drone silhouette, used as a hull counter icon. */
function hullIcon(ctx, x, y, colour) {
  ctx.beginPath();
  ctx.moveTo(x, y - 8);
  ctx.lineTo(x + 7, y + 5);
  ctx.lineTo(x + 3, y + 8);
  ctx.lineTo(x - 3, y + 8);
  ctx.lineTo(x - 7, y + 5);
  ctx.closePath();
  glowStroke(ctx, colour, 1.6, 5);
}

export function drawHud(ctx, state) {
  // Score, top-left.
  glowText(ctx, `SCORE ${state.score}`, 18, 26, 24, COLOURS.text, 'left');
  const mult = state.multiplier;
  const multColour = mult >= 3 ? COLOURS.core : mult > 1 ? '#7dfcd4' : COLOURS.dim;
  glowText(ctx, `CHAIN x${mult.toFixed(2).replace(/\.?0+$/, '')}`, 18, 54, 16, multColour, 'left', 600);

  // Wave, top-centre.
  glowText(ctx, `WAVE ${state.wave}`, FIELD.width / 2, 26, 24, COLOURS.banner);

  // Hull, top-right: one icon per remaining point.
  glowText(ctx, 'HULL', FIELD.width - 18, 26, 15, COLOURS.dim, 'right', 600);
  for (let i = 0; i < PLAYER.startHull; i += 1) {
    const x = FIELD.width - 30 - i * 26;
    const colour = i < state.player.hull ? COLOURS.player : 'rgba(70, 90, 110, 0.5)';
    hullIcon(ctx, x, 52, colour);
  }

  if (state.muted) {
    glowText(ctx, 'MUTED (M)', FIELD.width - 18, FIELD.height - 16, 13, COLOURS.dim, 'right', 600);
  }
}

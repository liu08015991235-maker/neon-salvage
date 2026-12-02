// Neon canvas primitives: everything in the game is a glowing wireframe,
// so every module draws through these helpers and the look stays one look.

/** Stroke a path twice — a wide faint pass under a thin bright one. */
export function glowStroke(ctx, colour, brightWidth = 2, faintWidth = 7) {
  ctx.strokeStyle = colour;
  ctx.globalAlpha = 0.25;
  ctx.lineWidth = faintWidth;
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.lineWidth = brightWidth;
  ctx.stroke();
}

/** A regular polygon outline centred at (x, y), rotated by `angle`. */
export function wirePolygon(ctx, x, y, radius, sides, angle, colour, fill = null) {
  ctx.beginPath();
  for (let i = 0; i < sides; i += 1) {
    const a = angle + (i / sides) * Math.PI * 2;
    const px = x + Math.cos(a) * radius;
    const py = y + Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  glowStroke(ctx, colour);
}

/** An irregular rock outline from per-vertex radii, rotated by `angle`. */
export function wireRock(ctx, x, y, radii, angle, colour) {
  const sides = radii.length;
  ctx.beginPath();
  for (let i = 0; i < sides; i += 1) {
    const a = angle + (i / sides) * Math.PI * 2;
    const px = x + Math.cos(a) * radii[i];
    const py = y + Math.sin(a) * radii[i];
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = 'rgba(2, 6, 18, 0.72)';
  ctx.fill();
  glowStroke(ctx, colour);
}

/** Centred glowing text. `align` defaults to centre. */
export function glowText(ctx, text, x, y, size, colour, align = 'center', weight = 700) {
  ctx.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.shadowColor = colour;
  ctx.shadowBlur = 14;
  ctx.fillStyle = colour;
  ctx.fillText(text, x, y);
  ctx.shadowBlur = 0;
}

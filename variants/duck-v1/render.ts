/**
 * Duck v1 — canvas-only “HD pixel” mallard silhouette.
 * Draws in world space at (x, y); r scales overall size; facing mirrors on X.
 */

type DuckDrawState = {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  anim: 'idle' | 'walk' | 'run' | 'alert';
  facing: 1 | -1;
};

function clamp(n: number, a: number, b: number): number {
  return Math.max(a, Math.min(b, n));
}

/** Deterministic phase: shared spatial structure → copy-behavior legs sync visually. */
function stridePhase(s: DuckDrawState): number {
  const spatial = s.x * 0.073 + s.y * 0.091;
  const speed = Math.hypot(s.vx, s.vy);
  let gain = 0;
  if (s.anim === 'walk') gain = 0.22 + speed * 0.18;
  else if (s.anim === 'run') gain = 0.38 + speed * 0.26;
  else if (s.anim === 'idle') gain = 0.06;
  else gain = 0.1;
  return spatial * 6.2 + speed * gain * 14;
}

function sin01(p: number): number {
  return Math.sin(p);
}

/** One macro-pixel with HD-style diagonal shading. */
function cell(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  light: string,
  dark: string,
): void {
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, light);
  g.addColorStop(0.55, dark);
  g.addColorStop(1, dark);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
}

/** Outline hint: single dark stroke on outer edges of a rect stack (simplified). */
function strokeCell(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(0.5, w * 0.06);
  ctx.strokeRect(x + ctx.lineWidth * 0.5, y + ctx.lineWidth * 0.5, w - ctx.lineWidth, h - ctx.lineWidth);
}

/**
 * Local space: +X right, +Y down; body centered near (0, 0).
 * Base grid ~28 units tall; scaled by r / 14.
 */
function drawDuckLocal(
  ctx: CanvasRenderingContext2D,
  s: DuckDrawState,
  scale: number,
): void {
  const ph = stridePhase(s);
  const bob =
    s.anim === 'idle'
      ? sin01(ph * 0.9) * 0.35
      : s.anim === 'alert'
        ? sin01(ph * 0.5) * 0.15
        : sin01(ph) * (s.anim === 'run' ? 0.55 : 0.4);

  const lean =
    s.anim === 'run' ? 0.12 : s.anim === 'walk' ? 0.04 : 0;
  const headLift = s.anim === 'alert' ? 1.1 : 0;

  const legSwing = s.anim === 'idle' ? 0 : sin01(ph);
  const legAlt = s.anim === 'idle' ? 0 : sin01(ph + Math.PI * 0.5);

  ctx.save();
  ctx.translate(0, bob * scale);
  ctx.transform(1, 0, lean, 1, 0, 0);

  const u = scale; // one “pixel” unit in canvas px

  // --- Feet (behind body) ---
  const footY = 9.2 * u;
  cell(ctx, -0.9 * u - legAlt * 0.15 * u, footY, 0.85 * u, 1.1 * u, '#d89248', '#9a5a22');
  cell(ctx, 0.05 * u + legSwing * 0.2 * u, footY, 0.85 * u, 1.1 * u, '#d89248', '#9a5a22');
  strokeCell(ctx, -0.9 * u - legAlt * 0.15 * u, footY, 0.85 * u, 1.1 * u, '#5c3010');
  strokeCell(ctx, 0.05 * u + legSwing * 0.2 * u, footY, 0.85 * u, 1.1 * u, '#5c3010');

  // --- Belly (light) ---
  cell(ctx, -2.8 * u, 3.5 * u, 5.2 * u, 5.5 * u, '#e8eee6', '#a8b5a5');
  strokeCell(ctx, -2.8 * u, 3.5 * u, 5.2 * u, 5.5 * u, '#3d4f45');

  // --- Body / back ---
  cell(ctx, -3.4 * u, 1.2 * u, 4.2 * u, 5.8 * u, '#3d624e', '#1e342c');
  cell(ctx, -1.2 * u, 0.5 * u, 4.6 * u, 6.5 * u, '#457058', '#243d32');
  strokeCell(ctx, -3.4 * u, 1.2 * u, 6.4 * u, 6.8 * u, '#0f1a16');

  // --- Wing patch ---
  cell(ctx, -0.5 * u, 2.8 * u, 3.2 * u, 3.4 * u, '#2a4540', '#152622');
  strokeCell(ctx, -0.5 * u, 2.8 * u, 3.2 * u, 3.4 * u, '#0a1210');

  // --- Head ---
  const hx = 2.2 * u;
  const hy = (-2.4 - headLift) * u;
  cell(ctx, hx, hy, 4.6 * u, 4.2 * u, '#4a7a62', '#284236');
  strokeCell(ctx, hx, hy, 4.6 * u, 4.2 * u, '#0f1a16');

  // --- Cheek / neck bridge ---
  cell(ctx, 0.8 * u, 0.2 * u, 3.4 * u, 2.8 * u, '#3f6a55', '#243d32');

  // --- Beak ---
  const bx = hx + 4.4 * u;
  const by = hy + 1.5 * u;
  cell(ctx, bx, by, 2.8 * u, 1.6 * u, '#f0b85c', '#b87228');
  cell(ctx, bx + 2.6 * u, by + 0.35 * u, 1.4 * u, 0.95 * u, '#f5c878', '#c98430');
  strokeCell(ctx, bx, by, 4 * u, 1.6 * u, '#6b3e12');

  // --- Eye ---
  const ex = hx + 2.4 * u;
  const ey = hy + 1.1 * u;
  const eyeH = s.anim === 'alert' ? 1.15 : 1.0;
  cell(ctx, ex, ey, 1.15 * u, 1.05 * u * eyeH, '#f6f8f4', '#dce3db');
  ctx.fillStyle = '#0a0c0b';
  ctx.fillRect(ex + 0.45 * u, ey + 0.28 * u * eyeH, 0.45 * u, 0.5 * u * eyeH);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(ex + 0.52 * u, ey + 0.32 * u * eyeH, 0.2 * u, 0.18 * u * eyeH);

  ctx.restore();
}

export function drawDuck(
  ctx: CanvasRenderingContext2D,
  s: {
    x: number;
    y: number;
    r: number;
    vx: number;
    vy: number;
    anim: 'idle' | 'walk' | 'run' | 'alert';
    facing: 1 | -1;
  },
): void {
  const r = clamp(s.r, 4, 256);
  const scale = r / 14;

  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.scale(s.facing, 1);
  ctx.scale(scale, scale);
  // Anchor feet near local origin for stable ground contact
  ctx.translate(0, -6);

  drawDuckLocal(ctx, s, 1);

  ctx.restore();
}

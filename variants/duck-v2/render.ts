/**
 * Duck flock panel — variant V2 (teal, round body, long neck).
 * Canvas-only procedural pixel duck. Integer-aligned rects, smoothing off.
 */

export type DuckAnim = 'idle' | 'walk' | 'run' | 'alert';

/** Same shape as the cross-variant `drawDuck` contract. */
export type DuckDrawState = {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  anim: DuckAnim;
  facing: 1 | -1;
};

const C = {
  body: '#3D9B94',
  bodyDark: '#2A6F6A',
  belly: '#B8E0D8',
  beak: '#E07A5F',
  beakDark: '#C45E48',
  leg: '#D4A574',
  eye: '#1C1C1C',
  glint: '#F4E4A6',
} as const;

function derivedPhase(s: DuckDrawState): number {
  const speed = Math.hypot(s.vx, s.vy);
  const base = (s.x + s.y * 1.7) * 0.09;
  return base + speed * 0.35;
}

function bobAndLean(s: DuckDrawState): { bob: number; lean: number; leg: number } {
  const ph = derivedPhase(s);
  const sp = Math.hypot(s.vx, s.vy);

  if (s.anim === 'idle') {
    return {
      bob: Math.sin(ph * 0.6) * 0.04 * s.r,
      lean: 0,
      leg: 0,
    };
  }
  if (s.anim === 'walk') {
    const bob = Math.sin(ph * 1.4) * 0.07 * s.r;
    const leg = Math.sin(ph * 1.4) * 0.12 * s.r;
    return { bob, lean: sp * 0.02, leg };
  }
  if (s.anim === 'run') {
    const bob = Math.sin(ph * 2.2) * 0.11 * s.r;
    const leg = Math.sin(ph * 2.2) * 0.18 * s.r;
    return { bob, lean: 0.12 * s.r + sp * 0.03, leg };
  }
  // alert
  return {
    bob: Math.sin(ph * 0.9) * 0.025 * s.r,
    lean: -0.04 * s.r,
    leg: 0,
  };
}

/** Draw axis-aligned rect in pixel space (grid units), then scaled by `unit`. */
function px(
  ctx: CanvasRenderingContext2D,
  unit: number,
  gx: number,
  gy: number,
  gw: number,
  gh: number,
  color: string,
  ox: number,
  oy: number,
): void {
  ctx.fillStyle = color;
  const x = Math.round(ox + gx * unit);
  const y = Math.round(oy + gy * unit);
  const w = Math.max(1, Math.round(gw * unit));
  const h = Math.max(1, Math.round(gh * unit));
  ctx.fillRect(x, y, w, h);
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
  const { x, y, r, facing, anim } = s;
  const prevSmoothing = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;

  const { bob, lean, leg } = bobAndLean(s);
  const neckStretch = anim === 'alert' ? 0.35 : 0;

  // Grid is in abstract pixel cells; ~16 wide, body sits around cy.
  const unit = r / 5.2;

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y + bob));
  ctx.scale(facing, 1);
  ctx.rotate(lean * 0.002);

  const ox = -8 * unit;
  const oy = -10 * unit;

  // --- Body (rounder: wide oval built from stacked blocks) ---
  const bellyRows: [number, number, number][] = [
    [-1, 5, 10],
    [-2, 6, 12],
    [-2.5, 7, 13],
    [-3, 8, 14],
    [-2.5, 9, 13],
    [-2, 10, 12],
    [-1, 11, 10],
  ];
  for (const [gx, gy, gw] of bellyRows) {
    px(ctx, unit, gx, gy, gw, 1.15, C.body, ox, oy);
  }
  // Belly patch (lighter, round)
  px(ctx, unit, -0.5, 8.2, 5, 2.2, C.belly, ox, oy);
  px(ctx, unit, 0, 9.2, 4, 1.5, C.belly, ox, oy);

  // Wing mark
  px(ctx, unit, -3.2, 8.5, 2.8, 3, C.bodyDark, ox, oy);
  px(ctx, unit, -3.5, 9.2, 2.2, 2, C.bodyDark, ox, oy);

  // --- Long neck (narrow column, taller than V1-style) ---
  const neckBaseY = 5.5 - neckStretch * 2;
  const neckH = 4.2 + neckStretch * 2.8;
  px(ctx, unit, 2.2, neckBaseY, 2.2, neckH, C.body, ox, oy);
  px(ctx, unit, 1.9, neckBaseY + 0.3, 0.9, neckH - 0.2, C.bodyDark, ox, oy);

  // --- Head (small, round, sits forward on neck) ---
  const headY = neckBaseY - 2.1 - neckStretch * 0.8;
  px(ctx, unit, 1.4, headY, 4.2, 3.2, C.body, ox, oy);
  px(ctx, unit, 1.2, headY + 0.4, 1.2, 2.4, C.bodyDark, ox, oy);
  px(ctx, unit, 2.8, headY + 1.5, 2, 1.5, C.belly, ox, oy);

  // Beak (coral wedge)
  const beakY = headY + 1.1;
  px(ctx, unit, 5.4, beakY, 2.2, 1.3, C.beak, ox, oy);
  px(ctx, unit, 6.8, beakY + 0.25, 1.2, 0.85, C.beakDark, ox, oy);

  // Eye
  const eyeY = headY + 0.85;
  if (anim === 'alert') {
    px(ctx, unit, 4.0, eyeY - 0.1, 1.35, 1.25, C.eye, ox, oy);
    px(ctx, unit, 4.35, eyeY + 0.08, 0.5, 0.5, C.glint, ox, oy);
  } else {
    px(ctx, unit, 4.1, eyeY, 1.1, 1.1, C.eye, ox, oy);
    px(ctx, unit, 4.45, eyeY + 0.2, 0.35, 0.35, C.glint, ox, oy);
  }

  // --- Legs (orange), swing with walk/run ---
  const lx = leg * 0.15;
  px(ctx, unit, 0.5 + lx, 11.2, 1.2, 2.2, C.leg, ox, oy);
  px(ctx, unit, 2.8 - lx, 11.2, 1.2, 2.2, C.leg, ox, oy);
  px(ctx, unit, 0.4 + lx, 13.2, 1.8, 0.55, C.leg, ox, oy);
  px(ctx, unit, 2.7 - lx, 13.2, 1.8, 0.55, C.leg, ox, oy);

  ctx.restore();
  ctx.imageSmoothingEnabled = prevSmoothing;
}

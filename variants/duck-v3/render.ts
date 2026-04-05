/**
 * Duck variant V3 — procedural “specimen slab” pixel mallard.
 * Shared variant contract: single draw entrypoint + exported pose union.
 */

export type DuckRenderState = 'idle' | 'walk' | 'run' | 'alert' | 'turn';

/** Same shape expected across duck-v1 / duck-v2 / duck-v3. */
export interface DrawDuckParams {
  ctx: CanvasRenderingContext2D;
  x: number;
  y: number;
  /** Heading radians; local +X is forward (bill). */
  angle: number;
  /** Approximate on-screen height in CSS pixels. */
  scale: number;
  state: DuckRenderState;
  /** Normalized cycle in [0,1) for bob / wing / glints. */
  animT: number;
}

const H = 36;

// —— Palette (see DESIGN.md) ——
const C = {
  irA: '#1a6b62',
  irB: '#0f8a6e',
  irC: '#1e9a72',
  irD: '#3b2d5c',
  rim: '#7aa7c4',
  bodyD: '#2a211c',
  bodyM: '#4a3829',
  bodyL: '#6d523c',
  bodyH: '#8a6a4d',
  bellyA: '#4a5560',
  bellyB: '#5c6a78',
  wingT: '#1c4f52',
  wingD: '#143a3d',
  wingBar: '#6b3b2a',
  bill: '#d9782c',
  billS: '#a84f18',
  billN: '#1a1410',
  eyeR: '#c9953a',
  eyeP: '#0c0a09',
  eyeH1: '#f5efe4',
  eyeH2: '#ffffff',
  white: '#e8eef2',
  spec: '#6ec8d4',
} as const;

function ditherPick(x: number, y: number, a: string, b: string): string {
  const t = ((x & 1) ^ (y & 1)) | (((x >> 1) & 1) ^ ((y >> 1) & 1));
  return t ? a : b;
}

function fillCell(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
): void {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function ellipseSpan(cx: number, cy: number, rx: number, ry: number, y: number): [number, number] | null {
  const dy = y - cy;
  if (Math.abs(dy) > ry) return null;
  const inner = 1 - (dy * dy) / (ry * ry);
  if (inner < 0) return null;
  const fx = rx * Math.sqrt(inner);
  return [Math.ceil(cx - fx), Math.floor(cx + fx)];
}

function headIride(y: number): string {
  if (y <= 6) return C.irD;
  if (y <= 8) return ditherPick(0, y, C.irA, C.irD);
  if (y <= 10) return ditherPick(1, y, C.irB, C.irA);
  if (y <= 13) return ditherPick(2, y, C.irC, C.irB);
  return ditherPick(3, y, C.irC, C.irB);
}

export function drawDuck(p: DrawDuckParams): void {
  const { ctx, x, y, angle, scale, state, animT } = p;
  const u = scale / H;
  const tau = animT * Math.PI * 2;

  const bob =
    Math.sin(tau) *
    (state === 'idle' ? 0.35 : state === 'run' ? 1.15 : state === 'alert' ? 0.25 : 0.75);
  const lean =
    state === 'run' ? 0.09 : state === 'turn' ? -0.06 * Math.sin(tau * 0.5) : 0;
  const wingPhase =
    state === 'walk' || state === 'run'
      ? Math.sin(tau * (state === 'run' ? 5.2 : 3.4))
      : state === 'idle'
        ? Math.sin(tau * 1.1) * 0.35
        : 0;
  const neckX = state === 'alert' ? 2.2 : 0;
  const neckY = state === 'alert' ? -0.8 : 0;
  const glint = (Math.sin(tau * 3.1) * 0.5 + 0.5) * (state === 'alert' ? 1 : 0.85);

  const prevSmooth = ctx.imageSmoothingEnabled;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(x, y);
  ctx.rotate(angle + lean);
  ctx.scale(u, u);
  ctx.translate(0, bob);

  // Pivot: centroid near breast
  ctx.translate(-20, -18);

  // —— Body (ellipsoid + dithered cylinder read) ——
  for (let row = 11; row <= 27; row++) {
    const span = ellipseSpan(15, 19, 15, 9, row);
    if (!span) continue;
    const [xa, xb] = span;
    for (let xi = xa; xi <= xb; xi++) {
      const t = (xi - xa) / Math.max(1, xb - xa);
      let base: string;
      if (row >= 22) base = ditherPick(xi, row, C.bellyA, C.bellyB);
      else if (t < 0.35) base = ditherPick(xi, row, C.bodyD, C.bodyM);
      else if (t < 0.72) base = ditherPick(xi, row, C.bodyM, C.bodyL);
      else base = ditherPick(xi, row, C.bodyL, C.bodyH);
      if (xi >= xb - 1 && row < 24) base = ditherPick(xi, row, base, C.rim);
      fillCell(ctx, xi, row, 1, 1, base);
    }
  }

  // —— Wing patch ——
  const wingLift = wingPhase * 1.8;
  for (let row = 13; row <= 22; row++) {
    const span = ellipseSpan(14, 18, 10, 7, row);
    if (!span) continue;
    const [xa, xb] = span;
    for (let xi = xa; xi <= xb; xi++) {
      if (xi > 22 || row + wingLift < 12) continue;
      const inside = xi >= 16 && xi <= 21 && row >= 15 && row <= 19;
      let col = row < 16 ? C.wingD : C.wingT;
      if (inside) col = ditherPick(xi, row, C.wingT, C.wingD);
      if (row === 17 && xi >= 17 && xi <= 20) col = C.wingBar;
      if ((xi + row + Math.floor(glint * 3)) % 7 === 0 && inside) col = ditherPick(xi, row, col, C.spec);
      fillCell(ctx, xi, Math.floor(row + wingLift), 1, 1, col);
    }
  }

  // —— Tail / back rim (after torso so the cool edge reads) ——
  for (let row = 14; row <= 22; row++) {
    const span = ellipseSpan(9, 19, 7, 6, row);
    if (!span) continue;
    const [xa, xb] = span;
    for (let xi = xa; xi <= Math.min(6, xb); xi++) {
      fillCell(ctx, xi, row, 1, 1, row <= 16 ? C.rim : ditherPick(xi, row, C.rim, C.bodyD));
    }
  }

  // —— Neck + ring ——
  ctx.save();
  ctx.translate(neckX, neckY);
  for (let row = 10; row <= 15; row++) {
    for (let xi = 26; xi <= 30; xi++) {
      if (row === 13) fillCell(ctx, xi, row, 1, 1, C.white);
      else if (row >= 11 && row <= 15 && xi >= 27 && xi <= 29) {
        const core = ditherPick(xi, row, C.bodyM, C.bodyL);
        fillCell(ctx, xi, row, 1, 1, core);
      }
    }
  }

  // —— Head ——
  for (let row = 4; row <= 12; row++) {
    const span = ellipseSpan(34, 9, 8, 6, row);
    if (!span) continue;
    const [xa, xb] = span;
    for (let xi = xa; xi <= xb; xi++) {
      let col = headIride(row);
      if (xi >= xb - 1) col = ditherPick(xi, row, col, C.rim);
      fillCell(ctx, xi, row, 1, 1, col);
    }
  }

  // Cheek / face warm bounce
  for (let row = 10; row <= 12; row++) {
    for (let xi = 30; xi <= 33; xi++) {
      fillCell(ctx, xi, row, 1, 1, ditherPick(xi, row, C.bodyH, C.bodyL));
    }
  }

  // —— Bill ——
  for (let row = 9; row <= 11; row++) {
    for (let xi = 40; xi <= 44; xi++) {
      if (xi === 44 && row !== 10) continue;
      const base = xi >= 42 ? C.bill : C.billS;
      let col = base;
      if (xi === 42) col = ditherPick(row, xi, C.bill, C.eyeH1);
      if (xi === 44 && row === 10) col = C.billN;
      fillCell(ctx, xi, row, 1, 1, col);
    }
  }

  // —— Eye ——
  fillCell(ctx, 37, 9, 1, 1, C.eyeR);
  fillCell(ctx, 38, 9, 1, 1, C.eyeP);
  fillCell(ctx, 39, 8, 1, 1, glint > 0.55 ? C.eyeH2 : C.eyeH1);
  fillCell(ctx, 40, 10, 1, 1, C.eyeH2);

  // —— Throat highlight ——
  fillCell(ctx, 32, 12, 1, 1, ditherPick(4, 5, C.white, C.bodyL));

  ctx.restore();

  ctx.restore();
  ctx.imageSmoothingEnabled = prevSmooth;
}

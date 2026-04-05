import type { Duck } from "../sim/types";
import { drawShoeOnLeg, shoeForDuck, LEG_SHOE_SCALE, type ShoeKind } from "./duckShoes";

type VisualState = Duck["animation"];

type DrawDuckParams = {
  ctx: CanvasRenderingContext2D;
  x: number;
  y: number;
  angle: number;
  scale: number;
  state: VisualState;
  /** radians — stride + idle breath, continuous */
  phaseRad: number;
  /** Smoothed speed (matches animation thresholds in sim). */
  speed: number;
  maxSpeed: number;
  /** Per-duck seed for sunglasses / micro-variation */
  styleSeed: number;
  mode: Duck["mode"];
  shoeKind: ShoeKind;
};

/** Logical pixel height of sprite (feet to top of head); scales with `scale`. */
const LOGICAL_HEIGHT = 38;

/** Leg / shoe sprite scale vs body (visual only; sim collision unchanged). */
const LEG_GRAPHIC_SCALE = LEG_SHOE_SCALE;

const OUT = "#141210";
const Y1 = "#fff6a8";
const Y2 = "#ffe94a";
const Y3 = "#ffd428";
const Y4 = "#e8a810";
const OR1 = "#ffb24a";
const OR2 = "#e87018";
const OR3 = "#c45a0a";
const SHADE = "#1a1814";
const LENS = "#3a3d42";
const LENS_HI = "#8a9098";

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

function inHead(fx: number, fy: number): boolean {
  const hx = (fx - 25.5) / 7.1;
  const hy = (fy - 9.2) / 6.4;
  return hx * hx + hy * hy <= 1;
}

function inBody(fx: number, fy: number): boolean {
  const bx = (fx - 15.2) / 11.6;
  const by = (fy - 21.8) / 9.6;
  return bx * bx + by * by <= 1;
}

function inBeak(fx: number, fy: number): boolean {
  return fx >= 29.8 && fx <= 38.6 && fy >= 9.4 && fy <= 13.6;
}

function inRubber(fx: number, fy: number): boolean {
  return inHead(fx, fy) || inBody(fx, fy) || inBeak(fx, fy);
}

function rubberFillColor(ix: number, iy: number): string {
  if (inBeak(ix + 0.5, iy + 0.5)) {
    return iy >= 12 ? ditherPick(ix, iy, OR2, OR3) : ditherPick(ix, iy, OR1, OR2);
  }
  if (iy > 24) {
    return ditherPick(ix, iy, Y3, Y4);
  }
  if (ix < 14) {
    return ditherPick(ix, iy, Y3, Y4);
  }
  if (ix > 22 && iy < 15) {
    return ditherPick(ix, iy, Y1, Y2);
  }
  return ditherPick(ix, iy, Y2, Y3);
}

export function resolveAngle(duck: Duck): number {
  if (Number.isFinite(duck.renderFacing)) {
    return duck.renderFacing;
  }

  if (Number.isFinite(duck.facing)) {
    return duck.facing;
  }

  if (Number.isFinite(duck.heading)) {
    return duck.heading;
  }

  return Math.atan2(duck.velocity.y, duck.velocity.x);
}

/** Locomotion phase from sim-integrated stride + slow breath — no world-XY popping. */
export function derivePhaseRad(duck: Duck): number {
  const breathSlow = duck.animation === "graze" ? 0.52 : 0.88;
  const breathAmp = duck.animation === "graze" ? 0.38 : 0.62;
  const breath = Math.sin(duck.idleBreathPhase * breathSlow) * breathAmp;
  const turnNudge = duck.animation === "turn" ? (0.22 - duck.turnTimer) * 4.2 : 0;
  const catchupSkew =
    duck.mode === "catchup" ? Math.sin(duck.idleBreathPhase * 3.85) * 0.32 : 0;
  const grazePeckPhase =
    duck.animation === "graze" ? Math.sin(duck.idleBreathPhase * 2.05) * 0.55 : 0;
  return (
    duck.stridePhase + breath + turnNudge + catchupSkew + grazePeckPhase + duck.colorSeed * 0.09
  );
}

function drawGroundShadow(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  baseY: number,
  speedNorm: number,
  tau: number,
  mode: Duck["mode"],
  state: VisualState,
): void {
  const grazing = state === "graze";
  const squash = (0.85 + speedNorm * 0.12) * (grazing ? 1.18 : 1);
  const catchupMul = mode === "catchup" ? 1.55 : 1;
  const bobShadow =
    Math.sin(tau * (mode === "catchup" ? 2.45 : grazing ? 0.88 : 1.06)) *
    0.35 *
    (0.4 + speedNorm) *
    catchupMul;
  ctx.save();
  ctx.translate(centerX + bobShadow * 0.2, baseY + 0.45 + (grazing ? 0.85 : 0));
  ctx.scale(squash, grazing ? 0.92 : 1);
  const prev = ctx.globalAlpha;
  ctx.globalAlpha = grazing ? 0.26 : 0.2;
  const rows = grazing ? 4 : 3;
  for (let row = 0; row < rows; row += 1) {
    const w = (grazing ? 19 : 15) - row * (grazing ? 3 : 4);
    const x0 = Math.floor(-w * 0.5);
    fillCell(ctx, x0, row, w, 1, SHADE);
  }
  ctx.globalAlpha = prev;
  ctx.restore();
}

/** Smooth walk cycle: opposing swing + foot lift (sin²) so motion eases in/out. */
function legOffsets(
  phaseRad: number,
  state: VisualState,
  speedNorm: number,
  mode: Duck["mode"],
): { lx: number; ly: number; rx: number; ry: number } {
  const paceBase =
    state === "run"
      ? 2.35
      : state === "walk"
        ? 1.92
        : state === "alert"
          ? 1.05
          : state === "graze"
            ? 0.42
            : 0.72;
  const pace = mode === "catchup" ? Math.max(paceBase, 2.52) : paceBase;
  const t = phaseRad * pace;
  const s = Math.sin(t);
  const c = Math.cos(t);
  const gateBase =
    state === "idle"
      ? 0.32 + speedNorm * 0.15
      : state === "walk"
        ? 0.92 + speedNorm * 0.55
        : state === "run"
          ? 1.18 + speedNorm * 0.62
          : state === "alert"
            ? 0.48
            : state === "turn"
              ? 0.55
              : state === "graze"
                ? 0.14 + speedNorm * 0.06
                : 0.4;
  const gate = mode === "catchup" ? gateBase * 1.12 : gateBase;
  const strideX = 2.15 * gate;
  const lift = 0.62 * gate;

  if (state === "graze") {
    const peck = Math.sin(phaseRad * 1.35);
    const dip = Math.max(0, peck);
    return {
      lx: -2.15 + peck * 0.35,
      rx: 2.15 - peck * 0.35,
      ly: 2.65 + dip * 0.85,
      ry: 2.65 + Math.max(0, -peck) * 0.55,
    };
  }

  const lx = s * strideX;
  const rx = -s * strideX;
  const ly = -lift * Math.max(0, c) ** 1.35;
  const ry = -lift * Math.max(0, -c) ** 1.35;
  return { lx, ly, rx, ry };
}

/**
 * Leg: narrow at the hip, flares like a stubby triangle into big cartoon feet
 * (wider base, less “T-bar on a stick” than a single horizontal ankle row).
 */
function drawLeg(
  ctx: CanvasRenderingContext2D,
  hipX: number,
  hipY: number,
  ox: number,
  oy: number,
  omitFootForShoe: boolean,
): void {
  ctx.save();
  ctx.translate(hipX + ox, hipY + oy);
  ctx.scale(LEG_GRAPHIC_SCALE, LEG_GRAPHIC_SCALE);
  ctx.translate(-hipX, -hipY);

  const hx = hipX;
  const hy = hipY;

  fillCell(ctx, hx, hy, 1, 1, OUT);
  fillCell(ctx, hx, hy + 1, 1, 1, OR2);

  fillCell(ctx, hx - 1, hy + 2, 1, 1, OUT);
  fillCell(ctx, hx, hy + 2, 1, 1, OR2);
  fillCell(ctx, hx + 1, hy + 2, 1, 1, OUT);

  fillCell(ctx, hx - 2, hy + 3, 1, 1, OUT);
  fillCell(ctx, hx - 1, hy + 3, 1, 1, OR2);
  fillCell(ctx, hx, hy + 3, 1, 1, OR2);
  fillCell(ctx, hx + 1, hy + 3, 1, 1, OR2);
  fillCell(ctx, hx + 2, hy + 3, 1, 1, OUT);

  if (!omitFootForShoe) {
    const footY = hy + 4;
    const toe = [OR3, OR2, OR1, OR1, OR1, OR2, OR3] as const;
    for (let i = 0; i < toe.length; i += 1) {
      fillCell(ctx, hx - 3 + i, footY, 1, 1, toe[i]);
    }

    fillCell(ctx, hx - 2, footY + 1, 1, 1, OR3);
    fillCell(ctx, hx - 1, footY + 1, 1, 1, OR1);
    fillCell(ctx, hx, footY + 1, 1, 1, OR1);
    fillCell(ctx, hx + 1, footY + 1, 1, 1, OR1);
    fillCell(ctx, hx + 2, footY + 1, 1, 1, OR3);
  }

  ctx.restore();
}

function drawRubberBody(
  ctx: CanvasRenderingContext2D,
  styleSeed: number,
  state: VisualState,
  tau: number,
  speedNorm: number,
  mode: Duck["mode"],
): void {
  const W = 42;
  const H = 36;
  const sunglasses = styleSeed < 0.38;

  for (let iy = 0; iy < H; iy += 1) {
    for (let ix = 0; ix < W; ix += 1) {
      const inside = inRubber(ix + 0.5, iy + 0.5);
      if (!inside) {
        continue;
      }

      let color = rubberFillColor(ix, iy);

      if (inBody(ix + 0.5, iy + 0.5) && ix >= 7 && ix <= 15 && iy >= 15 && iy <= 25) {
        color = ditherPick(ix, iy, Y4, Y3);
      }

      const isEdge =
        !inRubber(ix - 0.5, iy + 0.5) ||
        !inRubber(ix + 1.5, iy + 0.5) ||
        !inRubber(ix + 0.5, iy - 0.5) ||
        !inRubber(ix + 0.5, iy + 1.5);
      if (isEdge) {
        color = OUT;
      }

      fillCell(ctx, ix, iy, 1, 1, color);
    }
  }

  const wingFlap =
    mode === "catchup"
      ? Math.sin(tau * (3.35 + speedNorm * 3.8)) * 1.05
      : state === "walk" || state === "run"
        ? Math.sin(tau * (2.55 + speedNorm * 3.2)) * 0.9
        : state === "idle"
          ? Math.sin(tau * 1.05) * 0.35
          : state === "graze"
            ? Math.sin(tau * 0.62) * 0.1
            : 0;
  for (let iy = 16; iy <= 24; iy += 1) {
    const yOff = iy + Math.round(wingFlap);
    for (let ix = 9; ix <= 14; ix += 1) {
      if (!inBody(ix + 0.5, iy + 0.5)) {
        continue;
      }
      fillCell(ctx, ix, yOff, 1, 1, ditherPick(ix, yOff, Y4, Y3));
    }
  }

  if (sunglasses) {
    const glint = (Math.sin(tau * 2.4) * 0.5 + 0.5) * (state === "alert" ? 1 : 0.85);
    for (let iy = 7; iy <= 10; iy += 1) {
      for (let ix = 18; ix <= 31; ix += 1) {
        if (!inHead(ix + 0.5, iy + 0.5)) {
          continue;
        }
        let c = OUT;
        if (ix >= 19 && ix <= 30) {
          c = iy === 7 || iy === 10 || ix === 19 || ix === 30 ? OUT : LENS;
        }
        if (c === LENS && ix % 5 === 2 && glint > 0.52) {
          c = LENS_HI;
        }
        fillCell(ctx, ix, iy, 1, 1, c);
      }
    }
  } else if (inHead(23.5, 9.5)) {
    fillCell(ctx, 22, 8, 1, 1, OUT);
    fillCell(ctx, 23, 8, 1, 1, "#f8f4e8");
    fillCell(ctx, 24, 8, 1, 1, OUT);
    fillCell(ctx, 23, 9, 1, 1, "#0a0806");
  }
}

function drawVariantDuck(p: DrawDuckParams): void {
  const { ctx, x, y, angle, scale, state, phaseRad, speed, maxSpeed, styleSeed, mode, shoeKind } = p;
  const unit = scale / LOGICAL_HEIGHT;
  const tau = phaseRad;
  const speedNorm = Math.min(1, speed / Math.max(1, maxSpeed));

  const idleBob = Math.sin(tau * 1.04) * 0.42;
  const gaitBob =
    Math.sin(tau * 1.16) * (0.5 + speedNorm * 1.05) +
    Math.sin(tau * 2.28) * (0.07 + speedNorm * 0.14);

  const catchupBob =
    mode === "catchup"
      ? Math.sin(tau * 2.72) * (0.68 + speedNorm * 0.42) + Math.sin(tau * 5.55) * 0.2
      : 0;

  const bob =
    mode === "catchup"
      ? gaitBob * 0.55 + catchupBob
      : state === "idle"
        ? idleBob
        : state === "graze"
          ? Math.sin(tau * 0.72) * 0.16 +
            Math.min(0, Math.sin(tau * 1.88)) * 1.05
          : state === "alert"
            ? Math.sin(tau * 1.38) * 0.3
            : state === "turn"
              ? Math.sin(tau * 0.92) * 0.45
              : gaitBob;

  const leanBase =
    state === "run"
      ? 0.08 + speedNorm * 0.055
      : state === "walk"
        ? speedNorm * 0.05
        : state === "turn"
          ? -0.05 * Math.sin(tau * 0.5)
          : state === "graze"
            ? 0.11 + Math.sin(tau * 1.88) * 0.095
            : mode === "catchup"
              ? 0.065 + speedNorm * 0.05
              : 0;

  const { lx, ly, rx, ry } = legOffsets(phaseRad, state, speedNorm, mode);

  const prevSmoothing = ctx.imageSmoothingEnabled;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(x, y);
  ctx.rotate(angle + leanBase);
  const grazeSquat = state === "graze" ? 0.9 : 1;
  ctx.scale(unit, unit * grazeSquat);
  ctx.translate(0, bob);

  const anchorX = -18;
  const anchorY = -27;
  ctx.translate(anchorX, anchorY);

  drawGroundShadow(ctx, 17, 34.6, speedNorm, tau, mode, state);

  const shoeOn = true;
  drawLeg(ctx, 11, 27, lx, ly, shoeOn);
  drawLeg(ctx, 19, 27, rx, ry, shoeOn);
  drawShoeOnLeg(ctx, shoeKind, 11, 27, lx, ly, true);
  drawShoeOnLeg(ctx, shoeKind, 19, 27, rx, ry, false);

  drawRubberBody(ctx, styleSeed, state, tau, speedNorm, mode);

  ctx.restore();
  ctx.imageSmoothingEnabled = prevSmoothing;
}

export function drawDuck(ctx: CanvasRenderingContext2D, duck: Duck): void {
  const angle = resolveAngle(duck);
  const scale = Math.max(22, duck.knobs.radius * 2.35);

  drawVariantDuck({
    ctx,
    x: duck.position.x,
    y: duck.position.y,
    angle,
    scale,
    state: duck.animation,
    phaseRad: derivePhaseRad(duck),
    speed: Math.max(0, duck.displaySpeed),
    maxSpeed: duck.knobs.maxSpeed,
    styleSeed: duck.colorSeed,
    mode: duck.mode,
    shoeKind: shoeForDuck(duck),
  });
}

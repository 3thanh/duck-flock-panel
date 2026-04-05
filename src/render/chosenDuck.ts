import type { Duck } from "../sim/types";

type VisualState = Duck["animation"];

type DrawDuckParams = {
  ctx: CanvasRenderingContext2D;
  x: number;
  y: number;
  angle: number;
  scale: number;
  state: VisualState;
  animT: number;
};

const LOGICAL_HEIGHT = 36;

const C = {
  irA: "#1a6b62",
  irB: "#0f8a6e",
  irC: "#1e9a72",
  irD: "#3b2d5c",
  rim: "#7aa7c4",
  bodyD: "#2a211c",
  bodyM: "#4a3829",
  bodyL: "#6d523c",
  bodyH: "#8a6a4d",
  bellyA: "#4a5560",
  bellyB: "#5c6a78",
  wingT: "#1c4f52",
  wingD: "#143a3d",
  wingBar: "#6b3b2a",
  bill: "#d9782c",
  billS: "#a84f18",
  billN: "#1a1410",
  eyeR: "#c9953a",
  eyeP: "#0c0a09",
  eyeH1: "#f5efe4",
  eyeH2: "#ffffff",
  white: "#e8eef2",
  spec: "#6ec8d4",
} as const;

function fract(value: number): number {
  return value - Math.floor(value);
}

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

function ellipseSpan(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  y: number,
): [number, number] | null {
  const dy = y - cy;
  if (Math.abs(dy) > ry) {
    return null;
  }

  const inner = 1 - (dy * dy) / (ry * ry);
  if (inner < 0) {
    return null;
  }

  const fx = rx * Math.sqrt(inner);
  return [Math.ceil(cx - fx), Math.floor(cx + fx)];
}

function headIride(y: number): string {
  if (y <= 6) {
    return C.irD;
  }
  if (y <= 8) {
    return ditherPick(0, y, C.irA, C.irD);
  }
  if (y <= 10) {
    return ditherPick(1, y, C.irB, C.irA);
  }
  if (y <= 13) {
    return ditherPick(2, y, C.irC, C.irB);
  }
  return ditherPick(3, y, C.irC, C.irB);
}

function resolveAngle(duck: Duck): number {
  if (Number.isFinite(duck.facing)) {
    return duck.facing;
  }

  if (Number.isFinite(duck.heading)) {
    return duck.heading;
  }

  return Math.atan2(duck.velocity.y, duck.velocity.x);
}

function deriveAnimT(duck: Duck, angle: number): number {
  const speed = Math.max(0, duck.displaySpeed);
  const forwardProgress =
    duck.position.x * Math.cos(angle) + duck.position.y * Math.sin(angle);
  const strideScale = Math.max(6, duck.knobs.radius * 0.9);

  const travelPhase =
    forwardProgress /
    (duck.animation === "run" ? strideScale * 0.9 : strideScale * 1.2);
  const motionPhase = speed / Math.max(1, duck.knobs.maxSpeed);
  const timerPhase =
    duck.animation === "turn"
      ? duck.turnTimer * 3.6
      : duck.pauseTimer * 0.65 + duck.wanderAngle * 0.18;

  return fract(travelPhase + motionPhase + timerPhase + duck.colorSeed * 0.73);
}

function drawVariantDuck(p: DrawDuckParams): void {
  const { ctx, x, y, angle, scale, state, animT } = p;
  const unit = scale / LOGICAL_HEIGHT;
  const tau = animT * Math.PI * 2;

  const bob =
    Math.sin(tau) *
    (state === "idle"
      ? 0.35
      : state === "run"
        ? 1.15
        : state === "alert"
          ? 0.25
          : 0.75);
  const lean =
    state === "run" ? 0.09 : state === "turn" ? -0.06 * Math.sin(tau * 0.5) : 0;
  const wingPhase =
    state === "walk" || state === "run"
      ? Math.sin(tau * (state === "run" ? 5.2 : 3.4))
      : state === "idle"
        ? Math.sin(tau * 1.1) * 0.35
        : 0;
  const neckX = state === "alert" ? 2.2 : 0;
  const neckY = state === "alert" ? -0.8 : 0;
  const glint =
    (Math.sin(tau * 3.1) * 0.5 + 0.5) * (state === "alert" ? 1 : 0.85);

  const prevSmoothing = ctx.imageSmoothingEnabled;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(x, y);
  ctx.rotate(angle + lean);
  ctx.scale(unit, unit);
  ctx.translate(0, bob);

  // Keep the local sprite centered around the duck's simulated position.
  ctx.translate(-20, -18);

  for (let row = 11; row <= 27; row += 1) {
    const span = ellipseSpan(15, 19, 15, 9, row);
    if (!span) {
      continue;
    }

    const [xa, xb] = span;
    for (let xi = xa; xi <= xb; xi += 1) {
      const t = (xi - xa) / Math.max(1, xb - xa);
      let base: string;

      if (row >= 22) {
        base = ditherPick(xi, row, C.bellyA, C.bellyB);
      } else if (t < 0.35) {
        base = ditherPick(xi, row, C.bodyD, C.bodyM);
      } else if (t < 0.72) {
        base = ditherPick(xi, row, C.bodyM, C.bodyL);
      } else {
        base = ditherPick(xi, row, C.bodyL, C.bodyH);
      }

      if (xi >= xb - 1 && row < 24) {
        base = ditherPick(xi, row, base, C.rim);
      }

      fillCell(ctx, xi, row, 1, 1, base);
    }
  }

  const wingLift = wingPhase * 1.8;
  for (let row = 13; row <= 22; row += 1) {
    const span = ellipseSpan(14, 18, 10, 7, row);
    if (!span) {
      continue;
    }

    const [xa, xb] = span;
    for (let xi = xa; xi <= xb; xi += 1) {
      if (xi > 22 || row + wingLift < 12) {
        continue;
      }

      const inside = xi >= 16 && xi <= 21 && row >= 15 && row <= 19;
      let color = row < 16 ? C.wingD : C.wingT;
      if (inside) {
        color = ditherPick(xi, row, C.wingT, C.wingD);
      }
      if (row === 17 && xi >= 17 && xi <= 20) {
        color = C.wingBar;
      }
      if ((xi + row + Math.floor(glint * 3)) % 7 === 0 && inside) {
        color = ditherPick(xi, row, color, C.spec);
      }

      fillCell(ctx, xi, Math.floor(row + wingLift), 1, 1, color);
    }
  }

  for (let row = 14; row <= 22; row += 1) {
    const span = ellipseSpan(9, 19, 7, 6, row);
    if (!span) {
      continue;
    }

    const [, xb] = span;
    for (let xi = 0; xi <= Math.min(6, xb); xi += 1) {
      fillCell(
        ctx,
        xi,
        row,
        1,
        1,
        row <= 16 ? C.rim : ditherPick(xi, row, C.rim, C.bodyD),
      );
    }
  }

  ctx.save();
  ctx.translate(neckX, neckY);

  for (let row = 10; row <= 15; row += 1) {
    for (let xi = 26; xi <= 30; xi += 1) {
      if (row === 13) {
        fillCell(ctx, xi, row, 1, 1, C.white);
      } else if (row >= 11 && row <= 15 && xi >= 27 && xi <= 29) {
        fillCell(ctx, xi, row, 1, 1, ditherPick(xi, row, C.bodyM, C.bodyL));
      }
    }
  }

  for (let row = 4; row <= 12; row += 1) {
    const span = ellipseSpan(34, 9, 8, 6, row);
    if (!span) {
      continue;
    }

    const [xa, xb] = span;
    for (let xi = xa; xi <= xb; xi += 1) {
      let color = headIride(row);
      if (xi >= xb - 1) {
        color = ditherPick(xi, row, color, C.rim);
      }
      fillCell(ctx, xi, row, 1, 1, color);
    }
  }

  for (let row = 10; row <= 12; row += 1) {
    for (let xi = 30; xi <= 33; xi += 1) {
      fillCell(ctx, xi, row, 1, 1, ditherPick(xi, row, C.bodyH, C.bodyL));
    }
  }

  for (let row = 9; row <= 11; row += 1) {
    for (let xi = 40; xi <= 44; xi += 1) {
      if (xi === 44 && row !== 10) {
        continue;
      }

      let color = xi >= 42 ? C.bill : C.billS;
      if (xi === 42) {
        color = ditherPick(row, xi, C.bill, C.eyeH1);
      }
      if (xi === 44 && row === 10) {
        color = C.billN;
      }

      fillCell(ctx, xi, row, 1, 1, color);
    }
  }

  fillCell(ctx, 37, 9, 1, 1, C.eyeR);
  fillCell(ctx, 38, 9, 1, 1, C.eyeP);
  fillCell(ctx, 39, 8, 1, 1, glint > 0.55 ? C.eyeH2 : C.eyeH1);
  fillCell(ctx, 40, 10, 1, 1, C.eyeH2);
  fillCell(ctx, 32, 12, 1, 1, ditherPick(4, 5, C.white, C.bodyL));

  ctx.restore();
  ctx.restore();
  ctx.imageSmoothingEnabled = prevSmoothing;
}

export function drawDuck(
  ctx: CanvasRenderingContext2D,
  duck: Duck,
): void {
  const angle = resolveAngle(duck);
  const scale = Math.max(20, duck.knobs.radius * 2.25);

  drawVariantDuck({
    ctx,
    x: duck.position.x,
    y: duck.position.y,
    angle,
    scale,
    state: duck.animation,
    animT: deriveAnimT(duck, angle),
  });
}

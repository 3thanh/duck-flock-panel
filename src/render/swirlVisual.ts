import type { Duck } from "../sim/types";
import { derivePhaseRad, resolveAngle } from "./chosenDuck";

const TAU = Math.PI * 2;

/** Same base display size as pixel ducks: `max(22, radius * 2.35)`. */
function baseRadius(duck: Duck): number {
  return Math.max(22, duck.knobs.radius * 2.35);
}

/**
 * Soft spiral “soul” of each agent — grazing reads smaller, slower, puffier;
 * catch-up reads tighter, faster, more arms (mirrors duck squat vs hustle).
 */
export function drawSwirl(ctx: CanvasRenderingContext2D, duck: Duck): void {
  const tau = derivePhaseRad(duck);
  const speedNorm = Math.min(1, Math.max(0, duck.displaySpeed) / Math.max(1, duck.knobs.maxSpeed));
  const state = duck.animation;
  const mode = duck.mode;

  const grazingVisual = state === "graze" || mode === "grazing";
  const catchup = mode === "catchup";
  const panic = mode === "panic";

  const R0 = baseRadius(duck);
  const sizeMul = catchup ? 1.2 : panic ? 1.12 : grazingVisual ? 0.86 : 1;
  const R = R0 * sizeMul;

  const seed = duck.colorSeed * TAU;
  const hue = 34 + duck.colorSeed * 26;

  const prevSmooth = ctx.imageSmoothingEnabled;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.translate(duck.position.x, duck.position.y);
  ctx.rotate(resolveAngle(duck));

  const squashY = grazingVisual ? 0.9 : 1;
  const stretchX = catchup ? 1.06 + speedNorm * 0.1 : 1;
  ctx.scale(stretchX, squashY);

  const arms = grazingVisual ? 3 : catchup ? 6 : 4;
  const turnSpeed = catchup ? 2.05 + speedNorm * 2.2 : grazingVisual ? 0.38 : 0.72 + speedNorm * 0.5;
  const spiralTight = catchup ? 3.15 : grazingVisual ? 1.2 : 2.05;
  const steps = catchup ? 62 : grazingVisual ? 30 : 46;

  const glowR = R * (catchup ? 1.32 : grazingVisual ? 0.92 : 1.08);
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, glowR);
  glow.addColorStop(
    0,
    `hsla(${hue + 6}, ${catchup ? 78 : 65}%, ${catchup ? 58 : 52}%, ${grazingVisual ? 0.06 : catchup ? 0.12 : 0.085})`,
  );
  glow.addColorStop(0.5, `hsla(${hue}, 50%, 38%, ${grazingVisual ? 0.035 : 0.05})`);
  glow.addColorStop(1, "transparent");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, glowR, 0, TAU);
  ctx.fill();

  const drawArm = (arm: number, fat: boolean) => {
    const armPhase = tau * turnSpeed + seed + (arm * TAU) / arms;
    ctx.beginPath();
    for (let i = 0; i <= steps; i += 1) {
      const u = i / steps;
      const ease = u * u;
      const theta = armPhase + ease * spiralTight * TAU;
      let r = R * (0.05 + 0.95 * ease);
      const wFreq = catchup ? 5 + speedNorm * 3.5 : grazingVisual ? 1.8 : 2.4;
      const wAmp = catchup ? 0.16 + speedNorm * 0.14 : grazingVisual ? 0.028 : 0.075;
      r *= 1 + wAmp * Math.sin(theta * wFreq + seed * 1.7);
      const px = Math.cos(theta) * r;
      const py = Math.sin(theta) * r;
      if (i === 0) {
        ctx.moveTo(px, py);
      } else {
        ctx.lineTo(px, py);
      }
    }

    const sat = catchup ? 80 : 68;
    const light = catchup ? 64 : grazingVisual ? 52 : 56;
    const alpha = fat
      ? grazingVisual
        ? 0.14
        : catchup
          ? 0.22
          : 0.16
      : grazingVisual
        ? 0.32
        : catchup
          ? 0.52
          : 0.38;
    ctx.strokeStyle = `hsla(${hue + arm * 2.5}, ${sat}%, ${light}%, ${alpha})`;
    ctx.lineWidth = fat
      ? R * (grazingVisual ? 0.16 : catchup ? 0.055 : 0.09)
      : R * (grazingVisual ? 0.055 : catchup ? 0.028 : 0.042);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.shadowColor = `hsla(${hue + 4}, 85%, 55%, ${fat ? (catchup ? 0.28 : 0.12) : catchup ? 0.45 : 0.22})`;
    ctx.shadowBlur = fat ? R * (grazingVisual ? 0.5 : catchup ? 0.18 : 0.35) : R * 0.12;
    ctx.stroke();
    ctx.shadowBlur = 0;
  };

  for (let arm = 0; arm < arms; arm += 1) {
    drawArm(arm, true);
    drawArm(arm, false);
  }

  if (!panic) {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.rotate(-tau * 0.06);
    ctx.globalAlpha = grazingVisual ? 0.07 : 0.1;
    ctx.strokeStyle = `hsla(${hue + 20}, 55%, 70%, 0.35)`;
    ctx.lineWidth = R * 0.025;
    ctx.beginPath();
    const wSteps = 24;
    for (let i = 0; i <= wSteps; i += 1) {
      const u = i / wSteps;
      const th = seed * 0.5 - tau * 0.15 + u * 1.8 * TAU;
      const wr = R * 0.75 * (0.2 + 0.8 * u);
      const wx = Math.cos(th) * wr;
      const wy = Math.sin(th) * wr;
      if (i === 0) {
        ctx.moveTo(wx, wy);
      } else {
        ctx.lineTo(wx, wy);
      }
    }
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
  ctx.imageSmoothingEnabled = prevSmooth;
}

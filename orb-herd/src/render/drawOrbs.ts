import type { Bounds, Duck } from "../../../src/sim/types";

const TAU = Math.PI * 2;

const hash01 = (seed: number) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * Orbs read much smaller than physics radius so the overlap reads as haze, not marbles.
 */
const VISUAL_RADIUS_MUL = 0.48;

/** Keep all bodies in one narrow cool family (no rainbow confetti). */
const hueFor = (duck: Duck): number => {
  const t = hash01(duck.colorSeed);
  let hue = 232 + t * 38;
  switch (duck.role) {
    case "leader":
      hue += 5;
      break;
    case "mama":
      hue += 2;
      break;
    case "duckling":
      hue -= 4;
      break;
    default:
      hue += t * 6 - 3;
  }
  return ((hue % 360) + 360) % 360;
};

const modeTone = (duck: Duck): { sat: number; light: number; alphaMul: number } => {
  switch (duck.mode) {
    case "paused":
      return { sat: 32, light: 48, alphaMul: 0.55 };
    case "grazing":
      return { sat: 36, light: 52, alphaMul: 0.62 };
    case "panic":
    case "catchup":
      return { sat: 44, light: 58, alphaMul: 0.78 };
    case "laggard":
      return { sat: 34, light: 50, alphaMul: 0.58 };
    default:
      return { sat: 38, light: 54, alphaMul: 0.72 };
  }
};

const depthFade = (duck: Duck, bounds: Bounds): number => {
  const ny = bounds.height > 1 ? duck.position.y / bounds.height : 0.5;
  return 0.58 + 0.42 * ny;
};

export const drawOrbField = (ctx: CanvasRenderingContext2D, ducks: Duck[], bounds: Bounds) => {
  const ordered = [...ducks].sort((a, b) => a.position.y - b.position.y);

  const prevComposite = ctx.globalCompositeOperation;
  ctx.globalCompositeOperation = "lighter";

  for (const duck of ordered) {
    const { x, y } = duck.position;
    const baseR = duck.knobs.radius * VISUAL_RADIUS_MUL;
    const speed = duck.displaySpeed;
    const rush = duck.mode === "panic" || duck.mode === "catchup";
    const r =
      baseR *
      (rush ? 1.06 + Math.min(0.12, speed * 0.0012) : 1 + Math.min(0.06, speed * 0.0008));

    const hue = hueFor(duck);
    const tone = modeTone(duck);
    const depth = depthFade(duck, bounds);
    const breathe = 0.92 + 0.08 * Math.sin(duck.idleBreathPhase * 1.4 + duck.stridePhase * 0.35);

    const peakA = 0.038 * tone.alphaMul * depth * breathe;
    const midA = 0.022 * tone.alphaMul * depth * breathe;
    const haloR = r * (3.8 + hash01(duck.colorSeed + 1.7) * 1.6);

    const g = ctx.createRadialGradient(x, y, 0, x, y, haloR);
    g.addColorStop(0, `hsla(${hue}, ${tone.sat}%, ${tone.light + 4}%, ${peakA})`);
    g.addColorStop(0.35, `hsla(${hue}, ${tone.sat - 4}%, ${tone.light}%, ${midA})`);
    g.addColorStop(0.72, `hsla(${hue + 8}, ${tone.sat - 8}%, ${tone.light - 6}%, ${midA * 0.35})`);
    g.addColorStop(1, `hsla(${hue}, ${tone.sat}%, ${tone.light}%, 0)`);

    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, haloR, 0, TAU);
    ctx.fill();
  }

  ctx.globalCompositeOperation = prevComposite;
};

import type { Bounds, Duck } from "../../../src/sim/types";

const TAU = Math.PI * 2;

const hash01 = (seed: number) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const VISUAL_RADIUS_MUL = 0.54;

/** Cool slate anchor → warmer indigo; ~30% of that span toward “warm ink”. */
const COOL_INK_HUE = 212;
const WARM_INK_HUE = 264;
const WARMTH_BLEND = 0.3;
const INK_HUE_BASE = COOL_INK_HUE + (WARM_INK_HUE - COOL_INK_HUE) * WARMTH_BLEND;

/**
 * One restrained hue band (warm slate / indigo ink).
 */
const hueFor = (duck: Duck): number => {
  const t = hash01(duck.colorSeed);
  let hue = INK_HUE_BASE + t * 15;
  switch (duck.role) {
    case "leader":
      hue += 3;
      break;
    case "mama":
      hue += 1;
      break;
    case "duckling":
      hue -= 2;
      break;
    default:
      hue += t * 4 - 2;
  }
  return ((hue % 360) + 360) % 360;
};

/** Dark ink on light ground; sat + inkL nudged for a slightly warmer, less icy read. */
const modeTone = (duck: Duck): { sat: number; inkL: number; alphaMul: number } => {
  switch (duck.mode) {
    case "paused":
      return { sat: 25, inkL: 54, alphaMul: 0.85 };
    case "grazing":
      return { sat: 27, inkL: 50, alphaMul: 0.95 };
    case "panic":
    case "catchup":
      return { sat: 33, inkL: 36, alphaMul: 1.12 };
    case "laggard":
      return { sat: 23, inkL: 56, alphaMul: 0.78 };
    default:
      return { sat: 29, inkL: 42, alphaMul: 1 };
  }
};

const depthFade = (duck: Duck, bounds: Bounds): number => {
  const ny = bounds.height > 1 ? duck.position.y / bounds.height : 0.5;
  return 0.72 + 0.28 * ny;
};

export const drawOrbField = (ctx: CanvasRenderingContext2D, ducks: Duck[], bounds: Bounds) => {
  const ordered = [...ducks].sort((a, b) => a.position.y - b.position.y);

  for (const duck of ordered) {
    const { x, y } = duck.position;
    const baseR = duck.knobs.radius * VISUAL_RADIUS_MUL;
    const speed = duck.displaySpeed;
    const rush = duck.mode === "panic" || duck.mode === "catchup";
    const r =
      baseR *
      (rush ? 1.05 + Math.min(0.1, speed * 0.001) : 1 + Math.min(0.05, speed * 0.0007));

    const hue = hueFor(duck);
    const tone = modeTone(duck);
    const depth = depthFade(duck, bounds);
    const breathe = 0.94 + 0.06 * Math.sin(duck.idleBreathPhase * 1.2 + duck.stridePhase * 0.3);

    const peakA = 0.26 * tone.alphaMul * depth * breathe;
    const midA = 0.14 * tone.alphaMul * depth * breathe;
    const haloR = r * (3.2 + hash01(duck.colorSeed + 1.7) * 1.2);

    const g = ctx.createRadialGradient(x, y, 0, x, y, haloR);
    g.addColorStop(0, `hsla(${hue}, ${tone.sat}%, ${tone.inkL}%, ${peakA})`);
    g.addColorStop(0.38, `hsla(${hue}, ${tone.sat - 4}%, ${tone.inkL + 8}%, ${midA})`);
    g.addColorStop(0.78, `hsla(${hue + 6}, ${Math.max(12, tone.sat - 10)}%, ${tone.inkL + 18}%, ${midA * 0.28})`);
    g.addColorStop(1, `hsla(${hue}, ${tone.sat}%, ${tone.inkL}%, 0)`);

    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, haloR, 0, TAU);
    ctx.fill();
  }
};

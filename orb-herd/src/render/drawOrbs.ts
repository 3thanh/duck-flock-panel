import type { Duck } from "../../../src/sim/types";

const TAU = Math.PI * 2;

const hash01 = (seed: number) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Visual scale: orbs read smaller than collision radius for a softer cloud. */
const VISUAL_RADIUS_MUL = 0.62;

const roleHueOffset = (role: Duck["role"]): number => {
  switch (role) {
    case "leader":
      return 0.02;
    case "mama":
      return 0.08;
    case "duckling":
      return 0.14;
    default:
      return 0.22;
  }
};

const modeAlpha = (duck: Duck): number => {
  switch (duck.mode) {
    case "paused":
      return 0.38 + 0.12 * Math.sin(duck.idleBreathPhase * 2.1);
    case "grazing":
      return 0.52 + 0.1 * Math.sin(duck.idleBreathPhase * 1.6);
    case "panic":
    case "catchup":
      return 0.95;
    case "laggard":
      return 0.62;
    default:
      return 0.72 + 0.08 * Math.sin(duck.stridePhase * 0.9);
  }
};

export const drawOrbField = (ctx: CanvasRenderingContext2D, ducks: Duck[]) => {
  const ordered = [...ducks].sort((a, b) => a.position.y - b.position.y);

  for (const duck of ordered) {
    const { x, y } = duck.position;
    const baseR = duck.knobs.radius * VISUAL_RADIUS_MUL;
    const speed = duck.displaySpeed;
    const rush = duck.mode === "panic" || duck.mode === "catchup";
    const r = baseR * (rush ? 1.12 + Math.min(0.22, speed * 0.002) : 1 + Math.min(0.08, speed * 0.001));

    const h = (hash01(duck.colorSeed) * 0.42 + roleHueOffset(duck.role)) % 1;
    const hue = Math.round(h * 360);
    const sat = duck.role === "leader" ? 58 : 52;
    const light = duck.role === "leader" ? 66 : 58;
    const alpha = modeAlpha(duck);

    const haloR = r * (2.05 + hash01(duck.colorSeed + 2.2) * 0.35);
    const g = ctx.createRadialGradient(x, y, 0, x, y, haloR);
    g.addColorStop(0, `hsla(${hue}, ${sat}%, ${light + 6}%, ${alpha * 0.92})`);
    g.addColorStop(0.45, `hsla(${hue}, ${sat}%, ${light}%, ${alpha * 0.55})`);
    g.addColorStop(1, `hsla(${hue}, ${sat}%, ${light - 8}%, 0)`);

    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, haloR, 0, TAU);
    ctx.fill();

    ctx.fillStyle = `hsla(${hue}, ${sat + 6}%, ${light + 10}%, ${Math.min(1, alpha + 0.08)})`;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.55, 0, TAU);
    ctx.fill();
  }
};

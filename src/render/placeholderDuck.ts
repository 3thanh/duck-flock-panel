import type { Duck } from "../sim/types";

const bodyPalette = (seed: number) => {
  const warm = 52 + Math.round(seed * 24);
  const chest = 74 + Math.round(seed * 18);
  return {
    body: `rgb(244 ${210 - warm * 0.15} ${96 + warm * 0.45})`,
    wing: `rgb(222 ${176 - warm * 0.12} ${68 + warm * 0.28})`,
    chest: `rgb(255 ${222 - chest * 0.12} ${146 + chest * 0.24})`,
    beak: "rgb(255 154 42)",
    eye: "rgb(24 24 28)",
  };
};

export const drawDuck = (ctx: CanvasRenderingContext2D, duck: Duck) => {
  const colors = bodyPalette(duck.colorSeed);
  const pace =
    duck.animation === "run" || duck.animation === "alert"
      ? 12
      : duck.animation === "walk"
        ? 8
        : duck.animation === "graze"
          ? 2.1
          : 3.5;
  const bobAmp =
    duck.animation === "idle" || duck.animation === "graze" ? 1.15 : 2.6;
  const bob = Math.sin(performance.now() * 0.01 * pace + duck.colorSeed * 11) * bobAmp;
  const neckLift =
    duck.animation === "alert"
      ? -7
      : duck.animation === "turn"
        ? -2
        : duck.animation === "graze"
          ? -0.5
          : -4;
  const bodyScale = duck.role === "duckling" ? 0.74 : duck.role === "leader" ? 1.08 : 0.96;
  const legSpread =
    duck.animation === "run"
      ? 6
      : duck.animation === "walk"
        ? 3.4
        : duck.animation === "graze"
          ? 0.65
          : 1.2;

  ctx.save();
  ctx.translate(duck.position.x, duck.position.y + bob);
  ctx.rotate(duck.facing);
  ctx.scale(bodyScale, bodyScale);

  ctx.fillStyle = "rgba(0, 0, 0, 0.12)";
  ctx.beginPath();
  ctx.ellipse(-2, 16, 19, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = colors.body;
  ctx.beginPath();
  ctx.ellipse(0, 0, 24, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = colors.chest;
  ctx.beginPath();
  ctx.ellipse(8, 2, 13, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = colors.wing;
  ctx.beginPath();
  ctx.ellipse(-4, -2, 13, 8, -0.25, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "rgba(115, 77, 18, 0.7)";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-7, 12);
  ctx.lineTo(-9, 20 + legSpread);
  ctx.moveTo(2, 12);
  ctx.lineTo(4, 20 - legSpread);
  ctx.stroke();

  ctx.fillStyle = colors.body;
  ctx.beginPath();
  ctx.ellipse(19, neckLift, 10, 9, 0.12, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = colors.beak;
  ctx.beginPath();
  ctx.moveTo(28, neckLift + 1);
  ctx.lineTo(40, neckLift - 1);
  ctx.lineTo(29, neckLift + 6);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = colors.eye;
  ctx.beginPath();
  ctx.arc(21, neckLift - 2, 1.9, 0, Math.PI * 2);
  ctx.fill();

  if (duck.role === "leader") {
    ctx.strokeStyle = "rgba(255, 255, 255, 0.75)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(-8, -10, 4, 0.1, Math.PI - 0.1);
    ctx.stroke();
  }

  ctx.restore();
};

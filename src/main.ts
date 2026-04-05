import "./style.css";

import { attachMouse } from "./input/mouse";
import { drawDuck } from "./render/chosenDuck";
import { STEP_DT_MAX_SECONDS, STEP_DT_MIN_SECONDS, stepWorld } from "./sim/step";
import { createWorld, resizeWorld } from "./sim/world";

const app = document.querySelector<HTMLDivElement>("#app");

if (!app) {
  throw new Error("Missing #app root");
}

const panel = document.createElement("div");
panel.className = "panel";

const canvas = document.createElement("canvas");
panel.append(canvas);
app.append(panel);

const context = canvas.getContext("2d");
if (!context) {
  throw new Error("2D canvas is unavailable");
}

const measureBounds = () => {
  const rect = canvas.getBoundingClientRect();
  return {
    width: Math.max(240, rect.width),
    height: Math.max(240, rect.height),
  };
};

const world = createWorld(measureBounds());
const detachMouse = attachMouse(canvas, world.mouse);

const resizeCanvas = () => {
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.max(1, Math.round(rect.width * dpr));
  canvas.height = Math.max(1, Math.round(rect.height * dpr));
  context.setTransform(dpr, 0, 0, dpr, 0, 0);
  resizeWorld(world, {
    width: Math.max(240, rect.width),
    height: Math.max(240, rect.height),
  });
};

const resizeObserver = new ResizeObserver(() => {
  resizeCanvas();
});

resizeObserver.observe(app);
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

const drawBackground = () => {
  const { width, height } = world.bounds;
  const gradient = context.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, "rgb(44 91 111)");
  gradient.addColorStop(0.42, "rgb(69 127 93)");
  gradient.addColorStop(1, "rgb(27 49 34)");

  context.clearRect(0, 0, width, height);
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);

  context.fillStyle = "rgba(255, 255, 255, 0.06)";
  for (let index = 0; index < 6; index += 1) {
    const y = 48 + index * ((height - 96) / 5);
    context.fillRect(24, y, width - 48, 1);
  }

  context.strokeStyle = "rgba(255, 245, 224, 0.22)";
  context.lineWidth = 8;
  context.strokeRect(18, 18, width - 36, height - 36);

  context.strokeStyle = "rgba(255, 248, 236, 0.18)";
  context.lineWidth = 2;
  context.strokeRect(26, 26, width - 52, height - 52);
};

const drawMouseInfluence = () => {
  if (!world.mouse.inside) {
    return;
  }

  const biasMagnitude = Math.hypot(world.mouse.smoothBias.x, world.mouse.smoothBias.y);
  const alpha = Math.min(0.28, 0.06 + biasMagnitude * 0.12);

  context.save();
  context.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
  context.lineWidth = 1.5;
  context.beginPath();
  context.arc(world.mouse.position.x, world.mouse.position.y, 18 + biasMagnitude * 22, 0, Math.PI * 2);
  context.stroke();
  context.beginPath();
  context.moveTo(world.mouse.position.x - 8, world.mouse.position.y);
  context.lineTo(world.mouse.position.x + 8, world.mouse.position.y);
  context.moveTo(world.mouse.position.x, world.mouse.position.y - 8);
  context.lineTo(world.mouse.position.x, world.mouse.position.y + 8);
  context.stroke();
  context.restore();
};

const render = () => {
  drawBackground();
  drawMouseInfluence();

  const ordered = [...world.ducks].sort((left, right) => left.position.y - right.position.y);
  ordered.forEach((duck) => {
    drawDuck(context, duck);
  });
};

let previousTime = performance.now();
let rafId = 0;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const tick = (time: number) => {
  const rawSeconds = (time - previousTime) / 1000;
  previousTime = time;
  const dt = clamp(
    Number.isFinite(rawSeconds) && rawSeconds > 0 ? rawSeconds : STEP_DT_MIN_SECONDS,
    STEP_DT_MIN_SECONDS,
    STEP_DT_MAX_SECONDS,
  );

  const drag = Math.exp(-dt * 7);
  world.mouse.velocity.x *= drag;
  world.mouse.velocity.y *= drag;

  stepWorld(world, dt);
  render();
  rafId = window.requestAnimationFrame(tick);
};

rafId = window.requestAnimationFrame(tick);

window.addEventListener("beforeunload", () => {
  window.cancelAnimationFrame(rafId);
  resizeObserver.disconnect();
  window.removeEventListener("resize", resizeCanvas);
  detachMouse();
});

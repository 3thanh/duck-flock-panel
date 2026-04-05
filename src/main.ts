import "./style.css";

import { attachMouse } from "./input/mouse";
import { drawDuck } from "./render/chosenDuck";
import { STEP_DT_MAX_SECONDS, STEP_DT_MIN_SECONDS, stepWorld } from "./sim/step";
import { createWorld, resizeWorld } from "./sim/world";

const app = document.querySelector<HTMLDivElement>("#app");
const canvasHost = document.querySelector<HTMLDivElement>("[data-canvas-host]");
const readoutTime = document.querySelector<HTMLElement>("[data-readout-time]");
const readoutCount = document.querySelector<HTMLElement>("[data-readout-count]");
const readoutSeed = document.querySelector<HTMLElement>("[data-readout-seed]");

if (!app || !canvasHost || !readoutTime || !readoutCount || !readoutSeed) {
  throw new Error("Missing installation shell");
}

const canvas = document.createElement("canvas");
canvasHost.append(canvas);

const context = canvas.getContext("2d");
if (!context) {
  throw new Error("2D canvas is unavailable");
}

const measureBounds = () => {
  const rect = canvasHost.getBoundingClientRect();
  return {
    width: Math.max(240, rect.width),
    height: Math.max(240, rect.height),
  };
};

const world = createWorld(measureBounds());
const detachMouse = attachMouse(canvas, world.mouse);

const resizeCanvas = () => {
  const rect = canvasHost.getBoundingClientRect();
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

resizeObserver.observe(canvasHost);
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

const formatElapsed = (seconds: number) => {
  const totalSeconds = Math.max(0, seconds);
  const minutes = Math.floor(totalSeconds / 60);
  const remainder = totalSeconds - minutes * 60;
  const wholeSeconds = Math.floor(remainder);
  const tenths = Math.floor((remainder - wholeSeconds) * 10);
  return `${minutes.toString().padStart(2, "0")}:${wholeSeconds
    .toString()
    .padStart(2, "0")}.${tenths}`;
};

const formatSeed = (seed: number) => `0x${(seed >>> 0).toString(16).padStart(8, "0")}`;

const updateReadout = () => {
  readoutTime.textContent = formatElapsed(world.time);
  readoutCount.textContent = world.ducks.length.toString().padStart(2, "0");
  readoutSeed.textContent = formatSeed(world.rngState);
};

const drawBackground = () => {
  const { width, height } = world.bounds;
  const gradient = context.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, "rgb(24 29 34)");
  gradient.addColorStop(0.45, "rgb(42 60 52)");
  gradient.addColorStop(1, "rgb(11 15 18)");

  context.clearRect(0, 0, width, height);
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);

  const glow = context.createRadialGradient(width * 0.52, height * 0.42, 0, width * 0.52, height * 0.42, width * 0.42);
  glow.addColorStop(0, "rgba(255, 242, 224, 0.06)");
  glow.addColorStop(1, "rgba(255, 242, 224, 0)");
  context.fillStyle = glow;
  context.fillRect(0, 0, width, height);

  context.fillStyle = "rgba(255, 255, 255, 0.045)";
  for (let index = 0; index < 6; index += 1) {
    const y = 48 + index * ((height - 96) / 5);
    context.fillRect(24, y, width - 48, 1);
  }

  context.strokeStyle = "rgba(255, 255, 255, 0.12)";
  context.lineWidth = 8;
  context.strokeRect(18, 18, width - 36, height - 36);

  context.strokeStyle = "rgba(226, 142, 104, 0.18)";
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
  context.strokeStyle = `rgba(226, 142, 104, ${alpha})`;
  context.lineWidth = 1.5;
  context.beginPath();
  context.arc(world.mouse.position.x, world.mouse.position.y, 18 + biasMagnitude * 22, 0, Math.PI * 2);
  context.stroke();
  context.strokeStyle = `rgba(255, 255, 255, ${Math.max(0.06, alpha - 0.04)})`;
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

updateReadout();
render();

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
  updateReadout();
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

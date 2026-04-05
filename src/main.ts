import "./style.css";

import { attachMouse } from "./input/mouse";
import { drawDuck } from "./render/chosenDuck";
import { STEP_DT_MAX_SECONDS, STEP_DT_MIN_SECONDS, stepWorld } from "./sim/step";
import { createWorld, resizeWorld } from "./sim/world";

const app = document.querySelector<HTMLDivElement>("#app");
const canvasHost = document.querySelector<HTMLDivElement>("[data-canvas-host]");

if (!app || !canvasHost) {
  throw new Error("Missing canvas host");
}

const canvas = document.createElement("canvas");
canvas.setAttribute("role", "img");
canvas.setAttribute("aria-label", "Animated duck flock");
canvasHost.append(canvas);

const onPointerDown = () => {
  canvas.classList.add("is-dragging");
};
const onPointerUp = () => {
  canvas.classList.remove("is-dragging");
};
canvas.addEventListener("pointerdown", onPointerDown);
/* document + capture: release always clears drag even if pointerup doesn’t reach `window` first */
document.addEventListener("pointerup", onPointerUp, true);
document.addEventListener("pointercancel", onPointerUp, true);
window.addEventListener("blur", onPointerUp);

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

const drawBackground = () => {
  const { width, height } = world.bounds;
  context.clearRect(0, 0, width, height);
  const g = context.createLinearGradient(0, 0, width, height);
  g.addColorStop(0, "rgb(32 29 27)");
  g.addColorStop(0.55, "rgb(26 24 22)");
  g.addColorStop(1, "rgb(22 20 18)");
  context.fillStyle = g;
  context.fillRect(0, 0, width, height);
};

const render = () => {
  drawBackground();

  const ordered = [...world.ducks].sort((left, right) => left.position.y - right.position.y);
  ordered.forEach((duck) => {
    drawDuck(context, duck);
  });
};

let previousTime = performance.now();
let rafId = 0;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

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
  render();
  rafId = window.requestAnimationFrame(tick);
};

rafId = window.requestAnimationFrame(tick);

window.addEventListener("beforeunload", () => {
  window.cancelAnimationFrame(rafId);
  resizeObserver.disconnect();
  window.removeEventListener("resize", resizeCanvas);
  document.removeEventListener("pointerup", onPointerUp, true);
  document.removeEventListener("pointercancel", onPointerUp, true);
  window.removeEventListener("blur", onPointerUp);
  canvas.removeEventListener("pointerdown", onPointerDown);
  detachMouse();
});

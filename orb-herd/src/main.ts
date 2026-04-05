import "./style.css";

import { attachMouse } from "../../src/input/mouse";
import { STEP_DT_MAX_SECONDS, STEP_DT_MIN_SECONDS, stepWorld } from "../../src/sim/step";
import { createWorld, resizeWorld } from "../../src/sim/world";
import { applyOrbAgentDeviation, configureOrbMassFlock } from "./configureFlock";
import { drawOrbField } from "./render/drawOrbs";

configureOrbMassFlock();

const app = document.querySelector<HTMLDivElement>("#app");
const canvasHost = document.querySelector<HTMLDivElement>("[data-canvas-host]");

if (!app || !canvasHost) {
  throw new Error("Missing canvas host");
}

const canvas = document.createElement("canvas");
canvas.setAttribute("role", "img");
canvas.setAttribute("aria-label", "Ambient drifting light field");
canvasHost.append(canvas);

const onPointerDown = () => {
  canvas.classList.add("is-dragging");
};
const onPointerUp = () => {
  canvas.classList.remove("is-dragging");
};
canvas.addEventListener("pointerdown", onPointerDown);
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
applyOrbAgentDeviation(world);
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
  const g = context.createLinearGradient(0, 0, width * 0.85, height * 1.05);
  g.addColorStop(0, "rgb(14 12 22)");
  g.addColorStop(0.35, "rgb(18 14 28)");
  g.addColorStop(0.62, "rgb(12 16 26)");
  g.addColorStop(1, "rgb(8 10 16)");
  context.fillStyle = g;
  context.fillRect(0, 0, width, height);

  const wash = context.createRadialGradient(
    width * 0.42,
    height * 0.28,
    0,
    width * 0.5,
    height * 0.42,
    Math.hypot(width, height) * 0.55,
  );
  wash.addColorStop(0, "rgba(42 36 72 / 0.14)");
  wash.addColorStop(0.55, "rgba(28 24 48 / 0.06)");
  wash.addColorStop(1, "rgba(12 10 20 / 0)");
  context.fillStyle = wash;
  context.fillRect(0, 0, width, height);
};

const drawVignette = () => {
  const { width, height } = world.bounds;
  const cx = width * 0.5;
  const cy = height * 0.48;
  const r = Math.hypot(width, height) * 0.58;
  const v = context.createRadialGradient(cx, cy, r * 0.25, cx, cy, r);
  v.addColorStop(0, "rgba(0 0 0 / 0)");
  v.addColorStop(0.55, "rgba(0 0 0 / 0.12)");
  v.addColorStop(1, "rgba(0 0 0 / 0.42)");
  context.fillStyle = v;
  context.fillRect(0, 0, width, height);
};

const render = () => {
  drawBackground();
  drawOrbField(context, world.ducks, world.bounds);
  drawVignette();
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

  const substeps = dt > 1 / 72 ? 2 : 1;
  const subDt = dt / substeps;
  for (let i = 0; i < substeps; i += 1) {
    stepWorld(world, subDt);
  }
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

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
canvas.setAttribute("aria-label", "Flowing orb herd");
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
  const g = context.createRadialGradient(
    width * 0.5,
    height * 0.35,
    0,
    width * 0.5,
    height * 0.5,
    Math.hypot(width, height) * 0.65,
  );
  g.addColorStop(0, "rgb(26 22 38)");
  g.addColorStop(0.45, "rgb(18 16 28)");
  g.addColorStop(1, "rgb(12 10 18)");
  context.fillStyle = g;
  context.fillRect(0, 0, width, height);
};

const render = () => {
  drawBackground();
  drawOrbField(context, world.ducks);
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

import "./style.css";

import { attachMouse } from "./input/mouse";
import { drawDuck } from "./render/chosenDuck";
import { drawSwirl } from "./render/swirlVisual";
import { STEP_DT_MAX_SECONDS, STEP_DT_MIN_SECONDS, stepWorld } from "./sim/step";
import { createWorld, resizeWorld } from "./sim/world";

const readSwirlFromUrl = () => {
  const p = new URLSearchParams(window.location.search);
  return p.has("swirl") || p.get("visual") === "swirl";
};

let useSwirlVisual = readSwirlFromUrl();

const app = document.querySelector<HTMLDivElement>("#app");
const canvasHost = document.querySelector<HTMLDivElement>("[data-canvas-host]");

if (!app || !canvasHost) {
  throw new Error("Missing canvas host");
}

const canvas = document.createElement("canvas");
canvas.setAttribute("role", "img");
const setAriaVisual = () => {
  canvas.setAttribute("aria-label", useSwirlVisual ? "Gentle swirl flock" : "Animated duck flock");
};
canvasHost.append(canvas);
setAriaVisual();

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

const UMBRELLA_CURSOR_IDLE_MS = 3000;
let umbrellaCursorIdleTimer: ReturnType<typeof setTimeout> | null = null;

const nudgeUmbrellaCursorActivity = () => {
  canvas.classList.remove("cursor-umbrella-idle");
  if (umbrellaCursorIdleTimer !== null) {
    clearTimeout(umbrellaCursorIdleTimer);
  }
  umbrellaCursorIdleTimer = window.setTimeout(() => {
    canvas.classList.add("cursor-umbrella-idle");
    umbrellaCursorIdleTimer = null;
  }, UMBRELLA_CURSOR_IDLE_MS);
};

const resetUmbrellaCursorIdle = () => {
  if (umbrellaCursorIdleTimer !== null) {
    clearTimeout(umbrellaCursorIdleTimer);
    umbrellaCursorIdleTimer = null;
  }
  canvas.classList.remove("cursor-umbrella-idle");
};

canvas.addEventListener("pointerenter", nudgeUmbrellaCursorActivity);
canvas.addEventListener("pointermove", nudgeUmbrellaCursorActivity);
canvas.addEventListener("pointerdown", nudgeUmbrellaCursorActivity);
canvas.addEventListener("pointerup", nudgeUmbrellaCursorActivity);
canvas.addEventListener("pointerleave", resetUmbrellaCursorIdle);

const onKeyVisualToggle = (event: KeyboardEvent) => {
  if (event.key !== "v" && event.key !== "V") {
    return;
  }
  const t = event.target;
  if (t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement) {
    return;
  }
  event.preventDefault();
  useSwirlVisual = !useSwirlVisual;
  setAriaVisual();
};

window.addEventListener("keydown", onKeyVisualToggle);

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
  if (useSwirlVisual) {
    g.addColorStop(0, "rgb(28 24 30)");
    g.addColorStop(0.5, "rgb(22 20 26)");
    g.addColorStop(1, "rgb(18 16 22)");
  } else {
    g.addColorStop(0, "rgb(32 29 27)");
    g.addColorStop(0.55, "rgb(26 24 22)");
    g.addColorStop(1, "rgb(22 20 18)");
  }
  context.fillStyle = g;
  context.fillRect(0, 0, width, height);
};

const render = () => {
  drawBackground();

  const ordered = [...world.ducks].sort((left, right) => left.position.y - right.position.y);
  const drawEntity = useSwirlVisual ? drawSwirl : drawDuck;
  ordered.forEach((duck) => {
    drawEntity(context, duck);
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
  resetUmbrellaCursorIdle();
  canvas.removeEventListener("pointerenter", nudgeUmbrellaCursorActivity);
  canvas.removeEventListener("pointermove", nudgeUmbrellaCursorActivity);
  canvas.removeEventListener("pointerdown", nudgeUmbrellaCursorActivity);
  canvas.removeEventListener("pointerup", nudgeUmbrellaCursorActivity);
  canvas.removeEventListener("pointerleave", resetUmbrellaCursorIdle);
  window.cancelAnimationFrame(rafId);
  resizeObserver.disconnect();
  window.removeEventListener("resize", resizeCanvas);
  document.removeEventListener("pointerup", onPointerUp, true);
  document.removeEventListener("pointercancel", onPointerUp, true);
  window.removeEventListener("blur", onPointerUp);
  window.removeEventListener("keydown", onKeyVisualToggle);
  canvas.removeEventListener("pointerdown", onPointerDown);
  detachMouse();
});

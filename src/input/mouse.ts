import type { MouseState } from "../sim/types";

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Above this cursor speed (px/s), hide ring/crosshair for this hover; guiding forces unchanged. */
const NATURAL_MOVE_HIDE_DECOR = 38;

export const attachMouse = (element: HTMLElement, mouse: MouseState) => {
  let lastTime = performance.now();
  let lastX = mouse.position.x;
  let lastY = mouse.position.y;

  const updateFromEvent = (event: PointerEvent) => {
    const rect = element.getBoundingClientRect();
    const now = performance.now();
    const dt = Math.max(0.001, (now - lastTime) / 1000);
    const x = clamp(event.clientX - rect.left, 0, rect.width);
    const y = clamp(event.clientY - rect.top, 0, rect.height);

    mouse.inside = true;
    mouse.position.x = x;
    mouse.position.y = y;
    mouse.velocity.x = (x - lastX) / dt;
    mouse.velocity.y = (y - lastY) / dt;

    if (Math.hypot(mouse.velocity.x, mouse.velocity.y) >= NATURAL_MOVE_HIDE_DECOR) {
      mouse.pointerDecorVisible = false;
    }

    lastX = x;
    lastY = y;
    lastTime = now;
  };

  const onPointerMove = (event: PointerEvent) => {
    updateFromEvent(event);
  };

  const onPointerEnter = (event: PointerEvent) => {
    mouse.pointerDecorVisible = true;
    updateFromEvent(event);
  };

  const onPointerLeave = () => {
    mouse.inside = false;
    mouse.pointerDecorVisible = true;
    mouse.velocity.x *= 0.2;
    mouse.velocity.y *= 0.2;
  };

  element.addEventListener("pointermove", onPointerMove);
  element.addEventListener("pointerenter", onPointerEnter);
  element.addEventListener("pointerleave", onPointerLeave);

  return () => {
    element.removeEventListener("pointermove", onPointerMove);
    element.removeEventListener("pointerenter", onPointerEnter);
    element.removeEventListener("pointerleave", onPointerLeave);
  };
};

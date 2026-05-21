import type { Duck, World } from "../../src/sim/types";
import { trySpawnOrbFloater } from "../../src/sim/world";
import { applyOrbAgentDeviationToDuck } from "./configureFlock";

/** Cumulative seconds spent actively foraging (same window as sim graze-crumb drops). */
export const GRAZE_SECONDS_TO_REPRODUCE = 6.8;

const isActivelyForaging = (duck: Duck): boolean =>
  (duck.mode === "grazing" && duck.grazeTimer > 0) ||
  (duck.mode === "paused" && duck.pauseTimer > 0);

/**
 * Tracks grazing time; when an agent crosses the threshold it spawns one floater (if under cap)
 * and resets its counter. Prunes dead ids.
 */
export const createGrazeReproduction = (maxPopulation: number) => {
  const eatenSeconds = new Map<string, number>();

  const prune = (world: World) => {
    for (const id of [...eatenSeconds.keys()]) {
      if (!world.ducks.some((d) => d.id === id)) {
        eatenSeconds.delete(id);
      }
    }
  };

  const step = (world: World, dt: number) => {
    prune(world);

    for (const duck of world.ducks) {
      if (!isActivelyForaging(duck)) {
        continue;
      }
      const prev = eatenSeconds.get(duck.id) ?? 0;
      const next = prev + dt;
      if (next >= GRAZE_SECONDS_TO_REPRODUCE) {
        const spawned = trySpawnOrbFloater(world, duck, maxPopulation);
        if (spawned) {
          applyOrbAgentDeviationToDuck(spawned);
          eatenSeconds.set(duck.id, 0);
        } else {
          eatenSeconds.set(duck.id, GRAZE_SECONDS_TO_REPRODUCE - 0.25);
        }
      } else {
        eatenSeconds.set(duck.id, next);
      }
    }
  };

  return { step };
};

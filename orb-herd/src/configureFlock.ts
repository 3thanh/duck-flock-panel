import { GLOBAL_KNOBS, ROLE_KNOBS } from "../../src/knobs";
import type { DuckRole } from "../../src/sim/types";

const roles: DuckRole[] = ["leader", "mama", "duckling", "floater"];

/**
 * Denser, smaller bodies so hundreds of agents read as a flowing field while
 * still using the same duck flock simulation (roles, boids, families, laggards, etc.).
 */
export const configureOrbMassFlock = () => {
  GLOBAL_KNOBS.duckCount = 196;
  GLOBAL_KNOBS.familySizes = [8, 10];
  GLOBAL_KNOBS.alignmentRadius = 112;
  GLOBAL_KNOBS.cohesionRadius = 158;
  GLOBAL_KNOBS.mimicryRadius = 124;
  GLOBAL_KNOBS.personalSpaceOuterMultiplier = 1.22;
  GLOBAL_KNOBS.overlapSeparationGain = 6.35;

  for (const role of roles) {
    const k = ROLE_KNOBS[role];
    k.radius *= 0.46;
    k.separationWeight *= 1.05;
    k.cohesionWeight *= 1.02;
  }
};

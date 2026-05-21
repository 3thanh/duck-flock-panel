import { GLOBAL_KNOBS, ROLE_KNOBS } from "../../src/knobs";
import type { Duck, DuckRole, World } from "../../src/sim/types";

const roles: DuckRole[] = ["leader", "mama", "duckling", "floater"];

const DEVIATE_MUL = 1.35;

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

  /* Calmer drift: less sprinting and cursor whiplash across the canvas. */
  GLOBAL_KNOBS.catchupSpeedBoost *= 0.82;
  GLOBAL_KNOBS.flockVelocityBlend *= 0.88;
  GLOBAL_KNOBS.cursorPullWeight *= 0.82;
  GLOBAL_KNOBS.cursorVelocityWeight *= 0.82;
  GLOBAL_KNOBS.noveltyExploreWeight *= DEVIATE_MUL;

  for (const role of roles) {
    const k = ROLE_KNOBS[role];
    k.radius *= 0.46;
    k.separationWeight *= 1.05;
    k.cohesionWeight *= 1.02;
    k.maxSpeed *= 0.7;
    k.sprintSpeed *= 0.66;
    k.accel *= 0.86;
    k.sidewaysNoise *= DEVIATE_MUL;
    k.alignmentWeight *= 0.92;
  }
};

/** Per-spawn agency: more lateral temperament without resimulating worldgen. */
export const applyOrbAgentDeviationToDuck = (d: Duck) => {
  const cap = 2.15;
  d.agent.wanderChaos = Math.min(cap, d.agent.wanderChaos * DEVIATE_MUL);
  d.agent.flockVelocitySelf *= 0.92;
  d.agent.centroidPullSelf *= 0.94;
};

export const applyOrbAgentDeviation = (world: World) => {
  for (const d of world.ducks) {
    applyOrbAgentDeviationToDuck(d);
  }
};

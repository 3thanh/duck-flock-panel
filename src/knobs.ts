import type { DuckRole, DuckRuntimeKnobs } from "./sim/types";

export type RoleKnobs = Record<DuckRole, DuckRuntimeKnobs>;

export type GlobalKnobs = {
  duckCount: number;
  leaderCount: number;
  familySizes: [number, number];
  wallMargin: number;
  wallRepelDistance: number;
  wallRepelWeight: number;
  centroidLeaderWeight: number;
  centroidMamaWeight: number;
  centroidDucklingWeight: number;
  centroidFloaterWeight: number;
  cursorBiasTauSeconds: number;
  cursorStillSpeed: number;
  cursorInfluenceDistance: number;
  cursorPullWeight: number;
  cursorVelocityWeight: number;
  leaderSplitWeight: number;
  laggardChancePerSecond: number;
  laggardDistractionMin: number;
  laggardDistractionMax: number;
  laggardWakeMin: number;
  laggardWakeMax: number;
  laggardRecomputeSeconds: number;
  panicCentroidDistance: number;
  panicLeaderDistance: number;
  panicMamaDistance: number;
  kidSprintGap: number;
  mamaSlowGap: number;
  mamaGlobalKidResponse: number;
  familyProtectRadius: number;
  familyProtectWeight: number;
  catchupWaypointJitter: number;
  catchupWaypointMin: number;
  catchupWaypointMax: number;
  neighborRadius: number;
  alignmentRadius: number;
  cohesionRadius: number;
  mimicryRadius: number;
  turnSpeedThreshold: number;
};

export const ROLE_KNOBS: RoleKnobs = {
  leader: {
    radius: 17,
    maxSpeed: 96,
    sprintSpeed: 132,
    accel: 180,
    pauseRate: 0.11,
    pauseDurationMin: 0.22,
    pauseDurationMax: 1.05,
    sidewaysNoise: 0.34,
    separationWeight: 1.35,
    cohesionWeight: 0.46,
    alignmentWeight: 0.82,
    mouseResponse: 1,
    laggardResistance: 1,
    mimicryRate: 0.04,
  },
  mama: {
    radius: 16,
    maxSpeed: 82,
    sprintSpeed: 116,
    accel: 154,
    pauseRate: 0.09,
    pauseDurationMin: 0.12,
    pauseDurationMax: 0.55,
    sidewaysNoise: 0.32,
    separationWeight: 1.2,
    cohesionWeight: 0.58,
    alignmentWeight: 0.72,
    mouseResponse: 0.72,
    laggardResistance: 0.9,
    mimicryRate: 0.05,
  },
  duckling: {
    radius: 11,
    maxSpeed: 68,
    sprintSpeed: 128,
    accel: 172,
    pauseRate: 0.22,
    pauseDurationMin: 0.16,
    pauseDurationMax: 0.85,
    sidewaysNoise: 0.58,
    separationWeight: 1.05,
    cohesionWeight: 0.82,
    alignmentWeight: 0.52,
    mouseResponse: 0.42,
    laggardResistance: 0.5,
    mimicryRate: 0.12,
  },
  floater: {
    radius: 14,
    maxSpeed: 74,
    sprintSpeed: 118,
    accel: 144,
    pauseRate: 0.16,
    pauseDurationMin: 0.12,
    pauseDurationMax: 0.68,
    sidewaysNoise: 0.46,
    separationWeight: 1.1,
    cohesionWeight: 0.62,
    alignmentWeight: 0.64,
    mouseResponse: 0.56,
    laggardResistance: 0.38,
    mimicryRate: 0.08,
  },
};

export const GLOBAL_KNOBS: GlobalKnobs = {
  duckCount: 15,
  leaderCount: 2,
  familySizes: [2, 3],
  wallMargin: 28,
  wallRepelDistance: 88,
  wallRepelWeight: 2.8,
  centroidLeaderWeight: 2.5,
  centroidMamaWeight: 1.8,
  centroidDucklingWeight: 1.15,
  centroidFloaterWeight: 1.35,
  cursorBiasTauSeconds: 0.25,
  cursorStillSpeed: 24,
  cursorInfluenceDistance: 220,
  cursorPullWeight: 0.9,
  cursorVelocityWeight: 0.85,
  leaderSplitWeight: 0.5,
  laggardChancePerSecond: 0.095,
  laggardDistractionMin: 0.6,
  laggardDistractionMax: 1.5,
  laggardWakeMin: 1.2,
  laggardWakeMax: 2.6,
  laggardRecomputeSeconds: 0.55,
  panicCentroidDistance: 210,
  panicLeaderDistance: 220,
  panicMamaDistance: 180,
  kidSprintGap: 96,
  mamaSlowGap: 112,
  mamaGlobalKidResponse: 0.5,
  familyProtectRadius: 132,
  familyProtectWeight: 0.75,
  catchupWaypointJitter: 56,
  catchupWaypointMin: 2,
  catchupWaypointMax: 3,
  neighborRadius: 84,
  alignmentRadius: 120,
  cohesionRadius: 170,
  mimicryRadius: 128,
  turnSpeedThreshold: 16,
};

export const ROLE_WEIGHT: Record<DuckRole, number> = {
  leader: GLOBAL_KNOBS.centroidLeaderWeight,
  mama: GLOBAL_KNOBS.centroidMamaWeight,
  duckling: GLOBAL_KNOBS.centroidDucklingWeight,
  floater: GLOBAL_KNOBS.centroidFloaterWeight,
};

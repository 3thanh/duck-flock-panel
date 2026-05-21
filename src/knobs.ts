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
  /** Sprint cap multiplier while hustling waypoints (catchup only). */
  catchupSpeedBoost: number;
  /** Extra push when body discs overlap (centers closer than radii sum). */
  overlapSeparationGain: number;
  /** Mama↔her duckling: scales overlap separation only (allows tighter clustering). */
  mamaChildOverlapSeparationScale: number;
  /** Outer edge of soft personal shell as a multiple of combined radii (strangers). */
  personalSpaceOuterMultiplier: number;
  /** Gain for soft separation inside that shell (quadratic falloff from outer to touching). */
  personalSeparationGain: number;
  /** Narrower soft shell for mama↔her duckling so pairs may approach closer than strangers. */
  mamaChildPersonalSpaceOuterMultiplier: number;
  /** Scales soft personal separation for mama↔her duckling (weaker = more tolerance). */
  mamaChildPersonalSeparationScale: number;
  alignmentRadius: number;
  cohesionRadius: number;
  mimicryRadius: number;
  turnSpeedThreshold: number;
  /** Scales pull toward the flock centroid; lower = more local neighbor flocking. */
  centroidPullMultiplier: number;
  /** Extra multiplier on affinity-weighted cohesion toward neighbors (boids). */
  localCohesionMultiplier: number;
  /** Blend of mean flock velocity into each duck's steering. */
  flockVelocityBlend: number;
  /** Extra 2D wander mixed with the primary sideways phase (breaks screen-vertical lock-in). */
  wanderDirectNoiseMix: number;
  /** Scales horizontal component of direct wander vs vertical (wider lateral spread). */
  wanderHorizontalSkew: number;
  wanderVerticalSkew: number;
  /** How long a graze crumb affects others’ choice of spot (seconds). */
  grazeCrumbMemorySeconds: number;
  /** How often a foraging duck drops a crumb while paused/grazing. */
  grazeCrumbSampleInterval: number;
  /** Moving grazers steer away from others’ crumbs within this radius. */
  grazeCrumbAvoidRadius: number;
  /** Strength of steering away from recent foreign crumbs while grazing. */
  grazeCrumbRepelWeight: number;
  /** Safety cap on crumb list length. */
  grazeCrumbMaxEntries: number;
  /** Visit grid width/height in cells (square). */
  visitGridResolution: number;
  /** Per-second decay factor for visit occupancy (higher = faster forgetting). */
  visitFieldDecayPerSecond: number;
  /** How strongly each duck stamps the visit field per second. */
  visitSplatPerDuckPerSecond: number;
  /** Steering weight toward low-occupancy spots while still near the flock. */
  noveltyExploreWeight: number;
  /** Minimum distance scale (px) for novelty vs return blend. */
  flockNoveltyFlipMin: number;
  /** `flipRadius = max(min, min(w,h) * relative)` for centroid-distance blend. */
  flockNoveltyFlipRelative: number;
  /** Multiplies centroid pull when far from flock (competes with novelty when close). */
  flockReturnBoost: number;
  /** How fast forage depletion recovers per second (exponential toward empty depletion). */
  forageDepletionRecoverPerSecond: number;
  /** Depletion splat rate while slow-grazing (higher = spots “tire” faster). */
  forageDepletionSplatGrazing: number;
  /** Depletion splat rate while fully paused (still foraging in place). */
  forageDepletionSplatPaused: number;
  /** Effective yield = baseQuality × (1 - this × depletion). */
  forageDepletionYieldMul: number;
  /** Min multiplier on graze attempt rate when local yield is poor vs neighborhood peak. */
  grazeCommitMinMul: number;
  /** Max multiplier when duck is already on a top local patch. */
  grazeCommitMaxMul: number;
  /** Shapes grazeCommit from (eff/localPeak)^power — higher = stricter bar to settle. */
  grazeCommitCurvePower: number;
  /** Steering up the effective-forage gradient while grazing. */
  forageAscentWeightGrazing: number;
  /** Weaker ascent while roaming (bias toward rich patches before committing). */
  forageAscentWeightRoaming: number;
  /** Novelty steering scale while grazing (forage gradient is primary). */
  noveltyWhileGrazingScale: number;
  /** Half-width of forward vision cone in degrees (± from facing). */
  duckVisionHalfAngleDeg: number;
  /** Max distance (px) ducks resolve forage / flock detail in front of them. */
  duckVisionMaxDistance: number;
  /** Softens perceived forage at the far edge of vision (0 = perfect, ~0.3 = hazy distance). */
  duckVisionFarBlur: number;
  /** If visible forage min/max spread is below this, ducks “can’t tell” and investigate. */
  duckInvestigateFlatForage: number;
  /** Extra sideways wander multiplier when the forward view is ambiguous. */
  duckInvestigateWanderMul: number;
  /** Blends a lateral peek into visible forage seek when investigating. */
  duckInvestigationSideBlend: number;
};

export const ROLE_KNOBS: RoleKnobs = {
  leader: {
    radius: 17,
    maxSpeed: 67,
    sprintSpeed: 92,
    accel: 126,
    pauseRate: 0.248,
    pauseDurationMin: 0.5,
    pauseDurationMax: 2.37,
    grazeRate: 0.248,
    grazeDurationMin: 0.68,
    grazeDurationMax: 2.85,
    grazeSpeedScale: 0.36,
    grazeFullPauseChance: 0.38,
    sidewaysNoise: 0.34,
    separationWeight: 1.92,
    cohesionWeight: 0.5,
    alignmentWeight: 0.93,
    mouseResponse: 1,
    laggardResistance: 1,
    mimicryRate: 0.04,
  },
  mama: {
    radius: 16,
    maxSpeed: 57,
    sprintSpeed: 81,
    accel: 108,
    pauseRate: 0.203,
    pauseDurationMin: 0.27,
    pauseDurationMax: 1.25,
    grazeRate: 0.298,
    grazeDurationMin: 0.75,
    grazeDurationMax: 3,
    grazeSpeedScale: 0.34,
    grazeFullPauseChance: 0.36,
    sidewaysNoise: 0.32,
    separationWeight: 1.72,
    cohesionWeight: 0.62,
    alignmentWeight: 0.82,
    mouseResponse: 0.72,
    laggardResistance: 0.9,
    mimicryRate: 0.05,
  },
  duckling: {
    radius: 11,
    maxSpeed: 48,
    sprintSpeed: 90,
    accel: 120,
    pauseRate: 0.495,
    pauseDurationMin: 0.36,
    pauseDurationMax: 1.92,
    grazeRate: 0.418,
    grazeDurationMin: 0.83,
    grazeDurationMax: 3.3,
    grazeSpeedScale: 0.4,
    grazeFullPauseChance: 0.32,
    sidewaysNoise: 0.58,
    separationWeight: 1.52,
    cohesionWeight: 0.84,
    alignmentWeight: 0.62,
    mouseResponse: 0.42,
    laggardResistance: 0.5,
    mimicryRate: 0.12,
  },
  floater: {
    radius: 14,
    maxSpeed: 52,
    sprintSpeed: 83,
    accel: 101,
    pauseRate: 0.36,
    pauseDurationMin: 0.27,
    pauseDurationMax: 1.53,
    grazeRate: 0.348,
    grazeDurationMin: 0.72,
    grazeDurationMax: 2.93,
    grazeSpeedScale: 0.38,
    grazeFullPauseChance: 0.34,
    sidewaysNoise: 0.46,
    separationWeight: 1.58,
    cohesionWeight: 0.66,
    alignmentWeight: 0.74,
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
  centroidLeaderWeight: 1.05,
  centroidMamaWeight: 0.95,
  centroidDucklingWeight: 1,
  centroidFloaterWeight: 1.02,
  cursorBiasTauSeconds: 0.25,
  cursorStillSpeed: 24,
  cursorInfluenceDistance: 220,
  cursorPullWeight: 0.9,
  cursorVelocityWeight: 0.85,
  leaderSplitWeight: 0.38,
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
  catchupWaypointJitter: 78,
  catchupWaypointMin: 4,
  catchupWaypointMax: 7,
  catchupSpeedBoost: 1.14,
  overlapSeparationGain: 5.65,
  mamaChildOverlapSeparationScale: 0.44,
  personalSpaceOuterMultiplier: 1.36,
  personalSeparationGain: 1.75,
  mamaChildPersonalSpaceOuterMultiplier: 1.14,
  mamaChildPersonalSeparationScale: 0.4,
  alignmentRadius: 120,
  cohesionRadius: 170,
  mimicryRadius: 128,
  turnSpeedThreshold: 11,
  centroidPullMultiplier: 0.4,
  localCohesionMultiplier: 0.88,
  flockVelocityBlend: 0.52,
  wanderDirectNoiseMix: 0.58,
  wanderHorizontalSkew: 1.42,
  wanderVerticalSkew: 0.68,
  grazeCrumbMemorySeconds: 6.2,
  grazeCrumbSampleInterval: 0.17,
  grazeCrumbAvoidRadius: 118,
  grazeCrumbRepelWeight: 1.88,
  grazeCrumbMaxEntries: 220,
  visitGridResolution: 46,
  visitFieldDecayPerSecond: 0.44,
  visitSplatPerDuckPerSecond: 4.6,
  noveltyExploreWeight: 0.78,
  flockNoveltyFlipMin: 128,
  flockNoveltyFlipRelative: 0.3,
  flockReturnBoost: 0.68,
  forageDepletionRecoverPerSecond: 0.34,
  forageDepletionSplatGrazing: 2.85,
  forageDepletionSplatPaused: 1.55,
  forageDepletionYieldMul: 0.9,
  grazeCommitMinMul: 0.1,
  grazeCommitMaxMul: 1.02,
  grazeCommitCurvePower: 1.55,
  forageAscentWeightGrazing: 0.58,
  forageAscentWeightRoaming: 0.2,
  noveltyWhileGrazingScale: 0.36,
  duckVisionHalfAngleDeg: 15,
  duckVisionMaxDistance: 172,
  duckVisionFarBlur: 0.26,
  duckInvestigateFlatForage: 0.038,
  duckInvestigateWanderMul: 1.28,
  duckInvestigationSideBlend: 0.48,
};

export const ROLE_WEIGHT: Record<DuckRole, number> = {
  leader: GLOBAL_KNOBS.centroidLeaderWeight,
  mama: GLOBAL_KNOBS.centroidMamaWeight,
  duckling: GLOBAL_KNOBS.centroidDucklingWeight,
  floater: GLOBAL_KNOBS.centroidFloaterWeight,
};

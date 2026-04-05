export type Vec2 = {
  x: number;
  y: number;
};

export type Bounds = {
  width: number;
  height: number;
};

export type DuckRole = "leader" | "mama" | "duckling" | "floater";

export type AnimationState = "idle" | "walk" | "run" | "alert" | "turn" | "graze";

export type BehaviorMode = "normal" | "paused" | "grazing" | "laggard" | "catchup" | "panic";

export type DuckRuntimeKnobs = {
  radius: number;
  maxSpeed: number;
  sprintSpeed: number;
  accel: number;
  pauseRate: number;
  pauseDurationMin: number;
  pauseDurationMax: number;
  /** Chance per second to enter grazing (slow walk or full pause). */
  grazeRate: number;
  grazeDurationMin: number;
  grazeDurationMax: number;
  /** While grazing (not full pause): desired speed as a fraction of maxSpeed. */
  grazeSpeedScale: number;
  /** On graze start: probability of full pause for the episode instead of slow grazing. */
  grazeFullPauseChance: number;
  sidewaysNoise: number;
  separationWeight: number;
  cohesionWeight: number;
  alignmentWeight: number;
  mouseResponse: number;
  laggardResistance: number;
  mimicryRate: number;
};

export type Waypoint = {
  x: number;
  y: number;
};

export type LaggardState = {
  active: boolean;
  staleCentroid: Vec2;
  distractionDir: Vec2;
  distractionTimer: number;
  wakeTimer: number;
  recomputeTimer: number;
  waypoints: Waypoint[];
};

/**
 * Per-individual “agency”: thresholds and weights that differ from the flock defaults.
 * All biases are multipliers or gates around 1.0 unless noted.
 */
export type DuckAgent = {
  /** Scales probability of drifting into laggard daydream (leaders ignore laggard rolls). */
  laggardImpulse: number;
  /** >1 = tolerates being farther from safety (centroid / leaders / mama) before panic wake. */
  panicDistanceBias: number;
  /** Minimum neighbor affinity before this duck will mimic pause/graze. */
  mimicryAffinityGate: number;
  /** How much mean flock velocity steers this individual (0 = ignores herd heading). */
  flockVelocitySelf: number;
  /** Pull toward global weighted centroid vs local cohesion. */
  centroidPullSelf: number;
  /** How tightly this duck tracks its preferred leader. */
  leaderPullSelf: number;
  /** Neighbor radii for alignment/cohesion/mimicry checks (not overlap separation). */
  perceptionScale: number;
  /** Wander / sideways noise temperament. */
  wanderChaos: number;
  /** Ducklings only: scales mama gap before sprinting to catch up. */
  kidSprintBias: number;
};

export type Duck = {
  id: string;
  label: string;
  role: DuckRole;
  familyId: string | null;
  mamaId: string | null;
  leaderPreference: "leader-0" | "leader-1";
  assignedDucklings: string[];
  position: Vec2;
  velocity: Vec2;
  facing: number;
  heading: number;
  /** Draw-only heading; eases sprite rotation toward physics `facing`. */
  renderFacing: number;
  animation: AnimationState;
  mode: BehaviorMode;
  colorSeed: number;
  pauseTimer: number;
  grazeTimer: number;
  /** Last `world.time` this duck dropped a local graze crumb while paused/grazing. */
  lastGrazeCrumbTime: number;
  mimicryCooldown: number;
  turnTimer: number;
  /** Distance-integrated phase so walk cycles advance smoothly with travel, not world X/Y. */
  stridePhase: number;
  /** Slow phase for idle bob / micro-movement, decoupled from position. */
  idleBreathPhase: number;
  /** EMA of speed for locomotion visuals — avoids idle/walk/run flicker. */
  displaySpeed: number;
  wanderAngle: number;
  laggard: LaggardState;
  knobs: DuckRuntimeKnobs;
  agent: DuckAgent;
};

/** Short-lived record that someone foraged here; fades from memory (no persistence). */
export type GrazeCrumb = {
  x: number;
  y: number;
  time: number;
  ownerId: string;
};

export type MouseState = {
  inside: boolean;
  position: Vec2;
  velocity: Vec2;
  smoothBias: Vec2;
  stillness: number;
  /**
   * Circle/crosshair only before the first deliberate move on this hover.
   * Ducks still follow `smoothBias` either way.
   */
  pointerDecorVisible: boolean;
};

/** Low-res occupancy: where the flock has spent time (decays); used to steer toward “fresh” patches. */
export type VisitField = {
  w: number;
  h: number;
  cells: Float32Array;
};

/**
 * Per-cell forage model: intrinsic quality (fixed) × recoverable depletion (eaten down, grows back).
 * Ducks optimize selfishly on this field — they do not model competitors.
 */
export type ForageField = {
  w: number;
  h: number;
  baseQuality: Float32Array;
  depletion: Float32Array;
};

export type World = {
  bounds: Bounds;
  ducks: Duck[];
  mouse: MouseState;
  affinities: number[][];
  time: number;
  rngState: number;
  recentGrazeCrumbs: GrazeCrumb[];
  visitField: VisitField;
  forageField: ForageField;
};

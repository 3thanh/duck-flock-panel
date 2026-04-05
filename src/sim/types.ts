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
  animation: AnimationState;
  mode: BehaviorMode;
  colorSeed: number;
  pauseTimer: number;
  grazeTimer: number;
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
};

export type MouseState = {
  inside: boolean;
  position: Vec2;
  velocity: Vec2;
  smoothBias: Vec2;
  stillness: number;
};

export type World = {
  bounds: Bounds;
  ducks: Duck[];
  mouse: MouseState;
  affinities: number[][];
  time: number;
  rngState: number;
};

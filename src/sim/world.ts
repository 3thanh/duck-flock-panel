import { GLOBAL_KNOBS, ROLE_KNOBS } from "../knobs";
import type {
  Bounds,
  Duck,
  DuckAgent,
  DuckRole,
  DuckRuntimeKnobs,
  ForageField,
  MouseState,
  Vec2,
  VisitField,
  World,
} from "./types";

const TAU = Math.PI * 2;

const createRng = (seed: number) => {
  let state = seed >>> 0;

  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
};

const randomRange = (rand: () => number, min: number, max: number) => {
  return min + rand() * (max - min);
};

const randomVecAround = (rand: () => number, center: Vec2, radius: number): Vec2 => {
  const angle = rand() * TAU;
  const distance = Math.sqrt(rand()) * radius;

  return {
    x: center.x + Math.cos(angle) * distance,
    y: center.y + Math.sin(angle) * distance,
  };
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Slight per-body variance on role template knobs so individuals aren’t clones. */
const varyRuntimeKnobs = (rand: () => number, base: DuckRuntimeKnobs): DuckRuntimeKnobs => {
  const m = (value: number, spread: number, lo: number, hi: number) =>
    clamp(value * (1 + (rand() * 2 - 1) * spread), lo, hi);

  return {
    radius: m(base.radius, 0.06, base.radius * 0.88, base.radius * 1.08),
    maxSpeed: m(base.maxSpeed, 0.1, base.maxSpeed * 0.86, base.maxSpeed * 1.12),
    sprintSpeed: m(base.sprintSpeed, 0.1, base.sprintSpeed * 0.88, base.sprintSpeed * 1.12),
    accel: m(base.accel, 0.11, base.accel * 0.82, base.accel * 1.15),
    pauseRate: clamp(base.pauseRate * (0.62 + rand() * 0.68), 0.04, 0.62),
    pauseDurationMin: m(base.pauseDurationMin, 0.14, base.pauseDurationMin * 0.55, base.pauseDurationMin * 1.35),
    pauseDurationMax: m(base.pauseDurationMax, 0.12, base.pauseDurationMax * 0.65, base.pauseDurationMax * 1.28),
    grazeRate: clamp(base.grazeRate * (0.58 + rand() * 0.72), 0.04, 0.62),
    grazeDurationMin: m(base.grazeDurationMin, 0.12, base.grazeDurationMin * 0.6, base.grazeDurationMin * 1.3),
    grazeDurationMax: m(base.grazeDurationMax, 0.1, base.grazeDurationMax * 0.7, base.grazeDurationMax * 1.22),
    grazeSpeedScale: clamp(base.grazeSpeedScale * (0.75 + rand() * 0.45), 0.22, 0.52),
    grazeFullPauseChance: clamp(base.grazeFullPauseChance + (rand() - 0.5) * 0.28, 0.22, 0.72),
    sidewaysNoise: m(base.sidewaysNoise, 0.14, base.sidewaysNoise * 0.62, base.sidewaysNoise * 1.38),
    separationWeight: m(base.separationWeight, 0.11, base.separationWeight * 0.78, base.separationWeight * 1.22),
    cohesionWeight: m(base.cohesionWeight, 0.13, base.cohesionWeight * 0.68, base.cohesionWeight * 1.28),
    alignmentWeight: m(base.alignmentWeight, 0.12, base.alignmentWeight * 0.72, base.alignmentWeight * 1.22),
    mouseResponse: clamp(base.mouseResponse * (0.78 + rand() * 0.38), 0.18, 1.05),
    laggardResistance: clamp(base.laggardResistance * (0.72 + rand() * 0.42), 0.22, 1.05),
    mimicryRate: clamp(base.mimicryRate * (0.55 + rand() * 0.85), 0.02, 0.22),
  };
};

const createDuckAgent = (rand: () => number, role: DuckRole): DuckAgent => {
  const jitter = (center: number, width: number, lo: number, hi: number) =>
    clamp(center + (rand() * 2 - 1) * width, lo, hi);

  const loner = role === "floater";
  const follower = role === "duckling";

  return {
    laggardImpulse: jitter(
      loner ? 1.18 : follower ? 0.92 : 1,
      loner ? 0.42 : 0.38,
      0.38,
      1.75,
    ),
    panicDistanceBias: jitter(1, 0.26, 0.62, 1.48),
    mimicryAffinityGate: jitter(0.72, 0.16, 0.48, 0.9),
    flockVelocitySelf: jitter(loner ? 0.62 : follower ? 0.95 : 0.88, 0.32, 0.18, 1.22),
    centroidPullSelf: jitter(loner ? 0.72 : 1.02, 0.28, 0.35, 1.38),
    leaderPullSelf: jitter(role === "leader" ? 1.05 : follower ? 1.08 : 0.9, 0.26, 0.42, 1.42),
    perceptionScale: jitter(1, 0.22, 0.72, 1.38),
    wanderChaos: jitter(loner ? 1.15 : 0.95, 0.32, 0.55, 1.55),
    kidSprintBias: follower ? jitter(1, 0.2, 0.75, 1.28) : 1,
  };
};

const createVisitField = (): VisitField => {
  const w = GLOBAL_KNOBS.visitGridResolution;
  const h = GLOBAL_KNOBS.visitGridResolution;
  return { w, h, cells: new Float32Array(w * h) };
};

const createForageField = (rand: () => number): ForageField => {
  const w = GLOBAL_KNOBS.visitGridResolution;
  const h = GLOBAL_KNOBS.visitGridResolution;
  const n = w * h;
  const baseQuality = new Float32Array(n);
  const depletion = new Float32Array(n);
  for (let j = 0; j < h; j += 1) {
    for (let i = 0; i < w; i += 1) {
      const nx = i / Math.max(1, w - 1);
      const ny = j / Math.max(1, h - 1);
      let v = 0.5;
      v += 0.26 * Math.sin(TAU * (nx * 2.6 + ny * 2.05 + rand() * 0.75));
      v += 0.22 * Math.sin(TAU * (nx * 5.4 - ny * 3.35 + rand() * 0.35));
      v += 0.15 * Math.sin(TAU * (nx * 10.8 + ny * 8.9));
      v += (rand() - 0.5) * 0.11;
      baseQuality[j * w + i] = clamp(v, 0.11, 1);
    }
  }
  return { w, h, baseQuality, depletion };
};

/** Deterministic RNG fork so resize can rebuild fields without advancing the sim stream. */
const forkResizeRand = (world: World): (() => number) => {
  let s =
    (world.rngState ^ (world.bounds.width * 73856093) ^ (world.bounds.height * 19349663)) >>> 0;
  return () => {
    s = (1664525 * s + 1013904223) >>> 0;
    return s / 0x100000000;
  };
};

const createMouseState = (bounds: Bounds): MouseState => {
  return {
    inside: false,
    position: { x: bounds.width * 0.5, y: bounds.height * 0.5 },
    velocity: { x: 0, y: 0 },
    smoothBias: { x: 0, y: 0 },
    stillness: 1,
    pointerDecorVisible: true,
  };
};

const makeDuck = (
  rand: () => number,
  id: string,
  label: string,
  role: DuckRole,
  position: Vec2,
  familyId: string | null,
  mamaId: string | null,
): Duck => {
  const spawnAngle = rand() * TAU;
  return {
    id,
    label,
    role,
    familyId,
    mamaId,
    leaderPreference: rand() > 0.5 ? "leader-0" : "leader-1",
    assignedDucklings: [],
    position,
    velocity: {
      x: randomRange(rand, -12, 12),
      y: randomRange(rand, -12, 12),
    },
    facing: spawnAngle,
    heading: spawnAngle,
    renderFacing: spawnAngle,
    animation: "walk",
    mode: "normal",
    colorSeed: rand(),
    pauseTimer: 0,
    grazeTimer: 0,
    lastGrazeCrumbTime: -1e9,
    mimicryCooldown: randomRange(rand, 0.1, 1.2),
    turnTimer: 0,
    stridePhase: rand() * TAU,
    idleBreathPhase: rand() * TAU,
    displaySpeed: randomRange(rand, 8, 40),
    wanderAngle: rand() * TAU,
    laggard: {
      active: false,
      staleCentroid: { ...position },
      distractionDir: { x: 0, y: 0 },
      distractionTimer: randomRange(rand, 0.4, 1.1),
      wakeTimer: randomRange(rand, GLOBAL_KNOBS.laggardWakeMin, GLOBAL_KNOBS.laggardWakeMax),
      recomputeTimer: GLOBAL_KNOBS.laggardRecomputeSeconds,
      waypoints: [],
    },
    knobs: varyRuntimeKnobs(rand, ROLE_KNOBS[role]),
    agent: createDuckAgent(rand, role),
  };
};

export const nextRandom = (world: World) => {
  world.rngState = (1664525 * world.rngState + 1013904223) >>> 0;
  return world.rngState / 0x100000000;
};

export const randomWorldRange = (world: World, min: number, max: number) => {
  return min + nextRandom(world) * (max - min);
};

export const createWorld = (bounds: Bounds): World => {
  const seed = Math.floor(Math.random() * 0xffffffff) || 1;
  const rand = createRng(seed);
  const center = { x: bounds.width * 0.5, y: bounds.height * 0.5 };
  const ducks: Duck[] = [];

  const leader0 = makeDuck(
    rand,
    "leader-0",
    "Lead A",
    "leader",
    { x: center.x - 54, y: center.y - 70 },
    null,
    null,
  );
  const leader1 = makeDuck(
    rand,
    "leader-1",
    "Lead B",
    "leader",
    { x: center.x + 54, y: center.y - 50 },
    null,
    null,
  );
  leader0.leaderPreference = "leader-0";
  leader1.leaderPreference = "leader-1";
  ducks.push(leader0, leader1);

  const mama0 = makeDuck(
    rand,
    "mama-0",
    "Mama North",
    "mama",
    { x: center.x - 110, y: center.y + 8 },
    "family-0",
    null,
  );
  const mama1 = makeDuck(
    rand,
    "mama-1",
    "Mama South",
    "mama",
    { x: center.x + 96, y: center.y + 24 },
    "family-1",
    null,
  );
  ducks.push(mama0, mama1);

  const familyAnchors = [mama0.position, mama1.position] as const;
  const familyIds = ["family-0", "family-1"] as const;
  const mamaIds = [mama0.id, mama1.id] as const;

  GLOBAL_KNOBS.familySizes.forEach((familySize, familyIndex) => {
    for (let index = 0; index < familySize; index += 1) {
      const duckling = makeDuck(
        rand,
        `duckling-${familyIndex}-${index}`,
        `Duckling ${familyIndex + 1}.${index + 1}`,
        "duckling",
        randomVecAround(rand, familyAnchors[familyIndex], 52),
        familyIds[familyIndex],
        mamaIds[familyIndex],
      );
      ducks.push(duckling);
    }
  });

  const floaterCount = GLOBAL_KNOBS.duckCount - ducks.length;
  for (let index = 0; index < floaterCount; index += 1) {
    ducks.push(
      makeDuck(
        rand,
        `floater-${index}`,
        `Floater ${index + 1}`,
        "floater",
        randomVecAround(rand, center, 130),
        null,
        null,
      ),
    );
  }

  ducks.forEach((duck) => {
    if (duck.role === "duckling" && duck.mamaId) {
      const mama = ducks.find((candidate) => candidate.id === duck.mamaId);
      if (mama) {
        mama.assignedDucklings.push(duck.id);
      }
    }
  });

  const affinities = ducks.map((duck, rowIndex) => {
    return ducks.map((_, columnIndex) => {
      if (rowIndex === columnIndex) {
        return 0;
      }
      if (duck.role === "duckling" && duck.mamaId === ducks[columnIndex]?.id) {
        return 1;
      }
      return randomRange(rand, 0.12, 0.94);
    });
  });

  return {
    bounds,
    ducks,
    mouse: createMouseState(bounds),
    affinities,
    time: 0,
    rngState: seed >>> 0,
    recentGrazeCrumbs: [],
    visitField: createVisitField(),
    forageField: createForageField(rand),
  };
};

export const resizeWorld = (world: World, bounds: Bounds) => {
  const previous = world.bounds;
  if (previous.width <= 0 || previous.height <= 0) {
    world.bounds = bounds;
    return;
  }

  const scaleX = bounds.width / previous.width;
  const scaleY = bounds.height / previous.height;

  world.ducks.forEach((duck) => {
    duck.position.x *= scaleX;
    duck.position.y *= scaleY;
    duck.laggard.staleCentroid.x *= scaleX;
    duck.laggard.staleCentroid.y *= scaleY;
    duck.laggard.waypoints = duck.laggard.waypoints.map((waypoint) => ({
      x: waypoint.x * scaleX,
      y: waypoint.y * scaleY,
    }));
  });

  world.mouse.position.x *= scaleX;
  world.mouse.position.y *= scaleY;
  world.recentGrazeCrumbs = world.recentGrazeCrumbs.map((crumb) => ({
    ...crumb,
    x: crumb.x * scaleX,
    y: crumb.y * scaleY,
  }));
  world.visitField = createVisitField();
  world.forageField = createForageField(forkResizeRand(world));
  world.bounds = bounds;
};

/** Rebuild pairwise affinities after agents are added or removed (indices must match `world.ducks`). */
export const rebuildWorldAffinities = (world: World): void => {
  const ducks = world.ducks;
  const rand = () => nextRandom(world);
  world.affinities = ducks.map((duck, rowIndex) =>
    ducks.map((_, columnIndex) => {
      if (rowIndex === columnIndex) {
        return 0;
      }
      const other = ducks[columnIndex];
      if (!other) {
        return 0;
      }
      if (duck.role === "duckling" && duck.mamaId === other.id) {
        return 1;
      }
      return randomRange(rand, 0.12, 0.94);
    }),
  );
};

let orbSpawnSerial = 0;

/**
 * Spawns a floater near a parent (e.g. after grazing). Caller may tweak `agent` for orb modes.
 * Returns null if at `maxPopulation` cap.
 */
export const trySpawnOrbFloater = (world: World, parent: Duck, maxPopulation: number): Duck | null => {
  if (world.ducks.length >= maxPopulation) {
    return null;
  }
  orbSpawnSerial += 1;
  const id = `orb-spawn-${orbSpawnSerial}`;
  const rand = () => nextRandom(world);
  const raw = randomVecAround(rand, parent.position, 30);
  const margin = GLOBAL_KNOBS.wallMargin + Math.max(8, parent.knobs.radius);
  const position: Vec2 = {
    x: clamp(raw.x, margin, world.bounds.width - margin),
    y: clamp(raw.y, margin, world.bounds.height - margin),
  };
  const duck = makeDuck(rand, id, `Bloom ${orbSpawnSerial}`, "floater", position, null, null);
  world.ducks.push(duck);
  rebuildWorldAffinities(world);
  return duck;
};

/**
 * Removes all agents whose center lies within `radius` of `point`, leaving at least `minRemain`.
 * Cleans crumbs, mama duckling lists, and affinities. Returns how many were removed.
 */
export const removeDucksNearPoint = (world: World, point: Vec2, radius: number, minRemain = 1): number => {
  const r2 = radius * radius;
  const hits = world.ducks
    .map((d) => {
      const dx = d.position.x - point.x;
      const dy = d.position.y - point.y;
      return { d, dist2: dx * dx + dy * dy };
    })
    .filter((x) => x.dist2 <= r2)
    .sort((a, b) => a.dist2 - b.dist2);

  const maxKill = Math.max(0, world.ducks.length - minRemain);
  const killIds = new Set<string>();
  for (let i = 0; i < hits.length && killIds.size < maxKill; i += 1) {
    killIds.add(hits[i].d.id);
  }

  world.ducks = world.ducks.filter((d) => !killIds.has(d.id));

  for (const d of world.ducks) {
    d.assignedDucklings = d.assignedDucklings.filter((kidId) =>
      world.ducks.some((x) => x.id === kidId),
    );
  }

  world.recentGrazeCrumbs = world.recentGrazeCrumbs.filter((c) =>
    world.ducks.some((d) => d.id === c.ownerId),
  );

  rebuildWorldAffinities(world);
  return killIds.size;
};

import { GLOBAL_KNOBS, ROLE_KNOBS } from "../knobs";
import type { Bounds, Duck, DuckRole, MouseState, Vec2, World } from "./types";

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

const createMouseState = (bounds: Bounds): MouseState => {
  return {
    inside: false,
    position: { x: bounds.width * 0.5, y: bounds.height * 0.5 },
    velocity: { x: 0, y: 0 },
    smoothBias: { x: 0, y: 0 },
    stillness: 1,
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
    facing: rand() * TAU,
    heading: rand() * TAU,
    animation: "walk",
    mode: "normal",
    colorSeed: rand(),
    pauseTimer: 0,
    grazeTimer: 0,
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
    knobs: { ...ROLE_KNOBS[role] },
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
  const center = { x: bounds.width * 0.5, y: bounds.height * 0.55 };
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
  world.bounds = bounds;
};

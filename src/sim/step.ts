import { GLOBAL_KNOBS, ROLE_WEIGHT } from "../knobs";
import type { Bounds, Duck, Vec2, World } from "./types";
import { nextRandom, randomWorldRange } from "./world";

const TAU = Math.PI * 2;

const zero = (): Vec2 => ({ x: 0, y: 0 });

const add = (a: Vec2, b: Vec2): Vec2 => ({ x: a.x + b.x, y: a.y + b.y });
const sub = (a: Vec2, b: Vec2): Vec2 => ({ x: a.x - b.x, y: a.y - b.y });
const scale = (vector: Vec2, amount: number): Vec2 => ({
  x: vector.x * amount,
  y: vector.y * amount,
});
const dot = (a: Vec2, b: Vec2) => a.x * b.x + a.y * b.y;
const length = (vector: Vec2) => Math.hypot(vector.x, vector.y);
const distance = (a: Vec2, b: Vec2) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Forward cone + distance: used for flock detail and mimicry (touch overlap stays physical). */
const duckCanSeePoint = (duck: Duck, point: Vec2): boolean => {
  const to = sub(point, duck.position);
  const dist = length(to);
  if (dist <= 1e-4) {
    return true;
  }
  if (dist > GLOBAL_KNOBS.duckVisionMaxDistance) {
    return false;
  }
  const inv = 1 / dist;
  const fx = Math.cos(duck.facing);
  const fy = Math.sin(duck.facing);
  const cosAng = (fx * to.x + fy * to.y) * inv;
  const lim = Math.cos((GLOBAL_KNOBS.duckVisionHalfAngleDeg * Math.PI) / 180);
  return cosAng >= lim;
};

const decayAndSplatVisitField = (world: World, dt: number) => {
  const vf = world.visitField;
  const { w, h, cells } = vf;
  const decay = Math.exp(-GLOBAL_KNOBS.visitFieldDecayPerSecond * dt);
  for (let i = 0; i < cells.length; i += 1) {
    cells[i] *= decay;
  }

  const splat = GLOBAL_KNOBS.visitSplatPerDuckPerSecond * dt;
  const bw = world.bounds.width;
  const bh = world.bounds.height;

  for (const duck of world.ducks) {
    const fx = (duck.position.x / bw) * w - 0.5;
    const fy = (duck.position.y / bh) * h - 0.5;
    const ix = Math.floor(fx);
    const iy = Math.floor(fy);
    const stamps: [number, number, number][] = [
      [ix, iy, 0.52],
      [ix + 1, iy, 0.16],
      [ix - 1, iy, 0.16],
      [ix, iy + 1, 0.08],
      [ix, iy - 1, 0.08],
    ];
    for (const [cx, cy, a] of stamps) {
      if (cx >= 0 && cx < w && cy >= 0 && cy < h) {
        cells[cy * w + cx] += splat * a;
      }
    }
  }
};

/** Unit vector toward lower recent occupancy (negative density gradient). */
const noveltyExploreDirection = (world: World, position: Vec2): Vec2 => {
  const vf = world.visitField;
  const { w, h, cells } = vf;
  const bw = world.bounds.width;
  const bh = world.bounds.height;
  const gxi = clamp(Math.round((position.x / bw) * (w - 1)), 1, w - 2);
  const gyi = clamp(Math.round((position.y / bh) * (h - 1)), 1, h - 2);
  const gx = cells[gyi * w + gxi + 1] - cells[gyi * w + gxi - 1];
  const gy = cells[(gyi + 1) * w + gxi] - cells[(gyi - 1) * w + gxi];
  const v = { x: -gx, y: -gy };
  const mag = length(v);
  if (mag < 1e-6) {
    return zero();
  }
  return scale(v, 1 / mag);
};

const visitDensityAt = (world: World, position: Vec2): number => {
  const vf = world.visitField;
  const bw = world.bounds.width;
  const bh = world.bounds.height;
  const gx = (position.x / bw) * (vf.w - 1);
  const gy = (position.y / bh) * (vf.h - 1);
  const ix = clamp(Math.floor(gx), 0, vf.w - 2);
  const iy = clamp(Math.floor(gy), 0, vf.h - 2);
  const tx = gx - ix;
  const ty = gy - iy;
  const cells = vf.cells;
  const sample = (i: number, j: number) => cells[j * vf.w + i];
  const v0 = sample(ix, iy) * (1 - tx) + sample(ix + 1, iy) * tx;
  const v1 = sample(ix, iy + 1) * (1 - tx) + sample(ix + 1, iy + 1) * tx;
  return v0 * (1 - ty) + v1 * ty;
};

type VisiblePatchScan = {
  foragePeak: number;
  towardRichPatch: Vec2;
  towardFreshPatch: Vec2;
  forageContrast: number;
};

const VISION_PROBE_DEG = [-15, -10, -5, 0, 5, 10, 15];
const VISION_PROBE_FRAC = [0.28, 0.48, 0.66, 0.9];

const scanVisibleEnvironment = (world: World, duck: Duck): VisiblePatchScan => {
  const maxD = GLOBAL_KNOBS.duckVisionMaxDistance;
  const margin = GLOBAL_KNOBS.wallMargin + 6;
  let foragePeak = -1;
  let forageMin = 1e9;
  let bestRich = duck.position;
  let visitMin = 1e9;
  let bestFresh = duck.position;

  for (const deg of VISION_PROBE_DEG) {
    const ang = duck.facing + (deg * Math.PI) / 180;
    const dx = Math.cos(ang);
    const dy = Math.sin(ang);
    for (const frac of VISION_PROBE_FRAC) {
      const dist = maxD * frac;
      const pos = {
        x: clamp(duck.position.x + dx * dist, margin, world.bounds.width - margin),
        y: clamp(duck.position.y + dy * dist, margin, world.bounds.height - margin),
      };
      const eff = effectiveForageAt(world, pos);
      const perceived = eff * (1 - GLOBAL_KNOBS.duckVisionFarBlur * frac * frac);
      forageMin = Math.min(forageMin, perceived);
      if (perceived > foragePeak) {
        foragePeak = perceived;
        bestRich = pos;
      }
      const occ = visitDensityAt(world, pos);
      if (occ < visitMin) {
        visitMin = occ;
        bestFresh = pos;
      }
    }
  }

  const toRich = sub(bestRich, duck.position);
  const toFresh = sub(bestFresh, duck.position);
  const richLen = length(toRich);
  const freshLen = length(toFresh);
  const towardRichPatch =
    richLen < 1e-3 ? zero() : scale(toRich, 1 / richLen);
  const towardFreshPatch =
    freshLen < 1e-3 ? zero() : scale(toFresh, 1 / freshLen);
  return {
    foragePeak,
    towardRichPatch,
    towardFreshPatch,
    forageContrast: foragePeak >= 0 ? foragePeak - forageMin : 0,
  };
};

const effectiveForageAtCell = (world: World, ix: number, iy: number): number => {
  const ff = world.forageField;
  if (ix < 0 || iy < 0 || ix >= ff.w || iy >= ff.h) {
    return 0.12;
  }
  const idx = iy * ff.w + ix;
  const base = ff.baseQuality[idx];
  const dep = ff.depletion[idx];
  return base * (1 - GLOBAL_KNOBS.forageDepletionYieldMul * dep);
};

const effectiveForageAt = (world: World, position: Vec2): number => {
  const ff = world.forageField;
  const bw = world.bounds.width;
  const bh = world.bounds.height;
  const gx = (position.x / bw) * (ff.w - 1);
  const gy = (position.y / bh) * (ff.h - 1);
  const ix = clamp(Math.floor(gx), 0, ff.w - 2);
  const iy = clamp(Math.floor(gy), 0, ff.h - 2);
  const tx = gx - ix;
  const ty = gy - iy;
  const e = (i: number, j: number) => effectiveForageAtCell(world, i, j);
  const v0 = e(ix, iy) * (1 - tx) + e(ix + 1, iy) * tx;
  const v1 = e(ix, iy + 1) * (1 - tx) + e(ix + 1, iy + 1) * tx;
  return v0 * (1 - ty) + v1 * ty;
};

const grazeCommitMultiplier = (world: World, duck: Duck, scan: VisiblePatchScan): number => {
  const eff = effectiveForageAt(world, duck.position);
  const ratio = eff / Math.max(0.055, scan.foragePeak);
  const shaped = Math.pow(clamp(ratio, 0, 1), GLOBAL_KNOBS.grazeCommitCurvePower);
  const lo = GLOBAL_KNOBS.grazeCommitMinMul;
  const hi = GLOBAL_KNOBS.grazeCommitMaxMul;
  return lo + shaped * (hi - lo);
};

const recoverAndSplatForageField = (world: World, dt: number) => {
  const ff = world.forageField;
  const { w, h, depletion } = ff;
  const recover = Math.exp(-GLOBAL_KNOBS.forageDepletionRecoverPerSecond * dt);
  for (let i = 0; i < depletion.length; i += 1) {
    depletion[i] *= recover;
  }

  const bw = world.bounds.width;
  const bh = world.bounds.height;

  for (const duck of world.ducks) {
    const eating =
      (duck.mode === "grazing" && duck.grazeTimer > 0) ||
      (duck.mode === "paused" && duck.pauseTimer > 0);
    if (!eating) {
      continue;
    }
    const rate =
      duck.mode === "paused"
        ? GLOBAL_KNOBS.forageDepletionSplatPaused
        : GLOBAL_KNOBS.forageDepletionSplatGrazing;
    const splat = rate * dt;
    const fx = (duck.position.x / bw) * w - 0.5;
    const fy = (duck.position.y / bh) * h - 0.5;
    const ix = Math.floor(fx);
    const iy = Math.floor(fy);
    const stamps: [number, number, number][] = [
      [ix, iy, 0.52],
      [ix + 1, iy, 0.16],
      [ix - 1, iy, 0.16],
      [ix, iy + 1, 0.08],
      [ix, iy - 1, 0.08],
    ];
    for (const [cx, cy, a] of stamps) {
      if (cx >= 0 && cx < w && cy >= 0 && cy < h) {
        const idx = cy * w + cx;
        depletion[idx] = Math.min(1, depletion[idx] + splat * a);
      }
    }
  }
};

/** Kept in sync with `stepWorld` clamp; main loop should use the same bounds so wall-clock and sim time stay aligned. */
export const STEP_DT_MIN_SECONDS = 1 / 240;
export const STEP_DT_MAX_SECONDS = 1 / 24;

const normalize = (vector: Vec2): Vec2 => {
  const magnitude = length(vector);
  if (magnitude < 1e-5) {
    return zero();
  }

  return scale(vector, 1 / magnitude);
};

const angleToVector = (angle: number): Vec2 => ({
  x: Math.cos(angle),
  y: Math.sin(angle),
});

const clampPoint = (bounds: Bounds, point: Vec2, margin: number): Vec2 => ({
  x: clamp(point.x, margin, bounds.width - margin),
  y: clamp(point.y, margin, bounds.height - margin),
});

const lerp = (from: number, to: number, amount: number) => from + (to - from) * amount;

const lerpVec = (from: Vec2, to: Vec2, amount: number): Vec2 => ({
  x: lerp(from.x, to.x, amount),
  y: lerp(from.y, to.y, amount),
});

const angleDelta = (current: number, target: number) => {
  let delta = (target - current + Math.PI) % TAU;
  if (delta < 0) {
    delta += TAU;
  }
  return delta - Math.PI;
};

const weightedCentroid = (ducks: Duck[]): Vec2 => {
  let totalWeight = 0;
  const centroid = zero();

  ducks.forEach((duck) => {
    const weight = ROLE_WEIGHT[duck.role];
    centroid.x += duck.position.x * weight;
    centroid.y += duck.position.y * weight;
    totalWeight += weight;
  });

  if (totalWeight === 0) {
    return centroid;
  }

  centroid.x /= totalWeight;
  centroid.y /= totalWeight;
  return centroid;
};

const meanVelocity = (ducks: Duck[]): Vec2 => {
  const total = zero();

  ducks.forEach((duck) => {
    total.x += duck.velocity.x;
    total.y += duck.velocity.y;
  });

  if (ducks.length === 0) {
    return total;
  }

  total.x /= ducks.length;
  total.y /= ducks.length;
  return total;
};

const wallForce = (bounds: Bounds, position: Vec2): Vec2 => {
  const force = zero();
  const left = position.x - GLOBAL_KNOBS.wallMargin;
  const right = bounds.width - GLOBAL_KNOBS.wallMargin - position.x;
  const top = position.y - GLOBAL_KNOBS.wallMargin;
  const bottom = bounds.height - GLOBAL_KNOBS.wallMargin - position.y;

  if (left < GLOBAL_KNOBS.wallRepelDistance) {
    force.x += ((GLOBAL_KNOBS.wallRepelDistance - left) / GLOBAL_KNOBS.wallRepelDistance) * GLOBAL_KNOBS.wallRepelWeight;
  }
  if (right < GLOBAL_KNOBS.wallRepelDistance) {
    force.x -= ((GLOBAL_KNOBS.wallRepelDistance - right) / GLOBAL_KNOBS.wallRepelDistance) * GLOBAL_KNOBS.wallRepelWeight;
  }
  if (top < GLOBAL_KNOBS.wallRepelDistance) {
    force.y += ((GLOBAL_KNOBS.wallRepelDistance - top) / GLOBAL_KNOBS.wallRepelDistance) * GLOBAL_KNOBS.wallRepelWeight;
  }
  if (bottom < GLOBAL_KNOBS.wallRepelDistance) {
    force.y -= ((GLOBAL_KNOBS.wallRepelDistance - bottom) / GLOBAL_KNOBS.wallRepelDistance) * GLOBAL_KNOBS.wallRepelWeight;
  }

  return force;
};

const computeMouseBias = (world: World, centroid: Vec2, dt: number) => {
  const { mouse } = world;
  const rawSpeed = length(mouse.velocity);
  const cursorVector = sub(mouse.position, centroid);
  const cursorDistance = length(cursorVector);
  const cursorPull = normalize(cursorVector);
  const velocityPull = normalize(mouse.velocity);
  const stillRatio = clamp(rawSpeed / GLOBAL_KNOBS.cursorStillSpeed, 0, 1);
  mouse.stillness = 1 - stillRatio;

  const visibleInfluence =
    mouse.inside && cursorDistance > 1
      ? clamp(1 - cursorDistance / Math.max(GLOBAL_KNOBS.cursorInfluenceDistance, 1), 0.15, 1)
      : 0;

  const desired =
    visibleInfluence > 0
      ? add(
          scale(cursorPull, GLOBAL_KNOBS.cursorPullWeight * visibleInfluence),
          scale(velocityPull, GLOBAL_KNOBS.cursorVelocityWeight * visibleInfluence * stillRatio),
        )
      : zero();

  const factor = 1 - Math.exp(-dt / GLOBAL_KNOBS.cursorBiasTauSeconds);
  mouse.smoothBias = lerpVec(mouse.smoothBias, desired, factor);
};

const pickLeader = (ducks: Duck[], preference: Duck["leaderPreference"]) => {
  return ducks.find((duck) => duck.id === preference) ?? ducks[0];
};

const isMamaChildPair = (a: Duck, b: Duck): boolean =>
  (a.role === "mama" && b.role === "duckling" && b.mamaId === a.id) ||
  (b.role === "mama" && a.role === "duckling" && a.mamaId === b.id);

const makeWaypointChain = (world: World, from: Vec2, to: Vec2) => {
  const waypointCount = Math.round(
    randomWorldRange(world, GLOBAL_KNOBS.catchupWaypointMin, GLOBAL_KNOBS.catchupWaypointMax),
  );
  const direction = normalize(sub(to, from));
  const sideways = { x: -direction.y, y: direction.x };
  const waypoints: Vec2[] = [];

  for (let index = 1; index <= waypointCount; index += 1) {
    const t = index / (waypointCount + 1);
    const jitter = randomWorldRange(world, -GLOBAL_KNOBS.catchupWaypointJitter, GLOBAL_KNOBS.catchupWaypointJitter);
    const waypoint = add(
      lerpVec(from, to, t),
      scale(sideways, jitter * (index % 2 === 0 ? 0.65 : 1)),
    );
    waypoints.push(clampPoint(world.bounds, waypoint, GLOBAL_KNOBS.wallMargin));
  }

  waypoints.push(clampPoint(world.bounds, to, GLOBAL_KNOBS.wallMargin));
  return waypoints;
};

const beginLaggard = (world: World, duck: Duck, centroid: Vec2) => {
  duck.mode = "laggard";
  duck.pauseTimer = 0;
  duck.grazeTimer = 0;
  duck.laggard.active = true;
  duck.laggard.staleCentroid = { ...centroid };
  duck.laggard.distractionDir = angleToVector(randomWorldRange(world, 0, TAU));
  duck.laggard.distractionTimer = randomWorldRange(
    world,
    GLOBAL_KNOBS.laggardDistractionMin,
    GLOBAL_KNOBS.laggardDistractionMax,
  );
  duck.laggard.wakeTimer = randomWorldRange(world, GLOBAL_KNOBS.laggardWakeMin, GLOBAL_KNOBS.laggardWakeMax);
  duck.laggard.recomputeTimer = GLOBAL_KNOBS.laggardRecomputeSeconds;
  duck.laggard.waypoints = [];
};

const wakeLaggard = (world: World, duck: Duck, target: Vec2, panic: boolean) => {
  duck.laggard.active = false;
  duck.pauseTimer = 0;
  duck.grazeTimer = 0;
  duck.mode = panic ? "panic" : "catchup";
  duck.laggard.waypoints = makeWaypointChain(world, duck.position, target);
  duck.laggard.recomputeTimer = GLOBAL_KNOBS.laggardRecomputeSeconds;
};

const updatePauseState = (
  world: World,
  duck: Duck,
  neighborStates: Duck[],
  dt: number,
  selfIndex: number,
  indexById: Map<string, number>,
  visibleScan: VisiblePatchScan,
) => {
  duck.mimicryCooldown -= dt;

  if (duck.pauseTimer > 0) {
    duck.pauseTimer = Math.max(0, duck.pauseTimer - dt);
    if (duck.pauseTimer === 0 && duck.mode === "paused") {
      duck.mode = "normal";
    }
  }

  if (duck.grazeTimer > 0) {
    duck.grazeTimer = Math.max(0, duck.grazeTimer - dt);
    if (duck.grazeTimer === 0 && duck.mode === "grazing") {
      duck.mode = "normal";
    }
  }

  if (duck.mode === "panic" || duck.mode === "catchup" || duck.mode === "laggard") {
    return;
  }

  const idleReady = duck.pauseTimer <= 0 && duck.grazeTimer <= 0;

  if (idleReady && nextRandom(world) < duck.knobs.pauseRate * dt) {
    duck.pauseTimer = randomWorldRange(world, duck.knobs.pauseDurationMin, duck.knobs.pauseDurationMax);
    duck.mode = "paused";
  } else if (
    idleReady &&
    nextRandom(world) < duck.knobs.grazeRate * dt * grazeCommitMultiplier(world, duck, visibleScan)
  ) {
    const duration = randomWorldRange(world, duck.knobs.grazeDurationMin, duck.knobs.grazeDurationMax);
    if (nextRandom(world) < duck.knobs.grazeFullPauseChance) {
      duck.pauseTimer = duration;
      duck.mode = "paused";
    } else {
      duck.grazeTimer = duration;
      duck.mode = "grazing";
      duck.wanderAngle += randomWorldRange(world, -Math.PI * 0.72, Math.PI * 0.72);
    }
  }

  if (duck.mimicryCooldown > 0) {
    return;
  }

  let bestNeighborIsPaused = false;
  let bestAffinity = 0;

  neighborStates.forEach((neighbor) => {
    const neighborIndex = indexById.get(neighbor.id);
    if (neighborIndex === undefined) {
      return;
    }
    const affinity = world.affinities[selfIndex]?.[neighborIndex] ?? 0;
    if (
      affinity > bestAffinity &&
      distance(duck.position, neighbor.position) < GLOBAL_KNOBS.mimicryRadius * duck.agent.perceptionScale &&
      duckCanSeePoint(duck, neighbor.position)
    ) {
      bestAffinity = affinity;
      bestNeighborIsPaused = neighbor.pauseTimer > 0 || neighbor.mode === "grazing";
    }
  });

  duck.mimicryCooldown = randomWorldRange(world, 0.4, 1.1);
  if (bestAffinity < duck.agent.mimicryAffinityGate) {
    return;
  }

  const chance = duck.knobs.mimicryRate * bestAffinity * dt * 8;
  if (nextRandom(world) >= chance) {
    return;
  }

  if (bestNeighborIsPaused) {
    duck.grazeTimer = 0;
    duck.pauseTimer = Math.max(duck.pauseTimer, randomWorldRange(world, 0.12, 0.36));
    duck.mode = "paused";
    return;
  }

  if (duck.pauseTimer > 0) {
    duck.pauseTimer = 0;
    duck.mode = "normal";
  }
};

const chooseCatchupTarget = (duck: Duck, ducks: Duck[], centroid: Vec2): Vec2 => {
  if (duck.role === "duckling" && duck.mamaId) {
    return ducks.find((candidate) => candidate.id === duck.mamaId)?.position ?? centroid;
  }

  return centroid;
};

export const stepWorld = (world: World, dt: number) => {
  const stepDt = clamp(dt, STEP_DT_MIN_SECONDS, STEP_DT_MAX_SECONDS);
  world.time += stepDt;

  const crumbTtl = GLOBAL_KNOBS.grazeCrumbMemorySeconds;
  world.recentGrazeCrumbs = world.recentGrazeCrumbs.filter((c) => world.time - c.time < crumbTtl);
  const maxCrumbs = GLOBAL_KNOBS.grazeCrumbMaxEntries;
  if (world.recentGrazeCrumbs.length > maxCrumbs) {
    world.recentGrazeCrumbs.sort((a, b) => a.time - b.time);
    world.recentGrazeCrumbs.splice(0, world.recentGrazeCrumbs.length - maxCrumbs);
  }

  decayAndSplatVisitField(world, stepDt);
  recoverAndSplatForageField(world, stepDt);

  const ducks = world.ducks;
  const indexById = new Map<string, number>();
  ducks.forEach((d, i) => indexById.set(d.id, i));

  const centroid = weightedCentroid(ducks);
  const flockVelocity = meanVelocity(ducks);
  const normalizedFlockVelocity = normalize(flockVelocity);
  const leaders = ducks.filter((duck) => duck.role === "leader");
  const mamas = ducks.filter((duck) => duck.role === "mama");

  computeMouseBias(world, centroid, stepDt);

  ducks.forEach((duck, selfIndex) => {
    const neighbors = ducks.filter((candidate) => candidate.id !== duck.id);
    const envScan = scanVisibleEnvironment(world, duck);
    updatePauseState(world, duck, neighbors, stepDt, selfIndex, indexById, envScan);

    if (
      duck.role !== "leader" &&
      !duck.laggard.active &&
      duck.mode !== "catchup" &&
      duck.mode !== "panic" &&
      nextRandom(world) <
        GLOBAL_KNOBS.laggardChancePerSecond *
          stepDt *
          (1.25 - duck.knobs.laggardResistance) *
          duck.agent.laggardImpulse
    ) {
      beginLaggard(world, duck, centroid);
    }

    let separation = zero();
    let alignment = zero();
    let cohesion = zero();
    let neighborCount = 0;
    let alignmentCount = 0;
    let closeNeighborCount = 0;

    neighbors.forEach((neighbor) => {
      const offset = sub(duck.position, neighbor.position);
      const gap = length(offset);
      const inSight = duckCanSeePoint(duck, neighbor.position);

      const radiiSum = duck.knobs.radius + neighbor.knobs.radius;
      const familyPair = isMamaChildPair(duck, neighbor);

      if (gap < radiiSum && gap > 0.001) {
        const penetration = 1 - gap / radiiSum;
        const familyScale = familyPair ? GLOBAL_KNOBS.mamaChildOverlapSeparationScale : 1;
        const mag =
          penetration * penetration * GLOBAL_KNOBS.overlapSeparationGain * familyScale;
        separation = add(separation, scale(normalize(offset), mag));
        closeNeighborCount += 1;
      } else if (inSight) {
        const outer =
          radiiSum *
          (familyPair
            ? GLOBAL_KNOBS.mamaChildPersonalSpaceOuterMultiplier
            : GLOBAL_KNOBS.personalSpaceOuterMultiplier);
        if (gap < outer && gap >= radiiSum) {
          const span = outer - radiiSum;
          const inward = outer - gap;
          const t = clamp(inward / span, 0, 1);
          const familySoft = familyPair ? GLOBAL_KNOBS.mamaChildPersonalSeparationScale : 1;
          const mag = t * t * GLOBAL_KNOBS.personalSeparationGain * familySoft;
          separation = add(separation, scale(normalize(offset), mag));
          closeNeighborCount += 1;
        }
      }

      const alignR = GLOBAL_KNOBS.alignmentRadius * duck.agent.perceptionScale;
      const cohR = GLOBAL_KNOBS.cohesionRadius * duck.agent.perceptionScale;

      if (inSight && gap < alignR) {
        alignment = add(alignment, neighbor.velocity);
        alignmentCount += 1;
      }

      if (inSight && gap < cohR) {
        const affinityIndex = indexById.get(neighbor.id);
        if (affinityIndex !== undefined) {
          const affinity = world.affinities[selfIndex]?.[affinityIndex] ?? 0.4;
          cohesion = add(cohesion, scale(sub(neighbor.position, duck.position), affinity));
          neighborCount += 1;
        }
      }
    });

    if (closeNeighborCount > 0) {
      separation = scale(separation, 1 / closeNeighborCount);
    }
    if (alignmentCount > 0) {
      alignment = scale(alignment, 1 / alignmentCount);
      alignment = normalize(alignment);
    }
    if (neighborCount > 0) {
      cohesion = scale(cohesion, 1 / neighborCount);
      cohesion = normalize(cohesion);
    }

    const cohesionToCentroid = normalize(sub(centroid, duck.position));
    const preferredLeader = pickLeader(leaders, duck.leaderPreference);
    let leaderDrift = zero();
    let leaderDriftScale = GLOBAL_KNOBS.leaderSplitWeight;
    if (
      duck.role !== "leader" &&
      preferredLeader &&
      duckCanSeePoint(duck, preferredLeader.position)
    ) {
      leaderDrift = normalize(sub(preferredLeader.position, duck.position));
      const leaderSpeed = length(preferredLeader.velocity);
      if (preferredLeader.mode === "paused" || preferredLeader.mode === "grazing") {
        leaderDriftScale *= preferredLeader.mode === "paused" ? 0.22 : 0.34;
      } else if (leaderSpeed < preferredLeader.knobs.maxSpeed * 0.2) {
        leaderDriftScale *= 0.48;
      }
      leaderDriftScale *= duck.agent.leaderPullSelf;
    }

    const wall = wallForce(world.bounds, duck.position);
    const visionInvestigate =
      envScan.forageContrast < GLOBAL_KNOBS.duckInvestigateFlatForage;
    const grazingWander =
      (duck.mode === "grazing" ? 1.52 : 1) *
      (visionInvestigate ? GLOBAL_KNOBS.duckInvestigateWanderMul : 1);
    duck.wanderAngle +=
      randomWorldRange(world, -2.72, 2.72) *
      duck.knobs.sidewaysNoise *
      duck.agent.wanderChaos *
      grazingWander *
      stepDt;
    const wanderMag = duck.knobs.sidewaysNoise * grazingWander;
    const wanderPrimary = scale(angleToVector(duck.wanderAngle + Math.PI * 0.5), wanderMag);
    const aux = GLOBAL_KNOBS.wanderDirectNoiseMix * wanderMag;
    const wander = add(wanderPrimary, {
      x:
        randomWorldRange(world, -1, 1) *
        aux *
        GLOBAL_KNOBS.wanderHorizontalSkew,
      y: randomWorldRange(world, -1, 1) * aux * GLOBAL_KNOBS.wanderVerticalSkew,
    });

    let familyForce = zero();
    let desiredSpeed = duck.knobs.maxSpeed;
    let alertness = 0;

    if (duck.role === "mama") {
      const ducklings = ducks.filter((candidate) => candidate.mamaId === duck.id);
      const furthestKidGap = ducklings.reduce((maxGap, duckling) => {
        return Math.max(maxGap, distance(duck.position, duckling.position));
      }, 0);

      if (furthestKidGap > GLOBAL_KNOBS.mamaSlowGap) {
        desiredSpeed *= 0.66;
        alertness = 0.65;
      }

      ducklings.forEach((duckling) => {
        const toKid = sub(duckling.position, duck.position);
        const gap = length(toKid);
        if (gap > 1) {
          familyForce = add(
            familyForce,
            scale(normalize(toKid), Math.min(1.15, gap / GLOBAL_KNOBS.familyProtectRadius)),
          );
        }
      });

      const nearbyForeignKids = ducks.filter(
        (candidate) =>
          candidate.role === "duckling" &&
          candidate.mamaId !== duck.id &&
          distance(candidate.position, duck.position) < GLOBAL_KNOBS.familyProtectRadius,
      );
      nearbyForeignKids.forEach((duckling) => {
        familyForce = add(
          familyForce,
          scale(normalize(sub(duckling.position, duck.position)), GLOBAL_KNOBS.mamaGlobalKidResponse),
        );
      });
    }

    if (duck.role === "duckling" && duck.mamaId) {
      const mama = mamas.find((candidate) => candidate.id === duck.mamaId);
      if (mama) {
        const toMama = sub(mama.position, duck.position);
        const mamaGap = length(toMama);
        const mamaSpeed = length(mama.velocity);
        familyForce = add(familyForce, scale(normalize(toMama), 1.3));

        if (
          mamaGap > GLOBAL_KNOBS.kidSprintGap * duck.agent.kidSprintBias &&
          mamaSpeed < mama.knobs.maxSpeed * 0.8
        ) {
          desiredSpeed = duck.knobs.sprintSpeed;
          alertness = 1;
          duck.pauseTimer = 0;
          duck.grazeTimer = 0;
          duck.mode = duck.mode === "laggard" ? "panic" : "catchup";
        }
      }
    }

    const pb = duck.agent.panicDistanceBias;
    const shouldWake =
      duck.laggard.active &&
      (duck.laggard.wakeTimer <= 0 ||
        distance(duck.position, centroid) > GLOBAL_KNOBS.panicCentroidDistance * pb ||
        leaders.some((leader) => distance(duck.position, leader.position) > GLOBAL_KNOBS.panicLeaderDistance * pb) ||
        (duck.mamaId !== null &&
          mamas.some(
            (mama) => mama.id === duck.mamaId && distance(duck.position, mama.position) > GLOBAL_KNOBS.panicMamaDistance * pb,
          )));

    if (duck.laggard.active) {
      duck.laggard.distractionTimer -= stepDt;
      duck.laggard.wakeTimer -= stepDt;
      duck.laggard.recomputeTimer -= stepDt;

      if (duck.laggard.distractionTimer <= 0) {
        duck.laggard.distractionDir = angleToVector(randomWorldRange(world, 0, TAU));
        duck.laggard.distractionTimer = randomWorldRange(
          world,
          GLOBAL_KNOBS.laggardDistractionMin,
          GLOBAL_KNOBS.laggardDistractionMax,
        );
      }

      if (shouldWake) {
        const catchupTarget = chooseCatchupTarget(duck, ducks, centroid);
        const panic =
          distance(duck.position, catchupTarget) > GLOBAL_KNOBS.panicCentroidDistance * duck.agent.panicDistanceBias;
        wakeLaggard(world, duck, catchupTarget, panic);
      }
    }

    if (duck.mode === "catchup" || duck.mode === "panic") {
      duck.laggard.recomputeTimer -= stepDt;
      if (duck.laggard.recomputeTimer <= 0) {
        duck.laggard.recomputeTimer = GLOBAL_KNOBS.laggardRecomputeSeconds;
        duck.laggard.waypoints = makeWaypointChain(world, duck.position, chooseCatchupTarget(duck, ducks, centroid));
      }

      const nextWaypoint = duck.laggard.waypoints[0];
      if (nextWaypoint) {
        const toWaypoint = sub(nextWaypoint, duck.position);
        if (length(toWaypoint) < duck.knobs.radius + 8) {
          duck.laggard.waypoints.shift();
        } else {
          familyForce = add(familyForce, scale(normalize(toWaypoint), duck.mode === "panic" ? 2.3 : 1.55));
          desiredSpeed =
            duck.mode === "panic"
              ? duck.knobs.sprintSpeed
              : duck.knobs.sprintSpeed * GLOBAL_KNOBS.catchupSpeedBoost;
          alertness = 1;
        }
      } else if (duck.mode === "catchup") {
        duck.mode =
          duck.pauseTimer > 0 ? "paused" : duck.grazeTimer > 0 ? "grazing" : "normal";
      } else {
        duck.mode = "normal";
      }
    }

    const flipR = Math.max(
      GLOBAL_KNOBS.flockNoveltyFlipMin,
      Math.min(world.bounds.width, world.bounds.height) * GLOBAL_KNOBS.flockNoveltyFlipRelative,
    );
    const distCent = distance(duck.position, centroid);
    const nearFlockBlend = clamp(1 - distCent / Math.max(1e-3, flipR), 0, 1);
    const farFlockBlend = clamp(
      (distCent - flipR * 0.36) / Math.max(1e-3, flipR * 0.64),
      0,
      1,
    );
    const centroidPullScale =
      duck.knobs.cohesionWeight *
      GLOBAL_KNOBS.centroidPullMultiplier *
      duck.agent.centroidPullSelf *
      (1 + GLOBAL_KNOBS.flockReturnBoost * farFlockBlend);

    let force = zero();
    force = add(force, scale(separation, duck.knobs.separationWeight));
    force = add(force, scale(cohesionToCentroid, centroidPullScale));
    force = add(
      force,
      scale(cohesion, duck.knobs.cohesionWeight * GLOBAL_KNOBS.localCohesionMultiplier),
    );
    force = add(force, scale(alignment, duck.knobs.alignmentWeight));
    force = add(
      force,
      scale(
        normalizedFlockVelocity,
        GLOBAL_KNOBS.flockVelocityBlend * duck.agent.flockVelocitySelf,
      ),
    );
    force = add(force, scale(leaderDrift, leaderDriftScale));
    force = add(force, familyForce);
    force = add(force, wall);
    force = add(force, wander);

    const noveltyOk =
      duck.mode !== "panic" && duck.mode !== "catchup" && !duck.laggard.active;
    if (noveltyOk) {
      const roleMul =
        duck.role === "leader" ? 1.12 : duck.role === "duckling" ? 0.55 : 1;
      const nDir =
        length(envScan.towardFreshPatch) > 1e-5
          ? envScan.towardFreshPatch
          : noveltyExploreDirection(world, duck.position);
      const noveltyGrazeScale =
        duck.mode === "grazing" ? GLOBAL_KNOBS.noveltyWhileGrazingScale : 1;
      const exploreMag =
        GLOBAL_KNOBS.noveltyExploreWeight *
        nearFlockBlend *
        nearFlockBlend *
        roleMul *
        noveltyGrazeScale;
      force = add(force, scale(nDir, exploreMag));
    }

    const forageOk =
      duck.mode !== "panic" && duck.mode !== "catchup" && !duck.laggard.active;
    if (forageOk) {
      let ascentW = 0;
      if (duck.mode === "grazing") {
        ascentW = GLOBAL_KNOBS.forageAscentWeightGrazing;
      } else if (duck.mode === "normal" && duck.pauseTimer <= 0 && duck.grazeTimer <= 0) {
        ascentW = GLOBAL_KNOBS.forageAscentWeightRoaming;
      }
      if (ascentW > 0) {
        let fDir = envScan.towardRichPatch;
        if (visionInvestigate && length(fDir) > 1e-5) {
          const side = nextRandom(world) < 0.5 ? 1 : -1;
          const perp = { x: -Math.sin(duck.facing), y: Math.cos(duck.facing) };
          const b = GLOBAL_KNOBS.duckInvestigationSideBlend;
          fDir = normalize(add(scale(fDir, 1 - b), scale(perp, b * side)));
        } else if (length(fDir) < 1e-5) {
          fDir = angleToVector(duck.facing);
        }
        const roleForage = duck.role === "duckling" ? 0.78 : 1;
        force = add(
          force,
          scale(fDir, ascentW * roleForage * nearFlockBlend * nearFlockBlend),
        );
      }
    }

    const mouseFactor =
      duck.mode === "panic"
        ? 0.95
        : duck.mode === "laggard"
          ? 0.22
          : duck.mode === "grazing"
            ? duck.knobs.mouseResponse * 0.52
            : duck.knobs.mouseResponse;
    force = add(force, scale(world.mouse.smoothBias, mouseFactor));

    if (duck.laggard.active) {
      const staleForce = normalize(sub(duck.laggard.staleCentroid, duck.position));
      force = add(force, scale(staleForce, 0.28));
      force = add(force, scale(duck.laggard.distractionDir, 0.8));
      desiredSpeed *= 0.7;
    }

    if (duck.mode === "paused") {
      desiredSpeed *= 0.18;
      force = add(force, scale(normalize(force), 0.08));
    }

    if (duck.mode === "grazing") {
      desiredSpeed *= duck.knobs.grazeSpeedScale * 0.62;
      force = add(force, scale(normalize(force), 0.12));
    }

    if (duck.role === "leader") {
      const partner = leaders.find((candidate) => candidate.id !== duck.id);
      if (partner && duckCanSeePoint(duck, partner.position)) {
        force = add(force, scale(normalize(sub(partner.position, duck.position)), 0.4));
      }
      force = add(force, scale(world.mouse.smoothBias, 0.5));
    }

    const desiredVelocity = scale(normalize(force), desiredSpeed);
    const velocityDelta = sub(desiredVelocity, duck.velocity);
    const accelLimit =
      duck.knobs.accel *
      stepDt *
      (duck.mode === "panic" ? 1.5 : duck.mode === "grazing" ? 0.45 : 1);
    const deltaMagnitude = length(velocityDelta);
    const appliedDelta =
      deltaMagnitude > accelLimit && deltaMagnitude > 0
        ? scale(velocityDelta, accelLimit / deltaMagnitude)
        : velocityDelta;

    duck.velocity = add(duck.velocity, appliedDelta);
    const speed = length(duck.velocity);
    const speedLimit =
      desiredSpeed * (duck.mode === "paused" ? 0.35 : duck.mode === "grazing" ? 0.32 : 1);
    if (speed > speedLimit && speed > 0) {
      duck.velocity = scale(duck.velocity, speedLimit / speed);
    }

    duck.position = add(duck.position, scale(duck.velocity, stepDt));

    if (duck.mode === "grazing") {
      const settle = Math.exp(-stepDt * 3.6);
      duck.velocity = scale(duck.velocity, settle);
    }

    const bounded = clampPoint(world.bounds, duck.position, duck.knobs.radius + 3);
    if (bounded.x !== duck.position.x) {
      duck.position.x = bounded.x;
      duck.velocity.x *= -0.28;
    }
    if (bounded.y !== duck.position.y) {
      duck.position.y = bounded.y;
      duck.velocity.y *= -0.28;
    }

    const foraging =
      (duck.mode === "grazing" && duck.grazeTimer > 0) ||
      (duck.mode === "paused" && duck.pauseTimer > 0);
    if (
      foraging &&
      world.time - duck.lastGrazeCrumbTime >= GLOBAL_KNOBS.grazeCrumbSampleInterval
    ) {
      world.recentGrazeCrumbs.push({
        x: duck.position.x,
        y: duck.position.y,
        time: world.time,
        ownerId: duck.id,
      });
      duck.lastGrazeCrumbTime = world.time;
    }

    const newSpeed = length(duck.velocity);

    const displayBlend = 1 - Math.exp(-stepDt * 5.1);
    duck.displaySpeed += (newSpeed - duck.displaySpeed) * displayBlend;

    const forwardSpeed = Math.abs(
      duck.velocity.x * Math.cos(duck.facing) + duck.velocity.y * Math.sin(duck.facing),
    );
    duck.stridePhase +=
      duck.mode === "grazing"
        ? stepDt * 0.06
        : duck.mode === "catchup"
          ? Math.max(0, forwardSpeed) * stepDt * 0.152 + stepDt * 0.34
          : Math.max(0, forwardSpeed) * stepDt * 0.112 +
            (newSpeed < 9 ? stepDt * 0.42 : newSpeed < 22 ? stepDt * 0.12 : 0);
    duck.idleBreathPhase +=
      stepDt *
      (duck.mode === "grazing" ? 2.05 : newSpeed < 12 ? 1.85 : 0.62);

    const grazingSettled = duck.mode === "grazing" && newSpeed < 4.5;
    if (newSpeed > 1 && !grazingSettled) {
      const targetFacing = Math.atan2(duck.velocity.y, duck.velocity.x);
      const deltaFacing = angleDelta(duck.facing, targetFacing);
      const absDelta = Math.abs(deltaFacing);
      let turnRate = 5.2 + Math.min(8.5, newSpeed * 0.11);
      if (newSpeed < GLOBAL_KNOBS.turnSpeedThreshold && absDelta > 0.4) {
        turnRate *= 0.62;
      }
      if (duck.mode === "panic") {
        turnRate *= 1.35;
      }
      duck.facing += deltaFacing * Math.min(1, stepDt * turnRate);
      duck.heading = targetFacing;
      if (absDelta > 0.48 && newSpeed < GLOBAL_KNOBS.turnSpeedThreshold) {
        duck.turnTimer = Math.max(duck.turnTimer, 0.22);
      }
    }

    duck.turnTimer = Math.max(0, duck.turnTimer - stepDt);

    const renderDelta = angleDelta(duck.renderFacing, duck.facing);
    const renderTurnRate =
      duck.mode === "panic" ? 15.5 : duck.mode === "catchup" ? 11.8 : 8.2;
    duck.renderFacing += renderDelta * Math.min(1, stepDt * renderTurnRate);

    if (duck.mode === "panic" || alertness > 0.85) {
      duck.animation = "alert";
    } else if (duck.mode === "paused") {
      duck.animation = "idle";
    } else if (duck.mode === "grazing") {
      duck.animation = "graze";
    } else if (duck.turnTimer > 0 && newSpeed < GLOBAL_KNOBS.turnSpeedThreshold * 1.15) {
      duck.animation = "turn";
    } else if (duck.displaySpeed < 11.2) {
      duck.animation = "idle";
    } else if (duck.displaySpeed > duck.knobs.maxSpeed * 0.86) {
      duck.animation = "run";
    } else {
      duck.animation = "walk";
    }

    const forward = angleToVector(duck.facing);
    const forceDir = normalize(force);
    if (
      duck.mode !== "grazing" &&
      duck.mode !== "paused" &&
      length(force) > 0.08 &&
      dot(forward, forceDir) < -0.18 &&
      newSpeed < GLOBAL_KNOBS.turnSpeedThreshold * 1.1
    ) {
      duck.animation = "turn";
    }
  });
};

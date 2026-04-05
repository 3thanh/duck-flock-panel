# Flock spec coverage — research attributes → code

This document maps the **24 numbered literature attributes** in `docs/FLOCK_BEHAVIOR_RESEARCH.md` §1 to the current implementation. Primary files: `src/sim/types.ts`, `src/sim/world.ts`, `src/sim/step.ts`, `src/input/mouse.ts`. Tunable constants live in `src/knobs.ts` (imported by `world.ts` / `step.ts`); they are cited where they define behavior.

| # | Attribute (research §1) | Implementation | Notes |
|---|-------------------------|----------------|-------|
| 1 | Separation (personal space) | `step.ts`: per-duck `separation` accumulated for neighbors with `gap < GLOBAL_KNOBS.neighborRadius`, weighted by `1 - gap/neighborRadius`, averaged by `closeNeighborCount`, scaled by `duck.knobs.separationWeight` → `force`. | Knobs: `neighborRadius`, `DuckRuntimeKnobs.separationWeight` / `ROLE_KNOBS`. |
| 2 | Alignment (neighbor velocity matching) | `step.ts`: neighbors within `GLOBAL_KNOBS.alignmentRadius` contribute velocities; mean normalized to `alignment`, scaled by `duck.knobs.alignmentWeight`. **Also** global coupling via `meanVelocity` → `normalizedFlockVelocity` scaled by `0.4` (not purely local boids alignment). | Hybrid: local alignment + flock-mean “ahead” pull. |
| 3 | Cohesion (group center) | `step.ts`: (a) `weightedCentroid(ducks)` + `cohesionToCentroid = normalize(sub(centroid, duck.position))` scaled by `duck.knobs.cohesionWeight`; (b) local `cohesion` inside `GLOBAL_KNOBS.cohesionRadius`, each offset weighted by pairwise `world.affinities`, normalized, scaled by `cohesionWeight * 0.55`. | Dual: role-weighted global centroid + affinity-weighted local pull. |
| 4 | Weighted attraction to a reference point | `step.ts` `weightedCentroid`: each duck weighted by `ROLE_WEIGHT[duck.role]` (`src/knobs.ts`: `centroidLeaderWeight`, `centroidMamaWeight`, `centroidDucklingWeight`, `centroidFloaterWeight`). | Same as row 3a; leaders/mamas pull centroid more than ducklings. |
| 5 | Leadership / directional bias | `step.ts`: `pickLeader` + `leaderDrift` toward preferred leader; `leaderSplitWeight` on `leaderDrift`; leaders get extra `scale(world.mouse.smoothBias, 0.5)` and pairwise attraction to the other leader. `world.ts`: seeds `leader-0` / `leader-1` and `leaderPreference`. Mouse cue: `computeMouseBias` + per-duck `mouseResponse` on `smoothBias`. | External cue = pointer; designated leaders = roles. |
| 6 | Distributed turning (no global commander) | **GAP** | Turning bias uses **global** `normalizedFlockVelocity`, role-weighted centroid, and fixed leaders. No neighbor-only turn propagation. *Minimal direction:* optional down-weight or remove `normalizedFlockVelocity` term and rely on local `alignment` + separation. |
| 7 | Information propagation + behavioral inertia | **Partial.** `step.ts` `computeMouseBias`: first-order lag on `mouse.smoothBias` with `GLOBAL_KNOBS.cursorBiasTauSeconds` (0.25s). `mouse.ts` feeds `position` / `velocity`. Velocity change capped by `duck.knobs.accel * stepDt` (inertial steering). | No spatial wave of “turn events” through the flock. |
| 8 | Peripheral initiation of maneuvers | **GAP** | No rule that edge/periphery ducks seed direction changes. *Minimal direction:* boost alignment weight or add a small outward-bias force for ducks near bounds, or probabilistic “initiator” flag on perimeter agents. |
| 9 | Front–back structure along travel axis | **GAP** | No influence gradient along current flock travel direction. *Minimal direction:* weight `leaderDrift` or centroid pull by projection onto `normalizedFlockVelocity`. |
| 10 | Vigilance / alert postures | `types.ts`: `AnimationState` includes `"alert"`. `step.ts`: `alertness` from mama slow (0.65), duckling sprint (1), catchup/panic pathing (1); drives `duck.animation = "alert"` when `alertness > 0.85` or `mode === "panic"`. | No scanning rhythm or predator entity; alert is motion/state derived. |
| 11 | Many-eyes / group-size predation risk | **GAP** | `GLOBAL_KNOBS.duckCount` is fixed; no metric tying behavior to neighbor count or flock size. *Minimal direction:* scale `pauseRate` or `laggardChancePerSecond` by `1/sqrt(neighborCount)` (capped). |
| 12 | Vigilance–foraging trade-off | **GAP** | Pauses exist (`pauseTimer`, `BehaviorMode "paused"`) but are not modeled as scan vs feed. *Minimal doc-only:* treat as unrelated stochastic idle unless extended. |
| 13 | Juvenile tracking of adults | `step.ts`: ducklings with `mamaId` get `familyForce` toward mama (`scale(normalize(toMama), 1.3)`); if `mamaGap > kidSprintGap` and mama is slow, `desiredSpeed = sprintSpeed`, `catchup`/`panic` mode. `world.ts`: assigns `mamaId`, `assignedDucklings`, brood positions near mama. | |
| 14 | Brood cohesion / maternal slowing | `step.ts`: mama `desiredSpeed *= 0.66` when `furthestKidGap > mamaSlowGap`; pull toward own ducklings; mild repel toward foreign ducklings in `familyProtectRadius` (`mamaGlobalKidResponse`). | |
| 15 | Within-brood dominance | **GAP** | No sibling rank or peck order. *Minimal direction:* optional per-brood ordering scalar in `affinities` only among same `familyId`. |
| 16 | Preferred social associates | `world.ts`: builds `world.affinities` (mama–duckling = 1, else random). `step.ts`: cohesion neighbor pull scaled by affinity; `updatePauseState` picks highest-affinity neighbor within `mimicryRadius` for pause mimicry. | |
| 17 | Behavioral contagion | `step.ts` `updatePauseState`: high-affinity neighbor within `mimicryRadius` → copy pause (`pauseTimer`, `mode = "paused"`) or resume (`pauseTimer = 0`, `normal`) with `mimicryRate` × affinity. `types.ts`: `mimicryCooldown`. | Contagion of pause/go, not vigilance bursts. |
| 18 | Stragglers / reconnect | `types.ts`: `LaggardState`, `BehaviorMode` `"laggard"` \| `"catchup"` \| `"panic"`. `step.ts`: stochastic `beginLaggard`, `staleCentroid` + `distractionDir`, `wakeLaggard` → `makeWaypointChain` to `chooseCatchupTarget` (mama for ducklings else centroid). `knobs.ts`: wake/distances/panic thresholds. | |
| 19 | Loose vs tight packing | **Partial.** Separation + dual cohesion + pauses modulate density; no explicit “alarm tight pack” vs “forage spread” mode. | |
| 20 | Boundary- / edge-mediated movement | `step.ts` `wallForce` (distance-based repel from each edge using `wallMargin`, `wallRepelDistance`, `wallRepelWeight`); positions clamped with `clampPoint`; elastic bounce `velocity *= -0.28` on bounds. | Axis-aligned panel edges only. |
| 21 | Corner / obstacle flow (fence-following) | **GAP** | Generic corner repel from two walls; **no** explicit tangential “slide along fence” or bottleneck queue. Research/brief called out corner spreading along the fence—**not** separately implemented. *Minimal direction:* when two edges are within `wallRepelDistance`, add force parallel to the inward bisector or along the longer open axis. |
| 22 | Drafting (V flight, hydrodynamic lines) | **GAP** | Out of scope for 2D ground panel; intentional omission. |
| 23 | Predator confusion / synchronous evasion | **GAP** | `panic` mode is driven by laggard wake distance checks, not a predator or group-synchronized evasion model. | |
| 24 | Limited attention / subset of neighbors | **Partial.** Mechanics use **distance radii** (`neighborRadius`, `alignmentRadius`, `cohesionRadius`, `mimicryRadius`) so only nearby ducks contribute; **no** hard cap (e.g. top-k neighbors). Social “attention” for mimicry/cohesion uses **affinities** (subset of strong ties). | |

## `mouse.ts` summary

| Concern | Location |
|--------|----------|
| Pointer position / velocity for external bias | `attachMouse`: updates `MouseState.position`, `velocity`, `inside`; `pointerleave` damps velocity. |
| Consumed by simulation | `step.ts` `computeMouseBias` reads `world.mouse` (populated from the same `MouseState` reference). |

## Types as behavioral model index

| Type / field | Role |
|--------------|------|
| `DuckRole`, `leaderPreference`, `mamaId`, `assignedDucklings`, `familyId` | Leadership and family graph. |
| `DuckRuntimeKnobs` (`separationWeight`, `cohesionWeight`, `alignmentWeight`, `mouseResponse`, …) | Per-role steering weights and motion limits. |
| `BehaviorMode` | Normal, paused, laggard, catchup, panic. |
| `LaggardState` | Straggler memory and catch-up path. |
| `World.affinities` | Preferred-associate weights for cohesion + mimicry. |

---

*Generated for traceability against `FLOCK_BEHAVIOR_RESEARCH.md`; behavior tuning details are in `src/knobs.ts`.*

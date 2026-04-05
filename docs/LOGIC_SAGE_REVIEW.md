# LOGIC_SAGE_REVIEW — Behavioral spec audit (AGENT_BRIEF.md)

## Summary

The brief is directionally coherent: mouse bias vs idle self-organization, bounded arena, role hierarchy, centroid weighting, waypoint catch-up, mama/kid dynamics, laggard behavior, and social layers are all plausible in one sim. Several mechanisms are **underspecified** in ways that will force arbitrary choices at implementation time; a few pairs of ideas can **tension or contradict** if not scoped (especially **centroid freshness** vs **laggard stale snapshot**, **two leaders** vs a single weighted centroid, and **corner spread** vs **fence following**). The document reads as a **feature sketch**, not a closed behavioral contract—acceptable for a first pass, but risky without resolving the items below before coding core steering.

---

## Requirement checklist

| ID | Requirement (from brief) | Status | Notes |
|----|---------------------------|--------|--------|
| R1 | Square canvas; mouse velocity biases flock heading with **0.25s lag** | **Needs detail** | Lag applied to what—global target heading, per-agent desired velocity blend, or force on centroid? Single low-pass or per-role? |
| R2 | Cursor still → random walk + forces; flock self-organizes | **Pass** (conceptual) | “Random walk + forces” is vague but not contradictory. |
| R3 | Strict rectangular bounds; agents aware; **spread along fence in corners**; never exit | **Needs detail** | “Spread along fence in corners” vs generic boundary repulsion: priority when both apply? Corner definition (distance threshold)? |
| R4 | ~12 ducks; **2 leaders (fixed identity)** | **Pass** | Count is approximate; fixed IDs OK. |
| R5 | **2 mamas** + assigned ducklings (one family + floaters) | **Needs detail** | “One family + floaters”: exact counts (e.g. 1 mama+2 kids + 1 mama+2 kids + floaters?) and assignment rules unstated. |
| R6 | Any duck can be **laggard** temporarily | **Pass** | Role vs state should be named explicitly in implementation. |
| R7 | **Centroid** weights: leader > mama > duckling | **Needs detail** | Which centroid—position of flock, target for kids, input to laggard? Weights as scalars; normalization; inclusion of floaters/leaders in same pool? |
| R8 | **Ahead** = mean velocity direction; individuals may drift sideways | **Pass** | Clear separation of flock-forward vs lateral motion. |
| R9 | **Waypoint catch-up**: simple chain, not teleport | **Needs detail** | Who owns waypoints (per duck, global path)? Spacing, lifetime, max chain length. |
| R10 | Mama: slows/waits | **Needs detail** | Trigger: distance to slowest kid? timer? centroid gap? |
| R11 | Kids: slower cruise, more pause + sideways noise; **sprint when mama slowed** | **Needs detail** | “Mama slowed” threshold; sprint duration/cooldown; interaction with laggard catch-up. |
| R12 | Mama **protective of all kids**, **strongest to own** | **Pass** (conceptual) | Needs two force terms or weighted blend with explicit dominance of “own” when conflicts. |
| R13 | Laggard: **stale centroid snapshot** + timed distraction | **Fail** (consistency) | Conflicts with global “live” centroid weighting unless laggard uses a forked perception model—see Contradictions. |
| R14 | Laggard wake: random timer, distance to leaders/mamas, panic | **Needs detail** | OR vs AND composition; panic definition; can leaders/mamas also be laggard simultaneously? |
| R15 | Laggard catch-up: kids→mama, floaters→waypoint chain toward flock | **Needs detail** | Floaters not “kids” for this rule—confirm when a floater is reassigned; waypoint “toward flock” vs toward centroid. |
| R16 | Social: random affinities; copy pause/go of admired ducks | **Needs detail** | Anti-sync noise? Max copy depth? Same tick or delayed? |
| R17 | Duck–duck avoidance; **slight sprite overlap OK** | **Needs detail** | Overlap allowed but avoidance present—need min distance vs rendering overlap tolerance. |
| R18 | Sim drives animation states (idle/walk/run/alert/turn) | **Needs detail** | Thresholds tied to speed, heading change, or role flags. |
| R19 | Knobs: per-duck and global tunables in config | **Pass** | Operational requirement. |

**Legend:** *Pass* = internally consistent enough to implement without resolving spec gaps; *Fail* = contradiction or missing resolution; *Needs detail* = edge cases and tuning will be guesswork without more spec.

---

## Contradictions & resolutions

### C1 — Centroid vs laggard “stale snapshot”

- **Tension:** Global rules say flock uses weighted **centroid** and **ahead** (mean velocity). Laggards use a **stale centroid snapshot** for distraction. If the same “centroid” drives non-laggards in real time, a laggard’s behavior is intentionally decoupled—but the brief does not say whether laggards also ignore live mouse bias, live leaders, and live avoidance, or only freeze the centroid term.
- **Proposed resolution:** Treat **perception layers** explicitly: (1) *Live* — bounds, avoidance, animation; (2) *Social/affinity* — live or stale per spec; (3) *Flock target* — for laggards, replace live weighted centroid with **last-known flock anchor** updated on a **stuttered clock** (e.g. every 0.4–0.8s) plus optional **positional error** so “stale” is visible. Non-laggards keep live centroid. Document that mouse bias applies to **flock heading** but laggards apply it at **reduced weight** or **after** distraction resolves.

### C2 — Two fixed leaders vs one weighted centroid

- **Tension:** “Leader > mama > duckling” suggests centroid is a **single blend**. Two leaders can diverge (split heading). Mean velocity “ahead” may point between them while weighted centroid sits elsewhere.
- **Proposed resolution:** Define **centroid** as position-only blend; define **heading bias** as separate: e.g. weighted **velocity** of leaders (if |v| > ε) else fallback to displacement-to-centroid. If leaders disagree sharply, use **vector sum of leader headings** normalized, or **dominant leader** by weight/speed. Pick one and name it in config.

### C3 — Corner crowding: “spread along fence” vs avoidance vs waypoint chains

- **Tension:** Corners concentrate agents; avoidance pushes outward along fence; waypoint catch-up may route through corners; laggards and kids may pile up.
- **Proposed resolution:** Add a **tangential spacing force** along the boundary segment (1D separation on active edge) activated when `dist_to_corner < r_corner` *or* when `normal_boundary_pressure > threshold`. Reduce waypoint density near corners or **offset waypoints** parallel to fence. Optionally cap **concurrent laggards** touching the same corner arc.

### C4 — Mouse stillness vs 0.25s lag

- **Tension:** With lag, when the mouse stops, heading bias **decays over ~0.25s**; brief also says cursor still → self-organization. If “still” is instantaneous, you get a hybrid zone where bias is nonzero but mouse speed is zero.
- **Proposed resolution:** Define **still** as `|v_mouse| < v_dead` for `T_still` consecutive frames. During still, **freeze mouse input** to last direction or **decay to zero** with same 0.25s low-pass—choose one. Self-organization forces **ramp in** after `T_still` so lag and stillness do not fight.

### C5 — Mama wait vs kid sprint triggers

- **Tension:** Mama “slows/waits” while kids “sprint when mama slowed.” If mama waits for a laggard kid, another kid might sprint into overshoot or boundary slam. “Strongest to own” vs “protective of all kids” can pull mama in conflicting directions when two families intermingle.
- **Proposed resolution:** **Sprint gate:** kids sprint only if `dist_to_mama > d_sprint` AND `mama_speed < v_wait` AND `kid_not_laggard` (optional). Cap **sprint speed** and **duration**. **Mama wait:** binary state with **hysteresis** (enter wait when slowest assigned kid > `d_behind_enter`, exit when < `d_behind_exit`). **Protection:** global soft repulsion from all juveniles + **2× weight** to own ducklings in the same radius. Clear **family ID** on every duck.

### C6 — “Ahead” mean velocity vs paused / laggard / idle ducks

- **Tension:** Mean velocity can collapse to noise or zero if many agents pause, skewing “ahead.”
- **Proposed resolution:** Compute ahead from agents with `|v| > v_min` and **exclude laggards** (or down-weight them). If insufficient samples, fallback to **mouse direction** (if moving) else **last stable ahead** or **leader velocity**.

### C7 — Floaters vs family assignment for centroid weights

- **Tension:** Centroid ranks duckling below mama; floaters are not ranked—default weight could match duckling or be separate, changing flock cohesion.
- **Proposed resolution:** Explicit **floater weight** in config (e.g. same as duckling, or 0.5×). Exclusion from “kids→mama” catch-up already stated; ensure floaters still contribute to centroid unless disabled.

---

## Recommended numeric defaults (optional)

These are **starting points** for tuning, not spec commitments.

| Parameter | Suggested default | Rationale |
|-----------|-------------------|-----------|
| Mouse heading lag τ | **0.25 s** | Matches brief; use exponential smoothing `α = dt/τ`. |
| Still detection | `v_dead = 2 px/s`, `T_still = 0.15–0.3 s` | Avoids chatter from micro-jitter. |
| Stale centroid update interval (laggard) | **0.5 s ± 0.1 s jitter** | Readable “wrong target” without huge desync. |
| Sprint trigger | `d_sprint = 40–80 px`, `v_wait = 15–25 px/s` (scale to canvas) | Requires canvas-relative tuning. |
| Mama wait hysteresis | `d_behind_enter / d_behind_exit` = **1.3× ratio** (e.g. 60 px / 45 px) | Prevents flapping wait state. |
| Leader split handling | If angle between leader headings **> 90°**, use **mouse bias** or **stronger leader** | Avoids centroid pointing backward. |
| Ahead computation | `v_min` = **5–10 px/s** for inclusion | Reduces noise from idle wobble. |
| Corner spread radius | **8–12% of min(canvas w, h)** | Activates tangential spread before pile-up. |

---

*Reviewer: SAGE LOGIC sub-agent. Source: `AGENT_BRIEF.md` only.*

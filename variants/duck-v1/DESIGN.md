# Duck v1 — visual design

## Art direction

**Hyper-realistic *through* pixel language:** the read is still “chunky game sprite,” but each macro-pixel carries **graded light** (top-left highlight → bottom-right occlusion) and **warm/cool separation** (mallard greens vs neutral belly) so silhouettes feel **dense and HD** rather than flat 8-bit fill. Edges stay **hard** at the pixel grid; shading stays **inside** cell boundaries to preserve cartoony readability at small `r`.

**Cartoony anchors:** oversized head, wedge beak, two-dot eye, teardrop body, single wing read as a dark plane. Slight **rim darkening** on the down-facing silhouette edge sells weight without breaking pixel discipline.

---

## Facing rules

1. **Two-way flip**  
   - `facing: 1` = sprite drawn as **canonical right-facing** topology.  
   - `facing: -1` = **horizontal mirror** only (`scale(-1, 1)` around the agent anchor). No vertical flip; beak/foot order stays consistent with sim “left/right.”

2. **Idle hold**  
   - When horizontal intent is ambiguous (|vx| below sim threshold), **freeze last signed facing**; do not oscillate flip on noise. The sim should pass stable `facing`; renderer never infers facing from `vx` alone.

3. **Turn-from-stop**  
   - On transition **idle → walk/run** after a stop, apply a **short blend** (sim-side): first frame may still be idle pose while `facing` updates, then locomotion anim catches up—avoids “skating backward” reads when flip and foot phase disagree.

---

## Animation ↔ sim state machine

| Sim `anim` | Intended motion read | Renderer tie-in |
|------------|----------------------|-----------------|
| **idle** | Weight shift, micro-bob, feet planted | Low-amplitude vertical sine; closed/neutral posture |
| **walk** | Waddle, alternating feet | Foot lift + body roll from phase driven by position + low speed |
| **run** | Lean forward, faster cadence, wider bob | Stronger phase gain, slight forward shear, higher bob |
| **alert** | Head/neck up, “wide” eye | Elevated head block, beak level; reduced lateral waddle |

**Note:** `drawDuck` receives `anim` and velocity; it does **not** own the FSM. Phase uses **deterministic** functions of `(x, y, vx, vy)` so the flock stays stable without a global clock.

---

## Copy-behavior (pause / go) — visual

When a duck **copies** an admired peer’s pause/go:

- **Go → pause:** one beat of **alert**-like neck lift (if sim maps that moment to `alert`) or **idle** settling with **sharper decel** in walk cycle (shorter stride phase)—reads as “noticed something / matched the stop.”
- **Pause → go:** **walk** or **run** resumes with phase **inherited from spatial hash** (same field as neighbors) so copied ducks **step in near-unison** without sharing RNG—looks like social mirroring, not random wobble.

Renderer supports this by making **stride phase** depend on world position + velocity magnitude so neighbors in similar motion pick up **correlated** foot timing.

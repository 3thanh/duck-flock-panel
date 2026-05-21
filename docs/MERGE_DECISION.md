# Duck Merge Decision

## Winner: `v3`

`v3` best matches the brief's priorities: it is the strongest "hyper-real pixel" treatment, preserves readable facing and turning, and still stays cheap enough for a 12-duck canvas scene because it uses integer cell fills instead of gradient-heavy painterly shapes.

## Comparison Against The Brief

| Variant | Hyper-real pixel | Sim-driven animation | Facing / turn readability | Runtime cost | Verdict |
| --- | --- | --- | --- | --- | --- |
| `v1` | Strong HD-pixel shading and good mallard read. | Good deterministic stride from position and velocity. | Clear left/right flip, but no explicit `turn` pose. | Medium-high: many gradients and strokes per duck are relatively expensive on canvas. | Close second: visually strong, but cost is worse than `v3` and turn coverage is weaker. |
| `v2` | Weakest fit for the brief. It is stylized and clean, but not especially hyper-real. | Good simple deterministic bob/leg motion. | Facing is readable, but turns are only instant mirror flips. | Lowest cost of the three. | Best for throughput, not for the requested visual target. |
| `v3` | Best fit. The stepped iridescence, neck ring, specimen lighting, and dithered body read as hyper-real while staying pixel-crisp. | Best state coverage: `idle`, `walk`, `run`, `alert`, and `turn` all have distinct visual intent. | Strongest readability because heading is angle-based and `turn` has its own roll/yaw hint instead of just a flip. | Moderate and acceptable: more fill calls than `v2`, but cheaper than `v1`'s repeated gradients/strokes. | Chosen. |

## Why `v3` Wins

1. It is the only variant that fully lands the "hyper-real pixel" brief without losing the chunky sprite read.
2. It already supports a real `turn` state, which lines up with the simulation's animation model instead of forcing turn to masquerade as walk.
3. Its angle-based rendering integrates naturally with the current sim, which already stores `Duck.facing` in radians.
4. It keeps canvas cost reasonable for a small flock because the renderer is mostly integer-aligned `fillRect` work with smoothing disabled.

## Integration Notes

- The merged renderer in `src/render/chosenDuck.ts` is adapted from `v3/render.ts`, copied into `src/` so TypeScript only compiles app code.
- The adapter maps:
  - `duck.position` -> draw position
  - `duck.velocity` -> motion-derived animation phase
  - `duck.facing` -> render angle
  - `duck.knobs.radius` -> sprite scale
- No variant folder is imported at runtime.

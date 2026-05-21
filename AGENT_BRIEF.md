# Agent brief — duck flock panel

## Product
- Square HTML canvas panel; **mouse velocity biases** flock heading (0.25s lag). Cursor still → flock self-organizes (random walk + forces).
- **Strict rectangular bounds**; agents aware; spread along fence in corners; never exit.
- **~12 ducks**, layered roles: 2 leaders (fixed identity), 2 mamas + assigned ducklings (one family + floaters), any duck can be **laggard** temporarily.
- **Centroid** weights: leader > mama > duckling. **Ahead** = mean velocity direction; individuals may drift sideways.
- **Waypoint catch-up**: simple chain (few waypoints), not straight-line teleport.
- **Mama**: slows/waits; **kids**: slightly slower cruise, more pause + sideways noise, sprint when mama slowed; mama protective of all kids, strongest to own.
- **Laggard**: stale centroid snapshot + timed distraction; wake: random timer, distance to leaders/mamas, panic; catch-up: kids→mama, floaters→waypoint chain toward flock.
- **Social**: random affinities; copy pause/go of admired ducks; duck–duck avoidance; slight sprite overlap OK; sim drives animation states (idle/walk/run/alert/turn).
- **Knobs**: per-duck and global tunables in config.

## Folder contract
- `variants/duck-v1`, `v2`, `v3`: only each agent’s variant (visual + turn/move notes + optional `render.ts`).
- `docs/`: research + sage review (other agents may add files).
- `src/`: main app (backend agent owns unless reviewer integrates).

Do not edit another variant’s folder.

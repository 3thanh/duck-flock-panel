# QA notes — duck-flock-panel

## Commands run

```bash
npm install
npm run build
npx tsc --noEmit
```

## Result

- **npm install**: Completed successfully (0 vulnerabilities reported for audited packages).
- **npm run build**: Vite production build succeeded; output under `dist/` (HTML, CSS, hashed JS bundle).
- **npx tsc --noEmit**: Exited 0 with `strict` and project `tsconfig.json` settings.

## Static review — entry and `main.ts`

- `index.html` mounts `#app` and loads `/src/main.ts` as a module (Vite dev/preview/build pipeline).
- `main.ts` does not call `console.*`. Expected runtime failures are limited to explicit throws if `#app` is missing or the 2D canvas context is unavailable (configuration/DOM issues, not normal static hosting).

## Active renderer

- **`src/render/chosenDuck.ts`**: merged duck renderer (adapted from `variants/duck-v3/` per `docs/MERGE_DECISION.md`). `src/main.ts` imports `drawDuck` from `./render/chosenDuck`.
- **`src/render/placeholderDuck.ts`**: retained as a reference fallback; not used by `main.ts` after merge.

## Known limitations

- **Git remote**: This workspace had no `git remote` configured, so `git push` could not be verified here; configure `origin` locally to publish commits.
- **Browser APIs**: Requires a modern browser with `ResizeObserver`, `requestAnimationFrame`, Canvas 2D, and Pointer Events (used for mouse tracking on the canvas).
- **No automated browser test**: This pass did not execute a headed browser session; console behavior in a real runtime was inferred from code review only.
- **Variant folders**: Not removed or modified as part of integrator QA (per task instructions).

# Duck variant V2 — “Teal wigeon”

## Intent vs V1 (when present)

V1 is expected to read as a compact, classic pond duckling. **V2 is deliberately different**: rounder torso, **elongated neck**, smaller head-to-body ratio (more gooselet / wigeon-like silhouette), and a **cool teal–mint–coral** palette instead of warm yellow/orange.

## Canvas contract

- **Entry**: `drawDuck(ctx, s)` in `render.ts` — same signature as other variants.
- **Anchor**: `(x, y)` is the approximate **center of mass** (mid-body). Feet hang slightly below; head/neck sit above.
- **`r`**: nominal body radius; all geometry scales linearly with `r`.
- **`facing`**: `1` draws beak toward +x; `-1` mirrors horizontally.
- **`anim`**: `idle` | `walk` | `run` | `alert` — drives bob amplitude, leg swing, and alert posture (neck stretch, eye emphasis). No external clock: phase is derived from `(x, y)` and velocity so motion stays deterministic per frame.

## Silhouette

1. **Body**: nearly circular blob (overlapping rounded rects / small grid), reads “soft toy” round.
2. **Neck**: tall narrow column (longer than V1 proportionally), slightly forward curve at the top.
3. **Head**: small sphere on the neck; **beak** short wedge in coral (`#E07A5F`).
4. **Wing**: single teardrop mark on the flank, darker teal.
5. **Legs**: two-pixel-wide orange legs; walk/run offsets sinusoid from derived phase.

## Palette (CSS hex)

| Role   | Hex       | Note              |
|--------|-----------|-------------------|
| Body   | `#3D9B94` | Saturated teal    |
| Shadow | `#2A6F6A` | Wing, neck side   |
| Belly  | `#B8E0D8` | Light mint patch  |
| Beak   | `#E07A5F` | Coral, not amber  |
| Legs   | `#D4A574` |
| Eye    | `#1C1C1C` |
| Alert  | `#F4E4A6` | Optional eye glint |

## Motion read

- **idle**: minimal vertical bob; neck almost straight.
- **walk**: gentle side-to-side waddle (1–2% of `r`), leg alternation.
- **run**: larger bob, slightly leaned forward (beak-down shear).
- **alert**: neck +1 step “stretched,” head tilt, slightly larger eye.

## Turn / facing

Horizontal flip only via `facing`; no separate `turn` anim in `s` — if the sim passes `anim: 'idle'` while turning, V2 still mirrors instantly on `facing` change.

## File ownership

Only `variants/duck-v2/` — do not modify V1/V3 or `src/`.

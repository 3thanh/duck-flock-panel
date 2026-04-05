# Duck variant V3 — “Specimen slab” hyper-real pixel

## Role in the flock

V3 is the **third visual dialect** for the same simulation: procedural canvas only, no bitmap assets. It must read as a **different species of realism** than V1 (softer feather mass) and V2 (whatever their second language is—typically higher caricature or alternate lighting). Here the look is **museum macro + stepped iridescence**: hard micro-planes, crisp neck ring, and **cool rim light** against a warm body core.

## Visual identity

- **Silhouette**: Classic side-profile mallard drake—wedge bill, full cheek, compact tail—but built from **faceted pixel clusters** (2–4 px blocks) rather than smooth gradients.
- **Head**: **Iridescence as discrete bands**—teal → bottle green → violet in horizontal steps (no airbrush). Reads “oil-slick feather” at a glance.
- **Neck ring**: **One clean white band** (1–2 px at base resolution), high contrast; separates head from breast like a specimen photo.
- **Body**: **Warm umber/brown** core with **blue-gray bounce** on the belly and **violet-brown** in the shadow hook under the wing.
- **Bill**: **Carrot base**, **nail tip** in near-black, **vertical highlight streak** (wet keratin).
- **Eye**: Deep amber surround, black pupil, **split highlights** (large soft window + pin specular).
- **Wing**: **Velvet teal** panel with a **muted chestnut bar**; a few **cyan micro-glints** suggest specular feather edges.

## Lighting model (procedural)

Three conceptual lights, implemented as palette picks per region:

1. **Key** — warm, from upper-front (+x, −y in local space): lifts breast and cheek.
2. **Fill** — cool, from below-front: softens belly and under-wing.
3. **Rim** — cool, from behind (+−x opposite forward): thin line on back, tail, and crown edge.

Dither: **2×2 ordered dither** between adjacent shades on large flat regions so gradients feel **optical** rather than blurred.

## Motion read (ties to sim states)

| State   | Read |
|--------|------|
| `idle` | Micro-sway; bill dips slightly; wing plane stable. |
| `walk` | Vertical bob + **wing phase** (secondary coverts lift in a saw pattern). |
| `run`  | Stronger bob, forward lean (~2–3°), faster wing phase. |
| `alert`| Neck **stretches** (+forward), eye highlight tightens, rim slightly stronger. |
| `turn` | Roll hint (compress back edge), bill yaw offset opposite roll. |

`animT` is a normalized cycle in \([0,1)\); V3 uses it for bob, wing lift, and eye glint phase only—no skeletal bones, all cheat in 2D.

## Technical notes

- **Grid**: Logical texels at **48×36** local units; all quads snap to integers in that space, then scale by `scale / 48` so `scale` ≈ on-screen height in pixels.
- **Canvas**: `imageSmoothingEnabled = false` for the duration of the draw so upscaled cells stay **crisp**.
- **API**: `drawDuck` matches the shared variant contract (see `render.ts` exports).

## Palette (reference)

| Token | Role |
|-------|------|
| Iridescence A–D | Stepped head bands |
| Body deep / mid / light | Torso cylinder |
| Belly cool A–B | Bounced fill |
| Wing teal / bar | Specular panel + bar |
| Bill base / shadow / nail | Keratin read |
| Eye ring / pupil / hi×2 | Life + direction |
| Rim ghost | Back-edge read |

Exact hex values live as constants in `render.ts` so tuning does not drift from implementation.

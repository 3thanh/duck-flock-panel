import type { Duck } from "../sim/types";

/** Leg + shoe scale (10% over base so footwear reads on the duck). */
export const LEG_SHOE_SCALE = 1.52 * 1.1;

/**
 * Shoe-only vertical scale (< 1 shortens the sprite on Y). Leg drawing stays uniform
 * `LEG_SHOE_SCALE`; no sole-to-ground alignment — pivot remains the hip.
 * Tune with sprite edits for an L-shaped profile.
 */
export const SHOE_VERTICAL_SCALE = 0.76;

export type ShoeKind =
  | "timberland"
  | "timberlandBlack"
  | "jordan1"
  | "dunk"
  | "margiela"
  | "vans"
  | "docLoafer"
  | "hoka"
  | "newBalance";

const SHOE_ORDER: readonly ShoeKind[] = [
  "timberland",
  "timberlandBlack",
  "jordan1",
  "dunk",
  "margiela",
  "vans",
  "docLoafer",
  "hoka",
  "newBalance",
];

/** All shoe variants (for tooling / sheets). */
export const ALL_SHOE_KINDS: readonly ShoeKind[] = SHOE_ORDER;

export function shoeForDuck(duck: Duck): ShoeKind {
  let h = 0;
  for (let i = 0; i < duck.id.length; i += 1) {
    h = (Math.imul(31, h) + duck.id.charCodeAt(i)) | 0;
  }
  return SHOE_ORDER[Math.abs(h) % SHOE_ORDER.length];
}

function fillCell(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
): void {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

/** Timberland 6" wheat nubuck (shared layout with black variant). */
const TB = {
  O: "#1a120e",
  T: "#c9953a",
  Td: "#8f6524",
  B: "#0c0806",
  S: "#e8dcc8",
  Sl: "#d4c4a8",
  W: "#f4eee6",
  Y: "#e0b830",
  L: "#3d2818",
};

/** Same boot silhouette — black nubuck + classic wheat lug sole. */
const TBB = {
  O: "#1a120e",
  T: "#3a322c",
  Td: "#221c18",
  B: "#0a0806",
  S: "#e8dcc8",
  Sl: "#d4c4a8",
  W: "#dcd4cc",
  Y: "#c4a028",
  L: "#1c1814",
};

type TimberlandPal = typeof TB;

/** Side profile: vertical shaft at heel, long horizontal sole toward toe (inverted-L read). */
function timberlandCells(z: TimberlandPal): Cell[] {
  return [
    [-4, 3, z.O],
    [-3, 3, z.B],
    [-2, 3, z.B],
    [-1, 3, z.B],
    [0, 3, z.B],
    [1, 3, z.O],
    [-4, 4, z.O],
    [-3, 4, z.Td],
    [-2, 4, z.T],
    [-1, 4, z.T],
    [0, 4, z.T],
    [1, 4, z.Td],
    [2, 4, z.O],
    [-4, 5, z.O],
    [-3, 5, z.Td],
    [-2, 5, z.T],
    [-1, 5, z.W],
    [0, 5, z.Y],
    [1, 5, z.W],
    [2, 5, z.Y],
    [-1, 4, z.W],
    [0, 4, z.Y],
    [3, 5, z.T],
    [4, 5, z.O],
    [-4, 6, z.O],
    [-3, 6, z.L],
    [-2, 6, z.L],
    [-1, 6, z.T],
    [0, 6, z.Td],
    [1, 6, z.T],
    [2, 6, z.T],
    [3, 6, z.T],
    [4, 6, z.O],
    [-4, 7, z.O],
    [-3, 7, z.L],
    [-2, 7, z.Td],
    [-1, 7, z.T],
    [0, 7, z.T],
    [1, 7, z.W],
    [2, 7, z.Y],
    [3, 7, z.T],
    [4, 7, z.O],
    [-4, 8, z.O],
    [-3, 8, z.Td],
    [-2, 8, z.T],
    [-1, 8, z.S],
    [0, 8, z.S],
    [1, 8, z.S],
    [2, 8, z.S],
    [3, 8, z.S],
    [4, 8, z.S],
    [5, 8, z.O],
    [-4, 9, z.O],
    [-3, 9, z.S],
    [-2, 9, z.S],
    [-1, 9, z.S],
    [0, 9, z.S],
    [1, 9, z.S],
    [2, 9, z.S],
    [3, 9, z.S],
    [4, 9, z.O],
    [-4, 10, z.O],
    [-3, 10, z.Sl],
    [-2, 10, z.Sl],
    [-1, 10, z.S],
    [0, 10, z.S],
    [1, 10, z.S],
    [2, 10, z.S],
    [3, 10, z.O],
    [-3, 11, z.Sl],
    [-2, 11, z.Sl],
    [-1, 11, z.O],
    [0, 11, z.Sl],
    [1, 11, z.Sl],
    [2, 11, z.O],
    [-2, 12, z.Sl],
    [-1, 12, z.Sl],
    [0, 12, z.Sl],
    [1, 12, z.Sl],
    [-4, 6, z.L],
    [-3, 6, z.L],
    [-2, 6, z.L],
    [-4, 7, z.L],
    [-3, 7, z.L],
    [-2, 7, z.L],
    [-4, 8, z.L],
  ];
}

/** Air Jordan 1 “Chicago”-style: red / white / black + grey shade (reference silhouette). */
const J1 = {
  O: "#0c0808",
  K: "#121010",
  R: "#e02e34",
  Rd: "#9a1822",
  Rdd: "#6b1218",
  W: "#f6f4f2",
  Ws: "#c8c2bc",
  Rt: "#c91822",
  /** Midsole stripe above red outsole (ref separation). */
  Gm: "#b0aaa4",
};

/** Dunk-ish low: two-tone */
const DK = {
  O: "#0a0806",
  G: "#2a6b42",
  Gd: "#1a4830",
  W: "#e8ece8",
  S: "#d0d4d0",
};

/** Tabi-style split toe */
const MM = {
  O: "#1c1814",
  C: "#ebe6dc",
  Cd: "#c8c0b4",
  L: "#a0988c",
};

/** Vans-style slip-on stripe */
const VN = {
  O: "#0c0a08",
  B: "#1a1814",
  W: "#e8e4e0",
  R: "#8b1c1c",
  F: "#d8cfc4",
};

/** Doc loafer black + yellow welt */
const DM = {
  O: "#0a0806",
  K: "#121010",
  Y: "#d4b820",
  S: "#181614",
};

/** Hoka-ish max cushion: chunky white foam, teal accent */
const HK = {
  O: "#141210",
  U: "#b8c4d4",
  Ud: "#8a9aac",
  F: "#f4f2ee",
  Fd: "#e0ddd6",
  A: "#1a9aaa",
  Ad: "#127a88",
  R: "#2a2826",
};

/** New Balance-ish 990: grey mesh, suede N */
const NB = {
  O: "#0c0a08",
  M: "#9ca0a8",
  Md: "#6c7078",
  Ms: "#4a4e56",
  N: "#3a3e46",
  W: "#e8e6e2",
  S: "#d4d2ce",
  B: "#1a1814",
};

type Cell = readonly [number, number, string];

function paintCells(ctx: CanvasRenderingContext2D, hx: number, hy: number, list: readonly Cell[]): void {
  for (const [dx, dy, c] of list) {
    fillCell(ctx, hx + dx, hy + dy, 1, 1, c);
  }
}

function drawTimberland(ctx: CanvasRenderingContext2D, hx: number, hy: number): void {
  paintCells(ctx, hx, hy, timberlandCells(TB));
}

function drawTimberlandBlack(ctx: CanvasRenderingContext2D, hx: number, hy: number): void {
  paintCells(ctx, hx, hy, timberlandCells(TBB));
}

/** Chicago J1: heel/ankle stack (−x), long horizontal sole toward toe (+x). */
function drawJordan1(ctx: CanvasRenderingContext2D, hx: number, hy: number): void {
  const z = J1;
  paintCells(ctx, hx, hy, [
    [-4, 3, z.O],
    [-3, 3, z.K],
    [-2, 3, z.K],
    [-1, 3, z.K],
    [0, 3, z.K],
    [1, 3, z.O],
    [-4, 4, z.O],
    [-3, 4, z.Rd],
    [-2, 4, z.K],
    [-1, 4, z.K],
    [0, 4, z.W],
    [1, 4, z.W],
    [2, 4, z.Rt],
    [3, 4, z.O],
    [-4, 5, z.O],
    [-3, 5, z.R],
    [-2, 5, z.Rd],
    [-1, 5, z.K],
    [0, 5, z.W],
    [1, 5, z.Ws],
    [2, 5, z.W],
    [3, 5, z.R],
    [4, 5, z.O],
    [-4, 6, z.O],
    [-3, 6, z.R],
    [-2, 6, z.R],
    [-1, 6, z.K],
    [0, 6, z.W],
    [1, 6, z.K],
    [2, 6, z.K],
    [3, 6, z.W],
    [4, 6, z.Rd],
    [5, 6, z.O],
    [-3, 6, z.K],
    [-2, 6, z.K],
    [-4, 7, z.O],
    [-3, 7, z.R],
    [-2, 7, z.R],
    [-1, 7, z.K],
    [0, 7, z.W],
    [1, 7, z.K],
    [2, 7, z.K],
    [3, 7, z.K],
    [4, 7, z.W],
    [5, 7, z.R],
    [6, 7, z.O],
    [-4, 8, z.O],
    [-3, 8, z.Rdd],
    [-2, 8, z.W],
    [-1, 8, z.W],
    [0, 8, z.K],
    [1, 8, z.W],
    [2, 8, z.K],
    [3, 8, z.W],
    [4, 8, z.R],
    [5, 8, z.O],
    [-4, 9, z.O],
    [-3, 9, z.W],
    [-2, 9, z.W],
    [-1, 9, z.W],
    [0, 9, z.W],
    [1, 9, z.W],
    [2, 9, z.W],
    [3, 9, z.W],
    [4, 9, z.W],
    [5, 9, z.O],
    [-4, 10, z.O],
    [-3, 10, z.Gm],
    [-2, 10, z.Gm],
    [-1, 10, z.Gm],
    [0, 10, z.Gm],
    [1, 10, z.Gm],
    [2, 10, z.Gm],
    [3, 10, z.Gm],
    [4, 10, z.O],
    [-4, 11, z.O],
    [-3, 11, z.R],
    [-2, 11, z.R],
    [-1, 11, z.R],
    [0, 11, z.R],
    [1, 11, z.R],
    [2, 11, z.R],
    [3, 11, z.R],
    [4, 11, z.R],
    [5, 11, z.O],
    [-3, 12, z.R],
    [-2, 12, z.R],
    [-1, 12, z.R],
    [0, 12, z.R],
    [1, 12, z.R],
    [2, 12, z.R],
    [3, 12, z.R],
    [4, 12, z.R],
  ]);
}

function drawDunk(ctx: CanvasRenderingContext2D, hx: number, hy: number): void {
  const z = DK;
  paintCells(ctx, hx, hy, [
    [-3, 3, z.O],
    [-2, 3, z.G],
    [-1, 3, z.G],
    [0, 3, z.G],
    [1, 3, z.G],
    [2, 3, z.O],
    [-4, 4, z.O],
    [-3, 4, z.Gd],
    [-2, 4, z.W],
    [-1, 4, z.W],
    [0, 4, z.W],
    [1, 4, z.W],
    [2, 4, z.G],
    [3, 4, z.O],
    [-4, 5, z.O],
    [-3, 5, z.G],
    [-2, 5, z.W],
    [-1, 5, z.G],
    [0, 5, z.G],
    [1, 5, z.W],
    [2, 5, z.Gd],
    [3, 5, z.O],
    [-4, 6, z.O],
    [-3, 6, z.S],
    [-2, 6, z.W],
    [-1, 6, z.W],
    [0, 6, z.W],
    [1, 6, z.W],
    [2, 6, z.O],
    [-3, 7, z.O],
    [-2, 7, z.S],
    [-1, 7, z.S],
    [0, 7, z.S],
    [1, 7, z.O],
    [-2, 8, z.O],
    [-1, 8, z.O],
    [0, 8, z.O],
    [-1, 9, z.O],
  ]);
}

function drawMargiela(ctx: CanvasRenderingContext2D, hx: number, hy: number): void {
  const z = MM;
  paintCells(ctx, hx, hy, [
    [-3, 3, z.O],
    [-2, 3, z.C],
    [-1, 3, z.C],
    [0, 3, z.C],
    [1, 3, z.C],
    [2, 3, z.O],
    [-4, 4, z.O],
    [-3, 4, z.Cd],
    [-2, 4, z.C],
    [-1, 4, z.L],
    [0, 4, z.O],
    [1, 4, z.L],
    [2, 4, z.C],
    [3, 4, z.O],
    [-4, 5, z.O],
    [-3, 5, z.C],
    [-2, 5, z.C],
    [-1, 5, z.O],
    [0, 5, z.O],
    [1, 5, z.C],
    [2, 5, z.C],
    [3, 5, z.O],
    [-4, 6, z.O],
    [-3, 6, z.C],
    [-2, 6, z.C],
    [-1, 6, z.O],
    [0, 6, z.O],
    [1, 6, z.C],
    [2, 6, z.C],
    [3, 6, z.O],
    [-3, 7, z.O],
    [-2, 7, z.Cd],
    [-1, 7, z.O],
    [0, 7, z.O],
    [1, 7, z.Cd],
    [2, 7, z.O],
    [-3, 8, z.C],
    [-2, 8, z.O],
    [-1, 8, z.C],
    [1, 8, z.C],
    [2, 8, z.O],
    [-2, 9, z.C],
    [-1, 9, z.O],
    [1, 9, z.C],
    [-2, 10, z.Cd],
    [1, 10, z.Cd],
  ]);
}

function drawVans(ctx: CanvasRenderingContext2D, hx: number, hy: number): void {
  const z = VN;
  paintCells(ctx, hx, hy, [
    [-3, 3, z.O],
    [-2, 3, z.B],
    [-1, 3, z.B],
    [0, 3, z.B],
    [1, 3, z.B],
    [2, 3, z.O],
    [-4, 4, z.O],
    [-3, 4, z.B],
    [-2, 4, z.W],
    [-1, 4, z.W],
    [0, 4, z.W],
    [1, 4, z.W],
    [2, 4, z.B],
    [3, 4, z.O],
    [-4, 5, z.O],
    [-3, 5, z.B],
    [-2, 5, z.W],
    [-1, 5, z.B],
    [0, 5, z.B],
    [1, 5, z.W],
    [2, 5, z.B],
    [3, 5, z.O],
    [-4, 6, z.O],
    [-3, 6, z.B],
    [-2, 6, z.R],
    [-1, 6, z.B],
    [0, 6, z.B],
    [1, 6, z.B],
    [2, 6, z.B],
    [3, 6, z.O],
    [-4, 7, z.O],
    [-3, 7, z.F],
    [-2, 7, z.F],
    [-1, 7, z.F],
    [0, 7, z.F],
    [1, 7, z.F],
    [2, 7, z.O],
    [-3, 8, z.O],
    [-2, 8, z.F],
    [-1, 8, z.F],
    [0, 8, z.F],
    [1, 8, z.O],
    [-2, 9, z.O],
    [-1, 9, z.O],
    [0, 9, z.O],
    [-1, 10, z.O],
  ]);
}

function drawDocLoafer(ctx: CanvasRenderingContext2D, hx: number, hy: number): void {
  const z = DM;
  paintCells(ctx, hx, hy, [
    [-4, 3, z.O],
    [-3, 3, z.K],
    [-2, 3, z.K],
    [-1, 3, z.K],
    [0, 3, z.K],
    [1, 3, z.K],
    [2, 3, z.O],
    [-4, 4, z.O],
    [-3, 4, z.K],
    [-2, 4, z.K],
    [-1, 4, z.K],
    [0, 4, z.K],
    [1, 4, z.K],
    [2, 4, z.K],
    [3, 4, z.O],
    [-4, 5, z.O],
    [-3, 5, z.K],
    [-2, 5, z.K],
    [-1, 5, z.K],
    [0, 5, z.K],
    [1, 5, z.K],
    [2, 5, z.K],
    [3, 5, z.O],
    [-4, 6, z.O],
    [-3, 6, z.Y],
    [-2, 6, z.Y],
    [-1, 6, z.Y],
    [0, 6, z.Y],
    [1, 6, z.Y],
    [2, 6, z.Y],
    [3, 6, z.O],
    [-4, 7, z.O],
    [-3, 7, z.S],
    [-2, 7, z.S],
    [-1, 7, z.S],
    [0, 7, z.S],
    [1, 7, z.S],
    [2, 7, z.O],
    [-3, 8, z.O],
    [-2, 8, z.S],
    [-1, 8, z.S],
    [0, 8, z.S],
    [1, 8, z.O],
    [-2, 9, z.S],
    [-1, 9, z.S],
    [0, 9, z.S],
    [-1, 10, z.S],
  ]);
}

function drawHoka(ctx: CanvasRenderingContext2D, hx: number, hy: number): void {
  const z = HK;
  paintCells(ctx, hx, hy, [
    [-3, 3, z.O],
    [-2, 3, z.U],
    [-1, 3, z.Ud],
    [0, 3, z.U],
    [1, 3, z.O],
    [-4, 4, z.O],
    [-3, 4, z.U],
    [-2, 4, z.Ud],
    [-1, 4, z.U],
    [0, 4, z.U],
    [1, 4, z.Ud],
    [2, 4, z.O],
    [-4, 5, z.O],
    [-3, 5, z.F],
    [-2, 5, z.F],
    [-1, 5, z.Fd],
    [0, 5, z.F],
    [1, 5, z.F],
    [2, 5, z.O],
    [-4, 6, z.O],
    [-3, 6, z.F],
    [-2, 6, z.A],
    [-1, 6, z.Ad],
    [0, 6, z.A],
    [1, 6, z.F],
    [2, 6, z.F],
    [3, 6, z.O],
    [-4, 7, z.O],
    [-3, 7, z.Fd],
    [-2, 7, z.F],
    [-1, 7, z.F],
    [0, 7, z.F],
    [1, 7, z.F],
    [2, 7, z.O],
    [-3, 8, z.O],
    [-2, 8, z.F],
    [-1, 8, z.Fd],
    [0, 8, z.F],
    [1, 8, z.O],
    [-3, 9, z.R],
    [-2, 9, z.R],
    [-1, 9, z.O],
    [0, 9, z.R],
    [-2, 10, z.R],
    [-1, 10, z.O],
    [0, 10, z.R],
    [-1, 11, z.R],
  ]);
}

/** Grey mesh + N: narrow heel shaft, long cream sole bar toward toe. */
function drawNewBalance(ctx: CanvasRenderingContext2D, hx: number, hy: number): void {
  const z = NB;
  paintCells(ctx, hx, hy, [
    [-4, 3, z.O],
    [-3, 3, z.M],
    [-2, 3, z.Md],
    [-1, 3, z.M],
    [0, 3, z.M],
    [1, 3, z.O],
    [-4, 4, z.O],
    [-3, 4, z.Md],
    [-2, 4, z.N],
    [-1, 4, z.M],
    [0, 4, z.W],
    [1, 4, z.M],
    [2, 4, z.O],
    [-4, 5, z.O],
    [-3, 5, z.M],
    [-2, 5, z.N],
    [-1, 5, z.W],
    [0, 5, z.W],
    [1, 5, z.W],
    [2, 5, z.M],
    [3, 5, z.O],
    [-4, 6, z.O],
    [-3, 6, z.Ms],
    [-2, 6, z.M],
    [-1, 6, z.M],
    [0, 6, z.W],
    [1, 6, z.W],
    [2, 6, z.M],
    [3, 6, z.O],
    [-4, 7, z.O],
    [-3, 7, z.S],
    [-2, 7, z.W],
    [-1, 7, z.W],
    [0, 7, z.W],
    [1, 7, z.W],
    [2, 7, z.W],
    [3, 7, z.O],
    [-4, 8, z.O],
    [-3, 8, z.S],
    [-2, 8, z.W],
    [-1, 8, z.W],
    [0, 8, z.W],
    [1, 8, z.S],
    [2, 8, z.S],
    [3, 8, z.S],
    [4, 8, z.O],
    [-3, 9, z.O],
    [-2, 9, z.S],
    [-1, 9, z.S],
    [0, 9, z.S],
    [1, 9, z.S],
    [2, 9, z.S],
    [3, 9, z.S],
    [4, 9, z.O],
    [-3, 10, z.O],
    [-2, 10, z.B],
    [-1, 10, z.B],
    [0, 10, z.B],
    [1, 10, z.B],
    [2, 10, z.B],
    [3, 10, z.O],
    [-2, 11, z.B],
    [-1, 11, z.B],
    [0, 11, z.B],
    [1, 11, z.B],
    [2, 11, z.B],
  ]);
}

const DRAWERS: Record<ShoeKind, (ctx: CanvasRenderingContext2D, hx: number, hy: number) => void> = {
  timberland: drawTimberland,
  timberlandBlack: drawTimberlandBlack,
  jordan1: drawJordan1,
  dunk: drawDunk,
  margiela: drawMargiela,
  vans: drawVans,
  docLoafer: drawDocLoafer,
  hoka: drawHoka,
  newBalance: drawNewBalance,
};

/**
 * Draw pixel shoe in leg local space (same transform stack as drawLeg).
 * `mirror` flips for the outward-facing foot.
 */
export function drawShoeOnLeg(
  ctx: CanvasRenderingContext2D,
  kind: ShoeKind,
  hipX: number,
  hipY: number,
  ox: number,
  oy: number,
  mirror: boolean,
): void {
  ctx.save();
  ctx.translate(hipX + ox, hipY + oy);
  ctx.scale(LEG_SHOE_SCALE, LEG_SHOE_SCALE * SHOE_VERTICAL_SCALE);
  ctx.translate(-hipX, -hipY);
  if (mirror) {
    ctx.translate(hipX * 2 + 1, 0);
    ctx.scale(-1, 1);
  }
  DRAWERS[kind](ctx, hipX, hipY);
  ctx.restore();
}

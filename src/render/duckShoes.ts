import type { Duck } from "../sim/types";

/** Must match chosenDuck leg foot scale. */
export const LEG_SHOE_SCALE = 1.52;

export type ShoeKind =
  | "timberland"
  | "jordan1"
  | "dunk"
  | "margiela"
  | "vans"
  | "docLoafer"
  | "hoka"
  | "newBalance";

const SHOE_ORDER: readonly ShoeKind[] = [
  "timberland",
  "jordan1",
  "dunk",
  "margiela",
  "vans",
  "docLoafer",
  "hoka",
  "newBalance",
];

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

/** Timberland-style wheat boot */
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

/** Jordan 1-ish high: black toe, red panels, white mid */
const J1 = {
  O: "#0a0806",
  K: "#121010",
  R: "#a81820",
  Rd: "#781018",
  W: "#e8e4dc",
  G: "#c8c4bc",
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
  const z = TB;
  paintCells(ctx, hx, hy, [
    [-3, 3, z.O],
    [-2, 3, z.B],
    [-1, 3, z.B],
    [0, 3, z.B],
    [1, 3, z.B],
    [2, 3, z.B],
    [3, 3, z.O],
    [-4, 4, z.O],
    [-3, 4, z.T],
    [-2, 4, z.Td],
    [-1, 4, z.T],
    [0, 4, z.T],
    [1, 4, z.T],
    [2, 4, z.Td],
    [3, 4, z.T],
    [4, 4, z.O],
    [-4, 5, z.O],
    [-3, 5, z.T],
    [-2, 5, z.W],
    [-1, 5, z.Y],
    [0, 5, z.W],
    [1, 5, z.Y],
    [2, 5, z.W],
    [3, 5, z.T],
    [4, 5, z.O],
    [-4, 6, z.O],
    [-3, 6, z.T],
    [-2, 6, z.L],
    [-1, 6, z.T],
    [0, 6, z.Td],
    [1, 6, z.T],
    [2, 6, z.T],
    [3, 6, z.T],
    [4, 6, z.O],
    [-4, 7, z.O],
    [-3, 7, z.S],
    [-2, 7, z.S],
    [-1, 7, z.S],
    [0, 7, z.S],
    [1, 7, z.S],
    [2, 7, z.S],
    [3, 7, z.S],
    [4, 7, z.O],
    [-3, 8, z.Sl],
    [-2, 8, z.O],
    [-1, 8, z.Sl],
    [0, 8, z.O],
    [1, 8, z.Sl],
    [2, 8, z.O],
    [3, 8, z.Sl],
  ]);
}

function drawJordan1(ctx: CanvasRenderingContext2D, hx: number, hy: number): void {
  const z = J1;
  paintCells(ctx, hx, hy, [
    [-3, 3, z.O],
    [-2, 3, z.K],
    [-1, 3, z.K],
    [0, 3, z.K],
    [1, 3, z.K],
    [2, 3, z.K],
    [3, 3, z.O],
    [-4, 4, z.O],
    [-3, 4, z.K],
    [-2, 4, z.R],
    [-1, 4, z.Rd],
    [0, 4, z.R],
    [1, 4, z.R],
    [2, 4, z.Rd],
    [3, 4, z.K],
    [4, 4, z.O],
    [-4, 5, z.O],
    [-3, 5, z.K],
    [-2, 5, z.R],
    [-1, 5, z.W],
    [0, 5, z.W],
    [1, 5, z.R],
    [2, 5, z.R],
    [3, 5, z.K],
    [4, 5, z.O],
    [-4, 6, z.O],
    [-3, 6, z.K],
    [-2, 6, z.K],
    [-1, 6, z.W],
    [0, 6, z.W],
    [1, 6, z.R],
    [2, 6, z.K],
    [3, 6, z.K],
    [4, 6, z.O],
    [-4, 7, z.O],
    [-3, 7, z.G],
    [-2, 7, z.W],
    [-1, 7, z.W],
    [0, 7, z.W],
    [1, 7, z.W],
    [2, 7, z.W],
    [3, 7, z.G],
    [4, 7, z.O],
    [-3, 8, z.K],
    [-2, 8, z.K],
    [-1, 8, z.K],
    [0, 8, z.K],
    [1, 8, z.K],
    [2, 8, z.K],
    [3, 8, z.K],
  ]);
}

function drawDunk(ctx: CanvasRenderingContext2D, hx: number, hy: number): void {
  const z = DK;
  paintCells(ctx, hx, hy, [
    [-4, 3, z.O],
    [-3, 3, z.G],
    [-2, 3, z.G],
    [-1, 3, z.G],
    [0, 3, z.G],
    [1, 3, z.G],
    [2, 3, z.G],
    [3, 3, z.G],
    [4, 3, z.O],
    [-4, 4, z.O],
    [-3, 4, z.Gd],
    [-2, 4, z.W],
    [-1, 4, z.W],
    [0, 4, z.W],
    [1, 4, z.W],
    [2, 4, z.W],
    [3, 4, z.G],
    [4, 4, z.O],
    [-4, 5, z.O],
    [-3, 5, z.G],
    [-2, 5, z.W],
    [-1, 5, z.G],
    [0, 5, z.G],
    [1, 5, z.W],
    [2, 5, z.W],
    [3, 5, z.Gd],
    [4, 5, z.O],
    [-4, 6, z.O],
    [-3, 6, z.S],
    [-2, 6, z.W],
    [-1, 6, z.W],
    [0, 6, z.W],
    [1, 6, z.W],
    [2, 6, z.W],
    [3, 6, z.S],
    [4, 6, z.O],
    [-3, 7, z.O],
    [-2, 7, z.O],
    [-1, 7, z.O],
    [0, 7, z.O],
    [1, 7, z.O],
    [2, 7, z.O],
    [3, 7, z.O],
  ]);
}

function drawMargiela(ctx: CanvasRenderingContext2D, hx: number, hy: number): void {
  const z = MM;
  paintCells(ctx, hx, hy, [
    [-4, 3, z.O],
    [-3, 3, z.C],
    [-2, 3, z.C],
    [-1, 3, z.C],
    [0, 3, z.C],
    [1, 3, z.C],
    [2, 3, z.C],
    [3, 3, z.C],
    [4, 3, z.O],
    [-4, 4, z.O],
    [-3, 4, z.Cd],
    [-2, 4, z.C],
    [-1, 4, z.L],
    [0, 4, z.O],
    [1, 4, z.L],
    [2, 4, z.C],
    [3, 4, z.Cd],
    [4, 4, z.O],
    [-4, 5, z.O],
    [-3, 5, z.C],
    [-2, 5, z.C],
    [-1, 5, z.O],
    [0, 5, z.O],
    [1, 5, z.O],
    [2, 5, z.C],
    [3, 5, z.C],
    [4, 5, z.O],
    [-4, 6, z.O],
    [-3, 6, z.C],
    [-2, 6, z.C],
    [-1, 6, z.C],
    [0, 6, z.O],
    [1, 6, z.C],
    [2, 6, z.C],
    [3, 6, z.C],
    [4, 6, z.O],
    [-4, 7, z.O],
    [-3, 7, z.Cd],
    [-2, 7, z.Cd],
    [-1, 7, z.Cd],
    [0, 7, z.O],
    [1, 7, z.Cd],
    [2, 7, z.Cd],
    [3, 7, z.Cd],
    [4, 7, z.O],
    [-3, 8, z.C],
    [-2, 8, z.O],
    [-1, 8, z.C],
    [0, 8, z.O],
    [1, 8, z.C],
    [2, 8, z.O],
    [3, 8, z.C],
  ]);
}

function drawVans(ctx: CanvasRenderingContext2D, hx: number, hy: number): void {
  const z = VN;
  paintCells(ctx, hx, hy, [
    [-4, 3, z.O],
    [-3, 3, z.B],
    [-2, 3, z.B],
    [-1, 3, z.B],
    [0, 3, z.B],
    [1, 3, z.B],
    [2, 3, z.B],
    [3, 3, z.B],
    [4, 3, z.O],
    [-4, 4, z.O],
    [-3, 4, z.B],
    [-2, 4, z.W],
    [-1, 4, z.W],
    [0, 4, z.W],
    [1, 4, z.W],
    [2, 4, z.W],
    [3, 4, z.B],
    [4, 4, z.O],
    [-4, 5, z.O],
    [-3, 5, z.B],
    [-2, 5, z.W],
    [-1, 5, z.B],
    [0, 5, z.B],
    [1, 5, z.B],
    [2, 5, z.W],
    [3, 5, z.B],
    [4, 5, z.O],
    [-4, 6, z.O],
    [-3, 6, z.B],
    [-2, 6, z.R],
    [-1, 6, z.B],
    [0, 6, z.B],
    [1, 6, z.B],
    [2, 6, z.B],
    [3, 6, z.B],
    [4, 6, z.O],
    [-4, 7, z.O],
    [-3, 7, z.F],
    [-2, 7, z.F],
    [-1, 7, z.F],
    [0, 7, z.F],
    [1, 7, z.F],
    [2, 7, z.F],
    [3, 7, z.F],
    [4, 7, z.O],
    [-3, 8, z.O],
    [-2, 8, z.O],
    [-1, 8, z.O],
    [0, 8, z.O],
    [1, 8, z.O],
    [2, 8, z.O],
    [3, 8, z.O],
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
    [2, 3, z.K],
    [3, 3, z.K],
    [4, 3, z.O],
    [-4, 4, z.O],
    [-3, 4, z.K],
    [-2, 4, z.K],
    [-1, 4, z.K],
    [0, 4, z.K],
    [1, 4, z.K],
    [2, 4, z.K],
    [3, 4, z.K],
    [4, 4, z.O],
    [-4, 5, z.O],
    [-3, 5, z.K],
    [-2, 5, z.K],
    [-1, 5, z.K],
    [0, 5, z.K],
    [1, 5, z.K],
    [2, 5, z.K],
    [3, 5, z.K],
    [4, 5, z.O],
    [-4, 6, z.O],
    [-3, 6, z.Y],
    [-2, 6, z.Y],
    [-1, 6, z.Y],
    [0, 6, z.Y],
    [1, 6, z.Y],
    [2, 6, z.Y],
    [3, 6, z.Y],
    [4, 6, z.O],
    [-4, 7, z.O],
    [-3, 7, z.S],
    [-2, 7, z.S],
    [-1, 7, z.S],
    [0, 7, z.S],
    [1, 7, z.S],
    [2, 7, z.S],
    [3, 7, z.S],
    [4, 7, z.O],
    [-3, 8, z.S],
    [-2, 8, z.S],
    [-1, 8, z.S],
    [0, 8, z.S],
    [1, 8, z.S],
    [2, 8, z.S],
    [3, 8, z.S],
  ]);
}

function drawHoka(ctx: CanvasRenderingContext2D, hx: number, hy: number): void {
  const z = HK;
  paintCells(ctx, hx, hy, [
    [-3, 3, z.O],
    [-2, 3, z.U],
    [-1, 3, z.Ud],
    [0, 3, z.U],
    [1, 3, z.Ud],
    [2, 3, z.U],
    [3, 3, z.O],
    [-4, 4, z.O],
    [-3, 4, z.U],
    [-2, 4, z.Ud],
    [-1, 4, z.U],
    [0, 4, z.U],
    [1, 4, z.U],
    [2, 4, z.Ud],
    [3, 4, z.U],
    [4, 4, z.O],
    [-4, 5, z.O],
    [-3, 5, z.F],
    [-2, 5, z.F],
    [-1, 5, z.Fd],
    [0, 5, z.F],
    [1, 5, z.Fd],
    [2, 5, z.F],
    [3, 5, z.F],
    [4, 5, z.O],
    [-4, 6, z.O],
    [-3, 6, z.F],
    [-2, 6, z.A],
    [-1, 6, z.Ad],
    [0, 6, z.A],
    [1, 6, z.Ad],
    [2, 6, z.A],
    [3, 6, z.F],
    [4, 6, z.O],
    [-4, 7, z.O],
    [-3, 7, z.Fd],
    [-2, 7, z.F],
    [-1, 7, z.F],
    [0, 7, z.F],
    [1, 7, z.F],
    [2, 7, z.F],
    [3, 7, z.Fd],
    [4, 7, z.O],
    [-4, 8, z.O],
    [-3, 8, z.F],
    [-2, 8, z.F],
    [-1, 8, z.Fd],
    [0, 8, z.Fd],
    [1, 8, z.F],
    [2, 8, z.F],
    [3, 8, z.F],
    [4, 8, z.O],
    [-3, 9, z.R],
    [-2, 9, z.R],
    [-1, 9, z.O],
    [0, 9, z.O],
    [1, 9, z.R],
    [2, 9, z.R],
    [3, 9, z.R],
  ]);
}

function drawNewBalance(ctx: CanvasRenderingContext2D, hx: number, hy: number): void {
  const z = NB;
  paintCells(ctx, hx, hy, [
    [-4, 3, z.O],
    [-3, 3, z.M],
    [-2, 3, z.Md],
    [-1, 3, z.M],
    [0, 3, z.M],
    [1, 3, z.M],
    [2, 3, z.Md],
    [3, 3, z.M],
    [4, 3, z.O],
    [-4, 4, z.O],
    [-3, 4, z.Md],
    [-2, 4, z.N],
    [-1, 4, z.M],
    [0, 4, z.W],
    [1, 4, z.M],
    [2, 4, z.N],
    [3, 4, z.Md],
    [4, 4, z.O],
    [-4, 5, z.O],
    [-3, 5, z.M],
    [-2, 5, z.N],
    [-1, 5, z.W],
    [0, 5, z.W],
    [1, 5, z.W],
    [2, 5, z.N],
    [3, 5, z.M],
    [4, 5, z.O],
    [-4, 6, z.O],
    [-3, 6, z.Ms],
    [-2, 6, z.M],
    [-1, 6, z.M],
    [0, 6, z.M],
    [1, 6, z.M],
    [2, 6, z.M],
    [3, 6, z.Ms],
    [4, 6, z.O],
    [-4, 7, z.O],
    [-3, 7, z.S],
    [-2, 7, z.W],
    [-1, 7, z.W],
    [0, 7, z.W],
    [1, 7, z.W],
    [2, 7, z.W],
    [3, 7, z.S],
    [4, 7, z.O],
    [-4, 8, z.O],
    [-3, 8, z.S],
    [-2, 8, z.S],
    [-1, 8, z.S],
    [0, 8, z.S],
    [1, 8, z.S],
    [2, 8, z.S],
    [3, 8, z.S],
    [4, 8, z.O],
    [-3, 9, z.B],
    [-2, 9, z.B],
    [-1, 9, z.B],
    [0, 9, z.B],
    [1, 9, z.B],
    [2, 9, z.B],
    [3, 9, z.B],
  ]);
}

const DRAWERS: Record<ShoeKind, (ctx: CanvasRenderingContext2D, hx: number, hy: number) => void> = {
  timberland: drawTimberland,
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
  ctx.scale(LEG_SHOE_SCALE, LEG_SHOE_SCALE);
  ctx.translate(-hipX, -hipY);
  if (mirror) {
    ctx.translate(hipX * 2 + 1, 0);
    ctx.scale(-1, 1);
  }
  DRAWERS[kind](ctx, hipX, hipY);
  ctx.restore();
}

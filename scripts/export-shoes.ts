/**
 * Renders each shoe kind to PNG (transparent background) under assets/shoes/.
 * Run: npm run export-shoes
 */
import { createCanvas } from "@napi-rs/canvas";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ALL_SHOE_KINDS, drawShoeOnLeg, type ShoeKind } from "../src/render/duckShoes.ts";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = join(__dirname, "..", "assets", "shoes");

/** Hip anchor matches in-game leg attachment; tweak if sprites clip. */
const HIP_X = 22;
const HIP_Y = 6;
const CELL_W = 58;
const CELL_H = 50;
const GAP = 4;

function drawOne(kind: ShoeKind, mirror: boolean): Buffer {
  const canvas = createCanvas(CELL_W, CELL_H);
  const ctx = canvas.getContext("2d");
  drawShoeOnLeg(ctx as unknown as CanvasRenderingContext2D, kind, HIP_X, HIP_Y, 0, 0, mirror);
  return canvas.toBuffer("image/png");
}

mkdirSync(OUT_DIR, { recursive: true });

for (const kind of ALL_SHOE_KINDS) {
  const buf = drawOne(kind, false);
  writeFileSync(join(OUT_DIR, `${kind}.png`), buf);
  console.log("wrote", `${kind}.png`);
}

const sheetW = ALL_SHOE_KINDS.length * CELL_W + (ALL_SHOE_KINDS.length - 1) * GAP;
const sheetH = CELL_H;
const sheet = createCanvas(sheetW, sheetH);
const sctx = sheet.getContext("2d");

let x = 0;
for (const kind of ALL_SHOE_KINDS) {
  const cell = createCanvas(CELL_W, CELL_H);
  const cctx = cell.getContext("2d");
  drawShoeOnLeg(cctx as unknown as CanvasRenderingContext2D, kind, HIP_X, HIP_Y, 0, 0, false);
  sctx.drawImage(cell, x, 0);
  x += CELL_W + GAP;
}

writeFileSync(join(OUT_DIR, "sheet.png"), sheet.toBuffer("image/png"));
console.log("wrote sheet.png");

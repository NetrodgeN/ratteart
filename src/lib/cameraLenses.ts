/* Расположение объективов в вырезе под камеру — по форме выреза. Единицы — мм холста. */

import type { Camera } from "@/lib/caseDesign";

export type Lens = { cx: number; cy: number; r: number };

/** Треугольник объективов: два слева друг над другом, один правее посередине */
const triangle = (x: number, y: number, width: number, height: number, r: number): Lens[] => [
  { cx: x + width * 0.3, cy: y + height * 0.28, r },
  { cx: x + width * 0.3, cy: y + height * 0.72, r },
  { cx: x + width * 0.72, cy: y + height * 0.5, r },
];

export function lensesFor({ x, y, width, height, shape }: Camera): Lens[] {
  const min = Math.min(width, height);
  // Треугольник в квадрате слева, как у iPhone 17 Pro
  if (shape === "plateau") return triangle(x, y, height, height, height * 0.2);
  if (shape === "circle") return [{ cx: x + width / 2, cy: y + height / 2, r: min * 0.3 }];
  if (shape === "bar" || (shape !== "square" && width > height)) {
    return [0.25, 0.5, 0.75].map((k) => ({
      cx: x + width * k,
      cy: y + height / 2,
      r: height * 0.3,
    }));
  }
  if (shape === "pill")
    return [0.2, 0.5, 0.8].map((k) => ({ cx: x + width / 2, cy: y + height * k, r: width * 0.32 }));
  return triangle(x, y, width, height, min * 0.2);
}

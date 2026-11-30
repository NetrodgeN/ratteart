import { distance, middle, type Point } from "@/lib/canvasGeometry";

/* Приближение картинки в рамке: масштаб и сдвиг. Сдвиг считается от центра рамки в пикселях,
   картинка масштабируется вокруг своего центра (transform: translate(x, y) scale(scale)) */

export type ZoomView = { scale: number; x: number; y: number };
export type Size = { width: number; height: number };
/** Положение пальцев: центр (между пальцами) и расстояние между ними; у одного пальца span = 1 */
export type Grip = { center: Point; span: number };

export const MIN_SCALE = 1;
export const MAX_SCALE = 4;
export const NO_ZOOM: ZoomView = { scale: MIN_SCALE, x: 0, y: 0 };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Масштаб в пределах и картинка без пустых полей по краям рамки */
export function clampView(view: ZoomView, size: Size): ZoomView {
  const scale = clamp(view.scale, MIN_SCALE, MAX_SCALE);
  const maxX = ((scale - 1) * size.width) / 2;
  const maxY = ((scale - 1) * size.height) / 2;
  // + 0 превращает -0 в 0: при масштабе 1 сдвиг ровно нулевой
  return { scale, x: clamp(view.x, -maxX, maxX) + 0, y: clamp(view.y, -maxY, maxY) + 0 };
}

/** Точка картинки, которая при виде start была под from, переезжает под to в масштабе scale */
function anchor(start: ZoomView, from: Point, to: Point, scale: number, size: Size): ZoomView {
  const next = clamp(scale, MIN_SCALE, MAX_SCALE);
  return clampView(
    {
      scale: next,
      x: to.x - ((from.x - start.x) / start.scale) * next,
      y: to.y - ((from.y - start.y) / start.scale) * next,
    },
    size,
  );
}

/** Новый масштаб, точка под point остаётся на месте (колесо, кнопки, касание) */
export const zoomAt = (view: ZoomView, point: Point, scale: number, size: Size) =>
  anchor(view, point, point, scale, size);

/** Пальцы сдвинулись и/или раздвинулись от from до to: картинка едет и масштабируется вместе с ними */
export const followGrip = (start: ZoomView, from: Grip, to: Grip, size: Size) =>
  anchor(start, from.center, to.center, (start.scale * to.span) / from.span, size);

/** Центр и размах для одного или двух указателей */
export function gripOf(points: Point[]): Grip {
  const [a, b] = points;
  return b ? { center: middle(a, b), span: distance(a, b) || 1 } : { center: a, span: 1 };
}

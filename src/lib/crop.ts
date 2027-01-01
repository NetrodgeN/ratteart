import type { Point } from "@/lib/canvasGeometry";
import type { Size } from "@/lib/zoomView";

/* Кадр: какая часть фото видна в ячейке мозаики. Хранится в долях, а не в пикселях, поэтому одинаков
   в окне «Кадр» админки, на сайте и на телефоне, а после замены файла не выходит за его край */

/** x, y — положение в процентах: 0 — виден левый (верхний) край фото, 100 — правый (нижний).
    zoom — масштаб поверх «фото заполняет ячейку» */
export type Crop = { x: number; y: number; zoom: number };

export const MAX_CROP_ZOOM = 3;
/** Без кадрирования: фото заполняет ячейку, обрезано по центру */
export const NO_CROP: Crop = { x: 50, y: 50, zoom: 1 };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const clampCrop = ({ x, y, zoom }: Crop): Crop => ({
  x: clamp(x, 0, 100),
  y: clamp(y, 0, 100),
  zoom: clamp(zoom, 1, MAX_CROP_ZOOM),
});

/** Кадр из базы. Поле JSON: может быть пустым или с чем угодно — тогда кадр по центру */
export function parseCrop(value: unknown): Crop {
  if (!value || typeof value !== "object") return NO_CROP;
  const { x, y, zoom } = value as Partial<Record<keyof Crop, unknown>>;
  if (![x, y, zoom].every(Number.isFinite)) return NO_CROP;
  return clampCrop({ x, y, zoom } as Crop);
}

/** Насколько фото пропорций ratio выступает за рамку по каждой оси */
function overflow(frame: Size, ratio: number, zoom: number): Size {
  const width = Math.max(frame.width, frame.height * ratio) * zoom;
  return { width: width - frame.width, height: width / ratio - frame.height };
}

/** Меньше полпикселя — запаса нет: двигать по этой оси нечего */
const NO_ROOM = 0.5;

/** Фото потянули на delta пикселей рамки: оно едет за указателем и останавливается у края */
export function moveCrop(crop: Crop, delta: Point, frame: Size, ratio: number): Crop {
  const room = overflow(frame, ratio, crop.zoom);
  return clampCrop({
    x: room.width < NO_ROOM ? crop.x : crop.x - (delta.x / room.width) * 100,
    y: room.height < NO_ROOM ? crop.y : crop.y - (delta.y / room.height) * 100,
    zoom: crop.zoom,
  });
}

/** Новый масштаб; точка фото в центре рамки остаётся в центре */
export function zoomCrop(crop: Crop, zoom: number, frame: Size, ratio: number): Crop {
  const next = clamp(zoom, 1, MAX_CROP_ZOOM);
  const before = overflow(frame, ratio, crop.zoom);
  const after = overflow(frame, ratio, next);
  const axis = (position: number, side: number, from: number, to: number) => {
    if (to < NO_ROOM) return 50;
    const center = ((position / 100) * from + side / 2) / (from + side);
    return ((center * (to + side) - side / 2) / to) * 100;
  };
  return clampCrop({
    x: axis(crop.x, frame.width, before.width, after.width),
    y: axis(crop.y, frame.height, before.height, after.height),
    zoom: next,
  });
}

/** Стиль фото с object-fit: cover. Масштаб — свойством scale: transform занят наведением */
export function cropStyle({ x, y, zoom }: Crop) {
  const position = `${x}% ${y}%`;
  return { objectPosition: position, transformOrigin: position, scale: String(zoom) };
}

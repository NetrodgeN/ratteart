/* Геометрия редактора чехла: чистые функции «было + движение указателя → стало».
   Единицы — миллиметры холста, углы — градусы по часовой. Ничего не знают про DOM и React,
   поэтому их же можно звать из кнопок и клавиатуры. */

import { type Camera, clampCamera, type Flash, type Layer, type PhoneSize } from "@/lib/caseDesign";
import { clampFlash } from "@/lib/flash";

export type Point = { x: number; y: number };
/** Какие направляющие показать: x — вертикальная ось чехла, y — горизонтальная */
export type Guides = { x: boolean; y: boolean };

export const NO_GUIDES: Guides = { x: false, y: false };
/** Картинку нельзя сжать меньше, мм */
export const MIN_LAYER_SIZE = 5;
/** Щипком поворот притягивается к 0°/90°/180°/270°, если до них меньше стольких градусов */
const PINCH_SNAP_DEG = 6;

const rad = (deg: number) => (deg * Math.PI) / 180;
const normalizeDeg = (deg: number) => ((deg % 360) + 360) % 360;

export function rotatePoint(point: Point, deg: number): Point {
  const cos = Math.cos(rad(deg));
  const sin = Math.sin(rad(deg));
  return { x: point.x * cos - point.y * sin, y: point.x * sin + point.y * cos };
}

export const distance = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);
export const angleDeg = (a: Point, b: Point) => (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
export const middle = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

/** Сдвиг картинки; центр примагничивается к центру чехла ближе snap мм */
export function moveLayer(
  base: Layer,
  delta: Point,
  phone: PhoneSize,
  snap: number,
): { layer: Layer; guides: Guides } {
  let cx = base.cx + delta.x;
  let cy = base.cy + delta.y;
  const guides = {
    x: Math.abs(cx - phone.width / 2) < snap,
    y: Math.abs(cy - phone.height / 2) < snap,
  };
  if (guides.x) cx = phone.width / 2;
  if (guides.y) cy = phone.height / 2;
  return { layer: { ...base, cx, cy }, guides };
}

/** Сдвиг выреза под камеру; его центр примагничивается к вертикальной оси чехла, вырез не заходит на рамку */
export function moveCamera(
  base: Camera,
  delta: Point,
  phone: PhoneSize,
  snap: number,
): { camera: Camera; guides: Guides } {
  let x = base.x + delta.x;
  const y = base.y + delta.y;
  const snapX = Math.abs(x + base.width / 2 - phone.width / 2) < snap;
  if (snapX) x = phone.width / 2 - base.width / 2;
  return { camera: clampCamera({ ...base, x, y }, phone), guides: { x: snapX, y: false } };
}

/** Сдвиг выреза под вспышку; центр примагничивается к вертикальной оси чехла, вырез не выходит за край */
export function moveFlash(
  base: Flash,
  delta: Point,
  phone: PhoneSize,
  snap: number,
): { flash: Flash; guides: Guides } {
  let cx = base.cx + delta.x;
  const snapX = Math.abs(cx - phone.width / 2) < snap;
  if (snapX) cx = phone.width / 2;
  return {
    flash: clampFlash({ ...base, cx, cy: base.cy + delta.y }, phone),
    guides: { x: snapX, y: false },
  };
}

/** Поворот за ручку над картинкой: ручка смотрит на point. step — шаг 15° (Shift) */
export function rotateLayer(base: Layer, point: Point, step: boolean): Layer {
  let angle = angleDeg({ x: base.cx, y: base.cy }, point) + 90;
  if (step) angle = Math.round(angle / 15) * 15;
  return { ...base, rotation: normalizeDeg(angle) };
}

/** Угол, противоположный тянущемуся при ресайзе: он стоит на месте. corner — {±1, ±1} */
export function resizeAnchor(layer: Layer, corner: Point): Point {
  const offset = rotatePoint(
    { x: (-corner.x * layer.width) / 2, y: (-corner.y * layer.height) / 2 },
    layer.rotation,
  );
  return { x: layer.cx + offset.x, y: layer.cy + offset.y };
}

/** Ресайз за угол corner, пока противоположный угол anchor на месте. free — без сохранения пропорций (Shift) */
export function resizeLayer(
  base: Layer,
  corner: Point,
  anchor: Point,
  point: Point,
  free: boolean,
): Layer {
  const local = rotatePoint({ x: point.x - anchor.x, y: point.y - anchor.y }, -base.rotation);
  let width: number;
  let height: number;
  if (free) {
    width = Math.max(MIN_LAYER_SIZE, corner.x * local.x);
    height = Math.max(MIN_LAYER_SIZE, corner.y * local.y);
  } else {
    // Проецируем курсор на диагональ — пропорции сохраняются
    const diag = { x: corner.x * base.width, y: corner.y * base.height };
    const scale = Math.max(
      (local.x * diag.x + local.y * diag.y) / (diag.x ** 2 + diag.y ** 2),
      minScale(base),
    );
    width = base.width * scale;
    height = base.height * scale;
  }
  const offset = rotatePoint(
    { x: (corner.x * width) / 2, y: (corner.y * height) / 2 },
    base.rotation,
  );
  return { ...base, width, height, cx: anchor.x + offset.x, cy: anchor.y + offset.y };
}

/** Начало щипка: середина между пальцами, расстояние и угол линии между ними */
export type PinchStart = { mid: Point; distance: number; angle: number };

export const pinchStart = (a: Point, b: Point): PinchStart => ({
  mid: middle(a, b),
  distance: Math.max(distance(a, b), 0.1),
  angle: angleDeg(a, b),
});

/** Щипок: масштаб, поворот и сдвиг сразу. Точка картинки под пальцами остаётся под ними */
export function pinchLayer(base: Layer, start: PinchStart, a: Point, b: Point): Layer {
  const scale = Math.max(distance(a, b) / start.distance, minScale(base));
  let turn = angleDeg(a, b) - start.angle;
  let rotation = normalizeDeg(base.rotation + turn);
  // На телефоне нет Shift — вместо шага 15° притягиваем к прямым углам
  const straight = Math.round(rotation / 90) * 90;
  if (Math.abs(rotation - straight) < PINCH_SNAP_DEG) {
    turn += straight - rotation;
    rotation = straight % 360;
  }
  // Центр поворачивается и масштабируется вокруг середины между пальцами
  const mid = middle(a, b);
  const offset = rotatePoint({ x: base.cx - start.mid.x, y: base.cy - start.mid.y }, turn);
  return {
    ...base,
    width: base.width * scale,
    height: base.height * scale,
    rotation,
    cx: mid.x + offset.x * scale,
    cy: mid.y + offset.y * scale,
  };
}

const minScale = (layer: Layer) => MIN_LAYER_SIZE / Math.min(layer.width, layer.height);

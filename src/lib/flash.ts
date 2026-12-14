/* Вырез под вспышку: круглое отверстие в чехле, поверх картинки, как вырез под камеру. Единицы — мм. */

import { type Camera, CUTOUT_RIM, type Flash, frameOf, type PhoneSize } from "@/lib/caseDesign";

/** Пределы диаметра выреза, мм: отверстие под вспышку обычно 6–8 мм, больше — уже объектив */
export const FLASH_LIMITS = { min: 4, max: 12 };
/** Диаметр новой вспышки, мм */
const DEFAULT_DIAMETER = 7;
/** Зазор между вспышкой и вырезом камеры при добавлении, мм */
const GAP = 3;

const round = (value: number) => Math.round(value * 10) / 10;
const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

/** Не даём вспышке выйти за пределы диаметра и на рамку чехла: круг с бортиком остаётся внутри
    скруглённого внутреннего контура рамки (как в CaseArt), в том числе в углах */
export function clampFlash(flash: Flash, phone: PhoneSize): Flash {
  const diameter = clamp(flash.diameter, FLASH_LIMITS.min, FLASH_LIMITS.max);
  const frame = frameOf(phone);
  const reach = diameter / 2 + CUTOUT_RIM;
  // Допустимые центры — скруглённый прямоугольник: контур рамки, сжатый на reach.
  // Если скругление контура меньше reach, углы допустимой области острые
  const corner = Math.max(phone.radius - frame, reach);
  const inset = frame + corner;
  // Ближайшая точка «скелета» (контур, сжатый на радиус скругления) и расстояние от неё до центра
  const anchor = {
    x: clamp(flash.cx, inset, phone.width - inset),
    y: clamp(flash.cy, inset, phone.height - inset),
  };
  const dx = flash.cx - anchor.x;
  const dy = flash.cy - anchor.y;
  const distance = Math.hypot(dx, dy);
  const allowed = corner - reach;
  const k = distance > allowed ? allowed / distance : 1;
  return { diameter, cx: anchor.x + dx * k, cy: anchor.y + dy * k };
}

/** Круг вспышки с бортиком не задевает вырез камеры с его бортиком (скругление выреза не учитываем:
    так проверка только строже) */
const clearOfCamera = (flash: Flash, camera: Camera) => {
  const dx = Math.max(camera.x - flash.cx, 0, flash.cx - camera.x - camera.width);
  const dy = Math.max(camera.y - flash.cy, 0, flash.cy - camera.y - camera.height);
  return Math.hypot(dx, dy) >= flash.diameter / 2 + CUTOUT_RIM * 2;
};

/** Новая вспышка рядом с камерой, снаружи выреза (внутри него отверстие уже есть): справа, слева,
    под вырезом или над ним — первое место, которое после ограничения рамкой не задевает вырез */
export function flashPreset(camera: Camera, phone: PhoneSize): Flash {
  const r = DEFAULT_DIAMETER / 2;
  const offset = GAP + r;
  const top = camera.y + r;
  const middle = camera.x + camera.width / 2;
  const candidates = [
    { cx: camera.x + camera.width + offset, cy: top },
    { cx: camera.x - offset, cy: top },
    { cx: middle, cy: camera.y + camera.height + offset },
    { cx: middle, cy: camera.y - offset },
  ].map(({ cx, cy }) =>
    clampFlash({ cx: round(cx), cy: round(cy), diameter: DEFAULT_DIAMETER }, phone),
  );
  // Места нет нигде (вырез почти во весь чехол) — вспышка ляжет на вырез, её можно сдвинуть
  return candidates.find((flash) => clearOfCamera(flash, camera)) ?? candidates[2];
}

/** Новый диаметр с сохранением центра */
export const resizeFlash = (flash: Flash, diameter: number, phone: PhoneSize): Flash =>
  clampFlash({ ...flash, diameter }, phone);

/* Вырез под вспышку: круглое отверстие в чехле, поверх картинки, как вырез под камеру. Единицы — мм. */

import { type Camera, CUTOUT_RIM, type Flash, frameOf, type PhoneSize } from "@/lib/caseDesign";

/** Пределы диаметра выреза, мм: отверстие под вспышку обычно 6–8 мм, больше — уже объектив */
export const FLASH_LIMITS = { min: 4, max: 12 };
/** Диаметр новой вспышки, мм */
const DEFAULT_DIAMETER = 7;
/** Зазор между вспышкой и вырезом камеры при добавлении, мм */
const GAP = 3;

const round = (value: number) => Math.round(value * 10) / 10;

/** Не даём вспышке выйти за пределы диаметра и на рамку чехла: отверстие в бортике бессмысленно */
export function clampFlash(flash: Flash, phone: PhoneSize): Flash {
  const diameter = Math.min(Math.max(flash.diameter, FLASH_LIMITS.min), FLASH_LIMITS.max);
  const edge = frameOf(phone) + diameter / 2 + CUTOUT_RIM;
  return {
    diameter,
    cx: Math.min(Math.max(flash.cx, edge), phone.width - edge),
    cy: Math.min(Math.max(flash.cy, edge), phone.height - edge),
  };
}

/** Новая вспышка рядом с камерой, снаружи выреза (внутри него отверстие уже есть):
    справа, если влезает в рамку, иначе слева, иначе под вырезом */
export function flashPreset(camera: Camera, phone: PhoneSize): Flash {
  const r = DEFAULT_DIAMETER / 2;
  const offset = GAP + r;
  const top = camera.y + r;
  const edge = frameOf(phone) + r + CUTOUT_RIM;
  const inside = (cx: number) => cx >= edge && cx <= phone.width - edge;
  const right = camera.x + camera.width + offset;
  const left = camera.x - offset;
  const place = inside(right)
    ? { cx: right, cy: top }
    : inside(left)
      ? { cx: left, cy: top }
      : { cx: camera.x + camera.width / 2, cy: camera.y + camera.height + offset };
  return clampFlash(
    { cx: round(place.cx), cy: round(place.cy), diameter: DEFAULT_DIAMETER },
    phone,
  );
}

/** Новый диаметр с сохранением центра */
export const resizeFlash = (flash: Flash, diameter: number, phone: PhoneSize): Flash =>
  clampFlash({ ...flash, diameter }, phone);

/* Режимы перетаскивания одним указателем. Новый инструмент = новый вариант в Drag + запись в dragModes
   (+ функция в start у useCanvasGestures и ручка в EditorOverlay, которая её зовёт). Геометрия — в src/lib/canvasGeometry.ts.
   Щипок двумя пальцами ведёт useCanvasGestures: ему нужны все пальцы, а не одна точка. */

import {
  type Guides,
  NO_GUIDES,
  moveCamera,
  moveFlash,
  moveLayer,
  type PinchStart,
  type Point,
  resizeLayer,
  rotateLayer,
} from "@/lib/canvasGeometry";
import type { Camera, Flash, Layer, PhoneSize } from "@/lib/caseDesign";

/** start — точка нажатия; moved — уже был шаг для «Отменить» */
type DragBase = { start: Point; moved: boolean };

export type Drag =
  | (DragBase & { mode: "move"; layer: Layer })
  /** corner — тянущийся угол {±1, ±1}, anchor — противоположный, он стоит на месте */
  | (DragBase & { mode: "resize"; layer: Layer; corner: Point; anchor: Point })
  | (DragBase & { mode: "rotate"; layer: Layer })
  | (DragBase & { mode: "camera"; camera: Camera })
  | (DragBase & { mode: "flash"; flash: Flash })
  | (DragBase & { mode: "pinch"; layer: Layer; pinch: PinchStart });

export type PointerDrag = Exclude<Drag, { mode: "pinch" }>;
export type LayerDragMode = Exclude<PointerDrag["mode"], "camera" | "flash">;

export type DragContext = {
  phone: PhoneSize;
  /** Порог примагничивания, мм */
  snap: number;
  /** Shift: ресайз без пропорций, поворот шагом 15° */
  shift: boolean;
};

export type DragResult = { guides: Guides } & (
  | { layer: Layer }
  | { camera: Camera }
  | { flash: Flash }
);

type Mode<D extends PointerDrag> = (drag: D, point: Point, context: DragContext) => DragResult;

const delta = (drag: DragBase, point: Point): Point => ({
  x: point.x - drag.start.x,
  y: point.y - drag.start.y,
});

const dragModes: { [M in PointerDrag["mode"]]: Mode<Extract<PointerDrag, { mode: M }>> } = {
  move: (drag, point, { phone, snap }) => moveLayer(drag.layer, delta(drag, point), phone, snap),
  resize: (drag, point, { shift }) => ({
    layer: resizeLayer(drag.layer, drag.corner, drag.anchor, point, shift),
    guides: NO_GUIDES,
  }),
  rotate: (drag, point, { shift }) => ({
    layer: rotateLayer(drag.layer, point, shift),
    guides: NO_GUIDES,
  }),
  camera: (drag, point, { phone, snap }) =>
    moveCamera(drag.camera, delta(drag, point), phone, snap),
  flash: (drag, point, { phone, snap }) => moveFlash(drag.flash, delta(drag, point), phone, snap),
};

/** Новое состояние слоя, выреза или вспышки для текущей точки указателя */
export const applyDrag = (drag: PointerDrag, point: Point, context: DragContext): DragResult =>
  // TS не сужает индексированный вызов по mode; соответствие режима и обработчика проверяет тип dragModes
  (dragModes[drag.mode] as Mode<PointerDrag>)(drag, point, context);

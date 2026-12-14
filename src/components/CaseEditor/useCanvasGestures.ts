"use client";

import { type RefObject, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  type Guides,
  NO_GUIDES,
  pinchLayer,
  pinchStart,
  type Point,
  resizeAnchor,
} from "@/lib/canvasGeometry";
import type { Camera, CaseDesign, Flash, Layer } from "@/lib/caseDesign";
import { applyDrag, type Drag, type PointerDrag } from "./dragModes";
import { SNAP_PX } from "./editorMetrics";

/** selectedId для выделенного выреза под камеру */
export const CAMERA_ID = "camera";
/** selectedId для выделенной вспышки */
export const FLASH_ID = "flash";

type Options = {
  svgRef: RefObject<SVGSVGElement | null>;
  design: CaseDesign;
  /** Растёт, когда макет подменяют целиком: жест, начатый раньше, обрывается */
  designGeneration: number;
  selectedId: string | null;
  pxPerMm: number;
  onSelect: (id: string | null) => void;
  onLayersChange: (layers: Layer[]) => void;
  onCameraChange: (camera: Camera) => void;
  onFlashChange: (flash: Flash) => void;
  /** Булавка: начатое перетаскивание выреза или вспышки обрывается */
  cameraLocked: boolean;
  onInteractionStart: () => void;
};

/** Последнее движение, ещё не применённое к макету (применяется раз в кадр экрана) */
type PendingMove = { point: Point; shift: boolean };

/* Указатель на холсте: перетаскивание одним пальцем или мышью (режимы — dragModes.ts) и щипок двумя пальцами.
   Возвращает обработчики для <svg>, функции начала перетаскивания для ручек и направляющие примагничивания.
   Движения копятся и применяются не чаще кадра экрана (requestAnimationFrame): мышь присылает pointermove
   чаще, а каждое изменение перерисовывает конструктор. Первое движение жеста применяется сразу: оно
   запоминает шаг для «Отменить», и Ctrl+Z или Delete до кадра видят этот шаг. Перед отпусканием, новым
   пальцем и концом жеста отложенное движение тоже применяется сразу — иначе «Отменить» и щипок взяли бы
   не ту позицию. */
export function useCanvasGestures({
  svgRef,
  design,
  designGeneration,
  selectedId,
  pxPerMm,
  onSelect,
  onLayersChange,
  onCameraChange,
  onFlashChange,
  cameraLocked,
  onInteractionStart,
}: Options) {
  const drag = useRef<Drag | null>(null);
  /** Пальцы (и мышь), нажатые на холсте: pointerId → точка в мм */
  const pointers = useRef(new Map<number, Point>());
  /** Палец, который ведёт обычное перетаскивание, — движения других пальцев его не сбивают */
  const dragPointer = useRef<number | null>(null);
  const [guides, setGuides] = useState<Guides>(NO_GUIDES);
  const pending = useRef<PendingMove | null>(null);
  /** Поколение макета, в котором начат жест */
  const gestureGeneration = useRef(designGeneration);
  const frame = useRef<number | null>(null);
  /* Свежие пропсы для кадра, который применяет движение. design ещё и сразу обновляется своими
     изменениями: следующий шаг в том же обработчике (щипок после отложенного движения) видит их до рендера */
  const live = useRef({
    design,
    designGeneration,
    pxPerMm,
    cameraLocked,
    onLayersChange,
    onCameraChange,
    onFlashChange,
    onInteractionStart,
  });
  useLayoutEffect(() => {
    live.current = {
      design,
      designGeneration,
      pxPerMm,
      cameraLocked,
      onLayersChange,
      onCameraChange,
      onFlashChange,
      onInteractionStart,
    };
  });
  useEffect(
    () => () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
    },
    [],
  );

  // iOS Safari: щипок по холсту не должен масштабировать страницу. touch-action: none (CaseEditor.css)
  // Safari соблюдает не всегда, поэтому гасим и его собственные gesture-события
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const prevent = (event: Event) => event.preventDefault();
    const types = ["gesturestart", "gesturechange", "gestureend"];
    types.forEach((type) => svg.addEventListener(type, prevent));
    return () => types.forEach((type) => svg.removeEventListener(type, prevent));
  }, [svgRef]);

  const toSvgPoint = (event: React.PointerEvent): Point => {
    const matrix = svgRef.current!.getScreenCTM()!.inverse();
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix);
    return { x: point.x, y: point.y };
  };

  const changeLayer = (next: Layer) => {
    const current = live.current;
    const layers = current.design.layers.map((layer) => (layer.id === next.id ? next : layer));
    current.design = { ...current.design, layers };
    current.onLayersChange(layers);
  };

  const changeCamera = (camera: Camera) => {
    live.current.design = { ...live.current.design, camera };
    live.current.onCameraChange(camera);
  };

  const changeFlash = (flash: Flash) => {
    live.current.design = { ...live.current.design, flash };
    live.current.onFlashChange(flash);
  };

  /** Первое движение перетаскивания запоминает шаг для «Отменить» */
  const markMoved = (current: Drag) => {
    if (current.moved) return;
    current.moved = true;
    live.current.onInteractionStart();
  };

  /** Нажатие на картинку, ручку или вырез: выделяем его и ведём перетаскивание этим указателем */
  const begin = (event: React.PointerEvent, id: string, make: (start: Point) => PointerDrag) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    onSelect(id);
    svgRef.current?.setPointerCapture(event.pointerId);
    gestureGeneration.current = live.current.designGeneration;
    dragPointer.current = event.pointerId;
    drag.current = make(toSvgPoint(event));
  };

  /** Начало перетаскивания — для ручек и областей захвата (EditorOverlay) */
  const start = {
    move: (event: React.PointerEvent, layer: Layer) =>
      begin(event, layer.id, (point) => ({ mode: "move", start: point, layer, moved: false })),
    rotate: (event: React.PointerEvent, layer: Layer) =>
      begin(event, layer.id, (point) => ({ mode: "rotate", start: point, layer, moved: false })),
    resize: (event: React.PointerEvent, layer: Layer, corner: Point) =>
      begin(event, layer.id, (point) => ({
        mode: "resize",
        start: point,
        layer,
        moved: false,
        corner,
        anchor: resizeAnchor(layer, corner),
      })),
    camera: (event: React.PointerEvent) =>
      begin(event, CAMERA_ID, (point) => ({
        mode: "camera",
        start: point,
        camera: design.camera,
        moved: false,
      })),
    flash: (event: React.PointerEvent, flash: Flash) =>
      begin(event, FLASH_ID, (point) => ({ mode: "flash", start: point, flash, moved: false })),
  };

  /** Начать (или продолжить с другой парой пальцев) щипок от текущего положения первых двух пальцев */
  const startPinch = (layer: Layer, moved: boolean) => {
    const [a, b] = [...pointers.current.values()];
    const pinch = pinchStart(a, b);
    drag.current = { mode: "pinch", start: pinch.mid, layer, moved, pinch };
    dragPointer.current = null;
    setGuides(NO_GUIDES);
  };

  const endDrag = () => {
    drag.current = null;
    dragPointer.current = null;
    pending.current = null;
    setGuides(NO_GUIDES);
  };

  /** Применить отложенное движение сейчас (из кадра или перед сменой жеста). Читает только ref'ы:
      кадр вызывает функцию из прошлого рендера */
  const applyPending = () => {
    if (frame.current !== null) {
      cancelAnimationFrame(frame.current);
      frame.current = null;
    }
    const move = pending.current;
    pending.current = null;
    const current = drag.current;
    if (!move || !current) return;
    const now = live.current;
    // Пока указатель зажат, макет подменили («Отменить», «Повторить», вариант): жест устарел
    if (now.designGeneration !== gestureGeneration.current) {
      endDrag();
      return;
    }
    // Картинку удалили (Delete), пока указатель зажат: шаг истории для неё не нужен
    if ("layer" in current && !now.design.layers.some((layer) => layer.id === current.layer.id)) {
      endDrag();
      return;
    }
    if (current.mode === "pinch") {
      const [a, b] = [...pointers.current.values()];
      if (!b) return;
      markMoved(current);
      changeLayer(pinchLayer(current.layer, current.pinch, a, b));
      return;
    }
    // Пока указатель зажат, вырезы могли закрепить, а вспышку — удалить (Delete): жест устарел,
    // иначе следующее движение вернуло бы их старое состояние
    const cutout = current.mode === "camera" || current.mode === "flash";
    if ((cutout && now.cameraLocked) || (current.mode === "flash" && !now.design.flash)) {
      endDrag();
      return;
    }
    markMoved(current);
    const result = applyDrag(current, move.point, {
      phone: now.design.phone,
      snap: SNAP_PX / now.pxPerMm,
      shift: move.shift,
    });
    setGuides(result.guides);
    if ("camera" in result) changeCamera(result.camera);
    else if ("flash" in result) changeFlash(result.flash);
    else changeLayer(result.layer);
  };

  // Захват на всём холсте раньше обработчиков картинок и ручек: второй палец начинает щипок
  const onPointerDownCapture = (event: React.PointerEvent) => {
    applyPending();
    // Первое касание новой серии: забываем пальцы, чей pointerup потерялся (iOS при системных жестах)
    if (event.isPrimary) pointers.current.clear();
    pointers.current.set(event.pointerId, toSvgPoint(event));
    if (pointers.current.size < 2) return;
    // Следующие пальцы не начинают своё перетаскивание и не снимают выделение
    event.stopPropagation();
    if (pointers.current.size > 2) return;
    const current = drag.current;
    const id = current && "layer" in current ? current.layer.id : selectedId;
    const layer = live.current.design.layers.find((item) => item.id === id);
    if (!layer) return;
    svgRef.current?.setPointerCapture(event.pointerId);
    onSelect(layer.id);
    if (!current) gestureGeneration.current = live.current.designGeneration;
    startPinch(layer, current?.moved ?? false);
  };

  const onPointerMove = (event: React.PointerEvent) => {
    if (pointers.current.has(event.pointerId))
      pointers.current.set(event.pointerId, toSvgPoint(event));
    const current = drag.current;
    if (!current) return;
    // Щипок берёт точки пальцев из pointers, обычное перетаскивание — только свой указатель
    if (
      current.mode !== "pinch"
      && dragPointer.current !== null
      && event.pointerId !== dragPointer.current
    )
      return;
    pending.current = { point: toSvgPoint(event), shift: event.shiftKey };
    if (!current.moved) {
      applyPending();
      return;
    }
    frame.current ??= requestAnimationFrame(() => {
      frame.current = null;
      applyPending();
    });
  };

  // pointerup и pointercancel (iOS присылает cancel, когда жест забирает система)
  const onPointerEnd = (event: React.PointerEvent) => {
    // Последнее движение перед отпусканием не теряем: от него зависят шаг «Повторить» и продолжение щипка
    applyPending();
    pointers.current.delete(event.pointerId);
    const current = drag.current;
    if (current?.mode !== "pinch") {
      if (dragPointer.current === null || event.pointerId === dragPointer.current) endDrag();
      return;
    }
    const layer = live.current.design.layers.find((item) => item.id === current.layer.id);
    const rest = [...pointers.current.entries()];
    if (layer && rest.length >= 2) {
      startPinch(layer, current.moved);
    } else if (layer && rest.length === 1) {
      // Остался один палец — картинка едет дальше за ним, тем же шагом для «Отменить»
      const [id, point] = rest[0];
      drag.current = { mode: "move", start: point, layer, moved: current.moved };
      dragPointer.current = id;
    } else {
      endDrag();
    }
  };

  const svgHandlers = {
    onPointerDownCapture,
    // Нажатие мимо картинок и вырезов снимает выделение
    onPointerDown: () => onSelect(null),
    onPointerMove,
    onPointerUp: onPointerEnd,
    onPointerCancel: onPointerEnd,
  };

  return { guides, start, svgHandlers };
}

export type CanvasDragStart = ReturnType<typeof useCanvasGestures>["start"];

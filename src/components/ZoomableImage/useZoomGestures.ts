"use client";

import { useEffect, useRef, useState } from "react";
import { distance, type Point } from "@/lib/canvasGeometry";
import { followGrip, type Grip, gripOf, MIN_SCALE, type ZoomView } from "@/lib/zoomView";
import type { Zoom } from "./useZoom";

/** Сдвиг меньше этого (px) — касание или клик, а не перетаскивание */
const TAP_SLOP = 8;
/** Горизонтальный свайп длиннее этого (px) листает картинки */
const SWIPE_DISTANCE = 60;
/** Касание или клик по неприближенной картинке приближает до этого масштаба */
const TAP_SCALE = 2.5;
const WHEEL_SPEED = 0.002;

type Gesture = {
  /** Вид и положение пальцев в начале жеста (или после того, как пальцев стало больше/меньше) */
  start: ZoomView;
  from: Grip;
  /** Где коснулись первым пальцем: от него меряем касание и свайп */
  origin: Point;
  moved: boolean;
  /** В жесте было больше одного пальца: это щипок, не касание и не свайп */
  multi: boolean;
};

/* Мышь и пальцы над картинкой: касание или клик — приблизить/отдалить, щипок — масштаб,
   перетаскивание — сдвиг приближенной картинки, свайп без приближения — листать, колесо — масштаб.
   Возвращает обработчики для рамки и флаг активного жеста (на время жеста анимация выключается) */
export function useZoomGestures(zoom: Zoom, onSwipe?: (direction: 1 | -1) => void) {
  const { frameRef, getView, setView, frameSize, zoomTo, reset } = zoom;
  /** Нажатые пальцы (и мышь): pointerId → точка от центра рамки */
  const pointers = useRef(new Map<number, Point>());
  const gesture = useRef<Gesture | null>(null);
  const [active, setActive] = useState(false);

  // iOS Safari: щипок по картинке не должен масштабировать страницу. touch-action: none (ZoomableImage.css)
  // Safari соблюдает не всегда, поэтому гасим и его собственные gesture-события
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const prevent = (event: Event) => event.preventDefault();
    const types = ["gesturestart", "gesturechange", "gestureend"];
    types.forEach((type) => frame.addEventListener(type, prevent));
    return () => types.forEach((type) => frame.removeEventListener(type, prevent));
  }, [frameRef]);

  const toFramePoint = (event: React.PointerEvent | React.WheelEvent): Point => {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: event.clientX - rect.left - rect.width / 2,
      y: event.clientY - rect.top - rect.height / 2,
    };
  };

  /** Жест заново от текущих пальцев и текущего вида — когда палец добавился или убрался */
  const restart = (previous: Gesture | null) => {
    const points = [...pointers.current.values()];
    const from = gripOf(points);
    gesture.current = {
      start: getView(),
      from,
      origin: previous?.origin ?? from.center,
      moved: previous?.moved ?? false,
      multi: (previous?.multi ?? false) || points.length > 1,
    };
  };

  const tap = (point: Point) => {
    if (getView().scale > MIN_SCALE) reset();
    else zoomTo(TAP_SCALE, point);
  };

  const onPointerDown = (event: React.PointerEvent) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    // Первое касание новой серии: забываем пальцы, чей pointerup потерялся (iOS при системных жестах)
    if (event.isPrimary) pointers.current.clear();
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, toFramePoint(event));
    restart(event.isPrimary ? null : gesture.current);
    setActive(true);
  };

  const onPointerMove = (event: React.PointerEvent) => {
    const current = gesture.current;
    if (!current || !pointers.current.has(event.pointerId)) return;
    pointers.current.set(event.pointerId, toFramePoint(event));
    const to = gripOf([...pointers.current.values()]);
    if (!current.multi) {
      if (!current.moved && distance(current.origin, to.center) < TAP_SLOP) return;
      current.moved = true;
      // Без приближения один палец листает (решаем при отпускании), картинку не двигаем
      if (current.start.scale <= MIN_SCALE) return;
    }
    setView(followGrip(current.start, current.from, to, frameSize()));
  };

  // pointerup и pointercancel (iOS присылает cancel, когда жест забирает система)
  const onPointerEnd = (event: React.PointerEvent) => {
    if (!pointers.current.delete(event.pointerId)) return;
    const current = gesture.current;
    if (pointers.current.size > 0) {
      restart(current);
      return;
    }
    gesture.current = null;
    setActive(false);
    if (!current || current.multi || event.type === "pointercancel") return;
    const point = toFramePoint(event);
    if (!current.moved) {
      tap(point);
      return;
    }
    const dx = point.x - current.origin.x;
    const dy = point.y - current.origin.y;
    const swiped = Math.abs(dx) > SWIPE_DISTANCE && Math.abs(dx) > Math.abs(dy);
    if (swiped && current.start.scale <= MIN_SCALE) onSwipe?.(dx < 0 ? 1 : -1);
  };

  const onWheel = (event: React.WheelEvent) =>
    zoomTo(getView().scale * Math.exp(-event.deltaY * WHEEL_SPEED), toFramePoint(event));

  return {
    active,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: onPointerEnd,
      onPointerCancel: onPointerEnd,
      onWheel,
    },
  };
}

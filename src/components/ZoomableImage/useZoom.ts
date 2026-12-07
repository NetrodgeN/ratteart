"use client";

import { useRef, useState } from "react";
import type { Point } from "@/lib/canvasGeometry";
import { MAX_SCALE, MIN_SCALE, NO_ZOOM, type ZoomView, zoomAt } from "@/lib/zoomView";

const STEP = 0.5;
const CENTER: Point = { x: 0, y: 0 };

/** Состояние приближения картинки и команды для кнопок и клавиатуры.
    Создаётся там, где живут кнопки зума, и передаётся в <ZoomableImage zoom={...}> */
export function useZoom() {
  /** Рамка картинки: от её размеров зависят пределы сдвига */
  const frameRef = useRef<HTMLDivElement>(null);
  const [view, setViewState] = useState(NO_ZOOM);
  // Жесты идут чаще, чем React перерисовывает: текущий вид берём отсюда, а не из замыкания
  const viewRef = useRef(view);

  const setView = (next: ZoomView) => {
    viewRef.current = next;
    setViewState(next);
  };

  // Внутренний размер, без рамки: слой с картинкой занимает именно его (у Lightbox рамка — паспарту)
  const frameSize = () => ({
    width: frameRef.current?.clientWidth ?? 0,
    height: frameRef.current?.clientHeight ?? 0,
  });

  /** point — от центра рамки, по умолчанию сам центр */
  const zoomTo = (scale: number, point = CENTER) =>
    setView(zoomAt(viewRef.current, point, scale, frameSize()));

  return {
    frameRef,
    view,
    /** Текущий вид для обработчиков событий: свежее, чем view из последней отрисовки */
    getView: () => viewRef.current,
    setView,
    frameSize,
    zoomTo,
    zoomIn: () => zoomTo(viewRef.current.scale + STEP),
    zoomOut: () => zoomTo(viewRef.current.scale - STEP),
    reset: () => setView(NO_ZOOM),
    zoomed: view.scale > MIN_SCALE,
    canZoomIn: view.scale < MAX_SCALE,
  };
}

export type Zoom = ReturnType<typeof useZoom>;

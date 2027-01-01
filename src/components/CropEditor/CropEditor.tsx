"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { asset } from "@/lib/asset";
import type { Point } from "@/lib/canvasGeometry";
import { type Crop, cropStyle, MAX_CROP_ZOOM, moveCrop, NO_CROP, zoomCrop } from "@/lib/crop";
import type { Work } from "@/lib/useWorks";
import "./CropEditor.css";

const WHEEL_SPEED = 0.002;

/** Кадр работы в ячейке: рамка в пропорциях ячейки, фото в ней двигают мышью или пальцем,
    масштаб — ползунком или колесом. В форму кадр уходит только по «Готово» */
export default function CropEditor({
  work,
  ratio,
  value,
  onDone,
}: {
  work: Work;
  /** Пропорции ячейки (ширина / высота) */
  ratio: number;
  value: Crop;
  onDone: (crop: Crop) => void;
}) {
  const [crop, setCrop] = useState(value);
  const frameRef = useRef<HTMLDivElement>(null);
  /** Где указатель был в прошлом событии; null — не тянут */
  const last = useRef<{ id: number; point: Point } | null>(null);

  const frameSize = () => ({
    width: frameRef.current?.clientWidth ?? 0,
    height: frameRef.current?.clientHeight ?? 0,
  });
  const move = (delta: Point) => {
    const frame = frameSize();
    setCrop((current) => moveCrop(current, delta, frame, work.ratio));
  };

  // Колесо над рамкой меняет масштаб, а не прокручивает панель: onWheel в React пассивный
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const size = { width: frame.clientWidth, height: frame.clientHeight };
      setCrop((current) =>
        zoomCrop(current, current.zoom - event.deltaY * WHEEL_SPEED, size, work.ratio),
      );
    };
    frame.addEventListener("wheel", onWheel, { passive: false });
    return () => frame.removeEventListener("wheel", onWheel);
  }, [work.ratio]);

  const stop = (event: React.PointerEvent) => {
    if (last.current?.id === event.pointerId) last.current = null;
  };

  return (
    <div className="crop-editor">
      <div
        ref={frameRef}
        className="crop-editor-frame"
        // Высокая рамка не выше 60% экрана, чтобы ползунок и кнопки были видны
        style={{ aspectRatio: ratio, width: `min(100%, 560px, ${60 * ratio}vh)` }}
        onPointerDown={(event) => {
          if (event.button !== 0 || last.current) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          last.current = { id: event.pointerId, point: { x: event.clientX, y: event.clientY } };
        }}
        onPointerMove={(event) => {
          const from = last.current;
          if (from?.id !== event.pointerId) return;
          const point = { x: event.clientX, y: event.clientY };
          last.current = { id: event.pointerId, point };
          move({ x: point.x - from.point.x, y: point.y - from.point.y });
        }}
        onPointerUp={stop}
        onPointerCancel={stop}
        onLostPointerCapture={stop}>
        <Image
          src={asset(work.src)}
          alt=""
          fill
          sizes="1120px"
          draggable={false}
          style={cropStyle(crop)}
        />
      </div>
      <label className="crop-editor-zoom">
        Масштаб
        <input
          type="range"
          min={1}
          max={MAX_CROP_ZOOM}
          step={0.01}
          value={crop.zoom}
          onChange={(event) => {
            const zoom = Number(event.target.value);
            const frame = frameSize();
            setCrop((current) => zoomCrop(current, zoom, frame, work.ratio));
          }}
        />
        <output>{Math.round(crop.zoom * 100)}%</output>
      </label>
      <div className="crop-editor-actions">
        <button
          type="button"
          className="crop-editor-done"
          onClick={() => onDone(crop)}>
          Готово
        </button>
        <button
          type="button"
          onClick={() => setCrop(NO_CROP)}>
          Сбросить
        </button>
      </div>
    </div>
  );
}

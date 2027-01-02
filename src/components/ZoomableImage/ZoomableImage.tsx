"use client";

import Image from "next/image";
import Spinner from "@/components/Spinner/Spinner";
import { useImageLoading } from "@/lib/useImageLoading";
import type { Zoom } from "./useZoom";
import { useZoomGestures } from "./useZoomGestures";
import "./ZoomableImage.css";

/** Картинка в рамке с приближением мышью и пальцами (жесты — useZoomGestures).
    Состояние зума снаружи (useZoom), чтобы им управляли и кнопки, и клавиатура.
    Размер рамки задаёт родитель, пропорции — ratio. Пока картинка грузится, в рамке крутится кольцо;
    для другой картинки нужен key, иначе оно не появится снова */
export default function ZoomableImage({
  zoom,
  src,
  alt,
  ratio,
  sizes,
  onSwipe,
  className,
}: {
  zoom: Zoom;
  src: string;
  alt: string;
  /** Ширина / высота */
  ratio: number;
  /** Под реальную ширину рамки: Next предупреждает о "100vw" для картинки уже экрана */
  sizes: string;
  /** Свайп без приближения: 1 — к следующей, -1 — к предыдущей */
  onSwipe?: (direction: 1 | -1) => void;
  className?: string;
}) {
  const { active, handlers } = useZoomGestures(zoom, onSwipe);
  const { ref: imageRef, loading } = useImageLoading();
  const { frameRef, view, zoomed } = zoom;

  return (
    // Зум мышью и пальцами — удобство; с клавиатуры зумят кнопками рядом (их даёт владелец useZoom)
    <div
      ref={frameRef}
      role="presentation"
      className={[
        "zoomable",
        zoomed && "is-zoomed",
        active && "is-active",
        loading && "is-loading",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      style={{ aspectRatio: ratio }}
      {...handlers}>
      <div
        className="zoomable-layer"
        style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})` }}>
        <Image
          ref={imageRef}
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          loading="eager"
          draggable={false}
          className="zoomable-image"
        />
      </div>
      {loading && (
        <Spinner
          label="Фото загружается"
          className="zoomable-spinner"
        />
      )}
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Button from "@/components/Button/Button";
import Icon from "@/components/Icon/Icon";
import LikeButton from "@/components/LikeButton/LikeButton";
import PortfolioPhoto from "@/components/PortfolioPhoto/PortfolioPhoto";
import type { PortfolioItem } from "@/lib/content";
import { useBrowserValue } from "@/lib/useBrowserValue";
import "./Lightbox.css";

const MIN_ZOOM = 1;
const MAX_ZOOM = 4;
const ZOOM_STEP = 0.5;
const CLICK_ZOOM = 2.5;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

type LightboxProps = {
  items: PortfolioItem[];
  index: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
  isLiked: (id: string) => boolean;
  onToggleLike: (id: string) => void;
};

export default function Lightbox({
  items,
  index,
  onIndexChange,
  onClose,
  isLiked,
  onToggleLike,
}: LightboxProps) {
  const item = items[index];
  // Портал нужен document: на сервере и при гидратации просмотр не рисуем.
  // Иначе /portfolio?work=<id> (работа открыта сразу) падает при полной загрузке страницы
  const inBrowser = useBrowserValue(() => true, false);
  const [zoom, setZoom] = useState(MIN_ZOOM);
  // Точка, к которой приближаем (в % от размеров фото); при зуме следует за курсором/пальцем
  const [origin, setOrigin] = useState({ x: 50, y: 50 });
  const closeRef = useRef<HTMLButtonElement>(null);

  const resetZoom = () => {
    setZoom(MIN_ZOOM);
    setOrigin({ x: 50, y: 50 });
  };

  const go = (direction: number) => {
    resetZoom();
    onIndexChange((index + direction + items.length) % items.length);
  };

  const zoomBy = (delta: number) => setZoom((value) => clamp(value + delta, MIN_ZOOM, MAX_ZOOM));

  const pointFromEvent = (event: React.PointerEvent | React.MouseEvent | React.WheelEvent) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: clamp(((event.clientX - rect.left) / rect.width) * 100, 0, 100),
      y: clamp(((event.clientY - rect.top) / rect.height) * 100, 0, 100),
    };
  };

  // Блокируем прокрутку страницы и ставим фокус на «закрыть».
  // Зависит от inBrowser: при полной загрузке кнопка появляется только после гидратации
  useEffect(() => {
    if (!inBrowser) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [inBrowser]);

  // Клавиатура: Esc, стрелки, +/-
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      else if (event.key === "ArrowRight") go(1);
      else if (event.key === "ArrowLeft") go(-1);
      else if (event.key === "+" || event.key === "=") zoomBy(ZOOM_STEP);
      else if (event.key === "-") zoomBy(-ZOOM_STEP);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const zoomed = zoom > MIN_ZOOM;

  if (!inBrowser) return null;

  // Портал в body, чтобы position: fixed не ломался внутри трансформированных родителей
  return createPortal(
    <div
      className="lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={item.title}>
      {/* Клик мимо фото и кнопок закрывает просмотр; с клавиатуры — Esc и кнопка «Закрыть» */}
      <div
        className="lightbox-backdrop"
        aria-hidden="true"
        onClick={onClose}
      />
      <div className="lightbox-bar">
        <div className="lightbox-title">
          <span>
            {item.type} · {index + 1} / {items.length}
          </span>
          <b>{item.title}</b>
        </div>
        <div className="lightbox-actions">
          <LikeButton
            liked={isLiked(item.id)}
            count={item.likes + (isLiked(item.id) ? 1 : 0)}
            onToggle={() => onToggleLike(item.id)}
          />
          <Button
            size="icon"
            aria-label="Отдалить"
            disabled={zoom <= MIN_ZOOM}
            onClick={() => zoomBy(-ZOOM_STEP)}>
            <Icon name="minus" />
          </Button>
          <Button
            size="icon"
            aria-label="Приблизить"
            disabled={zoom >= MAX_ZOOM}
            onClick={() => zoomBy(ZOOM_STEP)}>
            <Icon name="plus" />
          </Button>
          <Button
            color="ink"
            size="icon"
            aria-label="Закрыть"
            ref={closeRef}
            onClick={onClose}>
            <Icon name="close" />
          </Button>
        </div>
      </div>

      <Button
        size="icon"
        className="lightbox-nav prev"
        aria-label="Предыдущее фото"
        onClick={() => go(-1)}>
        <Icon name="arrowLeft" />
      </Button>

      {/* Зум кликом, курсором и колесом — удобство для мыши; с клавиатуры — кнопки «Приблизить»/«Отдалить» и +/- */}
      <div
        role="presentation"
        className={`lightbox-stage${zoomed ? " is-zoomed" : ""}`}
        style={{ aspectRatio: item.ratio }}
        onClick={(event) => {
          if (zoomed) {
            resetZoom();
          } else {
            setOrigin(pointFromEvent(event));
            setZoom(CLICK_ZOOM);
          }
        }}
        onPointerMove={(event) => {
          if (zoomed) setOrigin(pointFromEvent(event));
        }}
        onWheel={(event) => {
          setOrigin(pointFromEvent(event));
          setZoom((value) => clamp(value - event.deltaY * 0.002, MIN_ZOOM, MAX_ZOOM));
        }}>
        <div
          className="lightbox-zoom"
          style={{ transform: `scale(${zoom})`, transformOrigin: `${origin.x}% ${origin.y}%` }}>
          <PortfolioPhoto
            item={item}
            sizes="100vw"
            eager
          />
        </div>
      </div>

      <Button
        size="icon"
        className="lightbox-nav next"
        aria-label="Следующее фото"
        onClick={() => go(1)}>
        <Icon name="arrowRight" />
      </Button>

      <p className="lightbox-hint">
        {zoomed
          ? "Веди курсором, чтобы рассмотреть · клик — отдалить"
          : "Клик или колесо мыши — приблизить"}
      </p>
    </div>,
    document.body,
  );
}

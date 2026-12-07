"use client";

import { type CSSProperties, type ReactNode, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import Button from "@/components/Button/Button";
import Icon from "@/components/Icon/Icon";
import ZoomableImage from "@/components/ZoomableImage/ZoomableImage";
import { useZoom } from "@/components/ZoomableImage/useZoom";
import { asset } from "@/lib/asset";
import { useBrowserValue } from "@/lib/useBrowserValue";
import "./Lightbox.css";

export type LightboxImage = {
  id: string;
  /** Путь в /public */
  src: string;
  title: string;
  /** Ширина / высота */
  ratio: number;
};

/** Рамка не шире экрана и не выше его, поэтому её ширина ≤ min(100vw, ratio × 100vh).
    Берём вдвое больше: при приближении (до 4×) фото не должно сразу мылиться */
function frameSizes(ratio: number) {
  return `min(200vw, ${Math.round(ratio * 200)}vh)`;
}

/** Просмотр картинок во весь экран: листание, приближение, закрытие по Esc и клику мимо.
    Что показать рядом с названием и какие кнопки добавить в панель — решает владелец (caption, actions) */
export default function Lightbox<T extends LightboxImage>({
  items,
  index,
  onIndexChange,
  onClose,
  caption,
  actions,
}: {
  items: T[];
  index: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
  /** Подпись перед номером картинки, например категория */
  caption?: (item: T) => ReactNode;
  /** Кнопки в панели перед кнопками зума. На телефоне — рядом под ними шириной в три кнопки управления,
      с className "lightbox-own-short" — в две (короткая надпись) */
  actions?: (item: T) => ReactNode;
}) {
  const item = items[index];
  // Портал нужен document: на сервере и при гидратации просмотр не рисуем.
  // Иначе /portfolio?work=<id> (работа открыта сразу) падает при полной загрузке страницы
  const inBrowser = useBrowserValue(() => true, false);
  const zoom = useZoom();
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const go = (direction: number) => {
    zoom.reset();
    onIndexChange((index + direction + items.length) % items.length);
  };

  // Блокируем прокрутку страницы и ставим фокус на «закрыть»; при закрытии возвращаем фокус туда,
  // откуда открыли (кнопка-фото), чтобы с клавиатуры не терять место на странице.
  // Зависит от inBrowser: при полной загрузке кнопка появляется только после гидратации
  useEffect(() => {
    if (!inBrowser) return;
    const previousOverflow = document.body.style.overflow;
    const opener = document.activeElement;
    document.body.style.overflow = "hidden";
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      // Фокус возвращается туда, откуда открыли, но страница остаётся на месте: и close() у <dialog>,
      // и focus() иначе докручивают её до кнопки-фото
      const { scrollX, scrollY } = window;
      // Пока <dialog> модальный, страница под ним inert и фокус на неё не встанет — сначала закрываем
      if (dialog?.open) dialog.close();
      if (opener instanceof HTMLElement && opener.isConnected)
        opener.focus({ preventScroll: true });
      window.scrollTo(scrollX, scrollY);
    };
  }, [inBrowser]);

  // Клавиатура: Esc, стрелки, +/-
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      else if (event.key === "ArrowRight") go(1);
      else if (event.key === "ArrowLeft") go(-1);
      else if (event.key === "+" || event.key === "=") zoom.zoomIn();
      else if (event.key === "-") zoom.zoomOut();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  if (!inBrowser) return null;

  const several = items.length > 1;

  // Портал в body, чтобы position: fixed не ломался внутри трансформированных родителей.
  // Нативный <dialog> с showModal: Tab не уходит на страницу под просмотром
  return createPortal(
    <dialog
      ref={dialogRef}
      className="lightbox"
      aria-label={item.title}
      // Esc закрывает через onClose (обработчик клавиш выше), а не сам <dialog>, — иначе React потеряет его состояние
      onCancel={(event) => event.preventDefault()}>
      {/* Клик мимо фото и кнопок закрывает просмотр; с клавиатуры — Esc и кнопка «Закрыть» */}
      <div
        className="lightbox-backdrop"
        aria-hidden="true"
        onClick={onClose}
      />
      <div className="lightbox-bar">
        <div className="lightbox-title">
          <span>
            {caption?.(item)}
            {caption && several && " · "}
            {several && `${index + 1} / ${items.length}`}
          </span>
          <b>{item.title}</b>
        </div>
        {/* Кнопки владельца («Хочу похожий», «Купить») отдельно от управления: на телефоне — вторым рядом */}
        <div className="lightbox-own">{actions?.(item)}</div>
        <div className="lightbox-actions">
          <Button
            size="icon"
            aria-label="Отдалить"
            disabled={!zoom.zoomed}
            onClick={zoom.zoomOut}>
            <Icon name="minus" />
          </Button>
          <Button
            size="icon"
            aria-label="Приблизить"
            disabled={!zoom.canZoomIn}
            onClick={zoom.zoomIn}>
            <Icon name="plus" />
          </Button>
          <Button
            size="icon"
            aria-label="Закрыть"
            ref={closeRef}
            onClick={onClose}>
            <Icon name="close" />
          </Button>
        </div>
      </div>

      {several && (
        <Button
          size="icon"
          className="lightbox-nav prev"
          aria-label="Предыдущее фото"
          onClick={() => go(-1)}>
          <Icon name="arrowLeft" />
        </Button>
      )}

      {/* Место под фото: рамка вписывается в него по пропорциям (container query в CSS) */}
      <div
        className="lightbox-frame"
        style={{ "--ratio": item.ratio } as CSSProperties}>
        <ZoomableImage
          key={item.id}
          zoom={zoom}
          className="lightbox-stage"
          src={asset(item.src)}
          alt={item.title}
          ratio={item.ratio}
          sizes={frameSizes(item.ratio)}
          onSwipe={several ? go : undefined}
        />
      </div>

      {several && (
        <Button
          size="icon"
          className="lightbox-nav next"
          aria-label="Следующее фото"
          onClick={() => go(1)}>
          <Icon name="arrowRight" />
        </Button>
      )}

      {/* Подсказка под устройство: мышь или палец */}
      <p className="lightbox-hint">
        {zoom.zoomed ? (
          <>
            <span className="lightbox-hint-mouse">Тяни, чтобы рассмотреть · клик — отдалить</span>
            <span className="lightbox-hint-touch">
              Веди пальцем, чтобы рассмотреть · касание — отдалить
            </span>
          </>
        ) : (
          <>
            <span className="lightbox-hint-mouse">Клик или колесо мыши — приблизить</span>
            <span className="lightbox-hint-touch">
              {several
                ? "Касание или щипок — приблизить · свайп — листать"
                : "Касание или щипок — приблизить"}
            </span>
          </>
        )}
      </p>
    </dialog>,
    document.body,
  );
}

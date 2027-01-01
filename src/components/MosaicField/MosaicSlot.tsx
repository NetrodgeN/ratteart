"use client";

import Image from "next/image";
import { type CSSProperties, useState } from "react";
import { asset } from "@/lib/asset";
import { type Crop, cropStyle } from "@/lib/crop";
import type { Work } from "@/lib/useWorks";

/** Что сейчас тащат. Общая на все поля страницы: dataTransfer до самого броска прочитать нельзя,
    а подсветить можно только ячейку из той же области */
let dragged: { scope: string; path: string } | null = null;

/** Ячейка мозаики: превью в том же кадре, что на сайте. Клик открывает выбор работы, перетаскивание
    на другую ячейку той же области (scope) меняет работы местами */
export default function MosaicSlot({
  number,
  style,
  work,
  crop,
  loading,
  repeated,
  scope,
  path,
  onPick,
  onCrop,
  onClear,
  onSwap,
}: {
  number: number;
  style: CSSProperties;
  work: Work | undefined;
  crop: Crop;
  loading: boolean;
  /** Работа стоит ещё в одной ячейке портфолио */
  repeated: boolean;
  scope: string;
  /** Поле slotN этой ячейки */
  path: string;
  onPick: () => void;
  onCrop: () => void;
  onClear: () => void;
  /** from — поле slotN ячейки, которую сюда перетащили */
  onSwap: (from: string) => void;
}) {
  const [over, setOver] = useState(false);
  const accepts = () => dragged !== null && dragged.scope === scope && dragged.path !== path;

  return (
    <div
      className={over ? "mosaic-field-slot mosaic-field-slot--over" : "mosaic-field-slot"}
      style={style}
      draggable={Boolean(work)}
      onDragStart={(event) => {
        dragged = { scope, path };
        event.dataTransfer.effectAllowed = "move";
        // Firefox не начинает перетаскивание без данных
        event.dataTransfer.setData("text/plain", work?.title ?? "");
      }}
      onDragEnd={() => {
        dragged = null;
      }}
      onDragOver={(event) => {
        if (!accepts()) return;
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        setOver(false);
        if (!dragged || !accepts()) return;
        event.preventDefault();
        onSwap(dragged.path);
        dragged = null;
      }}>
      <button
        type="button"
        className="mosaic-field-cell"
        aria-label={
          work ? `Ячейка ${number}: ${work.title}. Заменить` : `Ячейка ${number}: выбрать работу`
        }
        onClick={onPick}>
        {work?.src ? (
          <Image
            src={asset(work.src)}
            alt=""
            fill
            sizes="400px"
            draggable={false}
            style={cropStyle(crop)}
          />
        ) : (
          <span className="mosaic-field-empty">
            {work ? "Без фото" : loading ? "…" : "+ Выбрать работу"}
          </span>
        )}
        <span className="mosaic-field-number">{number}</span>
        {work && <span className="mosaic-field-title">{work.title}</span>}
      </button>
      {repeated && <span className="mosaic-field-repeated">Повтор</span>}
      {work?.src && (
        <button
          type="button"
          className="mosaic-field-crop"
          aria-label={`Кадр ячейки ${number}`}
          title="Кадр"
          onClick={onCrop}>
          <svg
            viewBox="0 0 24 24"
            width="14"
            height="14"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            aria-hidden="true">
            <path d="M6 1v17h17M1 6h17v17" />
          </svg>
        </button>
      )}
      {work && (
        <button
          type="button"
          className="mosaic-field-clear"
          aria-label={`Очистить ячейку ${number}`}
          onClick={onClear}>
          ×
        </button>
      )}
    </div>
  );
}

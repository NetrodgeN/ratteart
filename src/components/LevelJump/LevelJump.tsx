"use client";

import type { Level, LevelId } from "@/lib/content";
import { formatPrice, isRealPrice, sketchNote } from "@/lib/formatPrice";
import "./LevelJump.css";

/** До 900px карточки уровней не помещаются рядом, и видна только одна.
    Ряд «уровень · цена · эскиз + надбавка» отвечает на «сколько» и переключает карточку под собой.
    Подпись над рядом видна всем: без неё «3 000 ₽» читается как итоговая цена, а не роспись */
export default function LevelJump({
  levels,
  popular,
  selected,
  onSelect,
}: {
  levels: Level[];
  /** Уровень с ярлыком «популярный» над кнопкой — виден, какой бы уровень ни был выбран */
  popular: LevelId;
  selected: LevelId;
  onSelect: (id: LevelId) => void;
}) {
  return (
    <nav
      className="level-jump"
      aria-labelledby="level-jump-title">
      <p
        id="level-jump-title"
        className="level-jump-title">
        Цена росписи по сложности:
      </p>
      <ul>
        {levels.map((level) => (
          <li key={level.id}>
            <button
              type="button"
              aria-pressed={level.id === selected}
              aria-controls={`level-${level.id}`}
              onClick={() => onSelect(level.id)}>
              {level.id === popular && <em className="level-jump-popular">популярный</em>}
              <span>{level.title}</span>
              <b>
                {isRealPrice(level.paintingPrice)
                  ? formatPrice(level.paintingPrice)
                  : "по договорённости"}
              </b>
              <small>{sketchNote(level.sketchPrice)}</small>
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}

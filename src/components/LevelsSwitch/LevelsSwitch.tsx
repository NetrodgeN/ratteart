"use client";

import { useRef, useState, type ReactNode, type TouchEvent } from "react";
import LevelJump from "@/components/LevelJump/LevelJump";
import type { Level, LevelId } from "@/lib/content";
import { slideCards } from "@/lib/slideCards";
import { swipeStep } from "@/lib/swipe";
import "./LevelsSwitch.css";

/** Самый популярный уровень: открыт по умолчанию до 900px и помечен ярлыком «Популярный выбор» */
const POPULAR: LevelId = "medium";

/** Ряд LevelJump и карточки уровней под ним. До 900px видна только выбранная карточка
    (по умолчанию «Средний»): её переключают ряд и свайп по карточке — влево к сложнее,
    вправо к проще, без перехода по кругу. На широком экране все три рядом, ряд скрыт */
export default function LevelsSwitch({
  levels,
  cards,
}: {
  levels: Level[];
  /** Содержимое карточки каждого уровня, в порядке levels */
  cards: ReactNode[];
}) {
  const [selected, setSelected] = useState<LevelId>(POPULAR);
  const selectedIndex = levels.findIndex((level) => level.id === selected);
  // Точка касания; null — касаний несколько (масштаб пальцами) или жест уже отменён
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  const select = (id: LevelId) => {
    const nextIndex = levels.findIndex((level) => level.id === id);
    if (nextIndex === selectedIndex || nextIndex === -1) return;
    const grid = gridRef.current;
    if (grid) {
      const cardsInGrid = [...grid.children] as HTMLElement[];
      slideCards(
        grid,
        cardsInGrid[selectedIndex],
        cardsInGrid[nextIndex],
        nextIndex > selectedIndex ? 1 : -1,
        "(max-width: 900px)",
      );
    }
    setSelected(id);
  };

  const onTouchStart = (event: TouchEvent) => {
    const touch = event.touches[0];
    touchStart.current =
      event.touches.length === 1 && touch ? { x: touch.clientX, y: touch.clientY } : null;
  };

  const onTouchEnd = (event: TouchEvent) => {
    const start = touchStart.current;
    const touch = event.changedTouches[0];
    touchStart.current = null;
    if (!start || !touch) return;
    const step = swipeStep(touch.clientX - start.x, touch.clientY - start.y);
    if (step === 0) return;
    const next = levels[selectedIndex + step];
    if (next) select(next.id);
  };

  return (
    <>
      <LevelJump
        levels={levels}
        popular={POPULAR}
        selected={selected}
        onSelect={select}
      />
      <div
        ref={gridRef}
        className="levels-grid"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        onTouchCancel={() => {
          touchStart.current = null;
        }}>
        {levels.map((level, index) => (
          <article
            key={level.id}
            id={`level-${level.id}`}
            className={`level level--${level.id}${index === selectedIndex ? " is-selected" : ""}`}
            aria-labelledby={`level-${level.id}-title`}>
            {level.id === POPULAR && <p className="level-popular">Популярный выбор</p>}
            {cards[index]}
          </article>
        ))}
      </div>
    </>
  );
}

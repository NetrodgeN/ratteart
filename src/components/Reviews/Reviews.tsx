"use client";

import { useRef, useState, type TouchEvent } from "react";
import Button from "@/components/Button/Button";
import Icon from "@/components/Icon/Icon";
import PortfolioPhoto from "@/components/PortfolioPhoto/PortfolioPhoto";
import PortfolioViewer from "@/components/PortfolioViewer/PortfolioViewer";
import PortfolioViewerOpen from "@/components/PortfolioViewer/PortfolioViewerOpen";
import type { PortfolioItem, Review } from "@/lib/content";
import { slideCards } from "@/lib/slideCards";
import { swipeStep } from "@/lib/swipe";
import "./Reviews.css";

/** Оценка отзыва — целое число звёзд от 1 до 5 */
function starCount(score: number) {
  return Math.min(5, Math.max(1, Math.round(score)));
}

/** Отзывы по одному: листаются стрелками и свайпом по кругу — за последним снова первый.
    Карточки лежат друг на друге в одной ячейке — высота по самой высокой, вёрстка не прыгает.
    Фото работы открывает в просмотре только эту работу, без листания к другим */
export default function Reviews({ reviews }: { reviews: Review[] }) {
  const [selected, setSelected] = useState(0);
  // Точка касания; null — касаний несколько (масштаб пальцами) или жест уже отменён
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const slidesRef = useRef<HTMLDivElement>(null);

  /** Шаг к соседнему отзыву по кругу. Направление перехода — по шагу, а не по номерам:
      от последнего к первому карточка тоже уходит влево */
  const step = (direction: 1 | -1) => {
    if (reviews.length < 2) return;
    const next = (selected + direction + reviews.length) % reviews.length;
    const slides = slidesRef.current;
    if (slides) {
      const cards = [...slides.children] as HTMLElement[];
      slideCards(slides, cards[selected], cards[next], direction);
    }
    setSelected(next);
  };

  const onTouchStart = (event: TouchEvent) => {
    // Касания в просмотре фото (портал) всплывают сюда по дереву React — это не свайп отзыва
    if (!event.currentTarget.contains(event.target as Node)) {
      touchStart.current = null;
      return;
    }
    const touch = event.touches[0];
    touchStart.current =
      event.touches.length === 1 && touch ? { x: touch.clientX, y: touch.clientY } : null;
  };

  const onTouchEnd = (event: TouchEvent) => {
    const start = touchStart.current;
    const touch = event.changedTouches[0];
    touchStart.current = null;
    if (!start || !touch) return;
    const direction = swipeStep(touch.clientX - start.x, touch.clientY - start.y);
    if (direction !== 0) step(direction);
  };

  return (
    <div className="reviews">
      <h2 className="gl-h2 reviews-title">Отзывы</h2>
      {reviews.length > 1 && (
        <div className="reviews-nav">
          <Button
            size="icon"
            aria-label="Предыдущий отзыв"
            onClick={() => step(-1)}>
            <Icon name="arrowLeft" />
          </Button>
          <span
            className="reviews-count"
            aria-live="polite">
            {selected + 1} / {reviews.length}
          </span>
          <Button
            size="icon"
            aria-label="Следующий отзыв"
            onClick={() => step(1)}>
            <Icon name="arrowRight" />
          </Button>
        </div>
      )}
      <div
        ref={slidesRef}
        className="reviews-slides"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        onTouchCancel={() => {
          touchStart.current = null;
        }}>
        {reviews.map((review, index) => (
          <div
            key={review.id}
            className={`review${index === selected ? " is-selected" : ""}`}>
            {review.work ? (
              // Свой просмотр у каждого отзыва: в нём одна работа, листать нечего
              <PortfolioViewer items={[review.work]}>
                <ReviewContent
                  review={review}
                  work={review.work}
                />
              </PortfolioViewer>
            ) : (
              <ReviewContent review={review} />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Звёзды, цитата, имя и фото работы одного отзыва. Работа открывается в ближайшем PortfolioViewer */
function ReviewContent({ review, work }: { review: Review; work?: PortfolioItem }) {
  const stars = starCount(review.score);
  return (
    <>
      <figure className="review-copy">
        <span
          className="review-stars"
          role="img"
          aria-label={`Оценка ${stars} из 5`}>
          {[1, 2, 3, 4, 5].map((star) => (
            <Icon
              key={star}
              name="star"
              className={star <= stars ? "is-on" : undefined}
            />
          ))}
        </span>
        <blockquote>«{review.text}»</blockquote>
        <figcaption>
          <span>{review.name}</span>
          {/* Название — просто подпись: работу открывает фото рядом */}
          {work && <span className="review-work">{work.title}</span>}
        </figcaption>
      </figure>
      {work && (
        <PortfolioViewerOpen
          index={0}
          className="review-photo"
          style={{ aspectRatio: work.ratio }}
          aria-label={`Открыть «${work.title}»`}>
          <PortfolioPhoto
            item={work}
            sizes="(max-width: 680px) 124px, 260px"
          />
        </PortfolioViewerOpen>
      )}
    </>
  );
}

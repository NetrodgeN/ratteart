"use client";

import { useState } from "react";
import Button from "@/components/Button/Button";
import Icon from "@/components/Icon/Icon";
import PortfolioPhoto from "@/components/PortfolioPhoto/PortfolioPhoto";
import SectionTitle from "@/components/SectionTitle/SectionTitle";
import type { Review } from "@/lib/content";
import "./Reviews.css";

/** Карусель отзывов. Рядом с отзывом — фото работы из портфолио, если она указана */
export default function Reviews({ reviews }: { reviews: Review[] }) {
  const [active, setActive] = useState(0);
  const review = reviews[active];
  if (!review) return null;
  const work = review.work;
  const several = reviews.length > 1;

  const changeReview = (direction: number) => {
    setActive((active + direction + reviews.length) % reviews.length);
  };

  return (
    <section
      className="reviews paper-panel titled-panel"
      id="reviews">
      <SectionTitle variant="orange">Отзывы</SectionTitle>
      <div className={several ? "review-content" : "review-content is-single"}>
        {several && (
          <Button
            color="mint"
            size="icon"
            onClick={() => changeReview(-1)}
            aria-label="Предыдущий отзыв">
            <Icon name="arrowLeft" />
          </Button>
        )}
        <article
          className="review-card"
          aria-live="polite">
          {work && (
            <div className="review-photo">
              <PortfolioPhoto
                item={work}
                sizes="90px"
              />
            </div>
          )}
          <div className="review-text">
            <b>{review.name}</b>
            <span
              className="review-stars"
              role="img"
              aria-label={`Оценка ${review.score} из 5`}>
              {Array.from({ length: review.score }, (_, index) => (
                <Icon
                  key={index}
                  name="star"
                />
              ))}
            </span>
            <p>{review.text}</p>
          </div>
        </article>
        {several && (
          <Button
            color="mint"
            size="icon"
            onClick={() => changeReview(1)}
            aria-label="Следующий отзыв">
            <Icon name="arrowRight" />
          </Button>
        )}
      </div>
      {several && (
        <p className="review-count">
          {active + 1} из {reviews.length}
        </p>
      )}
    </section>
  );
}

"use client";

import {useState} from "react";
import Button from "@/components/Button/Button";
import Icon from "@/components/Icon/Icon";
import PortfolioPhoto from "@/components/PortfolioPhoto/PortfolioPhoto";
import SectionTitle from "@/components/SectionTitle/SectionTitle";
import {portfolio} from "@/data/portfolio";
import "./Reviews.css";

/** work — id работы из портфолио, её фото показывается рядом с отзывом */
const reviews = [
    {name: "Анна К.", score: 5, text: "Очень довольна результатом! Чехол получился даже лучше, чем я ожидала. Спасибо!", work: "blue-maiden"},
    {name: "Лера", score: 5, text: "Мой любимый персонаж теперь всегда со мной. Спасибо!", work: "sakura"},
    {name: "Саша", score: 5, text: "Очень бережная работа и приятное общение на каждом этапе.", work: "silver-swordsman"},
];

export default function Reviews() {
    const [active, setActive] = useState(0);
    const review = reviews[active];
    const work = portfolio.find((item) => item.id === review.work);

    const changeReview = (direction: number) => {
        setActive((active + direction + reviews.length) % reviews.length);
    };

    return (
        <section className="reviews paper-panel titled-panel" id="reviews">
            <SectionTitle variant="orange">Отзывы</SectionTitle>
            <div className="review-content">
                <Button color="mint" size="icon" onClick={() => changeReview(-1)} aria-label="Предыдущий отзыв">
                    <Icon name="arrowLeft"/>
                </Button>
                <article className="review-card" aria-live="polite">
                    {work && (
                        <div className="review-photo">
                            <PortfolioPhoto item={work} sizes="90px"/>
                        </div>
                    )}
                    <div className="review-text">
                        <b>{review.name}</b>
                        <span className="review-stars" aria-label={`Оценка ${review.score} из 5`}>
                            {"★".repeat(review.score)}
                        </span>
                        <p>{review.text}</p>
                    </div>
                </article>
                <Button color="mint" size="icon" onClick={() => changeReview(1)} aria-label="Следующий отзыв">
                    <Icon name="arrowRight"/>
                </Button>
            </div>
        </section>
    );
}

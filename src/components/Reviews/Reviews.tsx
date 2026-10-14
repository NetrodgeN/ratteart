"use client";

import {useState} from "react";
import Button from "@/components/Button/Button";
import CaseArt from "@/components/CaseArt/CaseArt";
import SectionTitle from "@/components/SectionTitle/SectionTitle";
import "./Reviews.css";

const reviews = [
    {
        name: "Кот",
        score: "★★★★★",
        text: "Всё чётко! Получилось даже лучше, чем я представляла.",
        case: "mint",
    },
    {
        name: "Лера",
        score: "★★★★★",
        text: "Мой любимый персонаж теперь всегда со мной. Спасибо!",
        case: "coral",
    },
    {
        name: "Саша",
        score: "★★★★★",
        text: "Очень бережная работа и приятное общение на каждом этапе.",
        case: "lilac",
    },
];

export default function Reviews() {
    const [activeReview, setActiveReview] = useState(0);

    const changeReview = (direction: number) => {
        setActiveReview((activeReview + direction + reviews.length) % reviews.length);
    };

    return (
        <section className="reviews paper-panel" id="reviews">
            <SectionTitle variant="orange">Отзывы</SectionTitle>
            <div className="review-content">
                <Button color="green" size="icon" className="review-arrow" onClick={() => changeReview(-1)}
                        aria-label="Предыдущий отзыв">←</Button>
                <div className="review-text">
                    <span>Имя: <b>{reviews[activeReview].name}</b></span>
                    <span>Оценка: <b className="stars">{reviews[activeReview].score}</b></span>
                    <p>Комментарий:<br/>{reviews[activeReview].text}</p>
                </div>
                <div className="review-photo">
                    <CaseArt color={reviews[activeReview].case} symbol="♥"/>
                </div>
                <Button color="green" size="icon" className="review-arrow" onClick={() => changeReview(1)}
                        aria-label="Следующий отзыв">→</Button>
            </div>
            <div className="review-dots">
                {reviews.map((review, index) => (
                    <button
                        className={index === activeReview ? "active" : ""}
                        onClick={() => setActiveReview(index)}
                        aria-label={`Отзыв ${index + 1}`}
                        key={review.name}
                    />
                ))}
            </div>
        </section>
    );
}

"use client";

import {useState} from "react";
import "./Faq.css";

const questions = [
    ["Сколько ждать?", "В среднем 10–14 дней после утверждения эскиза."],
    ["Рисунок не сотрётся?", "Нет, его защищают несколько слоёв износостойкого лака."],
    ["Можно свой чехол?", "Да, если он новый и подходит для росписи."],
];

export default function Faq() {
    const [faq, setFaq] = useState<number | null>(0);

    return (
        <section className="help-panel paper-panel" id="faq">
            <div className="help-intro">
                <span className="mini-kicker">ЕСТЬ ВОПРОС?</span>
                <h2>Я рядом на любом этапе</h2>
                <p>Не получается определиться с идеей, персонажем или моделью? Напиши — вместе всё придумаем.</p>
                <div className="contact-links">
                    <a href="https://t.me/" target="_blank" rel="noreferrer">telegram</a>
                    <a href="https://vk.com/" target="_blank" rel="noreferrer">вконтакте</a>
                    <a href="mailto:hello@mousemade.art">почта</a>
                </div>
            </div>
            <div className="faq-list">
                {questions.map(([question, answer], index) => (
                    <article className={faq === index ? "open" : ""} key={question}>
                        <button onClick={() => setFaq(faq === index ? null : index)}>
                            {question}<span>{faq === index ? "−" : "+"}</span>
                        </button>
                        <p>{answer}</p>
                    </article>
                ))}
            </div>
        </section>
    );
}

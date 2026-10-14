"use client";

import {scrollTo} from "@/lib/scrollTo";
import "./Prices.css";

const prices = [
    ["01", "Мини", "небольшой символ или питомец", "от 2 900 ₽"],
    ["02", "Герой", "персонаж и простой фон", "от 4 900 ₽"],
    ["03", "Команда", "2–3 героя и полный фон", "от 6 900 ₽"],
];

export default function Prices() {
    return (
        <section className="split-section" id="prices">
            <div className="price-copy">
                <span className="mini-kicker">ПРАЙС-ЛИСТ</span>
                <h2>Выбери уровень<br/>детализации</h2>
                <p>Точная стоимость зависит от модели телефона, количества героев и сложности фона.</p>
            </div>
            <div className="price-list">
                {prices.map(([number, title, text, price], index) => (
                    <article key={title}>
                        <span>{number}</span>
                        <div><h3>{title}</h3><p>{text}</p></div>
                        <strong>{price}</strong>
                        <button onClick={() => scrollTo("order")} aria-label={`Выбрать тариф ${title}`}>+</button>
                        {index === 1 && <i>популярно</i>}
                    </article>
                ))}
            </div>
        </section>
    );
}

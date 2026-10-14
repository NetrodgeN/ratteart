"use client";

import {scrollTo} from "@/lib/scrollTo";
import "./QuestMenu.css";

const quests = [
    {
        label: "Новый заказ",
        text: "Заполнить форму для оформления заказа",
        color: "green",
        target: "order",
    },
    {
        label: "Обучение",
        text: "Познакомиться с этапами: от эскиза до готовой работы",
        color: "yellow",
        target: "tutorials",
    },
    {
        label: "Цены",
        text: "Прайс-лист и руководство по ценообразованию",
        color: "pink",
        target: "prices",
    },
    {
        label: "Конструктор",
        text: "Инструмент, который поможет визуализировать твою задумку",
        color: "blue",
        target: "customizer",
    },
    {
        label: "Купить готовые",
        text: "Уже расписанные чехлы ждут своих владельцев",
        color: "purple",
        target: "portfolio",
    },
];

export default function QuestMenu() {
    return (
        <section className="quest-menu" aria-label="Основные разделы">
            {quests.map((item) => (
                <div className="quest-row" key={item.label}>
                    <button className={`quest-button ${item.color}`} onClick={() => scrollTo(item.target)}>
                        {item.label}<span>↗</span>
                    </button>
                    <i className="connector"/>
                    <button className="quest-note" onClick={() => scrollTo(item.target)}>
                        {item.text}
                    </button>
                </div>
            ))}
        </section>
    );
}

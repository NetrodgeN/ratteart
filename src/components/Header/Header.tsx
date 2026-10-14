"use client";

import {scrollTo} from "@/lib/scrollTo";
import "./Header.css";

const menu = [
    ["Главная", "top"],
    ["Портфолио", "portfolio"],
    ["Цены", "prices"],
    ["Отзывы", "reviews"],
    ["Купить", "order"],
    ["Конструктор", "customizer"],
    ["Вопросы", "faq"],
    ["Мой аккаунт", "account"],
];

export default function Header() {
    return (
        <header className="site-header">
            <button className="mouse-logo" onClick={() => scrollTo("top")} aria-label="Наверх">
                <span/><span/><i/>
            </button>
            <nav aria-label="Навигация по сайту">
                {menu.map(([label, id], index) => (
                    <button
                        className={index === 0 ? "active" : ""}
                        key={id}
                        onClick={() => scrollTo(id)}
                    >
                        {label}
                    </button>
                ))}
            </nav>
        </header>
    );
}

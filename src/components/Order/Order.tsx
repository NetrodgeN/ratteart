"use client";

import {useState} from "react";
import SketchButton from "@/components/SketchButton/SketchButton";
import "./Order.css";

export default function Order() {
    const [submitted, setSubmitted] = useState(false);

    return (
        <section className="order paper-panel" id="order">
            <div>
                <span className="mini-kicker">НОВЫЙ КВЕСТ</span>
                <h2>{submitted ? "Заявка сохранена!" : "Для связи со мной"}</h2>
                <p>{submitted ? "Мия скоро напишет тебе для уточнения деталей." : "Оставь контакты и пару слов об идее. Я отвечу в течение дня."}</p>
            </div>
            {!submitted && (
                <form onSubmit={(event) => {
                    event.preventDefault();
                    setSubmitted(true);
                }}>
                    <label>Как тебя зовут?<input required name="name" placeholder="Твоё имя"/></label>
                    <label>Куда написать?<input required name="contact" placeholder="@telegram или почта"/></label>
                    <label>Твоя идея<textarea required name="idea" placeholder="Герой, модель телефона, пожелания..."/></label>
                    <SketchButton color="green" type="submit">отправить заявку →</SketchButton>
                </form>
            )}
            {submitted &&
                <SketchButton color="yellow" onClick={() => setSubmitted(false)}>создать ещё одну</SketchButton>}
        </section>
    );
}

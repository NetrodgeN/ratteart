"use client";

import {useState} from "react";
import Button from "@/components/Button/Button";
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
                    <Button color="green" type="submit" iconEnd="→">отправить заявку</Button>
                </form>
            )}
            {submitted &&
                <Button color="yellow" onClick={() => setSubmitted(false)}>создать ещё одну</Button>}
        </section>
    );
}

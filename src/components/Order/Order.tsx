"use client";

import {useEffect, useState} from "react";
import Button from "@/components/Button/Button";
import CaseCanvas from "@/components/CaseCanvas/CaseCanvas";
import {type CaseDesign, clearOrderDesign, loadOrderDesign} from "@/lib/caseDesign";
import "./Order.css";

export default function Order() {
    const [submitted, setSubmitted] = useState(false);
    // Макет из конструктора («Добавить в заказ»)
    const [design, setDesign] = useState<CaseDesign | null>(null);

    useEffect(() => setDesign(loadOrderDesign()), []);

    return (
        <section className="order paper-panel" id="order">
            <div>
                <span className="mini-kicker">НОВЫЙ КВЕСТ</span>
                <h2>{submitted ? "Заявка сохранена!" : "Для связи со мной"}</h2>
                <p>{submitted ? "Мия скоро напишет тебе для уточнения деталей." : "Оставь контакты и пару слов об идее. Я отвечу в течение дня."}</p>
                {design && (
                    <div className="order-design">
                        <CaseCanvas design={design}/>
                        <div>
                            <b>Макет из конструктора</b>
                            <span>{design.phone.width} × {design.phone.height} мм</span>
                            <button type="button" className="plain-link" onClick={() => {
                                clearOrderDesign();
                                setDesign(null);
                            }}>убрать из заказа
                            </button>
                        </div>
                    </div>
                )}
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

"use client";

import {useState} from "react";
import CaseArt from "@/components/CaseArt/CaseArt";
import SketchButton from "@/components/SketchButton/SketchButton";
import {scrollTo} from "@/lib/scrollTo";
import "./Customizer.css";

export default function Customizer() {
    const [style, setStyle] = useState("Аниме");
    const [model, setModel] = useState("iPhone");

    return (
        <section className="customizer paper-panel" id="customizer">
            <div className="customizer-controls">
                <span className="mini-kicker">КОНСТРУКТОР ИДЕИ</span>
                <h2>Собери свой<br/>будущий чехол</h2>
                <label>
                    Вселенная
                    <span className="option-row">
            {["Аниме", "Игра", "Комикс"].map((item) => (
                <button className={style === item ? "selected" : ""} onClick={() => setStyle(item)}
                        key={item}>{item}</button>
            ))}
          </span>
                </label>
                <label>
                    Телефон
                    <span className="option-row">
            {["iPhone", "Samsung", "Другая"].map((item) => (
                <button className={model === item ? "selected" : ""} onClick={() => setModel(item)}
                        key={item}>{item}</button>
            ))}
          </span>
                </label>
                <SketchButton color="blue" onClick={() => scrollTo("order")}>сохранить идею →</SketchButton>
            </div>
            <div className="customizer-preview">
                <span className="preview-caption">{style} · {model}</span>
                <CaseArt color={style === "Аниме" ? "mint" : style === "Игра" ? "coral" : "lilac"} symbol={style[0]}/>
                <span className="hand-note">пример настроения,<br/>не финальный эскиз ↑</span>
            </div>
        </section>
    );
}

"use client";

import {useState} from "react";
import "./NumberField.css";

/** Числовое поле в миллиметрах. Пока пользователь печатает, значение не дёргается:
    применяется, когда оно в допустимых пределах, а на blur/Enter — подрезается к ним. */
export default function NumberField({label, value, min, max, step = .5, unit = "мм", onChange}: {
    label: string;
    value: number;
    min: number;
    max: number;
    step?: number;
    unit?: string;
    onChange: (value: number) => void;
}) {
    const format = (number: number) => String(Math.round(number * 10) / 10);
    const [draft, setDraft] = useState(format(value));

    // Значение поменяли снаружи (ползунок, «Отменить») — показываем его вместо набранного
    const [shownValue, setShownValue] = useState(value);
    if (value !== shownValue) {
        setShownValue(value);
        setDraft(format(value));
    }

    const apply = (text: string, clamp: boolean) => {
        const number = Number(text.replace(",", "."));
        if (text.trim() === "" || Number.isNaN(number)) {
            if (clamp) setDraft(format(value));
            return;
        }
        const clamped = Math.min(max, Math.max(min, number));
        if (clamp) setDraft(format(clamped));
        if ((clamp || clamped === number) && clamped !== value) onChange(clamped);
    };

    return (
        <label className="number-field">
            <span>{label}</span>
            <span className="number-field-box">
                <input
                    type="text"
                    inputMode="decimal"
                    value={draft}
                    onChange={(event) => {
                        setDraft(event.target.value);
                        apply(event.target.value, false);
                    }}
                    onBlur={(event) => apply(event.target.value, true)}
                    onKeyDown={(event) => {
                        if (event.key === "Enter") apply(event.currentTarget.value, true);
                        if (event.key === "ArrowUp" || event.key === "ArrowDown") {
                            event.preventDefault();
                            const delta = (event.key === "ArrowUp" ? 1 : -1) * step * (event.shiftKey ? 10 : 1);
                            apply(String(value + delta), true);
                        }
                    }}
                    aria-label={`${label}, ${unit}`}
                />
                <i>{unit}</i>
            </span>
        </label>
    );
}
